'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { AlertTriangle, Home, RefreshCcw } from 'lucide-react';
import { triggerHaptic } from '@/lib/utils';
import { SovereignBlackBox } from '@/lib/sovereign-monitor';

/**
 * @file src/app/[locale]/error.tsx
 * @description THE REINFORCED FALLBACK (SC-672-BLACK-BOX)
 * [SC-672]: Hardened Protocol 20 integration. 
 * Final fallback for global UI collapses, ensuring the Black Box captures the event.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // [PROTOCOL 20]: Standardized forensic logging.
    console.error("[Sovereign Global Collapse]:", error);
    triggerHaptic('heavy');
    
    // [SC-672] Fatal Report: Documenting the lethal hit.
    SovereignBlackBox.reportLethalCrash(error, 'GLOBAL_SYSTEM_COLLAPSE');
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] px-4 text-center animate-in fade-in duration-500">
      <div className="bg-destructive/10 p-6 rounded-full mb-6">
        <AlertTriangle className="h-16 w-16 text-destructive animate-pulse" />
      </div>
      <h2 className="text-2xl font-black mb-2">عذراً، حدث اضطراب رقمي شامل</h2>
      <p className="text-muted-foreground text-sm mb-8 max-w-md leading-relaxed">
        لقد اصطدمت القلعة بمطب تقني غير متوقع. تم تسجيل كافة التفاصيل الجنائية في الصندوق الأسود للتدقيق الفوري.
      </p>
      <div className="flex flex-col sm:flex-row gap-4 justify-center w-full max-w-xs">
        <Button onClick={() => reset()} variant="default" className="gap-2 h-12 text-sm font-bold">
          <RefreshCcw className="h-4 w-4" />
          إعادة محاولة الاتصال
        </Button>
        <Button onClick={() => window.location.href = '/'} variant="outline" className="gap-2 h-12 text-sm font-bold">
          <Home className="h-4 w-4" />
          العودة للساحة الرئيسية
        </Button>
      </div>
    </div>
  );
}
