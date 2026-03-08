'use client';

import { useMemo, useCallback } from 'react';
import { useCollection, useFirestore } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { SOVEREIGN_GEO_REGISTRY } from '@/lib/constants';

/**
 * @hook useActiveMarkets
 * @description THE REINFORCED GEOGRAPHIC SSOT (STERILIZED - SC-805)
 * [SC-805]: Pure SSOT for approved markets. Merges Registry defaults with Owner's pricing rules.
 * Protocol 16: Sterilized. No local data fallback without cloud verification.
 */
export function useActiveMarkets() {
  const firestore = useFirestore();

  const pricingQuery = useMemo(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'pricing_rules'), where('isActive', '==', true));
  }, [firestore]);

  const { data: activeRules, isLoading } = useCollection(pricingQuery);

  const activeMarkets = useMemo(() => {
    if (!activeRules) return [];

    return activeRules.map(rule => {
      const registryInfo = SOVEREIGN_GEO_REGISTRY[rule.id] || { 
        name: rule.countryName || rule.id, 
        defaultCurrency: rule.currency || 'USD', 
        cities: [] 
      };
      
      return {
        id: rule.id, // e.g., JO
        code: rule.id,
        name: registryInfo.name,
        currency: rule.currency || registryInfo.defaultCurrency,
        cities: registryInfo.cities,
        subscriptionFee: rule.carrierSubscriptionFee || 0,
        passengerFee: rule.travelerCommissionFee || 0
      };
    }).sort((a, b) => a.name.localeCompare(b.name));
  }, [activeRules]);

  /**
   * @function getMarketName
   * @description PURE SSOT HELPER: Resolves country key to display name.
   */
  const getMarketName = useCallback((id: string) => {
    if (id === 'all') return 'العالم';
    return activeMarkets.find(m => m.id === id)?.name || id;
  }, [activeMarkets]);

  return { activeMarkets, getMarketName, isLoading };
}
