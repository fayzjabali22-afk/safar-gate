'use client';

import { useState, useEffect } from 'react';
import { useFirestore } from '@/firebase';
import { collection, query, where, getCountFromServer } from 'firebase/firestore';

/**
 * @hook usePulseReactor
 * @description ATOMIC REACTOR 2: Weekly Flow Aggregator (DIAMOND STERILIZED - SC-618)
 * [SC-618]: Fixed Sovereign Time Anchor. Heat-Map data ready.
 * Protocol 88: Efficient Counting.
 */
export function usePulseReactor(country: string) {
  const firestore = useFirestore();
  const [dailyVolume, setDailyVolume] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!firestore) return;

    const fetchPulse = async () => {
      setLoading(true);
      try {
        // [SC-618] THE SOVEREIGN TIME ANCHOR: Midnight of today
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
  }, [firestore, country]);

  return { dailyVolume, loading };
}
