'use client';

/**
 * @hook useOwnerIntelligence
 * @description THE REINFORCED SOVEREIGN ARTERY [SCR-925 - DIAMOND STERILIZED]
 * Protocol 16: Eradicating Double Echo Syndrome & Pulse Schism.
 * Protocol 43: Dynamic Artery Discovery. Unifies Counters & Real-time Logs.
 * Protocol 88: Resource Protected (Optimized Cache & Targeted Atomic Queries).
 */

import { useMemoFirebase, useDoc, useFirestore, useCollection } from '@/firebase';
import { doc, collection, query, where, getDocs, limit, orderBy } from 'firebase/firestore';
import { useState, useCallback, useMemo } from 'react';

export interface SovereignCounters {
    travelersCount: number;
    carriersCount: number;
    agentsCount: number;
    tripsCount: number;
    bookingsCount: number;
    lastUpdated?: any;
}

export interface ForensicLog {
    id: string | number;
    time: string;
    sender: string;
    message: string;
    type?: 'system' | 'transfer' | 'judicial';
}

// [PROTOCOL 16]: Artery Cache - Prevents redundant network hits during a session
const snipeCache = new Map<string, any>();

export function useOwnerIntelligence() {
    const firestore = useFirestore();
    const [isSearching, setIsSearching] = useState(false);
    const [searchResult, setSearchResult] = useState<any>(null);

    // [SSOT]: Single-Point Reactive pulse for global counters
    const counterRef = useMemoFirebase(() => {
        if (!firestore) return null;
        return doc(firestore, 'system_config', 'counters');
    }, [firestore]);

    const { data: counters, isLoading: isCountersLoading } = useDoc<SovereignCounters>(counterRef);

    // [SCR-925]: Live Judicial Feed - Watching Atomic Transfers in real-time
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
     * @description THE REINFORCED ATOMIC SNIPE [SCR-925]
     * Now supports Dynamic Discovery without hardcoded prefix reliance.
     */
    const snipeTarget = useCallback(async (qStr: string) => {
        if (!qStr || !firestore) return null;

        // 1. Artery Cache Check (Protocol 88)
        if (snipeCache.has(qStr)) {
            const cachedData = snipeCache.get(qStr);
            setSearchResult(cachedData);
            return { success: true, data: cachedData };
        }

        setIsSearching(true);
        setSearchResult(null);

        try {
            // [SCR-925]: Intelligent Artery Routing (Prefix Pattern Recognition)
            let collectionsToSearch = [];
            const upperQuery = qStr.toUpperCase();

            if (upperQuery.startsWith('T-') || upperQuery.startsWith('C-') || upperQuery.startsWith('A-')) {
                collectionsToSearch = ['users'];
            } else if (upperQuery.startsWith('TRP-')) {
                collectionsToSearch = ['trips'];
            } else if (upperQuery.startsWith('BKG-')) {
                collectionsToSearch = ['bookings'];
            } else {
                // Fallback: Global Sweep (Rare case for unknown prefixes)
                collectionsToSearch = ['users', 'trips', 'bookings'];
            }

            for (const colName of collectionsToSearch) {
                const q = query(collection(firestore, colName), where('atomicId', '==', upperQuery), limit(1));
                const snap = await getDocs(q);
                
                if (!snap.empty) {
                    const data = { id: snap.docs[0].id, type: colName, ...snap.docs[0].data() };
                    snipeCache.set(qStr, data); // Lock to cache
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
     * @description Pure Logical Reactor: Reconstructs fragmented logs into a forensic stream.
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
