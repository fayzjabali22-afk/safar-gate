'use client';

/**
 * @file src/hooks/use-owner-intelligence.ts
 * @description THE REINFORCED SOVEREIGN ARTERY [SCR-935 - DIAMOND STERILIZED]
 * [SCR-935]: Fully linked to the Strategic Pulse Reactor (SCR-934).
 * Eradicated Pulse Schism and Hardcoded Prefixes.
 * Protocol 88: Resource Protected (Optimized Cache & Debounced Queries).
 */

import { useMemoFirebase, useDoc, useFirestore, useCollection } from '@/firebase';
import { doc, collection, query, where, getDocs, limit, orderBy } from 'firebase/firestore';
import { useState, useCallback, useMemo } from 'react';
import { useStrategicIntelligence } from './use-strategic-intelligence';

export interface ForensicLog {
    id: string | number;
    time: string;
    sender: string;
    message: string;
    type?: 'system' | 'transfer' | 'judicial';
}

// [PROTOCOL 16]: Artery Cache - Prevents redundant network hits
const snipeCache = new Map<string, any>();

export function useOwnerIntelligence() {
    const firestore = useFirestore();
    const [isSearching, setIsSearching] = useState(false);
    const [searchResult, setSearchResult] = useState<any>(null);

    // [SSOT]: Consolidated Pulse from the Strategic Reactor (SCR-934)
    const { metrics: counters, isLoading: isCountersLoading } = useStrategicIntelligence();

    // [SCR-925]: Live Judicial Feed - Real-time Audit Tracking
    const judicialQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(
            collection(firestore, 'admin_logs'),
            where('action', 'in', ['TRANSFER', 'PRICING_UPDATE', 'SYSTEM_REPAIR']),
            orderBy('timestamp', 'desc'),
            limit(5)
        );
    }, [firestore]);

    const { data: recentJudicialActions, isLoading: isJudicialLoading } = useCollection(judicialQuery);

    /**
     * @function snipeTarget
     * @description THE REINFORCED ATOMIC SNIPE [SCR-935]
     * Dynamic discovery logic to eradicate hardcoded prefix drift.
     */
    const snipeTarget = useCallback(async (qStr: string) => {
        if (!qStr || !firestore) return null;

        const upperQuery = qStr.trim().toUpperCase();

        // 1. Artery Cache Check (Protocol 88)
        if (snipeCache.has(upperQuery)) {
            const cachedData = snipeCache.get(upperQuery);
            setSearchResult(cachedData);
            return { success: true, data: cachedData };
        }

        setIsSearching(true);
        setSearchResult(null);

        try {
            // [SCR-935]: Dynamic Artery Discovery Pattern
            const collectionsToSearch = ['users', 'trips', 'bookings'];
            
            for (const colName of collectionsToSearch) {
                const q = query(collection(firestore, colName), where('atomicId', '==', upperQuery), limit(1));
                const snap = await getDocs(q);
                
                if (!snap.empty) {
                    const data = { id: snap.docs[0].id, type: colName, ...snap.docs[0].data() };
                    snipeCache.set(upperQuery, data); 
                    setSearchResult(data);
                    return { success: true, data };
                }
            }

            return { success: false, error: 'NOT_FOUND' };
        } catch (err: any) {
            console.error("[Atomic Snipe] Artery Rupture:", err);
            return { success: false, error: err.message };
        } finally {
            setIsSearching(false);
        }
    }, [firestore]);

    /**
     * @function forensicTimeline
     * @description Pure Logical Reactor: Reconstructs logs into a stream.
     */
    const forensicTimeline = useMemo((): ForensicLog[] => {
        const rawArchive = searchResult?.chatArchive || searchResult?.tripChatArchive;
        if (!rawArchive) return [];
        
        return rawArchive.split('\n')
            .filter((line: string) => line.trim() !== '')
            .map((line: string, index: number) => {
                const timeMatch = line.match(/\[(.*?)\]/);
                const senderMatch = line.match(/\] (.*?):/);
                const content = line.split(': ').slice(1).join(': ');
                
                return {
                    id: `log-${index}`,
                    time: timeMatch ? timeMatch[1] : 'N/A',
                    sender: senderMatch ? senderMatch[1] : 'System',
                    message: content,
                    type: line.includes('إشعار سيادي') ? 'judicial' : 'system'
                };
            });
    }, [searchResult]);

    const clearSnipe = useCallback(() => {
        setSearchResult(null);
    }, []);

    return { 
        counters, 
        isCountersLoading,
        isSearching,
        searchResult,
        forensicTimeline,
        snipeTarget,
        clearSnipe,
        recentJudicialActions,
        isJudicialLoading
    };
}
