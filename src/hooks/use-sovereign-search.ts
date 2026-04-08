/**
 * @hook useSovereignSearch
 * @description THE REINFORCED PERSISTENT SEARCH ENGINE (STERILIZED - V23.0 - DIAMOND)
 * [PROTOCOL 16]: Diamond Sterilization. Unified logic for Agents and Public search.
 * [PROTOCOL 55]: Context Integrity via URL Persistence.
 * [PROTOCOL 88]: Debounced queries to protect cloud resources.
 */
'use client';

import { useMemoFirebase, useCollection, useFirestore } from '@/firebase';
import { collection, query, where, orderBy, limit } from 'firebase/firestore';
import type { Trip, UserProfile } from '@/lib/data';
import { useMemo, useState, useCallback, useEffect } from 'react';
import { useDebounce } from './use-debounce';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';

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

  // [SSOT]: Core Filter Artery - Linked to URL state
  const [filters, setFilters] = useState<SovereignSearchFilters>(() => {
    if (typeof window === 'undefined') return { originCountry: '', originCity: '', destCountry: '', destCity: '', seats: 1, vehicleCategory: 'any' };
    
    return {
      originCountry: searchParams.get('oc') || '',
      originCity: searchParams.get('o') || '',
      destCountry: searchParams.get('dc') || '',
      destCity: searchParams.get('d') || '',
      seats: parseInt(searchParams.get('s') || '1'),
      vehicleCategory: (searchParams.get('v') as any) || 'any',
      travelDate: searchParams.get('dt') ? new Date(searchParams.get('dt')!) : undefined
    };
  });

  // [PROTOCOL 55]: Arterial Sync - Zero state loss on refresh
  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.originCity) params.set('o', filters.originCity);
    if (filters.destCity) params.set('d', filters.destCity);
    if (filters.originCountry) params.set('oc', filters.originCountry);
    if (filters.destCountry) params.set('dc', filters.destCountry);
    if (filters.travelDate) params.set('dt', filters.travelDate.toISOString().split('T')[0]);
    if (filters.seats > 1) params.set('s', filters.seats.toString());
    if (filters.vehicleCategory !== 'any') params.set('v', filters.vehicleCategory);
    
    const currentQuery = params.toString();
    if (currentQuery !== searchParams.toString()) {
        router.replace(`${pathname}?${currentQuery}`, { scroll: false });
    }
  }, [filters, searchParams, router, pathname]);

  const debouncedOrigin = useDebounce(filters.originCity, 500);
  const debouncedDest = useDebounce(filters.destCity, 500);

  const isRadarActive = useMemo(() => Boolean(debouncedOrigin && debouncedDest), [debouncedOrigin, debouncedDest]);

  // [PROTOCOL 88]: Sovereign Queries - Limited and Targetted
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

  const clearFilters = useCallback(() => {
    setFilters({ originCountry: '', originCity: '', destCountry: '', destCity: '', seats: 1, vehicleCategory: 'any' });
  }, []);

  // [PROTOCOL 16]: Pure Data Processing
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
    updateFilters,
    clearFilters,
    matchedTrips: processedData.trips,
    matchedCarriers: processedData.carriers,
    isLoading: loadingTrips || loadingCarriers,
    radarStatus: !isRadarActive ? 'idle' : (loadingTrips || loadingCarriers) ? 'loading' : 'success'
  };
}
