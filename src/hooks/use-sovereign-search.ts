'use client';

import { useMemoFirebase, useCollection, useFirestore } from '@/firebase';
import { collection, query, where, orderBy, limit } from 'firebase/firestore';
import type { Trip, UserProfile } from '@/lib/data';
import { useMemo, useState, useCallback, useEffect } from 'react';
import { useDebounce } from './use-debounce';

/**
 * @hook useSovereignSearch
 * @description THE REINFORCED NEURAL ARTERY (STERILIZED - V17.0 - SCR-872)
 * [PROTOCOL 16]: Diamond Sterilized. Logic completely decoupled from UI.
 * [PROTOCOL 88]: Zero-Waste via Pulse Damper (Debounce) and strict limit(20).
 * [SSOT]: Filters out stale trips and ensures genetic inheritance for proxy bookings.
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

  const [filters, setFilters] = useState<SovereignSearchFilters>({
    originCountry: '',
    originCity: '',
    destCountry: '',
    destCity: '',
    travelDate: undefined,
    seats: 1,
    vehicleCategory: 'any'
  });

  const [recentRoutes, setRecentRoutes] = useState<any[]>([]);

  // [PROTOCOL 55]: Solid Memory Recall on Genesis
  useEffect(() => {
    const savedRadar = localStorage.getItem('safar_agent_radar_memory');
    const savedRoutes = localStorage.getItem('safar_agent_recent_routes');
    
    if (savedRadar) {
      try {
        const parsed = JSON.parse(savedRadar);
        if (parsed.travelDate) parsed.travelDate = new Date(parsed.travelDate);
        setFilters(parsed);
      } catch (e) { 
        console.warn("[Sovereign Memory] Radar pulse corrupt."); 
      }
    }
    
    if (savedRoutes) {
      try {
        setRecentRoutes(JSON.parse(savedRoutes));
      } catch (e) { 
        console.warn("[Sovereign Memory] Routes pulse corrupt."); 
      }
    }
  }, []);

  // [PROTOCOL 88]: Pulse Damper (500ms) to protect Firestore from redundant chatter
  const debouncedOrigin = useDebounce(filters.originCity, 500);
  const debouncedDest = useDebounce(filters.destCity, 500);

  const isRadarActive = useMemo(() => Boolean(debouncedOrigin && debouncedDest), [debouncedOrigin, debouncedDest]);

  // 1. [PATH A]: Explore Scheduled Trips (Inventory)
  const tripsQuery = useMemoFirebase(() => {
    if (!firestore || !isRadarActive) return null;
    return query(
      collection(firestore, 'trips'),
      where('origin', '==', debouncedOrigin),
      where('destination', '==', debouncedDest),
      where('status', '==', 'Planned'),
      orderBy('departureDate', 'asc'),
      limit(20) // [PROTOCOL 88]: Strict cap to prevent resource bleed
    );
  }, [firestore, debouncedOrigin, debouncedDest, isRadarActive]);

  // 2. [PATH B]: Explore Carrier Fleet (Equipment)
  const carriersQuery = useMemoFirebase(() => {
    if (!firestore || !isRadarActive) return null;
    return query(
      collection(firestore, 'users'),
      where('role', '==', 'carrier'),
      where('jurisdiction.origin', '==', debouncedOrigin),
      where('jurisdiction.destination', '==', debouncedDest),
      limit(15) // [PROTOCOL 88]: Controlled fleet exploration
    );
  }, [firestore, debouncedOrigin, debouncedDest, isRadarActive]);

  const { data: rawTrips, isLoading: loadingTrips } = useCollection<Trip>(tripsQuery);
  const { data: rawCarriers, isLoading: loadingCarriers } = useCollection<UserProfile>(carriersQuery);

  // Auto-Update Solid Memory (Genetic Inheritance)
  useEffect(() => {
    localStorage.setItem('safar_agent_radar_memory', JSON.stringify(filters));
    
    // If a valid route is found, add to recent history for zero-friction recall
    if (isRadarActive && rawTrips && rawTrips.length > 0) {
      const newRoute = {
        oc: filters.originCountry, o: filters.originCity, 
        dc: filters.destCountry, d: filters.destCity,
        timestamp: Date.now()
      };
      
      setRecentRoutes(prev => {
        const filtered = prev.filter(r => r.o !== newRoute.o || r.d !== newRoute.d);
        const updated = [newRoute, ...filtered].slice(0, 3);
        localStorage.setItem('safar_agent_recent_routes', JSON.stringify(updated));
        return updated;
      });
    }
  }, [filters, isRadarActive, rawTrips]);

  const updateFilters = useCallback((updates: Partial<SovereignSearchFilters>) => {
    setFilters(prev => ({ ...prev, ...updates }));
  }, []);

  const processedData = useMemo(() => {
    if (!isRadarActive) return { trips: [], carriers: [] };

    // [SSOT]: Deduplication and fine-tuning refinement
    const trips = (rawTrips || []).filter(t => {
      const matchSeats = (t.availableSeats || 0) >= filters.seats;
      const matchCat = filters.vehicleCategory === 'any' || t.vehicleCategory === filters.vehicleCategory;
      const matchDate = filters.travelDate ? new Date(t.departureDate).toDateString() === filters.travelDate.toDateString() : true;
      return matchSeats && matchCat && matchDate;
    });

    const carriers = (rawCarriers || []).filter(c => {
      const capacity = c.vehicleCapacity || 0;
      const matchSeats = capacity >= filters.seats;
      const matchCat = filters.vehicleCategory === 'any' || (filters.vehicleCategory === 'small' ? capacity <= 7 : capacity > 7);
      return matchSeats && matchCat;
    });

    return { trips, carriers };
  }, [rawTrips, rawCarriers, filters, isRadarActive]);

  return {
    filters,
    recentRoutes,
    updateFilters,
    matchedTrips: processedData.trips,
    matchedCarriers: processedData.carriers,
    isLoading: loadingTrips || loadingCarriers,
    radarStatus: !isRadarActive ? 'idle' : (loadingTrips || loadingCarriers) ? 'loading' : 'success'
  };
}
