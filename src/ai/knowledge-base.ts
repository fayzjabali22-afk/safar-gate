/**
 * @file src/ai/knowledge-base.ts
 * @description The Knowledge Core for the Contextual Guide.
 * This file acts as the "memory" of the AI, containing all the hardcoded
 * instructional guides for various system processes.
 */

export interface GuideStep {
  text: string;
  selector: string; // CSS selector for highlighting the element
}

export interface Guide {
  id: string;
  title: string;
  audience: 'carrier' | 'traveler' | 'admin';
  steps: GuideStep[];
}

// The master object containing all guides.
// The key is a unique context identifier.
export const knowledgeBase: Record<string, Guide> = {
  carrier_dashboard: {
    id: 'carrier_dashboard',
    title: "جولة في لوحة القيادة",
    audience: "carrier",
    steps: [
      { text: "استخدم هذا الزر لتأسيس رحلة جديدة في أي وقت.", selector: "#new-trip-button" },
      { text: "هذه هي إحصائياتك السريعة، تعطيك لمحة عن أدائك.", selector: "[data-id='carrier-stats-accordion']" },
      { text: "من هنا يمكنك الوصول السريع إلى أهم أقسام لوحة التحكم.", selector: "[data-id='carrier-quick-actions']" },
      { text: "وهنا تظهر تعليمات الدفع التي سيراها المسافرون عند الحجز معك.", selector: "[data-id='carrier-payment-instructions']" },
    ],
  },
  carrier_opportunities: {
    id: 'carrier_opportunities',
    title: "جولة في سوق الطلبات",
    audience: "carrier",
    steps: [
      { text: "من هنا يمكنك فلترة الطلبات لتظهر فقط تلك التي تطابق خط سيرك المفضل.", selector: "#filter-switch" },
      { text: "هذه هي سعة مركبتك المسجلة، الطلبات التي تتجاوز هذه السعة ستُفلتر تلقائياً.", selector: "#carrier-capacity-display" },
      { text: "هذه بطاقة طلب من مسافر. تحتوي على كل تفاصيل الرحلة المطلوبة.", selector: ".request-card-item:first-child" },
      { text: "عندما تكون مستعداً، اضغط هنا لتقديم عرضك المالي لهذا الطلب.", selector: ".request-card-item:first-child .offer-button" },
    ],
  },
  traveler_dashboard: {
    id: 'traveler_dashboard',
    title: "جولة في لوحة التحكم",
    audience: "traveler",
    steps: [
      { text: "هذه هي لوحة البحث الرئيسية. ابدأ بتحديد وجهتك للبحث عن رحلات.", selector: "#search-card" },
      { text: "يمكنك البحث عن رحلات جميع الناقلين، أو تحديد ناقل معين من هنا.", selector: "#search-mode-tabs" },
      { text: "إذا لم تجد رحلة مناسبة، يمكنك دائماً إرسال طلب إلى السوق ليراه جميع الناقلين.", selector: "#create-request-button" },
      { text: "هنا ستظهر الرحلات المجدولة المتاحة التي تطابق بحثك.", selector: "#trip-results-accordion" },
    ],
  },
  payment_process: {
    id: 'payment_process',
    title: "شرح عملية الدفع",
    audience: "traveler",
    steps: [
        { text: "عندما يوافق الناقل على طلب حجزك، ستنتقل حالة الحجز إلى 'بانتظار دفع العربون'.", selector: ".pending-payment-card" },
        { text: "ستظهر لك نافذة تحتوي على التفاصيل المالية وتعليمات الدفع الخاصة بالناقل (مثل رقم محفظة إلكترونية).", selector: ".pending-payment-card" },
        { text: "قم بتحويل مبلغ العربون المحدد مباشرة إلى الناقل باستخدام المعلومات المتوفرة.", selector: "#payment-instructions-display" },
        { text: "بعد التحويل، اضغط على زر 'تم التحويل، أكّد الحجز' ليتم حجز مقاعدك نهائياً.", selector: "#confirm-payment-button" },
        { text: "تذكر: المنصة وسيط، والتحويل المالي مسؤوليتك المباشرة مع الناقل.", selector: ".important-notice" },
    ]
  },
  admin_dashboard: {
    id: 'admin_dashboard',
    title: 'مرحباً بك في لوحة تحكم المدير',
    audience: 'admin',
    steps: [
        { text: "هذه هي لوحة التحكم الرئيسية، حيث يمكنك الحصول على نظرة شاملة على عمليات النظام.", selector: "h1" },
        { text: "البطاقات في الأعلى تعرض لك إحصائيات سريعة حول أعداد المستخدمين والرحلات.", selector: "#admin-stats-cards" },
        { text: "في الأسفل، يمكنك رؤية آخر الرحلات المسجلة.", selector: "#recent-trips-card" },
        { text: "وهنا آخر المستخدمين الذين انضموا للنظام.", selector: "#recent-users-card" },
        { text: "استخدم القائمة الجانبية للتنقل بين شاشات الإدارة المختلفة.", selector: "aside nav" },
    ]
  },
  admin_users: {
    id: 'admin_users',
    title: 'إدارة المستخدمين',
    audience: 'admin',
    steps: [
        { text: "من هذه الشاشة يمكنك عرض جميع المستخدمين في النظام، سواء كانوا مسافرين أو ناقلين.", selector: "#users-table" },
        { text: "يمكنك البحث عن مستخدم معين أو فلترة القائمة بناءً على الدور أو الحالة.", selector: "#users-table thead" },
        { text: "من قائمة الإجراءات، ستتمكن قريباً من تفعيل أو تجميد حسابات المستخدمين.", selector: ".user-actions-menu:first" },
    ]
  },
};
