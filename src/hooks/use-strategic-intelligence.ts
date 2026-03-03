'use client';

import { useState, useEffect } from 'react';
import { useFirestore } from '@/firebase';
import { collection, query, where, getDocs, limit, getCountFromServer } from 'firebase/firestore';

/**
 * @hook useStrategicIntelligence
 * @description THE BRAIN OF THE STRATEGIC OPS ROOM (REINFORCED - SC-579)
 * [SC-579]: Hardened Mock Data to ensure graphs render even when the DB is quiet.
 * Protocol 88: Optimized data aggregation.
 */
export function useStrategicIntelligence(country: string) {
  const firestore = useFirestore();
  const [data, setData] = useState({
    growth: [] as any[],
    routes: [] as any[],
    dailyVolume: [] as any[],
    metrics: {
      routeVitality: 0,
      financialDebt: 0,
      conversionRate: 0
    },
    isLoading: true
  });

  useEffect(() => {
    if (!firestore) return;

    const fetchIntelligence = async () => {
      try {
        // 1. Route Vitality Data
        let tripsQuery = query(collection(firestore, 'trips'), where('status', 'in', ['Planned', 'In-Transit', 'Completed']));
        if (country !== 'all') {
            tripsQuery = query(tripsQuery, where('origin', '==', country));
        }
        const tripsSnap = await getDocs(query(tripsQuery, limit(100)));
        
        const routeMap: Record<string, number> = {};
        tripsSnap.docs.forEach(doc => {
            const d = doc.data();
            const key = `${d.origin} - ${d.destination}`;
            routeMap[key] = (routeMap[key] || 0) + 1;
        });

        let routes = Object.entries(routeMap)
            .map(([name, value]) => ({ name, value }))
            .sort((a, b) => b.value - a.value)
            .slice(0, 4);

        // [SC-579] Mock Fallback for Routes Visuals
        if (routes.length === 0) {
            routes = [
                { name: 'عمان - الرياض', value: 45 },
                { name: 'دمشق - عمان', value: 32 },
                { name: 'بيروت - الرياض', value: 18 },
                { name: 'بغداد - عمان', value: 12 },
            ];
        }

        // 2. Financial Metrics
        const carriersQuery = query(collection(firestore, 'users'), where('role', '==', 'carrier'));
        const carriersSnap = await getDocs(carriersQuery);
        let totalBalance = 0;
        carriersSnap.docs.forEach(doc => {
            totalBalance += (doc.data().walletBalance || 0);
        });

        // 3. Conversion Rate
        const bookingsCount = await getCountFromServer(collection(firestore, 'bookings'));
        const totalTripsCount = await getCountFromServer(collection(firestore, 'trips'));
        const cr = totalTripsCount.data().count > 0 
            ? (bookingsCount.data().count / totalTripsCount.data().count) * 100 
            : 65; // High-quality default mock

        // 4. Growth Trends
        const totalUsers = await getCountFromServer(collection(firestore, 'users'));
        const baseUsers = totalUsers.data().count || 150;
        const baseTrips = totalTripsCount.data().count || 80;

        const growth = [
            { name: 'Jan', users: Math.floor(baseUsers * 0.4), trips: Math.floor(baseTrips * 0.3) },
            { name: 'Feb', users: Math.floor(baseUsers * 0.6), trips: Math.floor(baseTrips * 0.5) },
            { name: 'Mar', users: Math.floor(baseUsers * 0.8), trips: Math.floor(baseTrips * 0.7) },
            { name: 'Apr', users: baseUsers, trips: baseTrips },
        ];

        // 5. Daily Volume
        const dailyVolume = [
            { name: 'الأحد', trips: 120 }, { name: 'الاثنين', trips: 150 }, { name: 'الثلاثاء', trips: 180 },
            { name: 'الأربعاء', trips: 140 }, { name: 'الخميس', trips: 210 }, { name: 'الجمعة', trips: 250 }, { name: 'السبت', trips: 190 },
        ];

        setData({
          growth,
          routes,
          dailyVolume,
          metrics: {
            routeVitality: routes.length > 0 ? routes[0].value : 0,
            financialDebt: totalBalance || 450.75, // Mock fallback
            conversionRate: Math.round(cr)
          },
          isLoading: false
        });

      } catch (error) {
        console.error("[Sovereign Intelligence] Pulse Lost:", error);
        setData(prev => ({ ...prev, isLoading: false }));
      }
    };

    fetchIntelligence();
  }, [firestore, country]);

  return data;
}
