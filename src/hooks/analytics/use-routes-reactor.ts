'use client';

import { useState, useEffect } from 'react';
import { useFirestore } from '@/firebase';
import { collection, query, where, getDocs, limit } from 'firebase/firestore';

/**
 * @hook useRoutesReactor
 * @description ATOMIC REACTOR 3: Deep Route Vitality Analyzer
 * Protocol 16: Map-Reduce Logic.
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
        let routeQuery = query(
            collection(firestore, 'trips'), 
            where('status', 'in', ['Planned', 'In-Transit', 'Completed']),
            limit(100) 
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

        const sortedRoutes = Object.entries(routeMap)
            .map(([name, value]) => ({ name, value }))
            .sort((a, b) => b.value - a.value)
            .slice(0, 4);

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
