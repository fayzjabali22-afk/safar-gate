'use client';

import { useState, useEffect } from 'react';
import { useFirestore } from '@/firebase';
import { collection, query, where, getDocs, limit, orderBy } from 'firebase/firestore';

/**
 * @hook useRoutesReactor
 * @description ATOMIC REACTOR 3: Deep Route Vitality (SC-617 OPTIMIZED)
 * [SC-617]: Added strict Status Filtering to reduce read costs (Protocol 88).
 * Focuses only on 'Planned' and 'In-Transit' trips to measure CURRENT vitality.
 */
export function useRoutesReactor(country: string) {
  const firestore = useFirestore();
  const [routes, setRoutes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!firestore) return;

    const fetchRoutes = async () => {
      setLoading(true);
      try {
        // [Protocol 88] Zero Waste: Only fetch active/relevant trips.
        // We limit to 50 recent active trips to sample vitality without reading the whole DB.
        let routeQuery = query(
            collection(firestore, 'trips'), 
            where('status', 'in', ['Planned', 'In-Transit']),
            orderBy('createdAt', 'desc'), 
            limit(50) 
        );

        // Geo-Injection
        if (country !== 'all') {
             routeQuery = query(routeQuery, where('origin', '==', country));
        }
        
        const routeSnap = await getDocs(routeQuery);
        
        // Map-Reduce Logic (Client Side Aggregation)
        const routeMap: Record<string, number> = {};
        
        routeSnap.docs.forEach(doc => {
            const d = doc.data();
            if (d.origin && d.destination) {
                // Create a unique key for the route with visual separator
                const key = `${d.origin} ➝ ${d.destination}`;
                routeMap[key] = (routeMap[key] || 0) + 1;
            }
        });

        // Transform to Chart-Friendly Array & Sort by Vitality
        const sortedRoutes = Object.entries(routeMap)
            .map(([name, value]) => ({ name, value }))
            .sort((a, b) => b.value - a.value)
            .slice(0, 5); // Keep only Top 5 for the Leaderboard

        setRoutes(sortedRoutes);
      } catch (error) {
        console.error("[Routes Reactor] Map-Reduce Rupture:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchRoutes();
  }, [firestore, country]);

  return { routes, loading };
}
