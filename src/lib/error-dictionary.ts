'use client';

/**
 * @file src/lib/error-dictionary.ts
 * @description THE SSOT ERROR DICTIONARY [STERILIZED SC-464]
 * Protocol 20: Unified mapping for all sovereign error codes.
 * Prevents UI-level text invention.
 */

export const SOVEREIGN_ERRORS: Record<string, string> = {
  // --- AUTHENTICATION & ACCESS ---
  "SOV_ERR_AUTH_EXPIRED": "انتهت صلاحية الجلسة الأمنية، يرجى العودة للبوابة.",
  "SOV_ERR_AUTH_CARRIER_ONLY": "دخول محظور: هذا الإجراء يتطلب ختم الكابتن المعتمد.",
  "SOV_ERR_AUTH_ADMIN_ONLY": "منطقة حمراء: يتطلب صلاحيات القلعة العليا (إدارة).",
  "SOV_ERR_AUTH_DENIED": "تم رفض الهوية، يرجى التحقق من بيانات الدخول.",

  // --- OPERATIONAL RULES ---
  "SOV_ERR_ONE_TRIP_RULE": "سياسة السيادة: لا يمكن تفعيل أكثر من مهمة نشطة في نفس الوقت.",
  "SOV_ERR_TRIP_LOCKED": "الرحلة مقفلة حالياً لمعالجة البيانات، يرجى المحاولة لاحقاً.",
  "SOV_ERR_RESOURCE_EXHAUSTED": "عفواً، تم استهلاك كامل السعة المتاحة لهذا المسار.",
  "SOV_ERR_TRAVELER_BUSY": "المسافر لديه حجز نشط آخر، لا يمكن إتمام العملية.",

  // --- FINANCIAL & TRANSACTIONAL ---
  "SOV_ERR_INSUFFICIENT_BALANCE": "رصيد المحفظة لا يكفي لإتمام هذه العملية الجراحية.",
  "SOV_ERR_PRICING_OUTDATED": "حدث تغيير في سياسة الأسعار الدولية، يرجى التحديث.",
  "SOV_ERR_PAYMENT_REFUSED": "تم رفض عملية الدفع من قبل المحرك المالي.",

  // --- SYSTEM & NETWORK ---
  "SOV_ERR_NETWORK_DISRUPTION": "انقطاع في رادار الاتصال، يرجى التحقق من الشبكة.",
  "SOV_ERR_INTERNAL_CRISIS": "حدث اضطراب تقني سحابي، أجهزة الرصد تتعامل معه الآن.",
  "SOV_ERR_DATA_CORRUPTION": "رصدنا تلاعباً في هيكل البيانات، تم إيقاف العملية فوراً.",
  "SOV_ERR_GHOST_DETECTED": "تم رصد رحلة شبحية؛ تم إغلاق المهمة لحماية الموارد.",
  
  // --- FALLBACKS ---
  "UNKNOWN_CRISIS": "خطأ مجهول الهوية، جاري إرسال فريق التحقيق الجنائي."
};

/**
 * Translates server codes into human-readable sovereign messages.
 * Protocol 20: Only function allowed to generate error text for the UI.
 */
export const getErrorMessage = (code: string): string => {
  if (!code) return SOVEREIGN_ERRORS["UNKNOWN_CRISIS"];
  
  const cleanCode = code
    .replace('functions/', '')
    .replace('firestore/', '')
    .replace('auth/', '')
    .toUpperCase();

  return SOVEREIGN_ERRORS[cleanCode] || SOVEREIGN_ERRORS[code] || SOVEREIGN_ERRORS["UNKNOWN_CRISIS"];
};
