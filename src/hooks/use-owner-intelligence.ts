'use client';

/**
 * @file src/hooks/use-owner-intelligence.ts
 * @description THE REINFORCED SOVEREIGN ARTERY [SCR-897-STERILIZED]
 * Single Source of Truth (SSOT) for the Owner Cockpit.
 * Protocol 88: Zero-Waste Reactive HUD (1 Read for all platform stats).
 * Protocol 16: Structural Hygiene - Pure logic, zero UI leaks.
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

    // [SSOT]: Reactive pulse sensor. Automatically updates HUD on data change.
    // Cost: 1 document read per session mount.
    const { data: counters, isLoading, error } = useDoc<SovereignCounters>(counterRef);

    return { 
        counters, 
        isLoading, 
        error: error ? 'تعذر قراءة النبض السيادي. تحقق من صلاحيات الخزينة.' : null
    };
}
