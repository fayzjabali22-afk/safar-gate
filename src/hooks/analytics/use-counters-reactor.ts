'use client';

import { useState, useEffect } from 'react';
import { useFirestore, useUser } from '@/firebase';
import { collection, query, where, getCountFromServer } from 'firebase/firestore';

/**
 * @hook useCountersReactor
 * @description THE REINFORCED COUNTER ENGINE (DIAMOND LINKED - SC-719)
 * [SC-719]: Injected Debt Counter for cross-link intelligence.
 */
export function useCountersReactor(country: string) {
  const firestore = useFirestore();
  const { isUserLoading } = useUser();
  const [counts, setCounts] = useState({
    totalUsers: 0,
    activeTrips: 0,
    dailyBrokerageFlow: 0,
    todayTrips: 0,
    unpaidCarriers: 0 // [SC-719] New Sovereign Sensor
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!firestore || isUserLoading) return;

    const fetchCounts = async () => {
      setLoading(true);
      try {
        const startOfDay = new Date(new Date().setHours(0,0,0,0)).toISOString();

        // 1. Base Counter Queries
        let usersQ = query(collection(firestore, 'users'), where('role', 'in', ['carrier', 'traveler']));
        let tripsQ = query(collection(firestore, 'trips'), where('status', 'in', ['Planned', 'In-Transit']));
        let flowQ = query(collection(firestore, 'bookings'), where('status', 'in', ['Confirmed', 'Pending-Payment']));
        let todayQ = query(
            collection(firestore, 'trips'), 
            where('status', '==', 'Planned'), 
            where('departureDate', '>=', startOfDay)
        );
        
        // [SC-719] Debt Pulse: Targeting Expired Carriers
        let unpaidQ = query(
            collection(firestore, 'users'), 
            where('role', '==', 'carrier'),
            where('subscriptionStatus', '==', 'expired')
        );

        // 2. Cross-Link: Geo-Injection
        if (country !== 'all') {
          usersQ = query(usersQ, where('operatingCountry', '==', country));
          todayQ = query(todayQ, where('origin', '==', country));
          tripsQ = query(tripsQ, where('origin', '==', country));
          unpaidQ = query(unpaidQ, where('operatingCountry', '==', country));
        }

        const [uSnap, tSnap, fSnap, tdSnap, unSnap] = await Promise.all([
          getCountFromServer(usersQ),
          getCountFromServer(tripsQ),
          getCountFromServer(flowQ),
          getCountFromServer(todayQ),
          getCountFromServer(unpaidQ)
        ]);

        setCounts({
          totalUsers: uSnap.data().count,
          activeTrips: tSnap.data().count,
          dailyBrokerageFlow: fSnap.data().count,
          todayTrips: tdSnap.data().count,
          unpaidCarriers: unSnap.data().count
        });
      } catch (error) {
        console.error("[Counters Reactor] Atomic Pulse Loss:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchCounts();
  }, [firestore, country, isUserLoading]);

  return { counts, loading };
}
