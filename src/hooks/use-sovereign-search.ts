'use client';

import { useMemoFirebase, useCollection, useFirestore } from '@/firebase';
import { collection, query, where, orderBy, limit } from 'firebase/firestore';
import type { Trip, UserProfile } from '@/lib/data';
import { useMemo, useState, useCallback, useEffect } from 'react';
import { useDebounce } from './use-debounce';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';

/**
 * @hook useSovereignSearch
 * @description THE REINFORCED PERSISTENT SEARCH ENGINE (STERILIZED - V22.0 - SCR-987 DIAMOND)
 * [SCR-987]: Diamond Sterilization. Linked state to URL for absolute context integrity.
 * Protocol 88: Debounced queries to protect cloud resources. Protocol 16: Logic Only.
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
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  // [SSOT]: Build initial filters from URL params or LocalStorage (Arterial Persistence)
  const [filters, setFilters] = useState<SovereignSearchFilters>(() => {
    if (typeof window === 'undefined') return { originCountry: '', originCity: '', destCountry: '', destCity: '', seats: 1, vehicleCategory: 'any' };
    
    const saved = localStorage.getItem('safar_agent_radar_memory');
    const parsed = saved ? JSON.parse(saved) : {};
    
    return {
      originCountry: searchParams.get('oc') || parsed.originCountry || '',
      originCity: searchParams.get('o') || parsed.originCity || '',
      destCountry: searchParams.get('dc') || parsed.destCountry || '',
      destCity: searchParams.get('d') || parsed.destCity || '',
      seats: parseInt(searchParams.get('s') || parsed.seats || '1'),
      vehicleCategory: (searchParams.get('v') as any) || parsed.vehicleCategory || 'any',
      travelDate: searchParams.get('dt') ? new Date(searchParams.get('dt')!) : (parsed.travelDate ? new Date(parsed.travelDate) : undefined)
    };
  });

  const [recentRoutes, setRecentRoutes] = useState<any[]>([]);

  // [PROTOCOL 55]: Sync logic to URL without full refresh for Context Integrity
  useEffect(() => {
    const params = new URLSearchParams(searchParams.toString());
    if (filters.originCity) params.set('o', filters.originCity);
    if (filters.destCity) params.set('d', filters.destCity);
    if (filters.travelDate) params.set('dt', filters.travelDate.toISOString().split('T')[0]);
    if (filters.originCountry) params.set('oc', filters.originCountry);
    if (filters.destCountry) params.set('dc', filters.destCountry);
    if (filters.seats > 1) params.set('s', filters.seats.toString());
    if (filters.vehicleCategory !== 'any') params.set('v', filters.vehicleCategory);
    
    localStorage.setItem('safar_agent_radar_memory', JSON.stringify(filters));
    
    const currentQuery = params.toString();
    if (currentQuery !== searchParams.toString()) {
        router.replace(`${pathname}?${currentQuery}`, { scroll: false });
    }
  }, [filters, searchParams, router, pathname]);

  const debouncedOrigin = useDebounce(filters.originCity, 500);
  const debouncedDest = useDebounce(filters.destCity, 500);

  const isRadarActive = useMemo(() => Boolean(debouncedOrigin && debouncedDest), [debouncedOrigin, debouncedDest]);

  const tripsQuery = useMemoFirebase(() => {
    if (!firestore || !isRadarActive) return null;
    return query(
      collection(firestore, 'trips'),
      where('origin', '==', debouncedOrigin),
      where('destination', '==', debouncedDest),
      where('status', '==', 'Planned'),
      orderBy('departureDate', 'asc'),
      limit(20)
    );
  }, [firestore, debouncedOrigin, debouncedDest, isRadarActive]);

  const carriersQuery = useMemoFirebase(() => {
    if (!firestore || !isRadarActive) return null;
    return query(
      collection(firestore, 'users'),
      where('role', '==', 'carrier'),
      where('jurisdiction.origin', '==', debouncedOrigin),
      where('jurisdiction.destination', '==', debouncedDest),
      limit(15)
    );
  }, [firestore, debouncedOrigin, debouncedDest, isRadarActive]);

  const { data: rawTrips, isLoading: loadingTrips } = useCollection<Trip>(tripsQuery);
  const { data: rawCarriers, isLoading: loadingCarriers } = useCollection<UserProfile>(carriersQuery);

  const updateFilters = useCallback((updates: Partial<SovereignSearchFilters>) => {
    setFilters(prev => ({ ...prev, ...updates }));
  }, []);

  const processedData = useMemo(() => {
    if (!isRadarActive) return { trips: [], carriers: [] };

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
