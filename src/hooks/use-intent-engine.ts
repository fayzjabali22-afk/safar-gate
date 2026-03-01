'use client';

import { useMemo } from 'react';
import { useFirestore } from '@/firebase';
import { collection, query, where, orderBy, limit } from 'firebase/firestore';
import { addDays, subDays } from 'date-fns';

/**
 * @hook useIntentEngine
 * @description THE ARTERIAL RADAR (BACKEND-READY - SC-520)
 * Provides optimized queries for temporal and geographic intent matching.
 * Adheres to Protocol 88: Zero Network Chattiness.
 */
export function useIntentEngine(params: {
    originCity?: string;
    destCity?: string;
    date?: Date;
    seats: number;
    alternativeDestinations?: string[];
}) {
    const firestore = useFirestore();

    return useMemo(() => {
        if (!firestore || !params.originCity || !params.destCity || !params.date) return null;

        const baseDate = params.date;
        // Scope: 2 days before, 3 days after (Total 6 days window)
        const windowStart = subDays(baseDate, 2).toISOString();
        const windowEnd = addDays(baseDate, 3).toISOString();

        // 🟢 RADAR 1: Temporal Intent (6-Day Scope)
        const temporalRadarQuery = query(
            collection(firestore, 'trips'),
            where('status', '==', 'Planned'),
            where('origin', '==', params.originCity),
            where('destination', '==', params.destCity),
            where('departureDate', '>=', windowStart),
            where('departureDate', '<=', windowEnd),
            where('availableSeats', '>=', params.seats),
            orderBy('departureDate', 'asc'),
            limit(10)
        );

        // 🔵 RADAR 2: Geographic Intent (Nearby Cities)
        let geographicRadarQuery = null;
        if (params.alternativeDestinations && params.alternativeDestinations.length > 0) {
            geographicRadarQuery = query(
                collection(firestore, 'trips'),
                where('status', '==', 'Planned'),
                where('origin', '==', params.originCity),
                where('destination', 'in', params.alternativeDestinations.slice(0, 10)),
                where('departureDate', '>=', windowStart),
                where('departureDate', '<=', windowEnd),
                where('availableSeats', '>=', params.seats),
                limit(10)
            );
        }

        return { temporalRadarQuery, geographicRadarQuery };
    }, [firestore, params.originCity, params.destCity, params.date, params.seats, params.alternativeDestinations]);
}
