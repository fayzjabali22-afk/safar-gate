/**
 * @file src/lib/screen-maps.ts
 * @description THE SOVEREIGN SCREEN MANIFEST (STERILIZED - V2.0 - SCR-2026-043)
 * Protocol 16: Diamond Sterilization. Centralized UI awareness for AI.
 * Merged Traveler and Carrier maps for a Unified Intelligence Artery.
 */

export const SOVEREIGN_SCREEN_MAP: Record<string, string> = {
  // --- 🚗 Carrier Sector ---
  '/carrier': 'غرفة العمليات: نظرة شاملة على الرحلة القادمة وطلبات الحجز المعلقة. هنا يتم اتخاذ قرارات القبول الفوري.',
  '/carrier/trips': 'إدارة الرحلات: مركز التحكم في الرحلات النشطة. زر "البيان" يولد كشف الركاب الرسمي، وزر "إنهاء الرحلة" يغلق الملف الجنائي للرحلة.',
  '/carrier/bookings': 'صندوق المهام: مراجعة طلبات الحجز المباشرة ونقل الركاب من الزملاء.',
  '/carrier/Permanent': 'الشروط الدائمة: الهوية الفنية للمركبة وبيانات استلام الدفع السيادية (كليك/كاش).',
  '/carrier/archive': 'الأرشيف الميداني: السجل التاريخي للرحلات المنتهية والتقييمات.',

  // --- 🧳 Traveler Sector ---
  '/dashboard': 'رادار البحث: المحرك المركزي لإيجاد الرحلات المجدولة أو إنشاء طلبات خاصة لجذب الناقلين.',
  '/history': 'غرفة عمليات الحجز: تتبع حالة الطلبات (بانتظار العروض، بانتظار الدفع، تذكرة مؤكدة).',
  '/chats': 'مركز الاتصالات: المحادثات الموثقة بين المسافر والناقل لتنسيق اللوجستيات.',
  '/profile': 'الهوية الرقمية: إدارة البيانات الشخصية والاسم الرباعي المعتمد للعبور.',
  '/ticket': 'التذكرة الذكية: المستند الرسمي للعبور، يحتوي على رمز QR وبيانات الناقل المعتمد.',

  // --- 👑 Admin Sector ---
  '/admin': 'قمرة القيادة المركزية: الرؤية الاستخباراتية الشاملة لنمو القلعة ونبض الميدان.',
  '/admin/field': 'رادار الميدان: الرقابة والسيطرة على كافة المستخدمين (ناقلين ومسافرين) وإنفاذ العقوبات الجنائية.',
  '/admin/finance/ledger': 'الخزينة والديوان: الرقابة المالية العليا وتتبع كافة السندات والتدفقات السيادية.',
  '/admin/audit-logs': 'ديوان العدالة: السجل القانوني التاريخي لكافة القرارات السيادية المتخذة في النظام.',
  '/admin/dev': 'شاشة البرمجة: مرصد الصندوق الأسود لتتبع الانهيارات الجزيئية وإصلاح النخاع البرمجي.',
};

/**
 * @function getScreenContext
 * @description Resolves the current URL path to a functional UI description for the AI.
 */
export function getScreenContext(path: string): string {
  if (!path) return 'شاشة عامة في نظام سفريات.';
  
  // Strip locale and query params for mapping
  const cleanPath = path.split('?')[0].replace(/^\/(ar|en)/, '') || '/';
  
  // Handle dynamic routes like /ticket/[id] or /admin/users/[id]
  if (cleanPath.startsWith('/ticket/')) return SOVEREIGN_SCREEN_MAP['/ticket'];
  if (cleanPath.startsWith('/admin/staff/')) return 'ملف الكادر: تدقيق البيانات المالية والوظيفية والصلاحيات المهنية لموظف في القلعة.';
  if (cleanPath.startsWith('/admin/users/')) return 'الملف الجنائي للمنتسب: مراجعة سجل العمليات والتحقيق في سلوك المستخدم.';
  
  return SOVEREIGN_SCREEN_MAP[cleanPath] || 'شاشة تشغيلية في نظام سفريات.';
}
