'use client';

import { useState, useEffect } from 'react';
import { useFirestore } from '@/firebase';
import { collection, query, where, getCountFromServer } from 'firebase/firestore';

/**
 * @hook useCountersReactor
 * @description THE REINFORCED COUNTER ENGINE (SC-622-LINKAGE)
 * [SC-622]: Refined Brokerage Flow logic. Now counts confirmed interactions across trip lifecycle.
 * Protocol 88: Counting-only queries for resource safety.
 */
export function useCountersReactor(country: string) {
  const firestore = useFirestore();
  const [counts, setCounts] = useState({
    totalUsers: 0,
    activeTrips: 0,
    dailyBrokerageFlow: 0,
    todayTrips: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!firestore) return;

    const fetchCounts = async () => {
      setLoading(true);
      try {
        const now = new Date();
        const startOfDay = new Date(new Date().setHours(0,0,0,0)).toISOString();
        const endOfDay = new Date(new Date().setHours(23,59,59,999)).toISOString();

        // 1. Base Counter Queries
        let usersQ = query(collection(firestore, 'users'), where('role', 'in', ['carrier', 'traveler']));
        let tripsQ = query(collection(firestore, 'trips'), where('status', 'in', ['Planned', 'In-Transit']));
        
        // [SC-622] Refined Brokerage Flow: Counts Confirmed & Pending-Payment bookings
        let flowQ = query(collection(firestore, 'bookings'), where('status', 'in', ['Confirmed', 'Pending-Payment']));
        
        let todayQ = query(
            collection(firestore, 'trips'), 
            where('status', '==', 'Planned'), 
            where('departureDate', '>=', startOfDay), 
            where('departureDate', '<=', endOfDay)
        );

        // 2. Cross-Link: Geo-Injection
        if (country !== 'all') {
          usersQ = query(usersQ, where('operatingCountry', '==', country));
          todayQ = query(todayQ, where('origin', '==', country));
          // If a trip origin is from the country, count it in active field
          tripsQ = query(tripsQ, where('origin', '==', country));
        }

        const [uSnap, tSnap, fSnap, tdSnap] = await Promise.all([
          getCountFromServer(usersQ),
          getCountFromServer(tripsQ),
          getCountFromServer(flowQ),
          getCountFromServer(todayQ)
        ]);

        setCounts({
          totalUsers: uSnap.data().count,
          activeTrips: tSnap.data().count,
          dailyBrokerageFlow: fSnap.data().count,
          todayTrips: tdSnap.data().count
        });
      } catch (error) {
        console.error("[Counters Reactor] Atomic Pulse Loss:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchCounts();
  }, [firestore, country]);

  return { counts, loading };
}
