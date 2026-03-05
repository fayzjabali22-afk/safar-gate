'use client';

import { useUserProfile } from '@/hooks/use-user-profile';
import { differenceInDays, isPast } from 'date-fns';
import type { UserProfile } from '@/lib/data';

export type SubscriptionState = 'active' | 'warning' | 'expired';

/**
 * @hook useCarrierSubscription
 * @description THE REINFORCED SUBSCRIPTION SENSOR (SC-639-SERVER-DICTATED)
 * [SC-639]: Now strictly relies on trialEndsAt sealed by the server.
 * [SC-625]: Receives profile as a prop to eliminate redundant data fetching.
 */
export function useCarrierSubscription(passedProfile?: UserProfile | null) {
  const { profile: fetchedProfile, isLoading: isProfileLoading } = useUserProfile();

  const profile = passedProfile !== undefined ? passedProfile : fetchedProfile;
  const isLoading = passedProfile !== undefined ? false : isProfileLoading;

  const GRACE_PERIOD_TOTAL = 90;

  if (isLoading || !profile) {
    return { 
        status: 'loading', 
        daysRemaining: 0, 
        subscriptionState: 'active' as SubscriptionState, 
        gracePeriodTotal: GRACE_PERIOD_TOTAL 
    };
  }

  // [SC-639] SSOT: Trial is now an absolute date in the profile
  const trialEnds = profile.trialEndsAt;
  const endDate = (trialEnds && typeof trialEnds.toDate === 'function') ? trialEnds.toDate() : new Date(trialEnds || 0);
  const today = new Date();
  
  const daysRemaining = Math.max(0, differenceInDays(endDate, today));
  const isExpired = isPast(endDate) && daysRemaining === 0;

  let subscriptionState: SubscriptionState = 'active';
  
  if (isExpired) {
      subscriptionState = 'expired';
  } else if (daysRemaining <= 3) {
      subscriptionState = 'warning';
  }

  return {
    status: 'ready',
    daysRemaining,
    subscriptionState,
    gracePeriodTotal: GRACE_PERIOD_TOTAL
  };
}
