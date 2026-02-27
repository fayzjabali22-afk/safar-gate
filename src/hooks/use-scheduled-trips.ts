'use client';

import { useState, useCallback, useEffect } from 'react';
import { useFirestore } from '@/firebase';
import { collection, query, where, orderBy, limit, getDocs } from 'firebase/firestore';
import type { Trip } from '@/lib/data';
import { useToast } from '@/hooks/use-toast';

/**
 * @file src/hooks/use-scheduled-trips.ts
 * @description THE TRIPS ORACLE [STERILIZED SC-464]
 * Protocol 88: Resource Protection. 
 * Updated to use getDocs for search results to comply with Trinity Standards.
 */
export function useScheduledTrips() {
  const firestore = useFirestore();
  const { toast } = useToast();
  
  const [trips, setTrips] = useState<Trip[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchTrips = useCallback(async () => {
    if (!firestore) return;
    
    setIsLoading(true);
    setError(null);
    
    try {
      const q = query(
        collection(firestore, 'trips'),
        where('status', '==', 'Planned'),
        orderBy('departureDate', 'asc'),
        limit(20)
      );
      
      const snapshot = await getDocs(q);
      const fetchedTrips = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as Trip));
      
      setTrips(fetchedTrips);
    } catch (err: any) {
      console.error("[SC-464] Radar Scan Failure:", err);
      setError(err);
      toast({ variant: 'destructive', title: 'فشل مسح الرادار' });
    } finally {
      setIsLoading(false);
    }
  }, [firestore, toast]);

  useEffect(() => {
    fetchTrips();
  }, [fetchTrips]);

  return {
    trips,
    isLoading,
    error,
    refreshRadar: fetchTrips
  };
}
