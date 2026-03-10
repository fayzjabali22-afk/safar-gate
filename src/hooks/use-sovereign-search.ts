
'use client';

import { useMemoFirebase, useCollection, useFirestore } from '@/firebase';
import { collection, query, where, orderBy, limit } from 'firebase/firestore';
import type { Trip, UserProfile } from '@/lib/data';
import { useMemo } from 'react';

/**
 * @hook useSovereignSearch
 * @description THE CENTRAL INTELLIGENCE ENGINE (STERILIZED - V9.8 - DIAMOND SEAL)
 * [SCR-828]: Enforced pure memoization for Firestore query objects to eradicate infinite pulse loops.
 * Protocol 88: Zero-Waste via memoized multi-path queries.
 */

export interface SovereignSearchFilters {
  originCity: string;
  destCity: string;
  travelDate?: Date;
  seats: number;
  vehicleCategory: 'any' | 'small' | 'bus';
}

export function useSovereignSearch(filters: SovereignSearchFilters) {
  const firestore = useFirestore();
  const { originCity, destCity, travelDate, seats, vehicleCategory } = filters;

  // 1. [PATH A]: Discovery of Scheduled Trips
  const tripsQuery = useMemoFirebase(() => {
    // HALT GATE: If cities are not selected, return null to prevent broad "list" permission errors
    if (!firestore || !originCity || !destCity) return null;

    const constraints: any[] = [
      where('origin', '==', originCity),
      where('destination', '==', destCity),
      where('status', '==', 'Planned'),
      where('availableSeats', '>=', seats),
      orderBy('departureDate', 'asc'),
      limit(20)
    ];

    return query(collection(firestore, 'trips'), ...constraints);
  }, [firestore, originCity, destCity, seats]);

  // 2. [PATH B]: Discovery of Professional Fleet
  const carriersQuery = useMemoFirebase(() => {
    if (!firestore || !originCity || !destCity) return null;

    return query(
      collection(firestore, 'users'),
      where('role', '==', 'carrier'),
      where('jurisdiction.origin', '==', originCity),
      where('jurisdiction.destination', '==', destCity),
      limit(20)
    );
  }, [firestore, originCity, destCity]);

  const { data: rawTrips, isLoading: loadingTrips } = useCollection<Trip>(tripsQuery);
  const { data: rawCarriers, isLoading: loadingCarriers } = useCollection<UserProfile>(carriersQuery);

  // 3. [REACTOR]: Intelligent In-Memory Refinement (Protocol 16)
  const results = useMemo(() => {
    // Filter Trips by vehicle category and date if needed
    const matchedTrips = rawTrips?.filter(t => {
      const matchCat = vehicleCategory === 'any' || t.vehicleCategory === vehicleCategory;
      if (!matchCat) return false;
      
      if (travelDate) {
        const tDate = new Date(t.departureDate);
        return tDate.toDateString() === travelDate.toDateString();
      }
      return true;
    }) || [];

    // Filter Carriers by capacity
    const matchedCarriers = rawCarriers?.filter(c => {
      const capacity = c.vehicleCapacity || 0;
      const matchSeats = capacity >= seats;
      const matchCat = vehicleCategory === 'any' || (vehicleCategory === 'small' ? capacity <= 7 : capacity > 7);
      return matchSeats && matchCat;
    }) || [];

    return { matchedTrips, matchedCarriers };
  }, [rawTrips, rawCarriers, travelDate, vehicleCategory, seats]);

  return {
    matchedTrips: results.matchedTrips,
    matchedCarriers: results.matchedCarriers,
    isLoading: loadingTrips || loadingCarriers
  };
}
