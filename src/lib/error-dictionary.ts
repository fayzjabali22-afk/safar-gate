/**
 * @file src/lib/error-dictionary.ts
 * @description THE REINFORCED ERROR CONSTITUTION (SSOT) - V5.0 [SCR-2026-099]
 * [SCR-099]: Injected ALREADY_VERIFIED and structural error codes.
 */

export interface ErrorEntry {
  title: string;
  description: string;
  guidance: string;
}

export const SOVEREIGN_ERROR_DICTIONARY: Record<string, ErrorEntry> = {
  // --- 🛡️ Financial & Handshake Errors ---
  VOUCHER_ID_REQUIRED: {
    title: "السند الرقمي مفقود",
    description: "لا يمكن إرسال إقرار الدفع دون توليد بصمة السند الموحد.",
    guidance: "يرجى إعادة المحاولة من شاشة الدفع لتوليد الكود الموحد.",
  },
  ALREADY_VERIFIED: {
    title: "تم الختم مسبقاً",
    description: "هذا الحجز تمَّ ختمه وتأكيده مسبقاً في السجل الجنائي للمنصة.",
    guidance: "أيها القائد، الحجز مؤكد بالفعل. لا حاجة لتكرار عملية التحقق لضمان سلامة المقاعد.",
  },
  ALREADY_CONFIRMED: {
    title: "عملية مكررة",
    description: "تم رصد محاولة تأكيد حجز مُعالج مسبقاً.",
    guidance: "الحجز سليم ومؤكد، يمكنك المتابعة في قائمة الرحلات النشطة.",
  },
  FINANCIAL_CONTRADICTION: {
    title: "تعارض مالي",
    description: "تم رصد محاولة ختم حجز في حالة غير صالحة (مثلاً حجز ملغى).",
    guidance: "يرجى مراجعة حالة الحجز في صندوق المهام قبل الإنفاذ.",
  },

  // --- 🛡️ Auth & Security Errors ---
  "PERMISSION-DENIED": {
    title: "وصول غير مصرح به",
    description: "قواعد الأمان تمنع إتمام هذه العملية للرتبة الحالية.",
    guidance: "عذراً، لا تمتلك الصلاحية الكافية لهذا الإجراء السيادي.",
  },
  UNAUTHENTICATED: {
    title: "انقطاع النبض الرقمي",
    description: "يجب تسجيل الدخول مرة أخرى للتحقق من الأختام.",
    guidance: "انتهت صلاحية جلسة العمل، يرجى الخروج والعودة مجدداً.",
  },
  INTERNAL: {
    title: "خلل في النخاع السحابي",
    description: "حدث خطأ داخلي غير متوقع في معالج البيانات السحابي.",
    guidance: "أيها القائد، تم توثيق الخلل في الصندوق الأسود. يرجى المحاولة بعد 30 ثانية.",
  },
  DEFAULT: {
    title: "توقف سيادي غير معروف",
    description: "سلوك تقني غير متوقع تمَّ رصده.",
    guidance: "يرجى تحديث الصفحة، وإذا استمرت المشكلة، أبلغ المبرمجين فوراً.",
  },
};

/**
 * getErrorMessage
 * [SCR-099]: Enhanced Intelligence. Maps server errors to dictionary entries.
 */
export function getErrorMessage(error: any, fallback: string): string {
  if (!error) return fallback;

  const message = (error.message || "").toUpperCase();

  if (message.includes("ALREADY_VERIFIED") || message.includes("ALREADY_CONFIRMED")) 
    return SOVEREIGN_ERROR_DICTIONARY["ALREADY_VERIFIED"].description;
    
  if (message.includes("VOUCHER")) 
    return SOVEREIGN_ERROR_DICTIONARY["VOUCHER_ID_REQUIRED"].description;

  for (const key of Object.keys(SOVEREIGN_ERROR_DICTIONARY)) {
    if (message.includes(key)) {
      return SOVEREIGN_ERROR_DICTIONARY[key].description;
    }
  }

  const code = typeof error === "string" ? error : error.code || "";
  const cleanCode = code.toString().replace("functions/", "").replace("auth/", "").toUpperCase();

  if (SOVEREIGN_ERROR_DICTIONARY[cleanCode]) {
    return SOVEREIGN_ERROR_DICTIONARY[cleanCode].title;
  }

  return fallback;
}
