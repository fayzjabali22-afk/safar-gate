'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { AlertTriangle, Home, RefreshCcw } from 'lucide-react';
import { triggerHaptic } from '@/lib/utils';
import { SovereignBlackBox } from '@/lib/sovereign-monitor';

/**
 * @file src/app/[locale]/error.tsx
 * @description THE REINFORCED FALLBACK (SC-636-BLACK-BOX)
 * Integrates with the Sovereign Black Box to document global collapses.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Protocol 20: Secure logging.
    console.error("[Sovereign Error Boundary Caught an Exception]:", error);
    triggerHaptic('heavy');
    
    // [SC-636] Report to Black Box (Lethal Only)
    SovereignBlackBox.reportLethalCrash(error, 'GLOBAL_UI_COLLAPSE');
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] px-4 text-center animate-in fade-in duration-500">
      <div className="bg-destructive/10 p-6 rounded-full mb-6">
        <AlertTriangle className="h-16 w-16 text-destructive animate-pulse" />
      </div>
      <h2 className="text-2xl font-black mb-2">عذراً، حدث اضطراب رقمي</h2>
      <p className="text-muted-foreground text-sm mb-8 max-w-md leading-relaxed">
        لقد اصطدمنا بمطب تقني غير متوقع. تم تسجيل تفاصيل الحادث في الصندوق الأسود للقلعة للتدقيق الفوري.
      </p>
      <div className="flex flex-col sm:flex-row gap-4 justify-center w-full max-w-xs">
        <Button onClick={() => reset()} variant="default" className="gap-2">
          <RefreshCcw className="h-4 w-4" />
          إعادة المحاولة
        </Button>
        <Button onClick={() => window.location.href = '/'} variant="outline" className="gap-2">
          <Home className="h-4 w-4" />
          العودة للرئيسية
        </Button>
      </div>
    </div>
  );
}
