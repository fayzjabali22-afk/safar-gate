'use client';

import { useUser } from '@/firebase';
import { useUserProfile } from '@/hooks/use-user-profile';
import type { RatingStats } from '@/lib/data';

/**
 * @file src/hooks/use-carrier-metrics.ts
 * @description THE METRICS ORACLE [SC-412]
 * Protocol 18: Provides clean data to Dumb UI.
 * Protocol 16: Sterilized logic, Zero direct Firebase imports in Components.
 */
export function useCarrierMetrics() {
  const { user } = useUser();
  const { profile, loading } = useUserProfile(user?.uid);

  // عقود بيانات نقية (Data Contracts)
  const metrics: RatingStats = profile?.ratingStats || {
    average: 0,
    count: 0,
    tier: 'BRONZE',
    priceScore: 0,
    drivingScore: 0,
    vehicleScore: 0,
    serviceScore: 0,
    trends: { price: 'stable', driving: 'stable', vehicle: 'stable', service: 'stable' }
  };

  return {
    metrics,
    isLoading: loading,
    tierLabel: `رتبة: ${metrics.tier}`,
    // منطق الألوان الموحد (SSOT)
    statusColor: metrics.tier === 'GOLD' || metrics.tier === 'PLATINUM' ? 'text-yellow-500' : 'text-primary'
  };
}
