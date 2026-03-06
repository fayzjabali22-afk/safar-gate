'use client';

import { useState, useEffect, useCallback } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import type { PricingRule } from '@/lib/data';

/**
 * @file src/hooks/use-country-pricing.ts
 * @description CACHE-FIRST GEOGRAPHIC PRICING ARTERY [SC-675]
 * Protocol 88: $0 Reads if cached. Protocol 3/3: PWA Offline Support.
 */
export function useCountryPricing(countryCode: string = 'JO') {
  const firestore = useFirestore();
  const [rule, setRule] = useState<PricingRule | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchPricing = useCallback(async () => {
    if (!firestore || !countryCode) return;
    
    // 1. بروتوكول الذاكرة الصلبة: الفحص المحلي أولاً (Stale-While-Revalidate)
    const cacheKey = `safar_pricing_${countryCode}`;
    if (typeof window !== 'undefined') {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        try {
          setRule(JSON.parse(cached));
          setLoading(false);
        } catch (e) {
          console.warn("Pricing cache corruption detected.");
        }
      }
    }

    // 2. الشريان السحابي: استدعاء الحقيقة المطلقة من السيرفر
    try {
      const snap = await getDocs(collection(firestore, 'pricing_rules')); 
      const ruleData = snap.docs.find(d => d.id === countryCode.toUpperCase())?.data() as PricingRule;
      
      if (ruleData) {
        const enrichedRule = { id: countryCode.toUpperCase(), ...ruleData } as PricingRule;
        setRule(enrichedRule);
        if (typeof window !== 'undefined') {
          localStorage.setItem(cacheKey, JSON.stringify(enrichedRule)); // تحديث الذاكرة
        }
      }
    } catch (e) {
      console.error("[Pricing Artery] Pulse Lost", e);
    } finally {
      setLoading(false);
    }
  }, [firestore, countryCode]);

  useEffect(() => {
    fetchPricing();
  }, [fetchPricing]);

  // Compatibility with existing components: returning { rule, loading }
  return { rule, loading, refetch: fetchPricing };
}
