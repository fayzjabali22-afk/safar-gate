'use client';

/**
 * @file src/lib/error-dictionary.ts
 * @description THE SSOT ERROR DICTIONARY [SC-411 / Updated SC-414]
 * Red Zone Protected. Protocol 20.
 * Centralized mapping for all system and business errors.
 */

export const SOVEREIGN_ERRORS: Record<string, string> = {
  "AUTH_EXPIRED": "انتهت صلاحية الجلسة، يرجى إعادة تسجيل الدخول للسيادة.",
  "TRIP_LOCKED": "هذه الرحلة مقفلة حالياً لمعالجة التقييمات السحابية.",
  "INSUFFICIENT_BALANCE": "رصيد المحفظة لا يكفي لإتمام هذه العملية الجراحية.",
  "RESOURCE_EXHAUSTED": "تم تجاوز حدود الطلبات المسموحة (بروتوكول 88).",
  "NETWORK_DISRUPTION": "انقطاع في رادار الاتصال، يرجى التحقق من الشبكة.",
  "CATALOG_VIOLATION": "محاولة وصول غير مصرح بها خارج حدود كتلوج البيانات السيادي.",
  "UNKNOWN_CRISIS": "حدث خطأ غير معروف، أجهزة الرادار ترصده الآن."
};

/**
 * Returns the localized error message based on the code.
 * Ensures that UI doesn't hallucinate error text.
 */
export const getErrorMessage = (code: string): string => {
  return SOVEREIGN_ERRORS[code] || SOVEREIGN_ERRORS["UNKNOWN_CRISIS"];
};
