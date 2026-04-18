/**
 * @file src/lib/system-dna.ts
 * @description THE REINFORCED SYSTEM GENOME (STERILIZED - V3.0 - SCR-102)
 * [SSOT]: Defines the architectural mapping of the Fortress.
 * [SCR-102]: Aligned with the Sovereign System Tree (Constitution 2.0).
 */

export interface FileDNA {
  path: string;
  name: string;
  type: 'component' | 'hook' | 'lib' | 'page' | 'style' | 'asset';
  protocol: string; 
  securityLevel: 'red' | 'yellow' | 'green';
  description?: string;
  isLocked: boolean;
  id?: string;
  zone: 'NUCLEUS' | 'ARTERY' | 'BORDER_GUARD' | 'NEURAL' | 'FIELD' | 'red' | 'yellow' | 'green'; 
  risk?: 'CRITICAL' | 'STABLE';
  protocols?: string[];
  archiveReference?: string;
}

export const SYSTEM_DNA: FileDNA[] = [
  {
    id: 'CORE_DATA',
    path: 'src/lib/data.ts',
    name: 'The Constitution (SSOT)',
    type: 'lib',
    protocol: 'P111',
    securityLevel: 'red',
    isLocked: true,
    zone: 'NUCLEUS',
    risk: 'CRITICAL',
    protocols: ['P111', 'P20'],
    description: 'النخاع الشوكي للبيانات؛ يحتوي على كافة التعريفات والأنماط السيادية للنظام.',
    archiveReference: 'SCR-2026-FUSION-V31'
  },
  {
    id: 'GEO_REGISTRY',
    path: 'src/lib/constants.ts',
    name: 'Geographic Genome',
    type: 'lib',
    protocol: 'P16',
    securityLevel: 'yellow',
    isLocked: true,
    zone: 'ARTERY',
    risk: 'STABLE',
    protocols: ['P16', 'P88'],
    description: 'تعريف الجغرافيا الدولية والمدن المعتمدة في رادار سفريات.',
    archiveReference: 'SCR-2026-GEO-V2'
  },
  {
    id: 'PWA_NEURAL',
    path: 'src/components/layout/pwa-install-prompt.tsx',
    name: 'PWA Neural Agent',
    type: 'component',
    protocol: 'P13',
    securityLevel: 'green',
    isLocked: false,
    zone: 'NEURAL',
    risk: 'STABLE',
    protocols: ['P13'],
    description: 'الوكيل المسؤول عن هوية التطبيق والاستيطان الرقمي على هواتف المستخدمين.',
    archiveReference: 'SCR-073-PWA'
  },
  {
    id: 'MW_SHIELD',
    path: 'src/middleware.ts',
    name: 'Border Guard',
    type: 'lib',
    protocol: 'P30',
    securityLevel: 'red',
    isLocked: true,
    zone: 'BORDER_GUARD',
    risk: 'CRITICAL',
    protocols: ['P30', 'P15'],
    description: 'حارس الحدود؛ يتولى التحقق من الأختام الرقمية وتوجيه المستخدمين حسب رتبهم.',
    archiveReference: 'SCR-988-FINAL'
  },
  {
    id: 'AI_REACTOR',
    path: 'src/ai/genkit.ts',
    name: 'AI Nucleus',
    type: 'lib',
    protocol: 'P13',
    securityLevel: 'yellow',
    isLocked: false,
    zone: 'NUCLEUS',
    risk: 'STABLE',
    protocols: ['P13', 'P88'],
    description: 'محرك الذكاء الاصطناعي؛ يتولى معالجة النبض الذكي ودعم اتخاذ القرار.',
    archiveReference: 'V1.0-GENKIT'
  }
];
