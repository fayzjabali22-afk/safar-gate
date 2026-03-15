
'use client';

import { useMemo } from 'react';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where, orderBy, limit } from 'firebase/firestore';
import type { Trip } from '@/lib/data';

/**
 * @hook useAgentArchive
 * @description THE STERILIZED AGENT ARTERY (V6.0 - SCR-890)
 * [PROTOCOL 88]: Unified SSOT with heavy useMemo for performance.
 * [PROTOCOL 16]: Sterilized derivation of field metrics.
 */
export function useAgentArchive() {
  const { user } = useUser();
  const firestore = useFirestore();

  // [PROTOCOL 88]: Sovereign Artery Query - Memoized Pulse
  const tripsQuery = useMemoFirebase(() => {
    if (!firestore || !user?.uid) return null;
    return query(
      collection(firestore, 'trips'),
      where('agentId', '==', user.uid),
      orderBy('createdAt', 'desc'),
      limit(100) 
    );
  }, [firestore, user?.uid]);

  const { data: allTrips, isLoading } = useCollection<Trip>(tripsQuery);

  // [PROTOCOL 16]: Memoized High-Performance Metrics Reactor
  const result = useMemo(() => {
    if (!allTrips) {
      return { 
        recent: [], 
        archive: [], 
        counts: { success: 0, failed: 0 } 
      };
    }

    // 1. Data Stratification
    const recent = allTrips.slice(0, 5);
    const archive = [...allTrips];
    
    // 2. [SSOT]: Single-Pass Aggregation
    let successCount = 0;
    let failedCount = 0;

    for (const t of allTrips) {
        if (t.status === 'Confirmed' || t.status === 'Completed') successCount++;
        else if (t.status === 'Cancelled') failedCount++;
    }

    return { 
      recent, 
      archive, 
      counts: { success: successCount, failed: failedCount } 
    };
  }, [allTrips]);

  return { ...result, isLoading };
}
