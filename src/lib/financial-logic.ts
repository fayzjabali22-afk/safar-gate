/**
 * @file src/lib/financial-logic.ts
 * @description THE REINFORCED FINANCIAL BRAIN (STERILIZED - SSOT)
 * [PROTOCOL 16]: Diamond Sterilization. Centralized mathematical truth.
 * [SCR-2026-099]: Enforced Arabic formatting and central math to eliminate UI duplications.
 */

export const FinancialLogic = {
  /**
   * calculateDeposit: مصدر الحقيقة الوحيد لحساب العربون.
   */
  calculateDeposit: (totalPrice: number, depositPercentage: number = 10): number => {
    if (!totalPrice || totalPrice <= 0) return 0;
    const amount = totalPrice * (depositPercentage / 100);
    return parseFloat(amount.toFixed(2));
  },

  /**
   * calculateRemaining: مصدر الحقيقة الوحيد للمبلغ المتبقي للقائد.
   */
  calculateRemaining: (totalPrice: number, depositAmount: number): number => {
    const total = totalPrice || 0;
    const deposit = depositAmount || 0;
    return parseFloat((total - deposit).toFixed(2));
  },

  /**
   * calculatePlatformFeeDue: رسوم المنصة الصافية بعد الخصومات.
   */
  calculatePlatformFeeDue: (baseFee: number, discount: number = 0): number => {
    const due = baseFee - discount;
    return due > 0 ? parseFloat(due.toFixed(2)) : 0;
  },

  /**
   * formatCurrency: التنسيق الموحد للعملات السيادية (عربي/إنجليزي).
   */
  formatCurrency: (amount: number, currency: string = 'JOD'): string => {
    const val = Number(amount || 0).toFixed(2);
    const labels: Record<string, string> = {
        'JOD': 'د.أ',
        'د.أ': 'د.أ',
        'SAR': 'ر.س',
        'ر.س': 'ر.س',
        'USD': '$',
        'EGP': 'ج.م'
    };
    const currencyLabel = labels[currency.toUpperCase()] || currency;
    return `${val} ${currencyLabel}`;
  }
};
