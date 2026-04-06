'use client';

/**
 * @page NotFound
 * @description THE REINFORCED SOVEREIGN FALLBACK (PROTOCOL 20 - SC-404)
 * [SC-404]: Sovereign 404 page that replaces default Next.js error UI.
 * Ensures any lost transit is documented and guided by the Fortress dictionary.
 */

import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { ShieldAlert, ArrowRight } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { triggerHaptic } from '@/lib/utils';

export default function NotFound() {
  const t = useTranslations('errorDictionary');
  const router = useRouter();

  const handleReturn = () => {
    triggerHaptic('light');
    window.location.href = '/'; // Nuclear reset to base path
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] px-4 text-center animate-in fade-in zoom-in duration-700">
      <div className="p-6 bg-destructive/10 rounded-full border-2 border-destructive/20 shadow-[0_0_50px_rgba(239,68,68,0.1)] mb-8">
        <ShieldAlert className="h-20 w-20 text-destructive animate-pulse" />
      </div>
      
      <div className="space-y-3 mb-10">
        <h1 className="text-4xl font-black text-foreground tracking-tighter italic uppercase">404: Breach Detected</h1>
        <h2 className="text-2xl font-black text-primary">{t('PAGE_NOT_FOUND_TITLE')}</h2>
        <p className="text-muted-foreground font-bold max-w-md mx-auto leading-relaxed">
          {t('PAGE_NOT_FOUND_DESC')}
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
          {t('RETURN_TO_BASE')}
        </Button>
      </div>

      <div className="mt-12 flex flex-col items-center gap-2 opacity-20">
          <div className="h-px w-24 bg-primary" />
          <p className="text-[8px] font-black uppercase tracking-[0.5em] text-muted-foreground">Sovereign Immune System Active • SC-404</p>
      </div>
    </div>
  );
}
