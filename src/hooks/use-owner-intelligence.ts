'use client';

/**
 * @hook useOwnerIntelligence
 * @description THE REINFORCED SOVEREIGN ARTERY [SCR-902 - DIAMOND STERILIZED]
 * Protocol 16: Eradicating Double Echo Syndrome via internal Artery Cache.
 * Protocol 43: Structural Independence. SSOT for Owner Cockpit operations.
 * Protocol 88: Resource Protected (1 Read per Pulse, 1 Read per Snipe).
 */

import { useMemoFirebase, useDoc, useFirestore } from '@/firebase';
import { doc, collection, query, where, getDocs, limit } from 'firebase/firestore';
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
    id: number;
    time: string;
    sender: string;
    message: string;
}

// [PROTOCOL 16]: Internal Artery Cache to prevent "Double Echo" fetches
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

    /**
     * @function snipeTarget
     * @description Atomic Snipe Logic with Artery Cache Integration (P16/P88)
     */
    const snipeTarget = useCallback(async (qStr: string) => {
        if (!qStr || !firestore) return null;

        // 1. Check Artery Cache first (Zero Network Cost)
        if (snipeCache.has(qStr)) {
            const cachedData = snipeCache.get(qStr);
            setSearchResult(cachedData);
            return { success: true, data: cachedData };
        }

        setIsSearching(true);
        setSearchResult(null);

        try {
            // Intelligent Artery Routing (Prefix Analysis)
            let collectionName = '';
            if (qStr.startsWith('T-') || qStr.startsWith('C-') || qStr.startsWith('A-')) collectionName = 'users';
            else if (qStr.startsWith('TRP-')) collectionName = 'trips';
            else if (qStr.startsWith('BKG-')) collectionName = 'bookings';

            if (!collectionName) throw new Error("INVALID_PREFIX");

            const q = query(collection(firestore, collectionName), where('atomicId', '==', qStr), limit(1));
            const snap = await getDocs(q);

            if (snap.empty) {
                return { success: false, error: 'NOT_FOUND' };
            } else {
                const data = { id: snap.docs[0].id, type: collectionName, ...snap.docs[0].data() };
                
                // [P16]: Weld to Cache to prevent future redundant reads
                snipeCache.set(qStr, data);
                
                setSearchResult(data);
                return { success: true, data };
            }
        } catch (err: any) {
            return { success: false, error: err.message };
        } finally {
            setIsSearching(false);
        }
    }, [firestore]);

    /**
     * @function forensicTimeline
     * @description Pure Logical Reactor: Parses forensic blobs into readable streams (P16)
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
                    id: index,
                    time: timeMatch ? timeMatch[1] : 'N/A',
                    sender: senderMatch ? senderMatch[1] : 'System',
                    message: content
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
        clearSnipe
    };
}
