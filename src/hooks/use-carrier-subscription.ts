'use client';

import { useUserProfile } from '@/hooks/use-user-profile';
import { differenceInDays } from 'date-fns';
import type { UserProfile } from '@/lib/data';

export type SubscriptionState = 'active' | 'warning' | 'expired';

/**
 * @hook useCarrierSubscription
 * @description THE REINFORCED SUBSCRIPTION SENSOR (SC-625-SSOT)
 * [SC-625]: Now accepts an optional profile to prevent "Double Echo" fetching.
 */
export function useCarrierSubscription(passedProfile?: UserProfile | null) {
  const { profile: fetchedProfile, isLoading: isProfileLoading } = useUserProfile();

  // Protocol 16: Choose the passed profile (SSOT) or fallback to internal fetch
  const profile = passedProfile !== undefined ? passedProfile : fetchedProfile;
  const isLoading = passedProfile !== undefined ? false : isProfileLoading;

  const GRACE_PERIOD_DAYS = 90;

  if (isLoading || !profile || !profile.createdAt) {
    return { 
        status: 'loading', 
        daysRemaining: 0, 
        subscriptionState: 'active' as SubscriptionState, 
        gracePeriodTotal: GRACE_PERIOD_DAYS 
    };
  }

  const joinDate = profile.createdAt?.toDate ? profile.createdAt.toDate() : new Date(profile.createdAt);
  const today = new Date();
  
  const daysElapsed = differenceInDays(today, joinDate);
  const daysRemaining = GRACE_PERIOD_DAYS - daysElapsed;

  let subscriptionState: SubscriptionState = 'active';
  
  if (daysRemaining <= 0) {
      subscriptionState = 'expired';
  } else if (daysRemaining <= 2) {
      subscriptionState = 'warning';
  }

  return {
    status: 'ready',
    daysRemaining: daysRemaining > 0 ? daysRemaining : 0,
    subscriptionState,
    gracePeriodTotal: GRACE_PERIOD_DAYS
  };
}
