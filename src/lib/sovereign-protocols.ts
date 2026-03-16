/**
 * @file src/lib/sovereign-protocols.ts
 * @description THE SOVEREIGN CONSTITUTIONAL REGISTRY (SSOT - SCR-941)
 * Protocol 43: Pure Metadata Island. Defines the laws governing the Fortress.
 * Every line of code must align with these mandates.
 */

export interface SovereignProtocol {
    id: string;
    code: string;
    name: string;
    mandate: string;
    consequence: string;
    color: string;
}

export const SOVEREIGN_PROTOCOLS: SovereignProtocol[] = [
    {
        id: 'P13',
        code: 'TECH_SOVEREIGNTY',
        name: 'السيادة التكنولوجية',
        mandate: 'الالتزام الصارم بالحزمة السيادية: Next.js 15, TypeScript, Firebase Client SDK, PWA.',
        consequence: 'إعدام أي مكتبة خارجية (Third-party) تسبب وزناً زائداً أو ثغرة أمنية.',
        color: 'text-blue-400'
    },
    {
        id: 'P18',
        code: 'DOCTRINE_OF_SILENCE',
        name: 'عقيدة الصمت المنطقي',
        mandate: 'يُحظر بتاتاً استدعاء Firebase داخل واجهات المستخدم؛ المنطق يُعزل في Hooks و Services حصراً.',
        consequence: 'رفض المكونات (UI) التي تحتوي على منطق جلب بيانات أو معالجة ثقيلة.',
        color: 'text-amber-400'
    },
    {
        id: 'P20',
        code: 'DIGITAL_IMMUNE_SYSTEM',
        name: 'جهاز المناعة الرقمي',
        mandate: 'تجريم كتل catch الفارغة؛ وجوب توثيق كافة الانهيارات في الصندوق الأسود (fatal_crashes).',
        consequence: 'تفعيل بروتوكول 99 (الاعتراض) عند رصد أخطاء صامتة.',
        color: 'text-red-400'
    },
    {
        id: 'P14',
        code: 'VISUAL_SURGERY',
        name: 'الجراحة البصرية (CSS Freeze)',
        mandate: 'منع المساس بالهوية البصرية أو تعديل Tailwind config دون أمر سيادي صريح.',
        consequence: 'تجميد كافة التعديلات التي تكسر تجربة المستخدم الحالية.',
        color: 'text-emerald-400'
    },
    {
        id: 'P88',
        code: 'RESOURCE_PROTECTION',
        name: 'درع حماية الموارد',
        mandate: 'منع النزيف المالي؛ وجوب استخدام useMemoFirebase والمخمدات النبضية (Debounce).',
        consequence: 'إغلاق أي شريان بيانات يسبب قراءات عشوائية أو مكررة من السحاب.',
        color: 'text-purple-400'
    }
];
