
'use client';

/**
 * @file src/app/error.tsx
 * @description THE SOVEREIGN IMMUNE SYSTEM [SC-463]
 * Protocol 20: Graceful Degradation. Prevents the White Screen of Death.
 * Protocol 88: Communicates with Sentry ONLY for fatal filtered errors.
 */

import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { AlertTriangle, RefreshCcw, ShieldAlert } from 'lucide-react';
import * as Sentry from "@sentry/nextjs";
import { shouldAuditError } from '@/lib/sovereign-filter';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // 1. Log to console for local developer forensics
    console.error("🚨 إشارة استغاثة سيادية:", error);

    // 2. Black Box Reporting (Protocol 20 & 88)
    if (shouldAuditError(error)) {
      Sentry.captureException(error);
    } else {
      // Silently ignored to prevent server chatter
    }
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-6 text-center bg-background" dir="rtl">
      <div className="p-6 rounded-full bg-destructive/10 mb-6 border-2 border-destructive/20 animate-pulse">
        <ShieldAlert className="h-16 w-16 text-destructive" />
      </div>
      
      <div className="space-y-4 max-w-md">
        <h2 className="text-3xl font-black text-primary">توقف اضطراري سيادي</h2>
        <p className="text-muted-foreground text-sm leading-relaxed font-bold">
          عذراً أيها المستخدم، رصد جهاز المناعة الرقمي اضطراباً في النخاع الشوكي للنظام. 
          لقد تم عزل العطل بنجاح لضمان عدم انهيار القلعة.
        </p>
      </div>

      <div className="mt-10 flex flex-col gap-4 w-full max-w-xs">
        <Button 
          onClick={() => reset()} 
          className="font-black rounded-2xl px-8 py-7 h-auto text-xl shadow-2xl hover:scale-105 transition-transform"
        >
          <RefreshCcw className="ml-2 h-6 w-6" /> محاولة استعادة الوعي
        </Button>
        <Button 
          variant="outline" 
          onClick={() => window.location.href = '/'}
          className="rounded-2xl h-12"
        >
          العودة للمنطقة الآمنة
        </Button>
      </div>

      <div className="fixed bottom-8 flex flex-col items-center gap-1 opacity-20">
        <p className="text-[10px] text-muted-foreground font-mono uppercase tracking-tighter">
          SOVEREIGN_IMMUNE_ID: {error.digest || 'CRITICAL_FAILURE'}
        </p>
        <p className="text-[8px] font-black text-primary">PROTOCOL 20 ACTIVE</p>
      </div>
    </div>
  );
}
