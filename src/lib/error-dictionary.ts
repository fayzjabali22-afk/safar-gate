/**
 * @file src/lib/error-dictionary.ts
 * @description PROTOCOL 43: The Sovereign Error & Guidance Constitution (SSOT).
 * Strictly maps error codes to human-centric actionable guidance.
 * [SCR-053]: Expanded with cloud and auth failure scenarios.
 */

export interface ErrorEntry {
  title: string;
  description: string;
  guidance: string;
}

export const SOVEREIGN_ERROR_DICTIONARY: Record<string, ErrorEntry> = {
  // --- 🛡️ Agent Sector Errors ---
  'MISSING_DATA_OR_PASSENGERS': {
    title: 'بيانات الركاب ناقصة',
    description: 'توقف سيادي: لم يتم العثور على مصفوفة الركاب الكاملة.',
    guidance: 'عذراً أيها الوكيل، يبدو أنك نسيت ملء بيانات أحد الركاب أو لم تدخل الرقم الوطني المكون من 10 خانات.'
  },
  'ALREADY-EXISTS': {
    title: 'الحساب موجود مسبقاً',
    description: 'البريد الإلكتروني المدخل مستخدم بالفعل في سجل القلعة.',
    guidance: 'أيها القائد، هذا الكادر مسجل مسبقاً. يرجى مراجعة سجل الكوادر للتأكد من هويته.'
  },
  'PERMISSION-DENIED': {
    title: 'وصول غير مصرح به',
    description: 'قواعد الأمان تمنع إتمام هذه العملية للرتبة الحالية.',
    guidance: 'عذراً، لا تمتلك الصلاحية الكافية لهذا الإجراء. يرجى التواصل مع الإدارة العليا.'
  },
  'UNAUTHENTICATED': {
    title: 'انقطاع الاتصال بالقلعة',
    description: 'يجب تسجيل الدخول مرة أخرى لإتمام العملية.',
    guidance: 'انتهت صلاحية جلسة العمل، يرجى الخروج والعودة مجدداً بختم الدخول.'
  },
  'INVALID-ARGUMENT': {
    title: 'بيانات غير مقبولة سحابياً',
    description: 'البيانات المرسلة لا تتوافق مع معايير النخاع السحابي.',
    guidance: 'يرجى مراجعة الحقول المدخلة، تأكد من صحة تنسيق البريد والأرقام الوطنية.'
  },
  'INTERNAL': {
    title: 'خلل في النخاع السحابي',
    description: 'حدث خطأ داخلي غير متوقع في معالج البيانات.',
    guidance: 'أيها القائد، نعتذر عن هذا الاضطراب. تم توثيق الخلل في الصندوق الأسود، يرجى المحاولة بعد 30 ثانية.'
  },
  'DEFAULT': {
    title: 'توقف سيادي غير معروف',
    description: 'سلوك تقني غير متوقع.',
    guidance: 'رصدنا حركة غير مفهومة. يرجى تحديث الصفحة، وإذا استمرت المشكلة، أخبرنا فوراً.'
  }
};

export const ERROR_CODES = {
  ERR_AGENT_ARCHIVE_FETCH: {
    ar: "تعذر الاتصال بالخزينة التاريخية. يرجى المحاولة لاحقاً.",
    en: "Could not connect to the historical vault. Please try again later."
  }
};

export function getSovereignError(errorCode: string | undefined | null) {
  if (!errorCode) return SOVEREIGN_ERROR_DICTIONARY['DEFAULT'];
  
  // Clean prefix like 'functions/' or 'auth/'
  const cleanCode = errorCode.toString()
    .replace('functions/', '')
    .replace('auth/', '')
    .toUpperCase();
    
  return SOVEREIGN_ERROR_DICTIONARY[cleanCode] || SOVEREIGN_ERROR_DICTIONARY['DEFAULT'];
}

export function getErrorMessage(error: any, fallback: string): string {
  if (!error) return fallback;
  const code = typeof error === 'string' ? error : (error.code || error.message);
  const entry = getSovereignError(code);
  
  if (entry === SOVEREIGN_ERROR_DICTIONARY['DEFAULT'] && fallback) return fallback;
  return entry.title;
}
