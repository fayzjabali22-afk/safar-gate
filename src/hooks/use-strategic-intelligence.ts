'use client';

import { useMemo } from 'react';
import { useGrowthReactor } from './analytics/use-growth-reactor';
import { usePulseReactor } from './analytics/use-pulse-reactor';
import { useRoutesReactor } from './analytics/use-routes-reactor';
import { useCountersReactor } from './analytics/use-counters-reactor';

/**
 * @hook useStrategicIntelligence
 * @description الشريان المنسق الأعلى (PHASE 10 - SC-719)
 * [SC-719]: Linked Debt Metrics to Dashboard Pulse.
 */
export function useStrategicIntelligence(country: string) {
  // تشغيل المفاعلات المتوازية (Parallel Atomic Reactors)
  const { growth, loading: loadGrowth } = useGrowthReactor(country);
  const { dailyVolume, loading: loadPulse } = usePulseReactor(country);
  const { routes, loading: loadRoutes } = useRoutesReactor(country);
  const { counts, loading: loadCounts } = useCountersReactor(country);

  const metrics = useMemo(() => {
    return {
      // العدادات الكبرى (The Big 4)
      totalUsers: counts.totalUsers,
      activeTrips: counts.activeTrips,
      dailyBrokerageFlow: counts.dailyBrokerageFlow,
      todayTrips: counts.todayTrips,
      
      // [SC-719] Integrated Judicial Metrics
      unpaidCarriers: counts.unpaidCarriers,
      
      // المؤشرات النوعية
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
