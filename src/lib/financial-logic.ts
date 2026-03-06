'use client';

/**
 * @file src/lib/financial-logic.ts
 * @description THE REINFORCED FINANCIAL BRAIN (SSOT - SC-676-STABLE)
 * Centralizes all financial calculations to eradicate code stacking and inconsistency.
 * Protocol 16: Diamond Sterilization Enforcement.
 * [SC-676]: Injected fixed platform fee calculation and Net Value Protocol.
 */

export const FinancialLogic = {
  /**
   * Calculates the required deposit amount based on trip rules.
   */
  calculateDeposit: (totalPrice: number, depositPercentage: number = 20): number => {
    return parseFloat((totalPrice * (depositPercentage / 100)).toFixed(2));
  },

  /**
   * Calculates the remaining amount to be paid to the carrier.
   */
  calculateRemaining: (totalPrice: number, depositAmount: number): number => {
    return parseFloat((totalPrice - depositAmount).toFixed(2));
  },

  /**
   * Calculates the platform fee for the traveler after discounts.
   */
  calculatePlatformFeeDue: (baseFee: number, discount: number): number => {
    const due = baseFee - discount;
    return due > 0 ? parseFloat(due.toFixed(2)) : 0;
  },

  /**
   * [SC-676] THE SOVEREIGN NET VALUE PROTOCOL (Atomic Calculation)
   * @description يحسب القيمة النهائية الصافية بعد العمولات والخصومات لضمان عدم وجود فواتير بالسالب.
   * SSOT for all geographic pricing conversions.
   */
  calculateNetPlatformFee: (baseFee: number, commission: number, discount: number = 0): number => {
    const net = (baseFee + commission) - discount;
    // بروتوكول 88: دقة حسابية صارمة تمنع كسور الجافاسكريبت اللانهائية
    return net > 0 ? Number(net.toFixed(2)) : 0;
  },

  /**
   * Formats numbers into a sovereign financial string.
   */
  formatCurrency: (amount: number, currency: string = 'JOD'): string => {
    return `${amount.toFixed(2)} ${currency}`;
  }
};
