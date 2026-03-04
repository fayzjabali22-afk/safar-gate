'use client';

import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { firestore } from '@/firebase/core';

/**
 * @file src/lib/sovereign-monitor.ts
 * @description THE SOVEREIGN BLACK BOX (PROTOCOL 88 ENFORCED - SC-636)
 * Captures ONLY lethal crashes. Ignores trivial UI/Auth/Network noise.
 */
export const SovereignBlackBox = {
  /**
   * التقارير الجنائية للانهيارات القاتلة فقط.
   * يتم تجاهل "الثرثرة الشبكية" الناتجة عن أخطاء تافهة.
   */
  reportLethalCrash: async (error: Error, context: string) => {
    // 1. Protocol 88 Filter: Eliminate trivial error noise
    const trivialPatterns = [
      'permission-denied', 
      'unauthenticated', 
      'cancelled', 
      'timeout',
      'user-cancelled',
      'storage/retry-limit-exceeded'
    ];
    
    const isTrivial = trivialPatterns.some(pattern => 
      error.message.toLowerCase().includes(pattern) || 
      (error as any).code?.includes(pattern)
    );

    if (isTrivial) {
      // الصمت الإستراتيجي: لا نرهق الشبكة بأخطاء متوقعة
      return;
    }

    // 2. Lethal Injection: Structuring the evidence
    try {
      if (firestore) {
        // توثيق في سجل "الانهيارات القاتلة" للتحقيق الفوري
        await addDoc(collection(firestore, 'fatal_crashes'), {
          message: error.message,
          stack: error.stack?.slice(0, 1000), // نأخذ الزبدة فقط
          context: context,
          timestamp: serverTimestamp(),
          url: typeof window !== 'undefined' ? window.location.href : 'Unknown',
          userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'Server'
        });
        
        console.error(`[BLACK_BOX_SEALED] Lethal crash documented in context: ${context}`);
      }
    } catch (e) {
      // منع حلقة لانهائية من الأخطاء في حال انهيار قاعدة البيانات نفسها
      console.warn("[Black Box] Communication failure during report.");
    }
  }
};
