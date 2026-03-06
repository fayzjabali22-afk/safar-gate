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
 * @description THE REINFORCED SOVEREIGN ARTERY (DIAMOND SYNC - SC-680)
 * [SC-680]: Personalized trial expiry logic and Market Kill-Switch enforcement.
 * Protocol 88: Uses cached pricing rules to minimize reads.
 */
export function useCarrierSubscription(passedProfile?: UserProfile | null) {
  const { profile: fetchedProfile, isLoading: isProfileLoading } = useUserProfile();

  const profile = passedProfile !== undefined ? passedProfile : fetchedProfile;
  const isLoading = passedProfile !== undefined ? false : isProfileLoading;

  // [SC-680] Arterial Sync: Fetch market rules for kill-switch check
  const countryCode = useMemo(() => {
    if (!profile?.operatingCountry) return 'JO';
    return COUNTRY_CODE_MAP[profile.operatingCountry] || 'JO';
  }, [profile?.operatingCountry]);

  const { rule: marketRule, loading: marketLoading } = useCountryPricing(countryCode);

  if (isLoading || !profile) {
    return { 
        status: 'loading', 
        daysRemaining: 0, 
        subscriptionState: 'active' as SubscriptionState, 
        gracePeriodTotal: 90,
        isMarketActive: true,
        marketRule: null
    };
  }

  // [SC-680] Personal Trial Expiry: Use the 'trialEndsAt' carved in profile
  const trialEnds = profile.trialEndsAt;
  const endDate = useMemo(() => {
    if (!trialEnds) return new Date(0);
    if (typeof trialEnds.toDate === 'function') return trialEnds.toDate();
    return parseISO(trialEnds);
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
    isMarketActive: marketRule?.isActive ?? true, // [SC-680] Sovereign Kill-Switch
    marketRule // [SC-680] Expose full rule for UI context
  };
}
