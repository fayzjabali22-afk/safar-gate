/**
 * @file src/lib/system-dna.ts
 * @description THE SOVEREIGN GENETIC REGISTRY (DNA - SCR-941)
 * Protocol 43: Pure Metadata Island. Defines the architectural structure and its governing laws.
 */

export type SystemZone = 'NUCLEUS' | 'ARTERY' | 'FRONTIER' | 'BORDER_GUARD';

export interface FileDNA {
    id: string;
    name: string;
    path: string;
    zone: SystemZone;
    laws: string[];
    risk: 'CRITICAL' | 'HIGH' | 'STABLE';
    description: string;
}

export const SYSTEM_DNA: FileDNA[] = [
    // --- 🔴 THE NUCLEUS ---
    {
        id: 'cloud-core',
        name: 'Cloud Functions Core',
        path: '/functions/src/index.ts',
        zone: 'NUCLEUS',
        laws: ['P30 (Token Dictatorship)', 'P88 (Resource Protection)', 'Atomic ID Forge'],
        risk: 'CRITICAL',
        description: 'نخاع النظام حيث تُصنع الحقيقة المالية والهوية الذرية.'
    },
    {
        id: 'data-schema',
        name: 'Data Constitution',
        path: '/src/lib/data.ts',
        zone: 'NUCLEUS',
        laws: ['P16 (Sterilization)', 'Schema Integrity'],
        risk: 'CRITICAL',
        description: 'الدستور المعلوماتي الذي يحدد ملامح كافة الكيانات.'
    },
    
    // --- 🟡 THE ARTERY ---
    {
        id: 'user-pulse',
        name: 'User Profile Artery',
        path: '/src/hooks/use-user-profile.ts',
        zone: 'ARTERY',
        laws: ['Pulse Guard', 'SSOT Enforcement'],
        risk: 'HIGH',
        description: 'شريان الربط بين الهوية السحابية والواجهة اللحظية.'
    },
    {
        id: 'strat-intel',
        name: 'Strategic Intel Reactor',
        path: '/src/hooks/use-strategic-intelligence.ts',
        zone: 'ARTERY',
        laws: ['P88 (Anti-Chatter)', 'Atomic Aggregator'],
        risk: 'HIGH',
        description: 'المفاعل المسؤول عن توحيد العدادات التاريخية والنبض الميداني.'
    },

    // --- 🛡️ BORDER GUARD ---
    {
        id: 'fire-rules',
        name: 'Firestore Security Rules',
        path: '/firestore.rules',
        zone: 'BORDER_GUARD',
        laws: ['P30 (Border Guard)', 'Default Deny'],
        risk: 'CRITICAL',
        description: 'حرس الحدود الذي يمنع أي وصول غير مصرح به للنخاع.'
    },

    // --- ⚪ THE FRONTIER ---
    {
        id: 'owner-hud',
        name: 'Owner Cockpit HUD',
        path: '/src/app/admin/owner-cockpit/page.tsx',
        zone: 'FRONTIER',
        laws: ['CSS Freeze', 'Dumb UI'],
        risk: 'STABLE',
        description: 'واجهة القيادة العليا (HUD) للمالك المرجع الأعلى.'
    },
    {
        // [SCR-932] 
        id: 'smart-ticket',
        name: 'Smart Ticket Neural Hub',
        path: '/src/app/ticket/[id]/page.tsx',
        zone: 'FRONTIER',
        laws: ['Neural Hub', 'P13 (Visual Pulse)'],
        risk: 'HIGH',
        description: 'الواجهة الذكية للمسافر المرتبطة بنبض السحاب.'
    }
];
