'use client';

import { useState, useEffect } from 'react';
import { useFirestore } from '@/firebase';
import { collection, query, where, getDocs, limit, getCountFromServer, Timestamp } from 'firebase/firestore';
import { startOfMonth, endOfMonth, subMonths, format, startOfDay, endOfDay, addDays } from 'date-fns';

/**
 * @hook useStrategicIntelligence
 * @description THE BRAIN OF THE STRATEGIC OPS ROOM (REINFORCED - SC-607)
 * [SC-607]: Eradicated 'dailyVolume' mock data. Implemented Real-Time 7-Day Aggregation Pulse.
 * [SC-604]: Implemented Real Cloud Aggregation for Growth Metrics.
 * [SC-603]: Strictly isolated Audience (Carriers/Travelers) from Admin Staff.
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
        // 1. 📈 REAL GROWTH ENGINE (Last 6 Months Aggregation)
        const months = Array.from({ length: 6 }, (_, i) => {
            const d = subMonths(new Date(), 5 - i);
            return {
                name: format(d, 'MMM'),
                start: startOfMonth(d),
                end: endOfMonth(d)
            };
        });

        const growthPromises = months.map(async (m) => {
            const usersQ = query(
                collection(firestore, 'users'),
                where('role', 'in', ['carrier', 'traveler']),
                where('createdAt', '>=', Timestamp.fromDate(m.start)),
                where('createdAt', '<=', Timestamp.fromDate(m.end))
            );

            const tripsQ = query(
                collection(firestore, 'trips'),
                where('createdAt', '>=', Timestamp.fromDate(m.start)),
                where('createdAt', '<=', Timestamp.fromDate(m.end))
            );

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

        // 2. 🗓️ REAL WEEKLY PULSE (7-Day Rolling Aggregation - SC-607)
        const days = Array.from({ length: 7 }, (_, i) => {
            const d = addDays(new Date(), i);
            return {
                name: format(d, 'EEEE', { locale: require('date-fns/locale').arSA }),
                start: startOfDay(d),
                end: endOfDay(d)
            };
        });

        const dailyPromises = days.map(async (d) => {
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
            return {
                name: d.name,
                trips: snap.data().count
            };
        });

        // 3. 🗺️ Deep Route Vitality (Top 4 Active Routes)
        let tripsQuery = query(
            collection(firestore, 'trips'), 
            where('status', 'in', ['Planned', 'In-Transit', 'Completed']),
            limit(200) 
        );
        if (country !== 'all') {
            tripsQuery = query(tripsQuery, where('origin', '==', country));
        }
        const tripsSnap = await getDocs(tripsQuery);
        
        const routeMap: Record<string, number> = {};
        tripsSnap.docs.forEach(doc => {
            const d = doc.data();
            const key = `${d.origin} - ${d.destination}`;
            routeMap[key] = (routeMap[key] || 0) + 1;
        });

        const routes = Object.entries(routeMap)
            .map(([name, value]) => ({ name, value }))
            .sort((a, b) => b.value - a.value)
            .slice(0, 4);

        // 4. 💸 Financial Pulse (Total Carrier Balances)
        const carriersQuery = query(
            collection(firestore, 'users'), 
            where('role', '==', 'carrier')
        );
        const carriersSnap = await getDocs(carriersQuery);
        let totalBalance = 0;
        carriersSnap.docs.forEach(doc => {
            totalBalance += (doc.data().walletBalance || 0);
        });

        // 5. 🚀 Brokerage Conversion Rate (Live Aggregation)
        const [bookingsCount, totalTripsCount] = await Promise.all([
            getCountFromServer(collection(firestore, 'bookings')),
            getCountFromServer(collection(firestore, 'trips'))
        ]);
        
        const cr = totalTripsCount.data().count > 0 
            ? (bookingsCount.data().count / totalTripsCount.data().count) * 100 
            : 0;

        // Execute all aggregation pulses
        const [growth, dailyVolume] = await Promise.all([
            Promise.all(growthPromises),
            Promise.all(dailyPromises)
        ]);

        setData({
          growth,
          routes,
          dailyVolume,
          metrics: {
            routeVitality: routes.length > 0 ? routes[0].value : 0,
            financialDebt: totalBalance,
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
