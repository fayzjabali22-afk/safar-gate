'use client';

import { useMemo } from 'react';
import { useCollection, useFirestore } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { CITIES, COUNTRY_CODE_MAP } from '@/lib/constants';

/**
 * @hook useActiveMarkets
 * @description THE REINFORCED GEOGRAPHIC SSOT (SC-713)
 * [SC-713]: Centralizes the "Approved Markets" logic.
 * Fetches from pricing_rules and filters by isActive flag.
 * Protocol 88: Single source of truth for all dropdowns in the system.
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

    // Create reverse map: 'JO' -> 'jordan'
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

  return { activeMarkets, isLoading };
}
