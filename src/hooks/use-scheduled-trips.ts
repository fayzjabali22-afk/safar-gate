'use client';

import { useMemo } from 'react';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where, orderBy, limit } from 'firebase/firestore';
import type { Trip } from '@/lib/data';
import { useToast } from '@/hooks/use-toast';

/**
 * @file src/hooks/use-scheduled-trips.ts
 * @description THE TRIPS ORACLE [STABILIZED SC-454]
 * Protocol 88: Enforcing referential stability via useMemoFirebase.
 * Prevents infinite re-read loops and financial noise.
 */
export function useScheduledTrips() {
  const firestore = useFirestore();
  const { toast } = useToast();

  // [SC-454] Stabilization Pulse: Freezes the query object between renders.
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
    toast({ 
      title: "جاري معالجة طلب الحجز...", 
      description: "يتم الاتصال بمحرك الحجوزات السيادي." 
    });
    console.log(`[Sovereign Action] Booking initiated: ${tripId}`);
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
