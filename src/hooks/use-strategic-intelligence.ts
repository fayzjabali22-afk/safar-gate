
'use client';

import { useMemo } from 'react';
import { useGrowthReactor } from './analytics/use-growth-reactor';
import { usePulseReactor } from './analytics/use-pulse-reactor';
import { useRoutesReactor } from './analytics/use-routes-reactor';

/**
 * @hook useStrategicIntelligence
 * @description THE REINFORCED ARTERY (STERILIZED - SC-609)
 * [SC-609]: Protocol 16 Sterilization. This is now a pure composition wrapper.
 * All logic has been migrated to atomic reactors in @/hooks/analytics/.
 * Ensures backward compatibility for the Admin Page while maintaining SSOT.
 */
export function useStrategicIntelligence(country: string) {
  // Parallel Execution of Independent Atomic Reactors
  const { growth, loading: loadGrowth } = useGrowthReactor(country);
  const { dailyVolume, loading: loadPulse } = usePulseReactor(country);
  const { routes, loading: loadRoutes } = useRoutesReactor(country);

  const metrics = useMemo(() => {
    return {
      // Vitality is derived from the highest performing route
      routeVitality: routes.length > 0 ? routes[0].value : 0,
      financialDebt: 0, // Future: To be handled by useTreasuryReactor
      conversionRate: 0  // Future: To be handled by useBookingReactor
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
