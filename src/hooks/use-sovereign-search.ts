'use client';

import { useMemoFirebase, useCollection, useFirestore } from '@/firebase';
import { collection, query, where, orderBy, limit } from 'firebase/firestore';
import type { Trip, UserProfile } from '@/lib/data';
import { useMemo, useState, useCallback, useEffect } from 'react';
import { useDebounce } from './use-debounce';

/**
 * @hook useSovereignSearch
 * @description THE REINFORCED NEURAL SEARCH (STERILIZED - V14.0 - SCR-864)
 * [SCR-864]: Injected Pulse Damper (Debounce) and Steel Memory Management.
 * Protocol 43: Logic Artery. Protocol 88: Zero-Waste Execution.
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

  const [recentRoutes, setRecentRoutes] = useState<any[]>([]);

  // Load from memory on mount
  useEffect(() => {
    const savedRadar = localStorage.getItem('safar_agent_radar_memory');
    const savedRoutes = localStorage.getItem('safar_agent_recent_routes');
    
    if (savedRadar) {
      try {
        const parsed = JSON.parse(savedRadar);
        if (parsed.travelDate) parsed.travelDate = new Date(parsed.travelDate);
        setFilters(parsed);
      } catch (e) { console.warn("[Search Island] Radar memory corrupt."); }
    }
    
    if (savedRoutes) {
      try {
        setRecentRoutes(JSON.parse(savedRoutes));
      } catch (e) { console.warn("[Search Island] Routes memory corrupt."); }
    }
  }, []);

  // [PROTOCOL 88]: Pulse Damper - Debouncing city inputs to protect Firebase quotas
  // الاستعلام لا ينطلق إلا بعد توقف الوكيل عن الكتابة بـ 500ms
  const debouncedOrigin = useDebounce(filters.originCity, 500);
  const debouncedDest = useDebounce(filters.destCity, 500);

  const isRadarActive = Boolean(debouncedOrigin && debouncedDest);

  // 1. [PATH A]: Discovery of Scheduled Trips (Debounced)
  const tripsQuery = useMemoFirebase(() => {
    if (!firestore || !isRadarActive) return null;
    return query(
      collection(firestore, 'trips'),
      where('origin', '==', debouncedOrigin),
      where('destination', '==', debouncedDest),
      where('status', '==', 'Planned'),
      orderBy('departureDate', 'asc'),
      limit(30)
    );
  }, [firestore, debouncedOrigin, debouncedDest, isRadarActive]);

  // 2. [PATH B]: Discovery of Fleet
  const carriersQuery = useMemoFirebase(() => {
    if (!firestore || !isRadarActive) return null;
    return query(
      collection(firestore, 'users'),
      where('role', '==', 'carrier'),
      where('jurisdiction.origin', '==', debouncedOrigin),
      where('jurisdiction.destination', '==', debouncedDest),
      limit(20)
    );
  }, [firestore, debouncedOrigin, debouncedDest, isRadarActive]);

  const { data: rawTrips, isLoading: loadingTrips } = useCollection<Trip>(tripsQuery);
  const { data: rawCarriers, isLoading: loadingCarriers } = useCollection<UserProfile>(carriersQuery);

  // Sync to memory and manage recent routes
  useEffect(() => {
    localStorage.setItem('safar_agent_radar_memory', JSON.stringify(filters));
    
    // التوريث الجيني للذاكرة: حفظ المسارات الناجحة فقط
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

  return {
    filters,
    recentRoutes,
    updateFilters,
    matchedTrips: processedData.trips,
    matchedCarriers: processedData.carriers,
    isLoading: loadingTrips || loadingCarriers,
    isRadarActive,
    radarStatus: !isRadarActive ? 'idle' : (loadingTrips || loadingCarriers) ? 'loading' : 'success'
  };
}
