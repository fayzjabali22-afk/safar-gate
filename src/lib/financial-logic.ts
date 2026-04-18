/**
 * @file src/lib/financial-logic.ts
 * @description THE REINFORCED FINANCIAL BRAIN (STERILIZED - SSOT)
 * Protocol 16: Diamond Sterilization. No 'use client' required.
 * [SCR-2026-083]: Enforced central math to eliminate Mohamed's UI duplications.
 */

export const FinancialLogic = {
  /**
   * calculateDeposit: مصدر الحقيقة الوحيد لحساب العربون.
   */
  calculateDeposit: (totalPrice: number, depositPercentage: number = 10): number => {
    const amount = totalPrice * (depositPercentage / 100);
    return parseFloat(amount.toFixed(2));
  },

  /**
   * calculateRemaining: مصدر الحقيقة الوحيد للمبلغ المتبقي للقائد.
   */
  calculateRemaining: (totalPrice: number, depositAmount: number): number => {
    return parseFloat((totalPrice - depositAmount).toFixed(2));
  },

  /**
   * calculatePlatformFeeDue: رسوم المنصة الصافية بعد الخصومات.
   */
  calculatePlatformFeeDue: (baseFee: number, discount: number = 0): number => {
    const due = baseFee - discount;
    return due > 0 ? parseFloat(due.toFixed(2)) : 0;
  },

  /**
   * formatCurrency: التنسيق الموحد للعملات السيادية.
   */
  formatCurrency: (amount: number, currency: string = 'JOD'): string => {
    return `${Number(amount).toFixed(2)} ${currency}`;
  }
};
