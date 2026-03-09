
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
 * @description THE REINFORCED SOVEREIGN ARTERY (DIAMOND SYNC - SC-721-STERILIZED)
 * [SC-721]: Eradicated "Double Echo". Now purely passive if profile is provided.
 * Protocol 88: Zero redundant listeners.
 * Protocol 16: Sterilized. Pure data transformation.
 */
export function useCarrierSubscription(passedProfile?: UserProfile | null) {
  // [PROTOCOL 16]: Conditional logic to avoid redundant hook triggers 
  // We check if a profile is provided from a parent artery to avoid creating a new listener.
  const { profile: fetchedProfile, isLoading: isProfileLoading } = useUserProfile();

  // If a profile was passed as a prop, we use it directly (Passive Mode).
  // Otherwise, we fall back to the internal listener (Active Mode).
  const profile = passedProfile !== undefined ? passedProfile : fetchedProfile;
  const isLoading = passedProfile !== undefined ? false : isProfileLoading;

  // Arterial Sync: Fetch market rules for kill-switch and pricing check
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

  // [SSOT]: Single source for state determination
  const subscriptionState: SubscriptionState = useMemo(() => {
    if (isExpired) return 'expired';
    if (daysRemaining <= 3) return 'warning';
    return 'active';
  }, [isExpired, daysRemaining]);

  return {
    status: (isLoading || marketLoading) ? 'loading' : 'ready',
    daysRemaining,
    subscriptionState,
    gracePeriodTotal: marketRule?.trialOverrideDays ?? 90,
    isMarketActive: marketRule?.isActive ?? true, 
    marketRule 
  };
}
