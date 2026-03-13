'use client';

import { useMemo } from 'react';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where, orderBy, limit } from 'firebase/firestore';
import type { Trip } from '@/lib/data';

/**
 * @hook useAgentArchive
 * @description THE REINFORCED UNIFIED ARTERY (STERILIZED - V4.0 - SCR-868-FINAL)
 * [PROTOCOL 88]: Unified SSOT for Recent Ops, Archive, and Achievement Metrics.
 * [SSOT]: Derives all counts from a single Firebase pulse to prevent Ghost Twins.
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
      limit(100) // Expanded buffer for accurate target calculation
    );
  }, [firestore, user?.uid]);

  const { data: allTrips, isLoading } = useCollection<Trip>(tripsQuery);

  // [PROTOCOL 16]: Sterilized Data Stratification & Achievement Reactor
  const result = useMemo(() => {
    if (!allTrips) {
      return { 
        recent: [], 
        archive: [], 
        counts: { success: 0, failed: 0 } 
      };
    }

    // Recent: First 5 for quick-action displays
    const recent = allTrips.slice(0, 5);
    
    // Archive: Full list for the history archive
    const archive = [...allTrips];
    
    // Achievement Metrics (Success Count for Target Tracking)
    // [SSOT]: Live derivation from actual historical data to ensure 100% sync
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
