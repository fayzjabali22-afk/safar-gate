'use client';

import { useState, useEffect } from 'react';
import { useFirestore, useUser } from '@/firebase';
import { collection, query, where, getCountFromServer } from 'firebase/firestore';

/**
 * @hook usePulseReactor
 * @description ATOMIC REACTOR 2: Weekly Flow Aggregator (SC-628-SILENCE)
 * [SC-628]: Enforced Network Silence until Auth is stable.
 */
export function usePulseReactor(country: string) {
  const firestore = useFirestore();
  const { isUserLoading } = useUser();
  const [dailyVolume, setDailyVolume] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!firestore || isUserLoading) return;

    const fetchPulse = async () => {
      setLoading(true);
      try {
        const anchor = new Date();
        anchor.setHours(0, 0, 0, 0);

        const days = Array.from({ length: 7 }, (_, i) => {
            const start = new Date(anchor);
            start.setDate(anchor.getDate() + i);
            const end = new Date(start);
            end.setHours(23, 59, 59, 999);
            return { 
                name: start.toLocaleDateString('ar-EG', { weekday: 'long' }), 
                start: start, 
                end: end 
            };
        });

        const promises = days.map(async (d) => {
            let dailyQ = query(
                collection(firestore, 'trips'),
                where('status', 'in', ['Planned', 'In-Transit']),
                where('departureDate', '>=', d.start.toISOString()),
                where('departureDate', '<=', d.end.toISOString())
            );

            if (country !== 'all') {
                dailyQ = query(dailyQ, where('origin', '==', country));
            }

            const snap = await getCountFromServer(dailyQ);
            return { name: d.name, trips: snap.data().count };
        });

        const results = await Promise.all(promises);
        setDailyVolume(results);
      } catch (error) {
        console.error("[Pulse Reactor] Waveform Failure:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchPulse();
  }, [firestore, country, isUserLoading]);

  return { dailyVolume, loading };
}
