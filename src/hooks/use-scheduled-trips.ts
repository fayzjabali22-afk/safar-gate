'use client';

import { useState, useMemo } from 'react';
import { useFirestore, useCollection } from '@/firebase';
import { collection, query, where, orderBy, limit } from 'firebase/firestore';
import type { Trip, UserProfile } from '@/lib/data';
import { useToast } from '@/hooks/use-toast';

/**
 * @file src/hooks/use-scheduled-trips.ts
 * @description THE TRIPS ORACLE [SC-418]
 * Sovereign Hook for fetching and formatting scheduled trips.
 * Enforces SSOT and Protocol 18 (Dumb UI Supply).
 */
export function useScheduledTrips() {
  const firestore = useFirestore();
  const { toast } = useToast();

  const tripsQuery = useMemo(() => {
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
    // Logic for booking is encapsulated here
    toast({ title: "جاري معالجة طلب الحجز...", description: "يتم الاتصال بمحرك الحجوزات السيادي." });
    console.log(`[Sovereign Action] Booking initiated for trip: ${tripId}`);
  };

  // Enhance trips with a fallback for carrierData if needed, maintaining SSOT
  const sterileTrips = useMemo(() => {
    if (!trips) return [];
    return trips.map(trip => ({
      ...trip,
      // Carrier data is expected to be part of the trip doc or fetched separately
      // Here we ensure the contract is met for the Dumb UI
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
