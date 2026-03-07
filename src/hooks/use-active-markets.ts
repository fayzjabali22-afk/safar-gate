'use client';

import { useMemo, useCallback } from 'react';
import { useCollection, useFirestore } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { CITIES, COUNTRY_CODE_MAP } from '@/lib/constants';

/**
 * @hook useActiveMarkets
 * @description THE REINFORCED GEOGRAPHIC SSOT (STERILIZED - SC-714)
 * [SC-714]: Injected getMarketName helper. Pure SSOT for approved markets.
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

    const reverseMap: Record<string, string> = {};
    Object.entries(COUNTRY_CODE_MAP).forEach(([key, code]) => {
      reverseMap[code] = key;
    });

    return activeRules.map(rule => {
      const cityKey = reverseMap[rule.id] || rule.id.toLowerCase();
      const cityData = CITIES[cityKey];
      
      return {
        id: cityKey,
        code: rule.id,
        name: rule.countryName || cityData?.name || rule.id,
        cities: cityData?.cities || []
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
