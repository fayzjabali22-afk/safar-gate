'use client';

import { useUser } from '@/firebase';
import { useUserProfile } from '@/hooks/use-user-profile';
import type { RatingStats } from '@/lib/data';

/**
 * @file src/hooks/use-carrier-metrics.ts
 * @description THE METRICS ORACLE [STERILIZED SC-424]
 * Protocol 18: Dumb UI Provider.
 * Protocol 16: Zero Duplication & Context Awareness.
 */
export function useCarrierMetrics() {
  const { user } = useUser();
  const { profile, loading } = useUserProfile(user?.uid);

  // Sterile Contract Mapping (SSOT)
  const metrics: RatingStats = profile?.ratingStats || {
    average: 0,
    count: 0,
    tier: 'BRONZE',
    priceScore: 0,
    drivingScore: 0,
    vehicleScore: 0,
    serviceScore: 0,
    trends: { 
      price: 'stable', 
      driving: 'stable', 
      vehicle: 'stable', 
      service: 'stable' 
    }
  };

  return {
    metrics,
    isLoading: loading,
    tierLabel: `رتبة: ${metrics.tier}`,
    // Isolated Logic Bridge
    statusColor: metrics.tier === 'GOLD' || metrics.tier === 'PLATINUM' ? 'text-yellow-500' : 'text-primary'
  };
}
