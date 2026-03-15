/**
 * @file src/lib/error-dictionary.ts
 * @description PROTOCOL 43: The Sovereign Error & Guidance Constitution (SSOT).
 * Strictly maps error codes to human-centric actionable guidance.
 * [SC-905]: Injected getErrorMessage helper to enforce Protocol 20 (Anti-Silent Errors).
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
    guidance: 'عذراً أيها الوكيل، يبدو أنك نسيت ملء بيانات أحد الركاب أو لم تحدد المسار في الرادار. يرجى التأكد من تعبئة كافة الحقول المطلوبة قبل الضغط على زر الحجز.'
  },
  'UNAUTHORIZED_ACCESS': {
    title: 'دخول غير مصرح به',
    description: 'قواعد الأمان تمنع إتمام هذه العملية للرتبة الحالية.',
    guidance: 'عذراً، لا تمتلك الصلاحية الكافية لهذا الإجراء. إذا كنت تعتقد أن هذا خطأ، يرجى التواصل مع الإدارة المركزية لتحديث ختمك الرقمي.'
  },
  'AGENT_CAPACITY_OVERFLOW': {
    title: 'تجاوز سعة الحافلة',
    description: 'محاولة حجز ركاب أكثر من المقاعد المتوفرة.',
    guidance: 'عذراً كابتن، الرحلة المختارة لا تملك مقاعد كافية لهذا العدد. يرجى تقليل عدد الركاب أو البحث عن رحلة أخرى بسعة أكبر عبر الرادار.'
  },
  'INCOMPLETE_PASSENGER_PROFILE': {
    title: 'ملف المسافر ناقص',
    description: 'بيانات الهوية أو الهاتف مفقودة.',
    guidance: 'لكي تكتمل العملية السيادية، يجب إدخال اسم المسافر الرباعي ورقم هاتفه بشكل صحيح. يرجى مراجعة الخانات الحمراء.'
  },
  
  // --- 🚗 Carrier Specific Guidance ---
  'CARRIER_BUSY': {
    title: 'أنت مشغول برحلة أخرى',
    description: 'تداخل في مواعيد الرحلات النشطة.',
    guidance: 'لديك رحلة جارية الآن في نفس التوقيت. دستور (سفريات) يمنع تشتت الناقل؛ أنهِ رحلتك الحالية أولاً لتتمكن من الانطلاق في المهمة التالية.'
  },

  // --- 🧳 Traveler Specific Guidance ---
  'ACTIVE_BOOKING_EXISTS': {
    title: 'لديك حجز نشط بالفعل',
    description: 'خرق قانون الرحلة الواحدة للمسافر.',
    guidance: 'أيها المسافر، دستور سفريات يمنع تعدد الحجوزات النشطة في وقت واحد. يرجى إتمام رحلتك الحالية أو إلغاؤها قبل محاولة حجز رحلة جديدة.'
  },
  'TOKEN_EXPIRED': {
    title: 'انتهت صلاحية رابط التحقق',
    description: 'الختم الرقمي لم يعد صالحاً للاستخدام.',
    guidance: 'أيها المسافر، لقد مر وقت طويل على طلب الحجز. لأمانك، انتهت صلاحية الرابط. يرجى العودة لصفحة الرحلة والضغط على (احجز الآن) مرة أخرى للحصول على ختم جديد.'
  },

  // --- 🌐 Global Fallback ---
  'internal': {
    title: 'اضطراب في عقل السحابة',
    description: 'حدث خطأ داخلي غير متوقع.',
    guidance: 'حدث خلل فني بسيط في أنظمة جوجل. لا تقلق، بياناتك آمنة. يرجى إغلاق النافذة والمحاولة مرة أخرى بعد ثوانٍ قليلة.'
  },
  'DEFAULT': {
    title: 'توقف سيادي',
    description: 'سلوك تقني غير متوقع.',
    guidance: 'رصدنا حركة غير مفهومة. يرجى تحديث الصفحة، وإذا استمرت المشكلة، أخبرنا عبر الدعم الفني فوراً.'
  }
};

export const ERROR_CODES = {
  ERR_AGENT_ARCHIVE_FETCH: {
    ar: "تعذر الاتصال بالخزينة التاريخية. يرجى المحاولة لاحقاً.",
    en: "Could not connect to the historical vault. Please try again later."
  }
};

/**
 * Resolves an error code to its Sovereign Constitution entry.
 */
export function getSovereignError(errorCode: string | undefined | null) {
  if (!errorCode) return SOVEREIGN_ERROR_DICTIONARY['DEFAULT'];
  const cleanCode = errorCode.toString().replace('functions/', '').toUpperCase();
  return SOVEREIGN_ERROR_DICTIONARY[cleanCode] || SOVEREIGN_ERROR_DICTIONARY['DEFAULT'];
}

/**
 * Returns a human-readable error title based on the error code.
 * Used to fulfill Protocol 20 (Anti-Silent Errors).
 */
export function getErrorMessage(error: any, fallback: string): string {
  if (!error) return fallback;
  const code = typeof error === 'string' ? error : (error.code || error.message);
  const entry = getSovereignError(code);
  // If we got the default and it's just 'Sovereign Stop', prioritize fallback if specific
  if (entry === SOVEREIGN_ERROR_DICTIONARY['DEFAULT'] && fallback) return fallback;
  return entry.title;
}
