'use client';

import { useMemoFirebase, useCollection, useFirestore } from '@/firebase';
import { collection, query, where, orderBy, limit } from 'firebase/firestore';
import type { Trip, UserProfile } from '@/lib/data';
import { useMemo } from 'react';

/**
 * @hook useSovereignSearch
 * @description THE CENTRAL INTELLIGENCE ENGINE (STERILIZED - V11.0 - SCR-833)
 * [SCR-833]: Extracted all UI filtering logic into this hook (SSOT).
 * [PROTOCOL 88]: Zero-Waste via strict conditional queries (Halt Gates).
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

  const isRadarActive = Boolean(originCity && destCity);

  // 1. [PATH A]: Discovery of Scheduled Trips (Halt Gate Applied)
  const tripsQuery = useMemoFirebase(() => {
    if (!firestore || !isRadarActive) return null;

    return query(
      collection(firestore, 'trips'),
      where('origin', '==', originCity),
      where('destination', '==', destCity),
      where('status', '==', 'Planned'),
      orderBy('departureDate', 'asc'),
      limit(30)
    );
  }, [firestore, originCity, destCity, isRadarActive]);

  // 2. [PATH B]: Discovery of Professional Fleet (Halt Gate Applied)
  const carriersQuery = useMemoFirebase(() => {
    if (!firestore || !isRadarActive) return null;

    return query(
      collection(firestore, 'users'),
      where('role', '==', 'carrier'),
      where('jurisdiction.origin', '==', originCity),
      where('jurisdiction.destination', '==', destCity),
      limit(20)
    );
  }, [firestore, originCity, destCity, isRadarActive]);

  const { data: rawTrips, isLoading: loadingTrips } = useCollection<Trip>(tripsQuery);
  const { data: rawCarriers, isLoading: loadingCarriers } = useCollection<UserProfile>(carriersQuery);

  // 3. [THE NEURAL REACTOR]: Pure In-Memory Filtering (Protocol 16 & 43)
  // This completely frees the UI from doing any computational work.
  const processedData = useMemo(() => {
    if (!isRadarActive) return { trips: [], carriers: [] };

    // Filter Trips strictly in-memory
    const filteredTrips = (rawTrips || []).filter(t => {
      const matchSeats = (t.availableSeats || 0) >= seats;
      const matchCat = vehicleCategory === 'any' || t.vehicleCategory === vehicleCategory;
      const matchDate = travelDate ? new Date(t.departureDate).toDateString() === travelDate.toDateString() : true;
      return matchSeats && matchCat && matchDate;
    });

    // Filter Carriers strictly in-memory
    const filteredCarriers = (rawCarriers || []).filter(c => {
      const capacity = c.vehicleCapacity || 0;
      const matchSeats = capacity >= seats;
      const matchCat = vehicleCategory === 'any' || (vehicleCategory === 'small' ? capacity <= 7 : capacity > 7);
      return matchSeats && matchCat;
    });

    return { trips: filteredTrips, carriers: filteredCarriers };
  }, [rawTrips, rawCarriers, travelDate, vehicleCategory, seats, isRadarActive]);

  // 4. [UI-READY STATE MACHINE]
  const isLoading = loadingTrips || loadingCarriers;
  const radarStatus = !isRadarActive ? 'idle' : isLoading ? 'loading' : 'success';

  return {
    matchedTrips: processedData.trips,
    matchedCarriers: processedData.carriers,
    isLoading,
    isRadarActive,
    radarStatus
  };
}
