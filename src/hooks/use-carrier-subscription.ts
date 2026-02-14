'use client';

import { useUserProfile } from '@/hooks/use-user-profile';
import { useUser } from '@/firebase';
import { differenceInDays } from 'date-fns';

export type SubscriptionState = 'active' | 'warning' | 'expired';

export function useCarrierSubscription() {
  const { user, isUserLoading } = useUser();
  const { profile, loading: profileLoading } = useUserProfile(user?.uid);
  const isLoading = isUserLoading || profileLoading;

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
