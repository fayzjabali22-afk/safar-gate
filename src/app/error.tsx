'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { AlertTriangle, RefreshCcw } from 'lucide-react';
import * as Sentry from "@sentry/nextjs";
import { shouldAuditError } from '@/lib/sovereign-filter';

/**
 * @file src/app/error.tsx
 * @description THE SOVEREIGN WALL [SC-411 / Refined SC-412]
 * Protocol 20: Prevents the "White Screen of Death".
 * Integrated with the Sovereign Silencer to prevent Network Chattiness.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // 1. Internal Logging (Always for local diagnostics)
    console.error("🚨 إشارة استغاثة سيادية:", error);

    // 2. Sovereign Audit Filter (Protocol 88 Compliance)
    if (shouldAuditError(error)) {
      // Only report if it's a genuine system crisis
      Sentry.captureException(error);
    } else {
      console.warn("🛡️ [SC-412] الحارس الصامت: تم حجب تقرير خطأ طفيلي.");
    }
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-6 text-center bg-background" dir="rtl">
      <div className="p-4 rounded-full bg-destructive/10 mb-4">
        <AlertTriangle className="h-12 w-12 text-destructive" />
      </div>
      <h2 className="text-2xl font-black text-primary mb-2">توقف اضطراري!</h2>
      <p className="text-muted-foreground mb-8 max-w-xs text-sm font-bold">
        عذراً أيها المستخدم، واجه نظام سفريات اضطراباً تقنياً غير متوقع. جهاز المناعة يعمل الآن على معالجة الموقف.
      </p>
      <div className="flex gap-4">
        <Button 
          onClick={() => reset()} 
          className="font-black rounded-2xl px-8 py-6 h-auto text-lg shadow-xl"
        >
          <RefreshCcw className="ml-2 h-5 w-5" /> محاولة استعادة النظام
        </Button>
      </div>
      <p className="fixed bottom-8 text-[10px] text-muted-foreground font-mono opacity-30">
        SOVEREIGN_ERROR_DIGEST: {error.digest || 'INTERNAL_CRISIS'}
      </p>
    </div>
  );
}
