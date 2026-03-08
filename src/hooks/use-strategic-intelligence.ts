'use client';

import { useMemo } from 'react';
import { useGrowthReactor } from './analytics/use-growth-reactor';
import { usePulseReactor } from './analytics/use-pulse-reactor';
import { useRoutesReactor } from './analytics/use-routes-reactor';
import { useCountersReactor } from './analytics/use-counters-reactor';

/**
 * @hook useStrategicIntelligence
 * @description THE ARTERIAL COORDINATOR (REINFORCED - SC-802)
 * [SC-802]: Enforcing Protocol 43 (Loose Coupling).
 * Acts as the sole orchestrator, providing a strictly typed data contract to UI Islands.
 */

export interface StrategicMetrics {
  totalUsers: number;
  activeTrips: number;
  dailyBrokerageFlow: number;
  todayTrips: number;
  unpaidCarriers: number;
  routeVitality: number;
}

export function useStrategicIntelligence(country: string) {
  // 1. Independent Reactor Execution (Modular Parallelism)
  const { growth, loading: loadGrowth } = useGrowthReactor(country);
  const { dailyVolume, loading: loadPulse } = usePulseReactor(country);
  const { routes, loading: loadRoutes } = useRoutesReactor(country);
  const { counts, loading: loadCounts } = useCountersReactor(country);

  // 2. Data Contract Solidification (Protocol 43: No Logic Bleed)
  const metrics = useMemo<StrategicMetrics>(() => ({
    totalUsers: counts.totalUsers,
    activeTrips: counts.activeTrips,
    dailyBrokerageFlow: counts.dailyBrokerageFlow,
    todayTrips: counts.todayTrips,
    unpaidCarriers: counts.unpaidCarriers,
    routeVitality: routes.length > 0 ? routes[0].value : 0
  }), [counts, routes]);

  return {
    growth,
    routes,
    dailyVolume,
    metrics,
    isLoading: loadGrowth || loadPulse || loadRoutes || loadCounts
  };
}
