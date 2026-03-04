'use client';

import { useMemo } from 'react';
import { useGrowthReactor } from './analytics/use-growth-reactor';
import { usePulseReactor } from './analytics/use-pulse-reactor';
import { useRoutesReactor } from './analytics/use-routes-reactor';

/**
 * @hook useStrategicIntelligence
 * @description THE REINFORCED ARTERY (SC-608-FISSION)
 * Composition hook that orchestrates individual reactors.
 * Prevents SPOF (Single Point of Failure).
 */
export function useStrategicIntelligence(country: string) {
  // Parallel Execution of Independent Reactors
  const { growth, loading: loadGrowth } = useGrowthReactor(country);
  const { dailyVolume, loading: loadPulse } = usePulseReactor(country);
  const { routes, loading: loadRoutes } = useRoutesReactor(country);

  const metrics = useMemo(() => {
    return {
      routeVitality: routes.length > 0 ? routes[0].value : 0,
      financialDebt: 0, // Placeholder for future Financial Reactor
      conversionRate: 0  // Placeholder for future Conversion Reactor
    };
  }, [routes]);

  return {
    growth,
    routes,
    dailyVolume,
    metrics,
    isLoading: loadGrowth || loadPulse || loadRoutes
  };
}
