/**
 * @file src/lib/error-dictionary.ts
 * @description THE REINFORCED ERROR CONSTITUTION (SSOT) - V4.0 [SCR-2026-064]
 * [SCR-064]: Injected Handshake & Financial Matrix error codes.
 * Ensures the system has a single, authoritative voice for all ruptures.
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
    description: "هذا الحجز تمَّ ختمه وتأكيده مسبقاً في السجل الجنائي.",
    guidance: "أيها القائد، الحجز مؤكد بالفعل. لا حاجة لتكرار عملية التحقق.",
  },
  FINANCIAL_CONTRADICTION: {
    title: "تعارض مالي",
    description: "تم رصد محاولة ختم حجز في حالة غير صالحة (مثلاً حجز ملغى).",
    guidance: "يرجى مراجعة حالة الحجز في صندوق المهام قبل الإنفاذ.",
  },
  INSUFFICIENT_DEPOSIT: {
    title: "نقص في العربون",
    description: "القيمة المدخلة في السند لا تطابق الحد الأدنى لسياسة القطاع.",
    guidance: "تأكد من تحويل المبلغ الموضح في الفاتورة المعتمدة.",
  },

  // --- 🛡️ Agent & Staff Recruitment Errors ---
  MISSING_DATA_OR_PASSENGERS: {
    title: "بيانات غير مكتملة",
    description: "توقف سيادي: لم يتم العثور على مصفوفة البيانات الكاملة (الاسم، البريد، أو الرقم الوطني).",
    guidance: "أيها القائد، يرجى التأكد من ملء كافة الحقول، وخاصة الرقم الوطني المكون من 10 خانات.",
  },
  EMAIL_ALREADY_EXISTS: {
    title: "الحساب موجود مسبقاً",
    description: "البريد الإلكتروني المولد أو المدخل مستخدم بالفعل في سجلات القلعة.",
    guidance: "هذا الموظف مسجل مسبقاً، يرجى مراجعة سجل الكوادر للتأكد من هويته.",
  },
  INVALID_NATIONAL_ID: {
    title: "الرقم الوطني غير صالح",
    description: "يجب أن يتكون الرقم الوطني من 10 خانات رقمية دقيقة.",
    guidance: "يرجى مراجعة خانة الرقم الوطني والتأكد من عدم وجود رموز أو نقص في الأرقام.",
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
 * [SCR-064]: Enhanced Intelligence. Prioritizes Handshake codes.
 */
export function getErrorMessage(error: any, fallback: string): string {
  if (!error) return fallback;

  const message = (error.message || "").toUpperCase();

  // High-Priority Handshake Scan
  if (message.includes("ALREADY_VERIFIED")) return SOVEREIGN_ERROR_DICTIONARY["ALREADY_VERIFIED"].description;
  if (message.includes("VOUCHER")) return SOVEREIGN_ERROR_DICTIONARY["VOUCHER_ID_REQUIRED"].description;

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