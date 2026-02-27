'use client';

import { useMemo } from 'react';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where, orderBy, limit } from 'firebase/firestore';
import type { Trip } from '@/lib/data';
import { useToast } from '@/hooks/use-toast';

/**
 * @file src/hooks/use-scheduled-trips.ts
 * @description THE TRIPS ORACLE [SC-418 / STABILIZED SC-453]
 * Sovereign Hook for fetching scheduled trips.
 * Protocol 88: Enforcing referential stability for Firestore queries.
 */
export function useScheduledTrips() {
  const firestore = useFirestore();
  const { toast } = useToast();

  // [SC-453] Stabilization Pulse: Prevents infinite re-read loops
  const tripsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(
      collection(firestore, 'trips'),
      where('status', '==', 'Planned'),
      orderBy('departureDate', 'asc'),
      limit(20)
    );
  }, [firestore]);

  const { data: trips, isLoading, error } = useCollection<Trip>(tripsQuery);

  const bookTrip = async (tripId: string) => {
    toast({ title: "جاري معالجة طلب الحجز...", description: "يتم الاتصال بمحرك الحجوزات السيادي." });
    console.log(`[Sovereign Action] Booking initiated for trip: ${tripId}`);
  };

  const sterileTrips = useMemo(() => {
    if (!trips) return [];
    return trips.map(trip => ({
      ...trip,
      carrierData: (trip as any).carrierData || null 
    }));
  }, [trips]);

  return {
    trips: sterileTrips,
    isLoading,
    error,
    bookTrip
  };
}
