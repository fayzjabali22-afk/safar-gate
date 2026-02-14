'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { X, Download, Share } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showIOSPrompt, setShowIOSPrompt] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);

  useEffect(() => {
    // 1. Android/Desktop Logic (Standard PWA)
    const handler = (e: any) => {
      e.preventDefault(); // Prevent chrome's mini-infobar
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handler);

    // 2. iOS Logic (Manual Detection)
    const isIOS = /iphone|ipad|ipod/.test(window.navigator.userAgent.toLowerCase());
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
    
    if (isIOS && !isStandalone) {
        // Show iOS instructions only if not already installed
        // We delay it slightly to not annoy the user immediately
        setTimeout(() => setShowIOSPrompt(true), 3000);
    }

    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
    }
  };

  const dismiss = () => setIsDismissed(true);

  if (isDismissed) return null;

  // Render for Android/Chrome
  if (deferredPrompt) {
    return (
      <div className="fixed bottom-4 left-4 right-4 z-50 animate-in slide-in-from-bottom-4 duration-700">
        <div className="bg-primary text-primary-foreground p-4 rounded-xl shadow-2xl flex items-center justify-between border border-primary/20 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="bg-white/20 p-2 rounded-full">
                <Download className="h-6 w-6" />
            </div>
            <div className="text-sm">
              <p className="font-bold">ثبّت تطبيق سفريات</p>
              <p className="text-white/80 text-xs">يعمل بدون إنترنت ويوفر البطارية.</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="secondary" onClick={handleInstallClick} className="font-bold">
              تثبيت
            </Button>
            <Button size="icon" variant="ghost" onClick={dismiss} className="h-8 w-8 text-white/50 hover:text-white">
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Render for iOS (Instructional)
  if (showIOSPrompt) {
      return (
        <div className="fixed bottom-0 left-0 right-0 z-50 p-4 bg-background/95 backdrop-blur border-t shadow-[0_-4px_20px_rgba(0,0,0,0.1)] animate-in slide-in-from-bottom-10 duration-500">
            <div className="flex items-start justify-between mb-2">
                <h3 className="font-bold text-sm">تثبيت التطبيق على الآيفون</h3>
                <Button size="icon" variant="ghost" onClick={() => setShowIOSPrompt(false)} className="h-6 w-6"><X className="h-4 w-4"/></Button>
            </div>
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <p>للحصول على أفضل تجربة:</p>
                <div className="flex items-center gap-1">
                    <span>1. اضغط</span>
                    <Share className="h-4 w-4 text-blue-500" />
                </div>
                <div className="flex items-center gap-1">
                    <span>2. اختر</span>
                    <span className="font-bold text-foreground border rounded px-1 text-xs">إضافة إلى الصفحة الرئيسية</span>
                </div>
            </div>
        </div>
      )
  }

  return null;
}
