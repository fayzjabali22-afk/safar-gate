'use client';

import { useState, useEffect } from 'react';
import { useFirestore } from '@/firebase';
import { collection, query, where, getCountFromServer } from 'firebase/firestore';

/**
 * @hook usePulseReactor
 * @description ATOMIC REACTOR 2: Weekly Flow Aggregator
 * Protocol 16: Zero Dependencies.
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
        const days = Array.from({ length: 7 }, (_, i) => {
            const d = new Date();
            d.setDate(d.getDate() + i);
            d.setHours(0, 0, 0, 0);
            const end = new Date(d);
            end.setHours(23, 59, 59, 999);
            return { 
                name: d.toLocaleDateString('ar-EG', { weekday: 'long' }), 
                start: d, 
                end 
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
