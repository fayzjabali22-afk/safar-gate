'use client';

import { useState, useEffect } from 'react';
import { useFirestore } from '@/firebase';
import { collection, query, where, getDocs, limit, getCountFromServer, Timestamp } from 'firebase/firestore';

/**
 * @hook useStrategicIntelligence
 * @description THE BRAIN OF THE STRATEGIC OPS ROOM (STERILIZED - SC-607)
 * [SC-607]: Real-Time 7-Day Aggregation Pulse (Native JS Implementation).
 * [SC-604]: Real Cloud Aggregation for Growth Metrics.
 * [SC-603]: Strictly isolated Audience (Carriers/Travelers) from Admin Staff.
 * Protocol 16: Zero Dependencies (Removed date-fns).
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
        // --- 1. 📈 REAL GROWTH ENGINE (Native JS) ---
        // Generate last 6 months range using Native Date
        const months = Array.from({ length: 6 }, (_, i) => {
            const d = new Date();
            d.setMonth(d.getMonth() - (5 - i));
            
            // First day of month
            const start = new Date(d.getFullYear(), d.getMonth(), 1, 0, 0, 0, 0);
            // Last day of month
            const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
            
            return {
                name: start.toLocaleString('ar-EG', { month: 'short' }), // Arabic month
                start: start,
                end: end
            };
        });

        const growthPromises = months.map(async (m) => {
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

            const [uSnap, tSnap] = await Promise.all([
                getCountFromServer(usersQ),
                getCountFromServer(tripsQ)
            ]);

            return { name: m.name, users: uSnap.data().count, trips: tSnap.data().count };
        });


        // --- 2. 🗓️ REAL WEEKLY PULSE (Native JS - SC-607) ---
        // Generate next 7 days including today
        const days = Array.from({ length: 7 }, (_, i) => {
            const d = new Date();
            d.setDate(d.getDate() + i);
            d.setHours(0, 0, 0, 0); // Start of day
            
            const end = new Date(d);
            end.setHours(23, 59, 59, 999); // End of day
            
            // Arabic Day Name (e.g., الأحد)
            const dayName = d.toLocaleDateString('ar-EG', { weekday: 'long' });
            
            return { name: dayName, start: d, end: end };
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
            return { name: d.name, trips: snap.data().count };
        });


        // --- 3. 🗺️ Deep Route Vitality ---
        let routeQuery = query(
            collection(firestore, 'trips'), 
            where('status', 'in', ['Planned', 'In-Transit', 'Completed']),
            limit(200) 
        );
        if (country !== 'all') routeQuery = query(routeQuery, where('origin', '==', country));
        
        const routeSnap = await getDocs(routeQuery);
        const routeMap: Record<string, number> = {};
        routeSnap.docs.forEach(doc => {
            const d = doc.data();
            if (d.origin && d.destination) {
                const key = `${d.origin} - ${d.destination}`;
                routeMap[key] = (routeMap[key] || 0) + 1;
            }
        });

        const routes = Object.entries(routeMap)
            .map(([name, value]) => ({ name, value }))
            .sort((a, b) => b.value - a.value)
            .slice(0, 4);


        // --- 4. 💸 Financial Pulse (Protocol 88 Warning: Future Cloud Function Aggregate) ---
        const carriersQuery = query(
            collection(firestore, 'users'), 
            where('role', '==', 'carrier')
        );
        const carriersSnap = await getDocs(carriersQuery);
        let totalBalance = 0;
        carriersSnap.docs.forEach(doc => {
            totalBalance += (doc.data().walletBalance || 0);
        });


        // --- 5. 🚀 Execution (Parallel Aggregation) ---
        const [growthData, dailyData] = await Promise.all([
            Promise.all(growthPromises),
            Promise.all(dailyPromises)
        ]);

        setData({
          growth: growthData,
          routes: routes,
          dailyVolume: dailyData,
          metrics: {
            routeVitality: routes.length > 0 ? routes[0].value : 0,
            financialDebt: totalBalance,
            conversionRate: 0 // Placeholder until booking aggregation is ready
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
