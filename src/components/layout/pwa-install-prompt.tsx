'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Download, Share, X, Sparkles, PlusSquare } from 'lucide-react';
import { triggerHaptic } from '@/lib/utils';
import { useLocale } from 'next-intl';

/**
 * @component PwaInstallPrompt
 * @description THE REINFORCED INSTALL REACTOR (V2.0 - SCR-103)
 * Follows Global PWA standards for both Android (Native) and iOS (Safari Guide).
 * Protocol 16: Sterilized. Protocol 13: High Contrast interactions.
 */
export function PwaInstallPrompt() {
  const locale = useLocale();
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [platform, setPlatform] = useState<'android' | 'ios' | 'other' | null>(null);
  const [isStandalone, setIsStandalone] = useState(true);
  const [showPrompt, setShowPrompt] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // 1. Check if already installed
    const isAppMode = window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone === true;
    setIsStandalone(isAppMode);
    
    if (isAppMode) return;

    // 2. Detect Platform
    const userAgent = window.navigator.userAgent.toLowerCase();
    if (/iphone|ipad|ipod/.test(userAgent)) {
      setPlatform('ios');
    } else if (/android/.test(userAgent)) {
      setPlatform('android');
    } else {
      setPlatform('other');
    }

    // 3. Android: Capture Native Prompt Event
    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      // Auto-show for Android if not dismissed recently
      const dismissed = localStorage.getItem('pwa_prompt_dismissed');
      if (!dismissed || Date.now() - parseInt(dismissed) > 24 * 60 * 60 * 1000) {
        setShowPrompt(true);
      }
    };

    // 4. iOS: Manual Pulse after 5 seconds
    if (/iphone|ipad|ipod/.test(userAgent)) {
      const dismissed = localStorage.getItem('pwa_prompt_dismissed');
      if (!dismissed || Date.now() - parseInt(dismissed) > 24 * 60 * 60 * 1000) {
        const timer = setTimeout(() => setShowPrompt(true), 5000);
        return () => clearTimeout(timer);
      }
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  }, []);

  const handleInstallClick = async () => {
    triggerHaptic('success');
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setShowPrompt(false);
      }
      setDeferredPrompt(null);
    }
  };

  const dismissPrompt = () => {
    triggerHaptic('light');
    setShowPrompt(false);
    localStorage.setItem('pwa_prompt_dismissed', Date.now().toString());
  };

  if (isStandalone || !showPrompt) return null;

  return (
    <div className="fixed bottom-20 left-4 right-4 bg-card border-2 border-primary/30 p-5 rounded-[2rem] shadow-[0_20px_50px_rgba(0,0,0,0.5)] z-[9999] flex flex-col gap-4 animate-in slide-in-from-bottom-10 duration-700 backdrop-blur-xl" dir={locale === 'ar' ? 'rtl' : 'ltr'}>
      <div className="flex items-start gap-4">
        <div className="h-12 w-12 bg-primary/10 rounded-2xl flex items-center justify-center shrink-0 border border-primary/20">
          <Sparkles className="h-6 w-6 text-primary animate-pulse" />
        </div>
        
        <div className="flex-1 space-y-1">
          <h4 className="text-sm font-black uppercase tracking-tight text-foreground">
            {locale === 'ar' ? 'تثبيت تطبيق سفريات' : 'Install Safaryat App'}
          </h4>
          
          {platform === 'ios' ? (
            <div className="text-[10px] text-muted-foreground leading-relaxed font-bold">
              {locale === 'ar' ? (
                <>اضغط على <Share className="h-3 w-3 inline mx-1 text-blue-400" /> ثم اختر <PlusSquare className="h-3 w-3 inline mx-1" /> <strong>"إضافة للشاشة الرئيسية"</strong> للوصول السريع.</>
              ) : (
                <>Tap <Share className="h-3 w-3 inline mx-1 text-blue-400" /> then <PlusSquare className="h-3 w-3 inline mx-1" /> <strong>"Add to Home Screen"</strong> for instant access.</>
              )}
            </div>
          ) : (
            <p className="text-[10px] text-muted-foreground leading-relaxed font-bold">
              {locale === 'ar' ? 'احصل على تجربة أسرع، تنبيهات فورية، وعمل دون إنترنت.' : 'Get a faster experience, instant alerts, and offline access.'}
            </p>
          )}
        </div>
        
        <button onClick={dismissPrompt} className="text-muted-foreground hover:text-foreground">
          <X className="h-5 w-5" />
        </button>
      </div>
      
      {platform !== 'ios' && (
        <Button onClick={handleInstallClick} className="w-full h-12 rounded-xl font-black gap-2 shadow-lg bg-primary text-black hover:bg-primary/90">
          <Download className="h-4 w-4" /> 
          {locale === 'ar' ? 'تثبيت التطبيق الآن' : 'Install Now'}
        </Button>
      )}

      <div className="flex justify-center opacity-20">
         <div className="h-1 w-12 bg-muted-foreground rounded-full" />
      </div>
    </div>
  );
}