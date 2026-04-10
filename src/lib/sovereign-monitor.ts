
'use client';

import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { firestore, auth } from '@/firebase/core';

// [SSOT]: Local Session Debouncer to prevent immediate UI jitter
const REPORTED_CACHE = new Set<string>();

/**
 * @file src/lib/sovereign-monitor.ts
 * @description THE REINFORCED SOVEREIGN BLACK BOX (V10.0 - SCR-2026-048)
 * [SCR-048]: Injected Error Hashing & Stack Parsing for Forensic Integrity.
 * Protocol 88: One unique document per error signature.
 * Protocol 20: Mandatory documentation of lethal collapses.
 */
export const SovereignBlackBox = {
  /**
   * generateErrorSignature: توليد بصمة جزيئية فريدة للخطأ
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
   * parseStackTrace: المشرط الجزيئي لاستخراج الإحداثيات من الانهيار
   */
  parseStackTrace: (stack?: string) => {
    if (!stack) return { filePath: 'Unknown', lineNumber: 0 };
    const lines = stack.split('\n');
    // البحث عن أول سطر يحتوي على مسار ملف من المشروع (تجنب node_modules)
    const projectLine = lines.find(line => line.includes('src/') && (line.includes('.ts') || line.includes('.tsx')));
    if (!projectLine) return { filePath: 'Internal/External', lineNumber: 0 };

    const match = projectLine.match(/(src\/.*?):(\d+):(\d+)/);
    if (match) {
      return { filePath: match[1], lineNumber: parseInt(match[2], 10) };
    }
    return { filePath: 'Unknown Context', lineNumber: 0 };
  },

  /**
   * reportLethalCrash: التقارير الجنائية للانهيارات القاتلة والانتهاكات الأمنية.
   */
  reportLethalCrash: async (error: Error, context: string) => {
    const signature = SovereignBlackBox.generateSignature(error.message, context);
    
    // [PROTOCOL 88]: Prevent redundant cloud pulse during current session
    if (REPORTED_CACHE.has(signature)) return;
    REPORTED_CACHE.add(signature);

    const { filePath, lineNumber } = SovereignBlackBox.parseStackTrace(error.stack);

    try {
      if (firestore) {
        const userId = auth?.currentUser?.uid || 'ANONYMOUS';
        const userEmail = auth?.currentUser?.email || 'N/A';

        // [SCR-048]: Atomic Write - One document per rupture signature
        const crashRef = doc(firestore, 'fatal_crashes', signature);
        
        await setDoc(crashRef, {
          errorHash: signature,
          message: error.message || 'Unknown Lethal Error',
          stack: error.stack?.slice(0, 2000),
          filePath,
          lineNumber,
          context: context,
          category: context.includes('SECURITY') ? 'SECURITY' : 'LOGIC',
          severity: 'FATAL',
          status: 'active', 
          timestamp: serverTimestamp(),
          url: typeof window !== 'undefined' ? window.location.href : 'Unknown',
          culpritId: userId,
          culpritEmail: userEmail,
          occurrenceCount: 1 // يمكن تحديثه مستقبلاً عبر increment
        }, { merge: true });
        
        console.error(`[BLACK_BOX_SEALED] Rupture documented: ${signature} at ${filePath}:${lineNumber}`);
      }
    } catch (e) {
      console.warn("[Black Box] Artery ruptured. Failed to seal forensics.");
    }
  }
};
