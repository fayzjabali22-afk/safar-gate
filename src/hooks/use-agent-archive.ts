'use client';

import { useMemo } from 'react';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where, orderBy, limit } from 'firebase/firestore';
import type { Trip } from '@/lib/data';

/**
 * @hook useAgentArchive
 * @description THE REINFORCED UNIFIED ARTERY (STERILIZED - V2.0 - SCR-865-ST)
 * [PROTOCOL 88]: Prevents redundant processing via strict useMemo wrapping.
 * [PROTOCOL 16]: Diamond Sterilized logic for dual-purpose data flow.
 * Unified SSOT for both Recent Ops and the full Archive.
 */
export function useAgentArchive() {
  const { user } = useUser();
  const firestore = useFirestore();

  // [PROTOCOL 88]: Sovereign Artery Query - One Pulse for All
  const tripsQuery = useMemoFirebase(() => {
    if (!firestore || !user?.uid) return null;
    return query(
      collection(firestore, 'trips'),
      where('agentId', '==', user.uid),
      orderBy('createdAt', 'desc'),
      limit(50) // High enough for history, low enough for resource protection
    );
  }, [firestore, user?.uid]);

  const { data: allTrips, isLoading } = useCollection<Trip>(tripsQuery);

  // [PROTOCOL 16]: Sterilized Data Stratification
  // Derived data is memoized to prevent the "Double Echo" or cascading re-renders
  const result = useMemo(() => {
    if (!allTrips) {
      return { 
        recent: [], 
        archive: [], 
        counts: { success: 0, failed: 0 } 
      };
    }

    // Recent: First 5 for the quick-action dashboard
    const recent = allTrips.slice(0, 5);
    
    // Archive: Full list sorted by status/time
    const archive = [...allTrips];
    
    // Performance aggregation for the progress counter (Article 3/1 Compliance)
    const successCount = allTrips.filter(t => 
      t.status === 'Confirmed' || t.status === 'Completed'
    ).length;
    
    const failedCount = allTrips.filter(t => 
      t.status === 'Cancelled'
    ).length;

    return { 
      recent, 
      archive, 
      counts: { success: successCount, failed: failedCount } 
    };
  }, [allTrips]);

  return { ...result, isLoading };
}
