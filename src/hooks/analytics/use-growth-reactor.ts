'use client';

import { useState, useEffect } from 'react';
import { useFirestore } from '@/firebase';
import { collection, query, where, getCountFromServer, Timestamp } from 'firebase/firestore';

/**
 * @hook useGrowthReactor
 * @description ATOMIC REACTOR 1: Growth Engine (FIXED SC-616)
 * [SC-616]: Temporal Anchor Fixed. Prevents data drift near midnight.
 * Protocol 88: Efficient Counting.
 * Protocol 16: Native JS Dates (No external libs).
 */
export function useGrowthReactor(country: string) {
  const firestore = useFirestore();
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!firestore) return;

    const fetchGrowth = async () => {
      setLoading(true);
      try {
        // [SC-616] THE TIME ANCHOR: Calculate once, freeze for all queries.
        const anchorDate = new Date(); 
        
        const months = Array.from({ length: 6 }, (_, i) => {
            // Clone anchor to avoid mutation side-effects
            const d = new Date(anchorDate);
            d.setMonth(anchorDate.getMonth() - (5 - i));
            
            // Precise Monthly Boundaries (Native JS)
            const start = new Date(d.getFullYear(), d.getMonth(), 1, 0, 0, 0, 0);
            const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
            
            return {
                name: start.toLocaleString('ar-EG', { month: 'short' }),
                start: start,
                end: end
            };
        });

        const promises = months.map(async (m) => {
            // Users Query (Isolated Audience)
            let usersQ = query(
                collection(firestore, 'users'),
                where('role', 'in', ['carrier', 'traveler']),
                where('createdAt', '>=', Timestamp.fromDate(m.start)),
                where('createdAt', '<=', Timestamp.fromDate(m.end))
            );

            // Trips Query
            let tripsQ = query(
                collection(firestore, 'trips'),
                where('createdAt', '>=', Timestamp.fromDate(m.start)),
                where('createdAt', '<=', Timestamp.fromDate(m.end))
            );
            
            // Geo-Injection
            if (country !== 'all') {
                usersQ = query(usersQ, where('operatingCountry', '==', country));
                tripsQ = query(tripsQ, where('origin', '==', country));
            }

            // Atomic Execution
            const [u, t] = await Promise.all([
                getCountFromServer(usersQ),
                getCountFromServer(tripsQ)
            ]);

            return { name: m.name, users: u.data().count, trips: t.data().count };
        });

        const results = await Promise.all(promises);
        setData(results);

      } catch (e) { 
        console.error("[Growth Reactor] Meltdown:", e); 
      } finally { 
        setLoading(false); 
      }
    };

    fetchGrowth();
  }, [firestore, country]);

  return { growth: data, loading };
}
