'use client';

import { useMemoFirebase, useCollection, useFirestore } from '@/firebase';
import { collection, query, where, orderBy, limit } from 'firebase/firestore';
import type { Trip, UserProfile } from '@/lib/data';
import { useMemo } from 'react';

/**
 * @hook useSovereignSearch
 * @description THE CENTRAL INTELLIGENCE ENGINE (STERILIZED - V9.9 - DIAMOND SEAL)
 * [PROTOCOL 43]: Loose Coupling. Pure logic island, independent of UI.
 * [PROTOCOL 88]: Zero-Waste via memoized multi-path queries and strict Halt Gate.
 * [V9.9]: Injected Fleet Discovery logic matched against professional jurisdiction.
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
  // [HALT GATE]: Execute only when geographical truth is established
  const tripsQuery = useMemoFirebase(() => {
    if (!firestore || !originCity || !destCity) return null;

    const constraints: any[] = [
      where('origin', '==', originCity),
      where('destination', '==', destCity),
      where('status', '==', 'Planned'),
      where('availableSeats', '>=', seats),
      orderBy('departureDate', 'asc'),
      limit(30)
    ];

    return query(collection(firestore, 'trips'), ...constraints);
  }, [firestore, originCity, destCity, seats]);

  // 2. [PATH B]: Discovery of Professional Fleet (Carriers matched by jurisdiction)
  // Logic: Filters carriers who have registered this specific route in their profile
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

  // 3. [REACTOR]: Intelligent In-Memory Refinement (Protocol 16 Sterilization)
  const results = useMemo(() => {
    if (!originCity || !destCity) return { matchedTrips: [], matchedCarriers: [] };

    // Filter Trips by vehicle category and date (Temporal Precision)
    const matchedTrips = rawTrips?.filter(t => {
      const matchCat = vehicleCategory === 'any' || t.vehicleCategory === vehicleCategory;
      if (!matchCat) return false;
      
      if (travelDate) {
        const tDate = new Date(t.departureDate);
        return tDate.toDateString() === travelDate.toDateString();
      }
      return true;
    }) || [];

    // Filter Fleet by capacity and category matching
    const matchedCarriers = rawCarriers?.filter(c => {
      const capacity = c.vehicleCapacity || 0;
      const matchSeats = capacity >= seats;
      const matchCat = vehicleCategory === 'any' || 
                      (vehicleCategory === 'small' ? capacity <= 7 : capacity > 7);
      return matchSeats && matchCat;
    }) || [];

    return { matchedTrips, matchedCarriers };
  }, [rawTrips, rawCarriers, travelDate, vehicleCategory, seats, originCity, destCity]);

  return {
    matchedTrips: results.matchedTrips,
    matchedCarriers: results.matchedCarriers,
    isLoading: loadingTrips || loadingCarriers,
    isActive: !!(originCity && destCity)
  };
}
