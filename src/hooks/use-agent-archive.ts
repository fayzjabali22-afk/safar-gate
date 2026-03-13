'use client';

import { useMemo } from 'react';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where, orderBy, limit } from 'firebase/firestore';
import type { Trip } from '@/lib/data';

/**
 * @hook useAgentArchive
 * @description THE UNIFIED TRIPS ARTERY (SSOT - SCR-865)
 * [PROTOCOL 88]: Single Artery Query to provide both Recent and Historical views.
 * Prevents redundant snapshots and network chatter.
 */
export function useAgentArchive() {
  const { user } = useUser();
  const firestore = useFirestore();

  // [PROTOCOL 88]: Sovereign Artery - One query, dual purpose
  const tripsQuery = useMemoFirebase(() => {
    if (!firestore || !user?.uid) return null;
    return query(
      collection(firestore, 'trips'),
      where('agentId', '==', user.uid),
      orderBy('createdAt', 'desc'),
      limit(50) // [SCR-865] Balanced limit for mobile PWA
    );
  }, [firestore, user?.uid]);

  const { data: allTrips, isLoading } = useCollection<Trip>(tripsQuery);

  // [PROTOCOL 16]: Memoized Data Stratification
  const result = useMemo(() => {
    if (!allTrips) return { recent: [], archive: [], counts: { success: 0, failed: 0 } };

    const recent = allTrips.slice(0, 5);
    const archive = allTrips;
    
    const successCount = allTrips.filter(t => t.status === 'Confirmed' || t.status === 'Completed').length;
    const failedCount = allTrips.filter(t => t.status === 'Cancelled').length;

    return { 
      recent, 
      archive, 
      counts: { success: successCount, failed: failedCount } 
    };
  }, [allTrips]);

  return { ...result, isLoading };
}
