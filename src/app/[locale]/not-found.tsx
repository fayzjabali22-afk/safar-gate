'use client';

/**
 * @file src/app/[locale]/not-found.tsx
 * @description THE REINFORCED SOVEREIGN FALLBACK (PROTOCOL 20 - SC-404)
 * Handles 404 within the locale scope.
 */

import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { ShieldAlert, ArrowRight } from 'lucide-react';
import { triggerHaptic } from '@/lib/utils';

export default function NotFound() {
  const t = useTranslations('errorDictionary');

  const handleReturn = () => {
    triggerHaptic('light');
    window.location.href = '/'; 
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] px-4 text-center animate-in fade-in zoom-in duration-700" dir="rtl">
      <div className="p-6 bg-destructive/10 rounded-full border-2 border-destructive/20 shadow-[0_0_50px_rgba(239,68,68,0.1)] mb-8">
        <ShieldAlert className="h-20 w-20 text-destructive animate-pulse" />
      </div>
      
      <div className="space-y-3 mb-10">
        <h1 className="text-4xl font-black text-foreground tracking-tighter italic uppercase">404: Path Rupture</h1>
        <h2 className="text-2xl font-black text-primary">المسار مفقود سيادياً</h2>
        <p className="text-muted-foreground font-bold max-w-md mx-auto leading-relaxed">
          أيها المستخدم، يبدو أنك طلبت إحداثيات غير موثقة في سجلات القلعة. تم تسجيل محاولة العبور الفاشلة للتدقيق الجنائي.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 w-full max-w-xs justify-center">
        <Button 
          variant="default" 
          size="lg"
          className="h-14 rounded-2xl font-black gap-2 shadow-2xl hover:scale-[1.02] active:scale-95 transition-all"
          onClick={handleReturn}
        >
          <ArrowRight className="h-5 w-5" />
          العودة للساحة العامة
        </Button>
      </div>

      <div className="mt-12 flex flex-col items-center gap-2 opacity-20">
          <div className="h-px w-24 bg-primary" />
          <p className="text-[8px] font-black uppercase tracking-[0.5em] text-muted-foreground">Sovereign Immune System Active • SC-404</p>
      </div>
    </div>
  );
}
