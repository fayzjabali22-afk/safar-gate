
'use client';

import { useState, useEffect } from 'react';
import { useFirestore } from '@/firebase';
import { collection, query, where, getCountFromServer, Timestamp } from 'firebase/firestore';

/**
 * @hook useGrowthReactor
 * @description ATOMIC REACTOR 1: Monthly Growth Aggregator
 * Protocol 16: Native JS Implementation (No date-fns).
 * Protocol 88: Count Queries only for peak resource protection.
 * Scope: Excludes Staff, focuses on Market Audience (Carriers/Travelers).
 */
export function useGrowthReactor(country: string) {
  const firestore = useFirestore();
  const [growth, setGrowth] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!firestore) return;

    const fetchGrowth = async () => {
      setLoading(true);
      try {
        const now = new Date();
        // Generate last 6 months using native date logic
        const months = Array.from({ length: 6 }, (_, i) => {
            const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
            const start = new Date(d.getFullYear(), d.getMonth(), 1, 0, 0, 0, 0);
            const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
            return {
                name: start.toLocaleString('ar-EG', { month: 'short' }),
                start,
                end
            };
        });

        const promises = months.map(async (m) => {
            let usersQ = query(
                collection(firestore, 'users'),
                where('role', 'in', ['carrier', 'traveler']),
                where('createdAt', '>=', Timestamp.fromDate(m.start)),
                where('createdAt', '<=', Timestamp.fromDate(m.end))
            );

            let tripsQ = query(
                collection(firestore, 'trips'),
                where('createdAt', '>=', Timestamp.fromDate(m.start)),
                where('createdAt', '<=', Timestamp.fromDate(m.end))
            );

            if (country !== 'all') {
                usersQ = query(usersQ, where('operatingCountry', '==', country));
                tripsQ = query(tripsQ, where('origin', '==', country));
            }

            const [uSnap, tSnap] = await Promise.all([
                getCountFromServer(usersQ),
                getCountFromServer(tripsQ)
            ]);

            return { 
                name: m.name, 
                users: uSnap.data().count, 
                trips: tSnap.data().count 
            };
        });

        const results = await Promise.all(promises);
        setGrowth(results);
      } catch (error) {
        console.error("[Growth Reactor] Pulse Rupture:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchGrowth();
  }, [firestore, country]);

  return { growth, loading };
}
