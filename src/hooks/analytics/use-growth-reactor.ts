'use client';

import { useState, useEffect } from 'react';
import { useFirestore, useUser } from '@/firebase';
import { collection, query, where, getCountFromServer, Timestamp } from 'firebase/firestore';

/**
 * @hook useGrowthReactor
 * @description ATOMIC REACTOR 1: Growth Engine (SC-628-SILENCE)
 * [SC-628]: Enforced Network Silence until Auth is stable.
 */
export function useGrowthReactor(country: string) {
  const firestore = useFirestore();
  const { isUserLoading } = useUser();
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!firestore || isUserLoading) return;

    const fetchGrowth = async () => {
      setLoading(true);
      try {
        const anchorDate = new Date(); 
        
        const months = Array.from({ length: 6 }, (_, i) => {
            const d = new Date(anchorDate);
            d.setMonth(anchorDate.getMonth() - (5 - i));
            const start = new Date(d.getFullYear(), d.getMonth(), 1, 0, 0, 0, 0);
            const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
            return {
                name: start.toLocaleString('ar-EG', { month: 'short' }),
                start: start,
                end: end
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
  }, [firestore, country, isUserLoading]);

  return { growth: data, loading };
}
