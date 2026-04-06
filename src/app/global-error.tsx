'use client';

/**
 * @file src/app/global-error.tsx
 * @description THE SOVEREIGN GLOBAL FALLBACK (PROTOCOL 20 - FINAL PERIMETER)
 * This is the ultimate error boundary. It handles errors in the root layout.
 * It must contain its own <html> and <body> tags.
 */

import { ShieldAlert, RefreshCw, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="ar" dir="rtl">
      <body className="bg-[#321118] text-white font-sans">
        <div className="flex flex-col items-center justify-center min-h-screen p-6 text-center space-y-8 animate-in fade-in duration-1000">
          <div className="p-8 bg-red-500/10 rounded-full border-2 border-red-500/20 shadow-[0_0_50px_rgba(239,68,68,0.2)]">
            <ShieldAlert className="h-24 w-24 text-red-500 animate-pulse" />
          </div>
          
          <div className="space-y-4 max-w-xl">
            <h1 className="text-4xl font-black tracking-tighter uppercase italic">CRITICAL_SYSTEM_BREACH</h1>
            <h2 className="text-2xl font-bold text-red-400">انهيار جزيئي في نخاع القلعة</h2>
            <p className="text-slate-400 font-medium leading-relaxed">
              أيها القائد، رصد جهاز المناعة الرقمي انهياراً في النطاق العالمي للقلعة. تم عزل العطل وتوثيق البصمة الجنائية (Digest: {error.digest || 'UNKNOWN'}).
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 w-full max-w-md">
            <Button 
              onClick={() => reset()} 
              className="h-14 flex-1 rounded-2xl font-black bg-red-600 hover:bg-red-700 text-white gap-2 shadow-2xl transition-all active:scale-95"
            >
              <RefreshCw className="h-5 w-5" />
              إعادة إنعاش النبض
            </Button>
            <Button 
              variant="outline"
              onClick={() => window.location.href = '/'} 
              className="h-14 flex-1 rounded-2xl font-black border-white/10 hover:bg-white/5 text-white gap-2"
            >
              <Home className="h-5 w-5" />
              العودة للساحة العامة
            </Button>
          </div>

          <div className="pt-12 opacity-20">
            <p className="text-[10px] font-black uppercase tracking-[0.5em]">Sovereign Immune System • Level Zero Fallback</p>
          </div>
        </div>
      </body>
    </html>
  );
}
