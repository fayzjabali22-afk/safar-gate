'use client';

import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { firestore, auth } from '@/firebase/core';

// [SSOT]: Local Session Debouncer to prevent Double Echo
const REPORTED_CACHE = new Set<string>();

/**
 * @file src/lib/sovereign-monitor.ts
 * @description THE REINFORCED SOVEREIGN BLACK BOX (PROTOCOL 20/88 ENFORCED - SC-806 V4.6)
 * [SC-806 V4.6]: Injected Intelligence Classification for Security breaches.
 * Captures lethal collapses and security violations for judicial review.
 */
export const SovereignBlackBox = {
  /**
   * التقارير الجنائية للانهيارات القاتلة والانتهاكات الأمنية.
   */
  reportLethalCrash: async (error: Error, context: string) => {
    const trivialPatterns = [
      'permission-denied', 
      'unauthenticated', 
      'cancelled', 
      'timeout',
      'user-cancelled',
      'storage/retry-limit-exceeded',
      'auth/network-request-failed',
      'ChunkLoadError',
      'not-found'
    ];
    
    const isTrivial = trivialPatterns.some(pattern => 
      error.message?.toLowerCase().includes(pattern.toLowerCase()) || 
      (error as any).code?.includes(pattern)
    );

    if (isTrivial && !context.includes('SECURITY')) {
      console.warn(`[Immune System] Ignored expected noise: ${context}`);
      return;
    }

    const signature = `${context}:${error.message}`;
    if (REPORTED_CACHE.has(signature)) return;
    
    REPORTED_CACHE.add(signature);
    setTimeout(() => REPORTED_CACHE.delete(signature), 15000);

    // [SCR-806 V4.6] Intelligence Classification Reactor
    const getCategory = () => {
        if (context.includes('SECURITY') || error.message?.includes('permission-denied')) return 'SECURITY';
        if (error.message?.includes('memoized')) return 'LOGIC';
        if (error.message?.includes('defined')) return 'HYGIENE';
        if (error.name.includes('Network')) return 'NETWORK';
        return 'GENERAL';
    };

    const category = getCategory();
    const severity = category === 'SECURITY' || category === 'LOGIC' ? 'CRITICAL' : 'FATAL';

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
          status: 'active', 
          resolvedAt: null,
          resolvedBy: null,
          resolveNote: '',
          timestamp: serverTimestamp(),
          url: typeof window !== 'undefined' ? window.location.href : 'Unknown',
          culpritId: userId,
          culpritEmail: userEmail,
        });
        
        console.error(`[BLACK_BOX_SEALED] Rupture documented in ${context}. Category: ${category}`);
      }
    } catch (e) {
      console.warn("[Black Box] Documentation failed. Artery ruptured.");
    }
  }
};
