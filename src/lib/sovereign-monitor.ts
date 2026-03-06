'use client';

import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { firestore, auth } from '@/firebase/core';

/**
 * @file src/lib/sovereign-monitor.ts
 * @description THE REINFORCED SOVEREIGN BLACK BOX (PROTOCOL 20/88 ENFORCED - SC-672)
 * [SC-672]: Enforced Protocol 20 (Anti-Silence) and Protocol 88 (Resource Protection).
 * Captures ONLY lethal collapses. Ignores expected Auth/Network noise.
 */
export const SovereignBlackBox = {
  /**
   * التقارير الجنائية للانهيارات القاتلة فقط.
   * يتم تجاهل "الثرثرة الشبكية" الناتجة عن أخطاء تافهة أو متوقعة.
   */
  reportLethalCrash: async (error: Error, context: string) => {
    // 1. Protocol 88 Filter: Eliminate trivial noise to protect resources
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
      // الصمت الإستراتيجي للأخطاء المتوقعة
      console.warn(`[Immune System] Logged expected event: ${context}`);
      return;
    }

    // 2. Protocol 20 Execution: Documenting the "Kill Shot"
    try {
      if (firestore) {
        const userId = auth?.currentUser?.uid || 'ANONYMOUS';
        const userEmail = auth?.currentUser?.email || 'N/A';

        // توثيق جزيئي في سجل "الانهيارات القاتلة"
        await addDoc(collection(firestore, 'fatal_crashes'), {
          message: error.message || 'Unknown Lethal Error',
          stack: error.stack?.slice(0, 1500), // نأخذ الزبدة التقنية فقط
          context: context,
          timestamp: serverTimestamp(),
          url: typeof window !== 'undefined' ? window.location.href : 'Unknown',
          userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'Server',
          culpritId: userId,
          culpritEmail: userEmail,
          severity: 'CRITICAL'
        });
        
        console.error(`[BLACK_BOX_SEALED] Lethal crash documented. Investigating context: ${context}`);
      }
    } catch (e) {
      // منع الانهيار اللانهائي في حال سقوط النخاع السحابي نفسه
      console.warn("[Black Box] Communication failure during report. System compromised.");
    }
  }
};
