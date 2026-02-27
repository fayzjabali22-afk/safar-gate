'use client';

/**
 * @file src/lib/error-dictionary.ts
 * @description THE SSOT ERROR DICTIONARY [SC-432-STERILE]
 * Unified mapping for all sovereign error codes coming from the Cloud.
 * Protocol 30: Secure Error Translation.
 */

export const SOVEREIGN_ERRORS: Record<string, string> = {
  // Auth & Permissions
  "SOV_ERR_AUTH_EXPIRED": "انتهت صلاحية الجلسة، يرجى إعادة تسجيل الدخول للسيادة.",
  "SOV_ERR_AUTH_CARRIER_ONLY": "عفواً، هذا الإجراء محصور للكباتن المعتمدين فقط.",
  "SOV_ERR_AUTH_ADMIN_ONLY": "دخول محظور: يتطلب صلاحيات القلعة العليا.",
  
  // Logic & Business Rules
  "SOV_ERR_TRIP_LOCKED": "هذه الرحلة مقفلة حالياً لمعالجة التقييمات السحابية.",
  "SOV_ERR_BOOKING_NOT_FOUND": "لم نتمكن من العثور على سجل الحجز المطلوب.",
  "SOV_ERR_INSUFFICIENT_BALANCE": "رصيد المحفظة لا يكفي لإتمام هذه العملية الجراحية.",
  "SOV_ERR_ONE_TRIP_RULE": "سياسة المنصة تمنع وجود أكثر من رحلة نشطة في نفس الوقت.",
  
  // Infrastructure
  "SOV_ERR_RESOURCE_EXHAUSTED": "تم تجاوز حدود الطلبات المسموحة (بروتوكول 88).",
  "SOV_ERR_NETWORK_DISRUPTION": "انقطاع في رادار الاتصال، يرجى التحقق من الشبكة.",
  "SOV_ERR_INTERNAL_CRISIS": "حدث اضطراب تقني في السحابة، أجهزة الرادار ترصده الآن.",
  "UNKNOWN_CRISIS": "خطأ مجهول الهوية، جاري إرسال فريق التحقيق الجنائي."
};

/**
 * Translates server codes into human-readable sovereign messages.
 */
export const getErrorMessage = (code: string): string => {
  // Clean the code from Firebase prefixes if any
  const cleanCode = code.replace('functions/', '').replace('firestore/', '');
  return SOVEREIGN_ERRORS[cleanCode] || SOVEREIGN_ERRORS[code] || SOVEREIGN_ERRORS["UNKNOWN_CRISIS"];
};