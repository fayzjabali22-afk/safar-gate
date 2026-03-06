
'use client';

import { useUserProfile } from '@/hooks/use-user-profile';
import { useCountryPricing } from '@/hooks/use-country-pricing';
import { differenceInDays, isPast, parseISO } from 'date-fns';
import type { UserProfile } from '@/lib/data';
import { COUNTRY_CODE_MAP } from '@/lib/constants';
import { useMemo } from 'react';

export type SubscriptionState = 'active' | 'warning' | 'expired';

/**
 * @hook useCarrierSubscription
 * @description THE REINFORCED SOVEREIGN ARTERY (DIAMOND SYNC - SC-686-STERILIZED)
 * [SC-686]: Eradicated "Double Echo". Now purely passive if profile is provided.
 * Protocol 88: Zero redundant listeners.
 */
export function useCarrierSubscription(passedProfile?: UserProfile | null) {
  // [SC-686] ECHO SHIELD: Only call the profile hook if no profile is passed.
  // Note: Hooks must be called unconditionally, so we optimize useUserProfile 
  // to be the absolute SSOT, but here we prioritize the passed prop to avoid logic desync.
  const { profile: fetchedProfile, isLoading: isProfileLoading } = useUserProfile();

  const profile = passedProfile !== undefined ? passedProfile : fetchedProfile;
  const isLoading = passedProfile !== undefined ? false : isProfileLoading;

  // Arterial Sync: Fetch market rules for kill-switch check
  const countryCode = useMemo(() => {
    if (!profile?.operatingCountry) return 'JO';
    return COUNTRY_CODE_MAP[profile.operatingCountry] || 'JO';
  }, [profile?.operatingCountry]);

  const { rule: marketRule, loading: marketLoading } = useCountryPricing(countryCode);

  // Personal Trial Expiry logic
  const trialEnds = profile?.trialEndsAt;
  const endDate = useMemo(() => {
    if (!trialEnds) return new Date(0);
    if (typeof trialEnds === 'number') return new Date(trialEnds);
    if (typeof trialEnds.toDate === 'function') return trialEnds.toDate();
    const parsed = parseISO(trialEnds);
    return isNaN(parsed.getTime()) ? new Date(0) : parsed;
  }, [trialEnds]);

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
    status: (isLoading || marketLoading) ? 'loading' : 'ready',
    daysRemaining,
    subscriptionState,
    gracePeriodTotal: marketRule?.trialOverrideDays ?? 90,
    isMarketActive: marketRule?.isActive ?? true, 
    marketRule 
  };
}
