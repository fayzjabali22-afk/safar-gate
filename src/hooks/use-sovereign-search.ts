'use client';

import { useMemoFirebase, useCollection, useFirestore } from '@/firebase';
import { collection, query, where, orderBy, limit } from 'firebase/firestore';
import type { Trip, UserProfile } from '@/lib/data';
import { useMemo, useState, useCallback, useEffect } from 'react';

/**
 * @hook useSovereignSearch
 * @description THE NEURAL SEARCH ISLAND (STERILIZED - V12.0 - SCR-859)
 * [PROTOCOL 43]: Independent Logic Island. Manages search state and results internally.
 * [PROTOCOL 88]: Zero-Waste via Halt Gates and Arterial Persistence.
 */

export interface SovereignSearchFilters {
  originCountry: string;
  originCity: string;
  destCountry: string;
  destCity: string;
  travelDate?: Date;
  seats: number;
  vehicleCategory: 'any' | 'small' | 'bus';
}

export function useSovereignSearch() {
  const firestore = useFirestore();

  // [PROTOCOL 55]: Arterial Persistence - Internal state management
  const [filters, setFilters] = useState<SovereignSearchFilters>({
    originCountry: '',
    originCity: '',
    destCountry: '',
    destCity: '',
    travelDate: undefined,
    seats: 1,
    vehicleCategory: 'any'
  });

  // Load from memory on mount
  useEffect(() => {
    const saved = localStorage.getItem('safar_agent_radar_memory');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.travelDate) parsed.travelDate = new Date(parsed.travelDate);
        setFilters(parsed);
      } catch (e) { console.warn("[Search Island] Memory restore failed."); }
    }
  }, []);

  // Sync to memory
  useEffect(() => {
    localStorage.setItem('safar_agent_radar_memory', JSON.stringify(filters));
  }, [filters]);

  const updateFilters = useCallback((updates: Partial<SovereignSearchFilters>) => {
    setFilters(prev => ({ ...prev, ...updates }));
  }, []);

  const isRadarActive = Boolean(filters.originCity && filters.destCity);

  // 1. [PATH A]: Discovery of Scheduled Trips
  const tripsQuery = useMemoFirebase(() => {
    if (!firestore || !isRadarActive) return null;
    return query(
      collection(firestore, 'trips'),
      where('origin', '==', filters.originCity),
      where('destination', '==', filters.destCity),
      where('status', '==', 'Planned'),
      orderBy('departureDate', 'asc'),
      limit(30)
    );
  }, [firestore, filters.originCity, filters.destCity, isRadarActive]);

  // 2. [PATH B]: Discovery of Professional Fleet
  const carriersQuery = useMemoFirebase(() => {
    if (!firestore || !isRadarActive) return null;
    return query(
      collection(firestore, 'users'),
      where('role', '==', 'carrier'),
      where('jurisdiction.origin', '==', filters.originCity),
      where('jurisdiction.destination', '==', filters.destCity),
      limit(20)
    );
  }, [firestore, filters.originCity, filters.destCity, isRadarActive]);

  const { data: rawTrips, isLoading: loadingTrips } = useCollection<Trip>(tripsQuery);
  const { data: rawCarriers, isLoading: loadingCarriers } = useCollection<UserProfile>(carriersQuery);

  // 3. [THE NEURAL REACTOR]: Pure In-Memory Filtering
  const processedData = useMemo(() => {
    if (!isRadarActive) return { trips: [], carriers: [] };

    const filteredTrips = (rawTrips || []).filter(t => {
      const matchSeats = (t.availableSeats || 0) >= filters.seats;
      const matchCat = filters.vehicleCategory === 'any' || t.vehicleCategory === filters.vehicleCategory;
      const matchDate = filters.travelDate ? new Date(t.departureDate).toDateString() === filters.travelDate.toDateString() : true;
      return matchSeats && matchCat && matchDate;
    });

    const filteredCarriers = (rawCarriers || []).filter(c => {
      const capacity = c.vehicleCapacity || 0;
      const matchSeats = capacity >= filters.seats;
      const matchCat = filters.vehicleCategory === 'any' || (filters.vehicleCategory === 'small' ? capacity <= 7 : capacity > 7);
      return matchSeats && matchCat;
    });

    return { trips: filteredTrips, carriers: filteredCarriers };
  }, [rawTrips, rawCarriers, filters, isRadarActive]);

  const isLoading = loadingTrips || loadingCarriers;
  const radarStatus = !isRadarActive ? 'idle' : isLoading ? 'loading' : 'success';

  return {
    filters,
    updateFilters,
    matchedTrips: processedData.trips,
    matchedCarriers: processedData.carriers,
    isLoading,
    isRadarActive,
    radarStatus
  };
}
