/**
 * @file src/lib/system-dna.ts
 * @description THE SOVEREIGN GENETIC REGISTRY (DNA - SCR-941)
 * Protocol 43: Pure Metadata Island. Links files to Sovereign Protocols and Risks.
 */

export type SystemZone = 'NUCLEUS' | 'ARTERY' | 'FRONTIER' | 'BORDER_GUARD';

export interface FileDNA {
    id: string;
    name: string;
    path: string;
    zone: SystemZone;
    protocols: string[]; // Linked to SOVEREIGN_PROTOCOLS
    risk: 'CRITICAL' | 'HIGH' | 'STABLE';
    description: string;
    archiveReference?: string;
}

export const SYSTEM_DNA: FileDNA[] = [
    // --- 🔴 THE NUCLEUS ---
    {
        id: 'cloud-core',
        name: 'Cloud Functions Core',
        path: '/functions/src/index.ts',
        zone: 'NUCLEUS',
        protocols: ['P13', 'P20', 'P88'],
        risk: 'CRITICAL',
        description: 'نخاع النظام حيث تُصنع الحقيقة المالية والهوية الذرية.',
        archiveReference: 'SCR-919, SCR-927'
    },
    {
        id: 'data-constitution',
        name: 'Data Constitution',
        path: '/src/lib/data.ts',
        zone: 'NUCLEUS',
        protocols: ['P13', 'P18'],
        risk: 'CRITICAL',
        description: 'الدستور المعلوماتي الذي يحدد ملامح كافة الكيانات.',
        archiveReference: 'SCR-806, SCR-851'
    },
    {
        id: 'fire-rules',
        name: 'Firestore Security Rules',
        path: '/firestore.rules',
        zone: 'BORDER_GUARD',
        protocols: ['P13', 'P20'],
        risk: 'CRITICAL',
        description: 'حرس الحدود الذي يمنع أي وصول غير مصرح به للنخاع.',
        archiveReference: 'SCR-937, SCR-938'
    },
    
    // --- 🟡 THE ARTERY ---
    {
        id: 'user-reactor',
        name: 'User Profile Reactor',
        path: '/src/hooks/use-user-profile.ts',
        zone: 'ARTERY',
        protocols: ['P18', 'P88'],
        risk: 'HIGH',
        description: 'شريان الربط بين الهوية السحابية والواجهة اللحظية (Pulse Guard).',
        archiveReference: 'SCR-806 V5.6'
    },
    {
        id: 'strat-intel',
        name: 'Strategic Intel Reactor',
        path: '/src/hooks/use-strategic-intelligence.ts',
        zone: 'ARTERY',
        protocols: ['P18', 'P88'],
        risk: 'HIGH',
        description: 'المفاعل المسؤول عن توحيد العدادات التاريخية والنبض الميداني.',
        archiveReference: 'SCR-934, SCR-935'
    },

    // --- ⚪ THE FRONTIER ---
    {
        id: 'owner-hud',
        name: 'Owner Cockpit HUD',
        path: '/src/app/admin/owner-cockpit/page.tsx',
        zone: 'FRONTIER',
        protocols: ['P14', 'P13'],
        risk: 'STABLE',
        description: 'واجهة القيادة العليا (HUD) للمالك المرجع الأعلى.',
        archiveReference: 'SCR-941'
    },
    {
        id: 'smart-ticket',
        name: 'Smart Ticket Neural Hub',
        path: '/src/app/ticket/[id]/page.tsx',
        zone: 'FRONTIER',
        protocols: ['P14', 'P13', 'P20'],
        risk: 'HIGH',
        description: 'الواجهة الذكية للمسافر المرتبطة بنبض السحاب اللحظي.',
        archiveReference: 'SCR-932, SCR-933'
    }
];
