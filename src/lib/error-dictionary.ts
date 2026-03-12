// [SCR-850] Sovereign Error Dictionary (Protocol 20: Unified SSOT Messages)

export const SOVEREIGN_ERROR_DICTIONARY: Record<string, { title: string; description: string }> = {
  // --- 🛡️ Agent Sector Errors (Proxy Booking) ---
  'MISSING_DATA_OR_PASSENGERS': {
    title: 'نقص في الهوية السيادية',
    description: 'توقف سيادي: بيانات مصفوفة الركاب غير مكتملة أو لم يتم توريث المسار من الرادار. يرجى مراجعة إدخالات الهوية.'
  },
  'UNAUTHORIZED_ACCESS': {
    title: 'رفض أمني (Protocol 30)',
    description: 'لا تمتلك الصلاحيات السيادية (ختم الوكيل) لتنفيذ هذا الإجراء في السحابة.'
  },
  'PROXY_DUPLICATE_PASSENGER': {
    title: 'خرق قانون الرحلة الواحدة',
    description: 'المسافر المُدخل يمتلك حجزاً نشطاً بالفعل. يمنع النظام الحجز المزدوج.'
  },
  'PROXY_CAPACITY_MISMATCH': {
    title: 'تجاوز السعة القصوى',
    description: 'عدد الركاب في المصفوفة يتجاوز السعة المسموحة لمركبة الكابتن المختار.'
  },
  
  // --- 🌐 Global Fallback ---
  'internal': {
    title: 'تعثر في النواة السحابية',
    description: 'حدث خطأ داخلي في معالجة الطلب. تم تسجيل الحادثة في الأرشيف الأمني.'
  },
  'permission-denied': {
    title: 'رفض الوصول السحابي',
    description: 'قواعد الأمان تمنع إتمام هذه العملية. يرجى مراجعة الصلاحيات الممنوحة.'
  },
  'UNKNOWN_ERROR': {
    title: 'رمز غير معروف',
    description: 'تم رصد سلوك غير متوقع. يرجى إعادة المحاولة أو التواصل مع الدعم التقني.'
  }
};

/**
 * [CMD-AGT-001] القاموس السيادي الموسع - جلسة الصباح [SCR-860]
 */
export const ERROR_CODES = {
  ERR_SEATS_SNATCHED: {
    ar: "عذراً، تم حجز المقاعد المتبقية للتو من وكيل آخر في نفس اللحظة.",
    en: "Sorry, the remaining seats were just booked by another agent."
  },
  ERR_AGENT_ARCHIVE_FETCH: {
    ar: "تعذر الاتصال بالخزينة التاريخية. يرجى المحاولة لاحقاً.",
    en: "Could not connect to the historical vault. Please try again later."
  },
  ERR_RADAR_SYNC_FAIL: {
    ar: "فشل مزامنة رادار الاستكشاف مع الذاكرة الصلبة.",
    en: "Failed to sync exploration radar with solid memory."
  }
};

/**
 * دالة استرجاع الخطأ السيادي (SSOT Error Resolver)
 */
export function getSovereignError(errorCode: string | undefined | null) {
  if (!errorCode) return SOVEREIGN_ERROR_DICTIONARY['UNKNOWN_ERROR'];
  
  // تنظيف كود الخطأ القادم من Firebase
  const cleanCode = errorCode.replace('functions/', '').toUpperCase();
  
  return SOVEREIGN_ERROR_DICTIONARY[cleanCode] || {
    title: 'توقف سيادي',
    description: `[${cleanCode}] - يرجى مراجعة المدخلات الميدانية.`
  };
}
