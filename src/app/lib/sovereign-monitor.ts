'use client';

import { doc, setDoc, serverTimestamp, increment } from 'firebase/firestore';
import { firestore, auth } from '@/firebase/core';

// [SSOT]: Local Session Cache to prevent UI jitter and redundant cloud pulses
const REPORTED_CACHE = new Set<string>();

/**
 * @file src/lib/sovereign-monitor.ts
 * @description THE REINFORCED SOVEREIGN BLACK BOX (V11.0 - SCR-2026-049)
 * [PROTOCOL 20]: Digital Immune System Core. Mandates reporting of lethal crashes.
 * Protocol 88: Resource Protected (One doc per unique rupture).
 */
export const SovereignBlackBox = {
  /**
   * generateSignature: توليد بصمة جزيئية فريدة للخطأ لمنع الضجيج الرقمي
   */
  generateSignature: (message: string, context: string): string => {
    const raw = `${context}:${message}`.replace(/\s+/g, '_').toLowerCase();
    let hash = 0;
    for (let i = 0; i < raw.length; i++) {
      const char = raw.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return `RUPTURE_${Math.abs(hash).toString(16)}`;
  },

  /**
   * parseStackTrace: المشرط الجزيئي لاستخراج إحداثيات الانهيار (الملف والسطر)
   */
  parseStackTrace: (stack?: string) => {
    if (!stack) return { filePath: 'Unknown', lineNumber: 0 };
    const lines = stack.split('\n');
    const projectLine = lines.find(line => 
      line.includes('src/') && (line.includes('.ts') || line.includes('.tsx'))
    );
    
    if (projectLine) {
      const match = projectLine.match(/(src\/.*?):(\d+):(\d+)/);
      if (match) {
        return { filePath: match[1], lineNumber: parseInt(match[2], 10) };
      }
    }
    return { filePath: 'Internal/System', lineNumber: 0 };
  },

  /**
   * reportLethalCrash: التقارير الجنائية للانهيارات القاتلة والانتهاكات الأمنية
   * [PROTOCOL 20]: الالتزام بالبند الرابع - التقاط الانهيارات القاتلة فقط.
   */
  reportLethalCrash: async (error: Error, context: string, additionalData: any = {}) => {
    const signature = SovereignBlackBox.generateSignature(error.message || 'Unknown', context);
    
    // Prevent redundant pulses in same session to protect quota (Protocol 88)
    if (REPORTED_CACHE.has(signature)) return;
    REPORTED_CACHE.add(signature);

    const { filePath, lineNumber } = SovereignBlackBox.parseStackTrace(error.stack);

    try {
      if (firestore) {
        const userId = auth?.currentUser?.uid || 'ANONYMOUS';
        const userEmail = auth?.currentUser?.email || 'N/A';

        const crashRef = doc(firestore, 'fatal_crashes', signature);
        
        await setDoc(crashRef, {
          errorHash: signature,
          message: error.message || 'Unknown Lethal Error',
          stack: error.stack?.slice(0, 3000),
          filePath,
          lineNumber,
          context: context,
          category: context.includes('AGENT') ? 'FIELD_OPS' : 'SYSTEM',
          severity: 'FATAL',
          status: 'active', 
          timestamp: serverTimestamp(),
          url: typeof window !== 'undefined' ? window.location.href : 'Unknown',
          culpritId: userId,
          culpritEmail: userEmail,
          metadata: additionalData,
          occurrenceCount: increment(1)
        }, { merge: true });
        
        console.error(`[PROTOCOL_20_REPORTED] Rupture documented: ${signature} at ${filePath}:${lineNumber}`);
      }
    } catch (e) {
      // Emergency console fallback if cloud reporting fails
      console.warn("[Black Box] Cloud reporting pulse failed.", e);
    }
  }
};
