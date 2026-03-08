'use client';

import { useMemo } from 'react';
import { useGrowthReactor } from './analytics/use-growth-reactor';
import { usePulseReactor } from './analytics/use-pulse-reactor';
import { useRoutesReactor } from './analytics/use-routes-reactor';
import { useCountersReactor } from './analytics/use-counters-reactor';

/**
 * @hook useStrategicIntelligence
 * @description THE ARTERIAL COORDINATOR (REINFORCED - SC-801)
 * [SC-801]: Optimized Loading Pulse and Result Stability.
 * Protocol 88: Orchestrates parallel reactors with zero-waste coordination.
 * Protocol 16: Sterilized metrics object via useMemo.
 */
export function useStrategicIntelligence(country: string) {
  // Execute Parallel Atomic Reactors (Now Cached & Memoized)
  const { growth, loading: loadGrowth } = useGrowthReactor(country);
  const { dailyVolume, loading: loadPulse } = usePulseReactor(country);
  const { routes, loading: loadRoutes } = useRoutesReactor(country);
  const { counts, loading: loadCounts } = useCountersReactor(country);

  // [PROTOCOL 88]: Memoize final metrics to prevent downstream re-renders
  const metrics = useMemo(() => {
    return {
      totalUsers: counts.totalUsers,
      activeTrips: counts.activeTrips,
      dailyBrokerageFlow: counts.dailyBrokerageFlow,
      todayTrips: counts.todayTrips,
      unpaidCarriers: counts.unpaidCarriers,
      
      routeVitality: routes.length > 0 ? routes[0].value : 0,
      financialDebt: 0, 
      conversionRate: 0  
    };
  }, [counts, routes]);

  return {
    growth,
    routes,
    dailyVolume,
    metrics,
    isLoading: loadGrowth || loadPulse || loadRoutes || loadCounts
  };
}
