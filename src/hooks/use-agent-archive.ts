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
 */
export function useAgentArchive() {
  const { user } = useUser();
  const firestore = useFirestore();

  // [PROTOCOL 88]: Sovereign Artery Query
  const tripsQuery = useMemoFirebase(() => {
    if (!firestore || !user?.uid) return null;
    return query(
      collection(firestore, 'trips'),
      where('agentId', '==', user.uid),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
  }, [firestore, user?.uid]);

  const { data: allTrips, isLoading } = useCollection<Trip>(tripsQuery);

  // [PROTOCOL 16]: Sterilized Data Stratification
  const result = useMemo(() => {
    if (!allTrips) {
      return { 
        recent: [], 
        archive: [], 
        counts: { success: 0, failed: 0 } 
      };
    }

    // Single-pass processing for maximum performance (Protocol 88)
    const recent = allTrips.slice(0, 5);
    const archive = allTrips;
    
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
