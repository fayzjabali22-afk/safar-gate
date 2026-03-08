'use client';

import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { firestore, auth } from '@/firebase/core';

/**
 * @file src/lib/sovereign-monitor.ts
 * @description THE REINFORCED SOVEREIGN BLACK BOX (PROTOCOL 20/88 ENFORCED - SC-806 V4.3)
 * [SC-806 V4.3]: Injected Healing Genome (status, category, severity).
 * Captures ONLY lethal collapses. Ignores expected Auth/Network noise to protect Protocol 88.
 */
export const SovereignBlackBox = {
  /**
   * التقارير الجنائية للانهيارات القاتلة فقط.
   */
  reportLethalCrash: async (error: Error, context: string) => {
    // 1. Protocol 88 Filter: Eliminate trivial noise
    const trivialPatterns = [
      'permission-denied', 
      'unauthenticated', 
      'cancelled', 
      'timeout',
      'user-cancelled',
      'storage/retry-limit-exceeded',
      'auth/network-request-failed'
    ];
    
    const isTrivial = trivialPatterns.some(pattern => 
      error.message?.toLowerCase().includes(pattern) || 
      (error as any).code?.includes(pattern)
    );

    if (isTrivial) {
      console.warn(`[Immune System] Ignored expected noise: ${context}`);
      return;
    }

    // 2. Intelligence Classification
    const category = error.message?.includes('memoized') ? 'LOGIC' : 
                     error.message?.includes('defined') ? 'HYGIENE' : 'GENERAL';
    const severity = error.message?.includes('memoized') ? 'CRITICAL' : 'FATAL';

    // 3. Protocol 20 Execution: Documenting the "Kill Shot"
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
          status: 'active', // [SC-806 V4.3] Default state
          timestamp: serverTimestamp(),
          url: typeof window !== 'undefined' ? window.location.href : 'Unknown',
          userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'Server',
          culpritId: userId,
          culpritEmail: userEmail,
          resolvedAt: null,
          resolvedBy: null,
          resolveNote: '',
        });
        
        console.error(`[BLACK_BOX_SEALED] Rupture documented in ${context}.`);
      }
    } catch (e) {
      console.warn("[Black Box] Documentation failed. Artery ruptured.");
    }
  }
};
