'use client';

import { useState, useEffect } from 'react';
import { useFirestore } from '@/firebase';
import { collection, query, where, getCountFromServer } from 'firebase/firestore';

/**
 * @hook useCountersReactor
 * @description المفاعل الذري الرابع: مجمع المؤشرات الكلية (SC-615)
 * البروتوكول 88: يستخدم استعلامات العد فقط لحماية موارد المنصة.
 * يجمع: إجمالي الجمهور، الرحلات النشطة، تدفق الوساطة، ونبض اليوم.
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
        const startOfDay = new Date(now.setHours(0,0,0,0)).toISOString();
        const endOfDay = new Date(now.setHours(23,59,59,999)).toISOString();

        // 1. استعلامات القاعدة (Base Queries)
        let usersQ = query(collection(firestore, 'users'), where('role', 'in', ['carrier', 'traveler']));
        let tripsQ = query(collection(firestore, 'trips'), where('status', 'in', ['Planned', 'In-Transit']));
        let flowQ = query(collection(firestore, 'bookings'), where('status', 'in', ['Confirmed', 'Pending-Payment']));
        let todayQ = query(collection(firestore, 'trips'), where('status', '==', 'Planned'), where('departureDate', '>=', startOfDay), where('departureDate', '<=', endOfDay));

        // 2. الحقن الجغرافي الصارم (Geo-Injection)
        if (country !== 'all') {
          usersQ = query(usersQ, where('operatingCountry', '==', country));
          todayQ = query(todayQ, where('origin', '==', country));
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
        console.error("[Counters Reactor] Pulse Rupture:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchCounts();
  }, [firestore, country]);

  return { counts, loading };
}
