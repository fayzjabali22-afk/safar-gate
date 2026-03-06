'use client';

/**
 * @file src/lib/financial-logic.ts
 * @description THE REINFORCED FINANCIAL BRAIN (SSOT - SC-673-STABLE)
 * Centralizes all financial calculations to eradicate code stacking and inconsistency.
 * Protocol 16: Diamond Sterilization Enforcement.
 * [SC-673]: Injected fixed platform fee calculation for absolute integrity.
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
   * [SC-673] SSOT Injection: Enforces a minimum zero floor.
   */
  calculatePlatformFeeDue: (baseFee: number, discount: number): number => {
    const due = baseFee - discount;
    return due > 0 ? parseFloat(due.toFixed(2)) : 0;
  },

  /**
   * Formats numbers into a sovereign financial string.
   */
  formatCurrency: (amount: number, currency: string = 'JOD'): string => {
    return `${amount.toFixed(2)} ${currency}`;
  }
};
