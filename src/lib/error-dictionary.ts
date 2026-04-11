/**
 * @file src/lib/error-dictionary.ts
 * @description THE REINFORCED ERROR CONSTITUTION (SSOT) - V3.0 [SCR-054]
 * [SCR-054]: Deep extraction logic to resolve cloud message keys.
 */

export interface ErrorEntry {
  title: string;
  description: string;
  guidance: string;
}

export const SOVEREIGN_ERROR_DICTIONARY: Record<string, ErrorEntry> = {
  // --- 🛡️ Agent & Staff Recruitment Errors ---
  'MISSING_DATA_OR_PASSENGERS': {
    title: 'بيانات غير مكتملة',
    description: 'توقف سيادي: لم يتم العثور على مصفوفة البيانات الكاملة (الاسم، البريد، أو الرقم الوطني).',
    guidance: 'أيها القائد، يرجى التأكد من ملء كافة الحقول، وخاصة الرقم الوطني المكون من 10 خانات.'
  },
  'EMAIL_ALREADY_EXISTS': {
    title: 'الحساب موجود مسبقاً',
    description: 'البريد الإلكتروني المولد أو المدخل مستخدم بالفعل في سجلات القلعة.',
    guidance: 'هذا الموظف مسجل مسبقاً، يرجى مراجعة سجل الكوادر للتأكد من هويته.'
  },
  'INVALID_NATIONAL_ID': {
    title: 'الرقم الوطني غير صالح',
    description: 'يجب أن يتكون الرقم الوطني من 10 خانات رقمية دقيقة.',
    guidance: 'يرجى مراجعة خانة الرقم الوطني والتأكد من عدم وجود رموز أو نقص في الأرقام.'
  },
  'PERMISSION-DENIED': {
    title: 'وصول غير مصرح به',
    description: 'قواعد الأمان تمنع إتمام هذه العملية للرتبة الحالية.',
    guidance: 'عذراً، لا تمتلك الصلاحية الكافية لهذا الإجراء السيادي.'
  },
  'UNAUTHENTICATED': {
    title: 'انقطاع النبض الرقمي',
    description: 'يجب تسجيل الدخول مرة أخرى للتحقق من الأختام.',
    guidance: 'انتهت صلاحية جلسة العمل، يرجى الخروج والعودة مجدداً.'
  },
  'INTERNAL': {
    title: 'خلل في النخاع السحابي',
    description: 'حدث خطأ داخلي غير متوقع في معالج البيانات السحابي.',
    guidance: 'أيها القائد، تم توثيق الخلل في الصندوق الأسود. يرجى المحاولة بعد 30 ثانية.'
  },
  'DEFAULT': {
    title: 'توقف سيادي غير معروف',
    description: 'سلوك تقني غير متوقع تمَّ رصده.',
    guidance: 'يرجى تحديث الصفحة، وإذا استمرت المشكلة، أبلغ المبرمجين فوراً.'
  }
};

export const ERROR_CODES = {
  ERR_AGENT_ARCHIVE_FETCH: {
    ar: "تعذر الاتصال بالخزينة التاريخية. يرجى المحاولة لاحقاً.",
    en: "Could not connect to the historical vault. Please try again later."
  }
};

/**
 * getErrorMessage
 * [SCR-054]: Intelligent extraction. Checks both code and internal message keys.
 */
export function getErrorMessage(error: any, fallback: string): string {
  if (!error) return fallback;

  // 1. Extract potential key from message (Cloud Functions often wrap codes in message)
  const message = (error.message || '').toUpperCase();
  for (const key of Object.keys(SOVEREIGN_ERROR_DICTIONARY)) {
    if (message.includes(key)) {
      return SOVEREIGN_ERROR_DICTIONARY[key].description;
    }
  }

  // 2. Fallback to code mapping
  const code = typeof error === 'string' ? error : (error.code || '');
  const cleanCode = code.toString()
    .replace('functions/', '')
    .replace('auth/', '')
    .toUpperCase();
    
  if (SOVEREIGN_ERROR_DICTIONARY[cleanCode]) {
    return SOVEREIGN_ERROR_DICTIONARY[cleanCode].title;
  }
  
  return fallback;
}
