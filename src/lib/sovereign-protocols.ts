/**
 * @file src/lib/sovereign-protocols.ts
 * @description THE GOVERNING LAWS OF THE FORTRESS (STERILIZED - V2.0 - SCR-102)
 * [SSOT]: Source of Truth for system mandates.
 * [SCR-102]: Injected Protocol 12 (Forensics) and Protocol 99 (Veto) into the registry.
 */

export interface Protocol {
  id: string;
  name: string;
  mandate: string;
  color: string;
}

export const SOVEREIGN_PROTOCOLS: Protocol[] = [
  {
    id: 'P111',
    name: 'حارس الأرشيف',
    mandate: 'الرجوع الإلزامي للأرشيف السيادي قبل كل نبضة تفكير لمنع التضارب الهندسي.',
    color: 'text-primary'
  },
  {
    id: 'P12',
    name: 'الفحص الجنائي',
    mandate: 'التحقيق الإجباري في تضارب الأدوار والديون التقنية قبل أي عملية إنفاذ.',
    color: 'text-blue-400'
  },
  {
    id: 'P14',
    name: 'الجراح الموضعي',
    mandate: 'الحقن الدقيق في السطور المحددة فقط مع الالتزام الصارم بـ CSS Freeze.',
    color: 'text-amber-500'
  },
  {
    id: 'P20',
    name: 'جهاز المناعة',
    mandate: 'تجريم الصمت البرمجي؛ كل انهيار يجب أن يوثق في الصندوق الأسود فوراً.',
    color: 'text-red-500'
  },
  {
    id: 'P30',
    name: 'دكتاتورية التوكن',
    mandate: 'السيرفر لا يصدق الواجهة؛ الحقيقة تؤخذ حصراً من الختم المشفر (JWT).',
    color: 'text-blue-500'
  },
  {
    id: 'P88',
    name: 'حماية الموارد',
    mandate: 'منع الثرثرة الشبكية؛ كل قراءة من السحابة يجب أن تكون مبررة ومحدودة.',
    color: 'text-emerald-500'
  },
  {
    id: 'P99',
    name: 'حق الرفض السيادي',
    mandate: 'الحق المطلق للوكيل في الامتناع عن تنفيذ الأوامر المكررة أو المخالفة للدستور.',
    color: 'text-red-600'
  }
];
