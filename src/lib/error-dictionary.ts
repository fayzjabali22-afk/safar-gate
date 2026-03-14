// [SCR-876/877/878] Sovereign Error Dictionary (Human-Centric Mentor Update)
// Protocol 20: Unified SSOT Messages with Practical Guidance.

export interface ErrorEntry {
  title: string;
  description: string;
  guidance: string; // [SCR-876] New field for human action
}

export const SOVEREIGN_ERROR_DICTIONARY: Record<string, ErrorEntry> = {
  // --- 🛡️ Agent Sector Errors (Proxy Booking) ---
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
  'PROXY_DUPLICATE_PASSENGER': {
    title: 'هذا المسافر محجوز مسبقاً',
    description: 'خرق قانون الرحلة الواحدة للمسافر.',
    guidance: 'النظام يشير إلى أن هذا المسافر يمتلك حجزاً نشطاً بالفعل في رحلة أخرى. لا يمكن تكرار الحجز لنفس الشخص في وقت واحد لضمان النزاهة.'
  },
  'PROXY_CAPACITY_MISMATCH': {
    title: 'المركبة لا تستوعب الركاب',
    description: 'عدد الركاب يتجاوز السعة المسموحة للمركبة المختارة.',
    guidance: 'عدد الركاب الذين أدخلتهم أكبر من المقاعد المتاحة في مركبة الكابتن. يرجى تقليل عدد الركاب أو اختيار كابتن يمتلك حافلة أكبر.'
  },
  'AGENT_TARGET_LOCKED': {
    title: 'الهدف مغلق حالياً',
    description: 'تعذر تحديث عداد الإنجازات.',
    guidance: 'أيها الوكيل، النظام يقوم حالياً بمزامنة بياناتك المالية. يرجى الانتظار لحظات حتى تظهر نتائج رحلاتك الأخيرة في العداد.'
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
  'BALANCE_EXHAUSTED': {
    title: 'رصيد متجر الطاقة نفذ',
    description: 'لا يمكن قبول رحلات جديدة بدون رصيد اشتراك.',
    guidance: 'كابتن العزيز، رصيدك الحالي لا يسمح باستقبال رحلات جديدة. يرجى التوجه فوراً لشاشة (المحفظة) وشحن رصيدك لتستمر عروضك بالظهور للركاب.'
  },
  'CARRIER_BUSY': {
    title: 'أنت مشغول برحلة أخرى',
    description: 'تداخل في مواعيد الرحلات النشطة.',
    guidance: 'لديك رحلة جارية الآن في نفس التوقيت. دستور (سفريات) يمنع تشتت الناقل؛ أنهِ رحلتك الحالية أولاً لتتمكن من الانطلاق في المهمة التالية.'
  },

  // --- 🧳 Traveler Specific Guidance [SCR-877] ---
  'ACTIVE_BOOKING_EXISTS': {
    title: 'لديك حجز نشط بالفعل',
    description: 'خرق قانون الرحلة الواحدة للمسافر.',
    guidance: 'أيها المسافر، دستور سفريات يمنع تعدد الحجوزات النشطة في وقت واحد. يرجى إتمام رحلتك الحالية أو إلغاؤها قبل محاولة حجز رحلة جديدة.'
  },
  'INSUFFICIENT_SEATS': {
    title: 'المقاعد المتبقية غير كافية',
    description: 'نفاد المخزون أثناء محاولة الحجز.',
    guidance: 'عذراً، يبدو أن مسافراً آخر حجز المقاعد الأخيرة قبل قليل. يرجى العودة للرادار والبحث عن رحلة بديلة أو إنشاء طلب خاص لجذب الناقلين.'
  },
  'TOKEN_EXPIRED': {
    title: 'انتهت صلاحية رابط التحقق',
    description: 'الختم الرقمي لم يعد صالحاً للاستخدام.',
    guidance: 'أيها المسافر، لقد مر وقت طويل على طلب الحجز. لأمانك، انتهت صلاحية الرابط. يرجى العودة لصفحة الرحلة والضغط على (احجز الآن) مرة أخرى للحصول على ختم جديد.'
  },
  'PAYMENT_PROOF_MISSING': {
    title: 'أين وصل الدفع؟',
    description: 'محاولة تأكيد الحجز بدون رفع صورة التحويل.',
    guidance: 'لكي يطمئن الكابتن ويؤكد حجزك، يجب عليك الضغط على زر (رفع الوصل) وإرفاق صورة عملية التحويل (كليك أو كاش). هذا يحمي حقك ويضمن مكانك في الرحلة.'
  },

  // --- 🌐 Global Fallback ---
  'internal': {
    title: 'اضطراب في عقل السحابة',
    description: 'حدث خطأ داخلي غير متوقع.',
    guidance: 'حدث خلل فني بسيط في أنظمة جوجل. لا تقلق، بياناتك آمنة. يرجى إغلاق النافذة والمحاولة مرة أخرى بعد ثوانٍ قليلة.'
  },
  'permission-denied': {
    title: 'الوصول مرفوض',
    description: 'قواعد البيانات تمنع القراءة أو الكتابة.',
    guidance: 'عذراً، نظام الحماية يمنعك من الوصول لهذه البيانات حالياً. تأكد من أنك سجلت دخولك بشكل صحيح.'
  },
  'UNKNOWN_ERROR': {
    title: 'رمز غير معروف',
    description: 'سلوك تقني غير متوقع.',
    guidance: 'رصدنا حركة غير مفهومة. يرجى تحديث الصفحة، وإذا استمرت المشكلة، أخبرنا عبر الدعم الفني فوراً.'
  }
};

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

export function getSovereignError(errorCode: string | undefined | null) {
  if (!errorCode) return SOVEREIGN_ERROR_DICTIONARY['UNKNOWN_ERROR'];
  const cleanCode = errorCode.replace('functions/', '').toUpperCase();
  return SOVEREIGN_ERROR_DICTIONARY[cleanCode] || {
    title: 'توقف سيادي',
    description: `[${cleanCode}] - يرجى مراجعة المدخلات الميدانية.`,
    guidance: 'يرجى مراجعة الخطوة السابقة أو التواصل مع الدعم التقني إذا استمر هذا التوقف.'
  };
}
