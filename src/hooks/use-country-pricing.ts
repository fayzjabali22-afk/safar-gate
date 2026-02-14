'use client';

import { useState, useEffect } from 'react';
import { PricingRule } from '@/lib/data';

// SSOT: خريطة العملات الثابتة (يمنع استدعاء السيرفر لهذه المعلومة البسيطة)
const DEFAULT_RULES: Record<string, PricingRule> = {
  'JO': { id: 'JO', countryName: 'Jordan', currency: 'د.أ', travelerBookingFee: 0, travelerDiscount: 0, carrierSeatPrice: 1, carrierMonthlySub: 50, isActive: true },
  'SA': { id: 'SA', countryName: 'Saudi Arabia', currency: 'ر.س', travelerBookingFee: 0, travelerDiscount: 0, carrierSeatPrice: 5, carrierMonthlySub: 200, isActive: true },
  'TR': { id: 'TR', countryName: 'Turkey', currency: 'TRY', travelerBookingFee: 0, travelerDiscount: 0, carrierSeatPrice: 100, carrierMonthlySub: 1000, isActive: true },
  // Default fallback for others
  'DEFAULT': { id: 'XX', countryName: 'Global', currency: 'USD', travelerBookingFee: 0, travelerDiscount: 0, carrierSeatPrice: 2, carrierMonthlySub: 60, isActive: true },
};

export function useCountryPricing(countryCode: string) {
  const [rule, setRule] = useState<PricingRule | null>(null);

  useEffect(() => {
    // Protocol 88: Zero Latency, Zero Network Cost
    const code = countryCode?.toUpperCase() || 'JO';
    setRule(DEFAULT_RULES[code] || DEFAULT_RULES['DEFAULT']);
  }, [countryCode]);

  return { rule };
}
