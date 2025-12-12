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
      { text: "من هنا يمكنك تأسيس رحلة جديدة في أي وقت. هذا هو الإجراء الأساسي في لوحة تحكمك.", selector: "#new-trip-button" },
      { text: "هذه هي إحصائياتك السريعة، تعطيك لمحة عن أدائك.", selector: ".accordion-content" },
      { text: "من هنا يمكنك الوصول السريع إلى أهم أقسام لوحة التحكم.", selector: ".grid.gap-4.md\\:grid-cols-1.lg\\:grid-cols-3" },
      { text: "وهنا تظهر تعليمات الدفع التي سيراها المسافرون عند الحجز معك.", selector: ".shadow-lg" },
    ],
  },
  carrier_opportunities: {
    id: 'carrier_opportunities',
    title: "جولة في سوق الطلبات",
    audience: "carrier",
    steps: [
      { text: "من هنا يمكنك فلترة الطلبات لتظهر فقط تلك التي تطابق خط سيرك المفضل.", selector: "#filter-switch" },
      { text: "هذه هي سعة مركبتك المسجلة، الطلبات التي تتجاوز هذه السعة ستُفلتر تلقائياً.", selector: ".flex.items-center.justify-center.sm\\:justify-end.gap-2.text-sm.font-bold.bg-card.p-3.rounded-lg.border.text-primary" },
      { text: "هذه بطاقة طلب من مسافر. تحتوي على كل تفاصيل الرحلة المطلوبة.", selector: ".flex.flex-col.sm\\:flex-row.sm\\:items-center.sm\\:justify-between" },
      { text: "عندما تكون مستعداً، اضغط هنا لتقديم عرضك المالي لهذا الطلب.", selector: ".flex-shrink-0 .w-full.sm\\:w-auto" },
    ],
  },
  traveler_dashboard: {
    id: 'traveler_dashboard',
    title: "جولة في لوحة التحكم",
    audience: "traveler",
    steps: [
      { text: "هذه هي لوحة البحث الرئيسية. ابدأ بتحديد وجهتك للبحث عن رحلات.", selector: ".w-full.shadow-lg.rounded-lg.mb-8.bg-card" },
      { text: "يمكنك البحث عن رحلات جميع الناقلين، أو تحديد ناقل معين من هنا.", selector: ".grid.grid-cols-1.sm\\:grid-cols-2.gap-2" },
      { text: "إذا لم تجد رحلة مناسبة، يمكنك دائماً إرسال طلب إلى السوق ليراه جميع الناقلين.", selector: ".mt-8.text-center button" },
      { text: "هنا ستظهر الرحلات المجدولة المتاحة التي تطابق بحثك.", selector: ".space-y-8" },
    ],
  },
  payment_process: {
    id: 'payment_process',
    title: "شرح عملية الدفع",
    audience: "traveler",
    steps: [
        { text: "عندما يوافق الناقل على طلب حجزك، ستنتقل حالة الحجز إلى 'بانتظار دفع العربون'.", selector: ".border-orange-500" },
        { text: "ستظهر لك نافذة تحتوي على التفاصيل المالية وتعليمات الدفع الخاصة بالناقل (مثل رقم محفظة إلكترونية).", selector: ".border-orange-500" },
        { text: "قم بتحويل مبلغ العربون المحدد مباشرة إلى الناقل باستخدام المعلومات المتوفرة.", selector: ".p-4.border.rounded-lg.bg-background.relative" },
        { text: "بعد التحويل، اضغط على زر 'تم التحويل، أكّد الحجز' ليتم حجز مقاعدك نهائياً.", selector: ".w-full.sm\\:w-auto.min-w-\\[180px\\]" },
        { text: "تذكر: المنصة وسيط، والتحويل المالي مسؤوليتك المباشرة مع الناقل.", selector: ".bg-black.text-white.border-destructive" },
    ]
  },
  admin_dashboard: {
    id: 'admin_dashboard',
    title: 'مرحباً بك في لوحة تحكم المدير',
    audience: 'admin',
    steps: [
        { text: "هذه هي لوحة التحكم الرئيسية، حيث يمكنك الحصول على نظرة شاملة على عمليات النظام.", selector: "h1" },
        { text: "البطاقات في الأعلى تعرض لك إحصائيات سريعة حول أعداد المستخدمين والرحلات.", selector: ".grid.gap-4.md\\:grid-cols-2.lg\\:grid-cols-4" },
        { text: "في الأسفل، يمكنك رؤية آخر الرحلات المسجلة.", selector: ".lg\\:col-span-4" },
        { text: "وهنا آخر المستخدمين الذين انضموا للنظام.", selector: ".lg\\:col-span-3" },
        { text: "استخدم القائمة الجانبية للتنقل بين شاشات الإدارة المختلفة.", selector: "aside nav" },
    ]
  },
  admin_users: {
    id: 'admin_users',
    title: 'إدارة المستخدمين',
    audience: 'admin',
    steps: [
        { text: "من هذه الشاشة يمكنك عرض جميع المستخدمين في النظام، سواء كانوا مسافرين أو ناقلين.", selector: ".w-full.caption-bottom.text-sm" },
        { text: "يمكنك البحث عن مستخدم معين أو فلترة القائمة بناءً على الدور أو الحالة.", selector: "thead" },
        { text: "من قائمة الإجراءات، ستتمكن قريباً من تفعيل أو تجميد حسابات المستخدمين.", selector: "tbody tr:first-child td:last-child" },
    ]
  },
};
