'use client';

import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { firestore, auth } from '@/firebase/core';

// [SSOT]: Local Session Debouncer to prevent Double Echo (متلازمة الصدى المزدوج)
const REPORTED_CACHE = new Set<string>();

/**
 * @file src/lib/sovereign-monitor.ts
 * @description THE REINFORCED SOVEREIGN BLACK BOX (PROTOCOL 20/88 ENFORCED - SC-806 V4.4)
 * [SC-806 V4.4]: Injected Forensic Deduplication & Noise Filter.
 * Captures ONLY lethal collapses. Ignores redundant noise to protect Protocol 88.
 * Injected Healing Genome for automated lifecycle tracking.
 */
export const SovereignBlackBox = {
  /**
   * التقارير الجنائية للانهيارات القاتلة فقط.
   */
  reportLethalCrash: async (error: Error, context: string) => {
    // 1. Protocol 88 Filter: Eliminate trivial noise and expected Auth fluctuations
    const trivialPatterns = [
      'permission-denied', 
      'unauthenticated', 
      'cancelled', 
      'timeout',
      'user-cancelled',
      'storage/retry-limit-exceeded',
      'auth/network-request-failed',
      'ChunkLoadError' // Usually auto-recovered by local script
    ];
    
    const isTrivial = trivialPatterns.some(pattern => 
      error.message?.toLowerCase().includes(pattern.toLowerCase()) || 
      (error as any).code?.includes(pattern)
    );

    if (isTrivial) {
      console.warn(`[Immune System] Ignored expected noise: ${context}`);
      return;
    }

    // 2. Double Echo Prevention: Don't log the same signature within the same session context
    const signature = `${context}:${error.message}`;
    if (REPORTED_CACHE.has(signature)) return;
    
    REPORTED_CACHE.add(signature);
    // Auto-clear signature after 10 seconds to allow re-reporting if persists
    setTimeout(() => REPORTED_CACHE.delete(signature), 10000);

    // 3. Intelligence Classification
    const category = error.message?.includes('memoized') ? 'LOGIC' : 
                     error.message?.includes('defined') ? 'HYGIENE' : 
                     error.name.includes('Network') ? 'NETWORK' : 'GENERAL';
    const severity = error.message?.includes('memoized') ? 'CRITICAL' : 'FATAL';

    // 4. Protocol 20 Execution: Documenting the "Kill Shot"
    try {
      if (firestore) {
        const userId = auth?.currentUser?.uid || 'ANONYMOUS';
        const userEmail = auth?.currentUser?.email || 'N/A';

        await addDoc(collection(firestore, 'fatal_crashes'), {
          message: error.message || 'Unknown Lethal Error',
          stack: error.stack?.slice(0, 1500),
          context: context,
          category: category,
          severity: severity,
          // [SCR-806 V4.2]: Injected Healing Genome
          status: 'active', // 'active' | 'resolved'
          resolvedAt: null,
          resolvedBy: null,
          resolveNote: '',
          timestamp: serverTimestamp(),
          url: typeof window !== 'undefined' ? window.location.href : 'Unknown',
          userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'Server',
          culpritId: userId,
          culpritEmail: userEmail,
        });
        
        console.error(`[BLACK_BOX_SEALED] Rupture documented in ${context}.`);
      }
    } catch (e) {
      console.warn("[Black Box] Documentation failed. Artery ruptured.");
    }
  }
};
