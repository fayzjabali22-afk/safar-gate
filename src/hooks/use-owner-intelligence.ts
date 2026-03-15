'use client';

/**
 * @file src/hooks/use-owner-intelligence.ts
 * @description THE REINFORCED SOVEREIGN ARTERY [SCR-897-STERILIZED]
 * Single Source of Truth (SSOT) for the Owner Cockpit.
 * Protocol 88: Zero-Waste Real-time Sync using system provided hooks.
 * Protocol 16: Diamond Sterilized. Zero local state redundancy.
 */

import { useMemoFirebase, useDoc, useFirestore } from '@/firebase';
import { doc } from 'firebase/firestore';

export interface SovereignCounters {
    travelersCount: number;
    carriersCount: number;
    agentsCount: number;
    tripsCount: number;
    bookingsCount: number;
    lastUpdated?: any;
}

export function useOwnerIntelligence() {
    const firestore = useFirestore();

    // [PROTOCOL 88]: Stabilize reference to the aggregated pulse document
    const counterRef = useMemoFirebase(() => {
        if (!firestore) return null;
        return doc(firestore, 'system_config', 'counters');
    }, [firestore]);

    // [SSOT]: Use system real-time hook for reactive HUD updates with zero manual useEffect overhead
    const { data: counters, isLoading, error } = useDoc<SovereignCounters>(counterRef);

    return { 
        counters, 
        isLoading, 
        error: error ? 'تعذر قراءة النبض السيادي. تحقق من صلاحيات الخزينة.' : null,
        refreshPulse: () => { 
            // The hook is already reactive via onSnapshot inside useDoc.
            // No manual refresh needed, but we keep the interface for HUD consistency.
        }
    };
}
