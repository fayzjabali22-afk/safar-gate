'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Download, Share, X, Sparkles, PlusSquare, ArrowBigDown } from 'lucide-react';
import { triggerHaptic } from '@/lib/utils';
import { useLocale } from 'next-intl';

/**
 * @component PwaInstallPrompt
 * @description THE REINFORCED INSTALL REACTOR (V4.0 - SCR-106)
 * [SCR-106]: Proactive iOS detection and local asset protection.
 * Protocol 16: Sterilized. Protocol 13: High Contrast interactions.
 */
export function PwaInstallPrompt() {
  const locale = useLocale();
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [platform, setPlatform] = useState<'android' | 'ios' | 'other' | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [showPrompt, setShowPrompt] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // 1. [CHECK]: الفحص الجنائي لوضعية الاستيطان
    const isAppMode = window.matchMedia('(display-mode: standalone)').matches || 
                     (window.navigator as any).standalone === true;
    setIsStandalone(isAppMode);
    
    // [P88]: إذا كان التطبيق مستوطناً بالفعل، لا حاجة للثرثرة البرمجية
    if (isAppMode) return;

    // 2. [DETECT]: الكشف عن النظام (iOS vs Android)
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIOS = /iphone|ipad|ipod/.test(userAgent) && !/crios/.test(userAgent); // استثناء Chrome على iOS
    const isAndroid = /android/.test(userAgent);

    setPlatform(isIOS ? 'ios' : isAndroid ? 'android' : 'other');

    // 3. [P88]: معايرة نبض الظهور (قانون الـ 24 ساعة)
    const checkAndShowPrompt = () => {
      const dismissed = localStorage.getItem('pwa_prompt_dismissed');
      const now = Date.now();
      if (!dismissed || now - parseInt(dismissed) > 24 * 60 * 60 * 1000) {
        setShowPrompt(true);
      }
    };

    // [ANDROID]: اعتراض نبضة التثبيت التلقائية
    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      checkAndShowPrompt();
    };

    // [iOS]: إطلاق الوكيل الإرشادي بعد 4 ثوانٍ فقط (تحسين زمن الاستجابة)
    if (isIOS) {
      const timer = setTimeout(checkAndShowPrompt, 4000);
      return () => clearTimeout(timer);
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  }, []);

  const handleInstallClick = useCallback(async () => {
    triggerHaptic('success');
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setShowPrompt(false);
      }
      setDeferredPrompt(null);
    }
  }, [deferredPrompt]);

  const dismissPrompt = () => {
    triggerHaptic('light');
    setShowPrompt(false);
    localStorage.setItem('pwa_prompt_dismissed', Date.now().toString());
  };

  if (isStandalone || !showPrompt) return null;

  return (
    <div 
      className="fixed bottom-24 left-4 right-4 bg-card/90 backdrop-blur-3xl border-2 border-primary/40 p-6 rounded-[2.5rem] shadow-[0_20px_100px_rgba(0,0,0,0.9)] z-[9999] flex flex-col gap-5 animate-in slide-in-from-bottom-20 duration-1000"
      dir={locale === 'ar' ? 'rtl' : 'ltr'}
    >
      <div className="flex items-start gap-4">
        <div className="h-14 w-14 bg-primary/20 rounded-2xl flex items-center justify-center shrink-0 border border-primary/30 shadow-inner">
          <Sparkles className="h-8 w-8 text-primary animate-pulse" />
        </div>
        
        <div className="flex-1 space-y-2">
          <h4 className="text-lg font-black italic uppercase tracking-tighter text-foreground leading-none">
            {locale === 'ar' ? 'استوطن القلعة على هاتفك' : 'Install Safar Gate App'}
          </h4>
          
          {platform === 'ios' ? (
            <div className="text-[10px] text-muted-foreground leading-relaxed font-bold">
              {locale === 'ar' ? (
                <>للتثبيت السيادي: اضغط <Share className="h-4 w-4 inline mx-1 text-blue-400" /> ثم اختر <PlusSquare className="h-4 w-4 inline mx-1 text-primary" /> <span className="text-foreground">"إضافة للشاشة الرئيسية"</span>.</>
              ) : (
                <>Sovereign Install: Tap <Share className="h-4 w-4 inline mx-1 text-blue-400" /> then <PlusSquare className="h-4 w-4 inline mx-1 text-primary" /> <span className="text-foreground">"Add to Home Screen"</span>.</>
              )}
            </div>
          ) : (
            <p className="text-[10px] text-muted-foreground leading-relaxed font-bold">
              {locale === 'ar' ? 'احصل على تجربة سريعة، تنبيهات سيادية فورية، وعمل دون انقطاع النبض الشبكي.' : 'Experience lightning speed, sovereign alerts, and zero offline pulse loss.'}
            </p>
          )}
        </div>
        
        <button onClick={dismissPrompt} className="text-muted-foreground hover:text-destructive transition-colors">
          <X className="h-6 w-6" />
        </button>
      </div>
      
      {platform !== 'ios' && (
        <Button 
          onClick={handleInstallClick} 
          className="w-full h-16 rounded-3xl font-black text-lg gap-3 shadow-[0_10px_30px_rgba(190,174,119,0.3)] bg-primary text-black hover:bg-primary/90 hover:scale-[1.02] active:scale-95 transition-all"
        >
          <Download className="h-5 w-5" /> 
          {locale === 'ar' ? 'تثبيت تطبيق سفريات الآن' : 'Install App Now'}
        </Button>
      )}

      {platform === 'ios' && (
        <div className="flex justify-center flex-col items-center gap-2 opacity-50 animate-bounce">
           <ArrowBigDown className="h-5 w-5 text-primary" />
           <div className="h-1 w-12 bg-primary/40 rounded-full" />
        </div>
      )}
    </div>
  );
}
