'use client';

import { useUser } from '@/firebase';
import { useUserProfile } from '@/hooks/use-user-profile';
import type { RatingStats } from '@/lib/data';

/**
 * @file src/hooks/use-carrier-metrics.ts
 * @description THE METRICS ORACLE [SC-412-STERILE]
 * Protocol 18: Sovereign Data Provider for Dumb UI.
 * Provides clean, computed data to the frontend without exposing Firebase internals.
 */
export function useCarrierMetrics() {
  const { user } = useUser();
  const { profile, loading } = useUserProfile(user?.uid);

  // Sterile Data Contract (SSOT)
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
    // Logic encapsulated away from Hamza (The UI implementer)
    statusColor: metrics.tier === 'GOLD' || metrics.tier === 'PLATINUM' ? 'text-yellow-500' : 'text-primary'
  };
}
