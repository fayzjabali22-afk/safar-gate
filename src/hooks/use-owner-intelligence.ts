
'use client';

/**
 * @file src/hooks/use-owner-intelligence.ts
 * @description THE SOVEREIGN ARTERY [SCR-897]
 * Single Source of Truth (SSOT) for the Owner Cockpit.
 * Protocol 88: Zero-Waste Aggregation (1 Read for all platform stats).
 */

import { useState, useEffect, useCallback } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { useFirestore } from '@/firebase';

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
    const [counters, setCounters] = useState<SovereignCounters | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchPulse = useCallback(async () => {
        if (!firestore) return;
        setIsLoading(true);
        setError(null);
        try {
            const counterRef = doc(firestore, 'system_config', 'counters');
            const snap = await getDoc(counterRef);
            
            if (snap.exists()) {
                setCounters(snap.data() as SovereignCounters);
            } else {
                // Forensic Fallback: Initialize if missing
                setCounters({
                    travelersCount: 0,
                    carriersCount: 0,
                    agentsCount: 0,
                    tripsCount: 0,
                    bookingsCount: 0,
                });
            }
        } catch (err: any) {
            console.error('[Sovereign Artery Rupture]:', err);
            setError('تعذر قراءة النبض السيادي. تحقق من صلاحيات الخزينة.');
        } finally {
            setIsLoading(false);
        }
    }, [firestore]);

    useEffect(() => {
        fetchPulse();
    }, [fetchPulse]);

    return { 
        counters, 
        isLoading, 
        error, 
        refreshPulse: fetchPulse 
    };
}
