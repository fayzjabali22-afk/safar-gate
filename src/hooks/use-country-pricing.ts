
'use client';

import { useState, useEffect } from 'react';
import { useFirestore } from '@/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { PricingRule } from '@/lib/data';

/**
 * @hook useCountryPricing
 * @description THE REINFORCED PRICING SENSOR (SC-640)
 * [SC-640]: Synced with Absolute Freedom naming convention.
 */
export function useCountryPricing(countryCode: string = 'JO') {
  const firestore = useFirestore();
  const [rule, setRule] = useState<PricingRule | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!firestore || !countryCode) return;

    const fetchPricing = async () => {
      setLoading(true);
      try {
        // Protocol 88: Single Read Operation
        const docRef = doc(firestore, 'pricing_rules', countryCode.toUpperCase());
        const snapshot = await getDoc(docRef);
        
        if (snapshot.exists()) {
          setRule({ id: snapshot.id, ...snapshot.data() } as PricingRule);
        } else {
          // Sovereign Fallback (Reflects SC-640 schema)
          setRule({
             id: 'JO', 
             countryName: 'Jordan', 
             currency: 'JOD',
             travelerCommissionFee: 0.5, 
             travelerDiscount: 0.5,
             carrierSubscriptionFee: 50, 
             trialOverrideDays: 90, 
             isActive: true
          });
        }
      } catch (error) {
        console.error("Pricing Fetch Error:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchPricing();
  }, [firestore, countryCode]);

  return { rule, loading };
}
