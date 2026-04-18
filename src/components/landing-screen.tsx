'use client';

import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { MapPinned, ArrowLeft, Bus, Shield, Loader2, AlertCircle, Sparkles, Globe } from 'lucide-react';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { Logo } from '@/components/logo';
import { useState, useCallback } from 'react';
import { useAuth, useFirestore } from '@/firebase';
import { signInWithEmail } from '@/lib/simple-auth';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useTranslations, useLocale } from 'next-intl';
import { Link } from '@/i18n/routing';
import { LanguageSwitcher } from './language-switcher';
import { useToast } from '@/hooks/use-toast';
import { cn, triggerHaptic } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

/**
 * @page LandingScreen (Merged Sovereign Edition)
 * @description الهيئة النهائية المندمجة لهوم بيج سفريات.
 * [SCR-084]: Removed Hero redundant CTAs for visual consolidation.
 * [HEGEMONY]: Mohamed's Luxury UI with Absolute Logical Separation.
 */
export default function LandingScreen() {
  const t = useTranslations();
  const locale = useLocale();
  const { toast } = useToast();
  const bgImage = PlaceHolderImages.find((img) => img.id === 'login-background');

  const auth = useAuth();
  const firestore = useFirestore();
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [email, setEmail] = useState('FAYZ@safar.com');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogoClick = useCallback(() => {
    triggerHaptic('success');
    setShowAdminModal(true);
  }, []);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth || !firestore) return;

    setIsLoading(true);
    setError('');

    try {
      const result = await signInWithEmail(auth, firestore, email, password);
      if (result?.user) {
        await result.user.getIdToken(true);
        toast({ title: 'تم التحقق من الهوية السيادية ✅' });
        window.location.href = `/${locale}/admin`;
      }
    } catch (err: any) {
      setError('فشل في الختم السيادي. تأكد من المفاتيح.');
      toast({ variant: 'destructive', title: 'خطأ أمني', description: 'المفاتيح غير متطابقة.' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full flex flex-col items-center justify-center overflow-hidden bg-background" dir={locale === 'ar' ? 'rtl' : 'ltr'}>
      
      {/* 🌌 Background Mastery (Mohamed's Vision) */}
      <div className="absolute inset-0 z-0">
        {bgImage && (
          <Image
            src={bgImage.imageUrl}
            alt="Safar Gate Background"
            fill
            className="object-cover opacity-60 scale-105"
            priority
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-background/80 to-background" />
        <div className="absolute inset-0 backdrop-blur-[1px]" />
      </div>

      {/* 🧭 Top Navigation Artery */}
      <nav className="absolute top-0 left-0 right-0 z-50 p-6 flex justify-between items-center">
        <div onClick={handleLogoClick} className="cursor-pointer hover:scale-105 transition-transform duration-500 active:scale-90 relative h-10 w-40">
          <Logo />
        </div>
        <div className="flex items-center gap-4">
           <LanguageSwitcher />
        </div>
      </nav>

      {/* 🎭 Main Content (The Merged Luxury) */}
      <main className="relative z-10 w-full max-w-6xl px-4 flex flex-col items-center gap-12 pt-20">
        
        <div className="text-center space-y-6 animate-in fade-in slide-in-from-bottom-8 duration-1000">
          <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 px-6 py-1.5 rounded-full text-[10px] font-black uppercase tracking-[0.3em] shadow-xl">
             <Sparkles className="h-3 w-3 mr-2 animate-pulse" />
             The Global Brokerage Standard
          </Badge>
          
          <h1 className="text-5xl md:text-8xl font-black text-white tracking-tighter italic uppercase leading-none drop-shadow-[0_10px_30px_rgba(0,0,0,0.5)]">
            {t('common.appName')}
          </h1>
          
          <p className="text-xl md:text-2xl text-gray-300 max-w-2xl mx-auto font-medium leading-relaxed drop-shadow-md">
            {t('common.welcome')}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-4xl animate-in fade-in zoom-in duration-1000 delay-300">
          
          {/* 🧳 Traveler Portal (Hegemony: Mohamed) */}
          <Card className="group relative overflow-hidden rounded-[2.5rem] border-2 border-white/5 bg-card/40 backdrop-blur-2xl transition-all duration-500 hover:border-primary/40 hover:shadow-[0_0_50px_rgba(190,174,119,0.15)]">
            <div className="absolute top-0 left-0 w-1.5 h-full bg-primary/40 group-hover:bg-primary transition-all" />
            <CardHeader className="p-8">
              <div className="flex justify-between items-start mb-4">
                <MapPinned className="h-12 w-12 text-primary group-hover:scale-110 transition-transform duration-700" />
                <Badge variant="outline" className="font-black text-[8px] tracking-widest uppercase border-primary/20 text-primary">Traveler Node</Badge>
              </div>
              <CardTitle className="text-3xl font-black text-white italic">{t('traveler.title')}</CardTitle>
              <CardDescription className="text-gray-400 text-sm font-bold mt-2">{t('traveler.searchTrips')}</CardDescription>
            </CardHeader>
            <CardContent className="p-8 pt-0">
               <Link href="/login?role=traveler">
                 <Button className="w-full h-16 rounded-2xl bg-primary text-black font-black text-lg gap-3 shadow-2xl hover:scale-[1.02] transition-all">
                    {t('traveler.bookNow')} <ArrowLeft className="h-5 w-5" />
                 </Button>
               </Link>
            </CardContent>
          </Card>

          {/* 🚌 Carrier Portal (Hegemony: Mohamed) */}
          <Card className="group relative overflow-hidden rounded-[2.5rem] border-2 border-white/5 bg-card/40 backdrop-blur-2xl transition-all duration-500 hover:border-amber-500/40 hover:shadow-[0_0_50px_rgba(245,158,11,0.1)]">
            <div className="absolute top-0 left-0 w-1.5 h-full bg-amber-500/40 group-hover:bg-amber-500 transition-all" />
            <CardHeader className="p-8">
              <div className="flex justify-between items-start mb-4">
                <Bus className="h-12 w-12 text-amber-500 group-hover:scale-110 transition-transform duration-700" />
                <Badge variant="outline" className="font-black text-[8px] tracking-widest uppercase border-amber-500/20 text-amber-500">Carrier Node</Badge>
              </div>
              <CardTitle className="text-3xl font-black text-white italic">{t('carrier.title')}</CardTitle>
              <CardDescription className="text-gray-400 text-sm font-bold mt-2">{t('carrier.addTrip')}</CardDescription>
            </CardHeader>
            <CardContent className="p-8 pt-0">
               <Link href="/login?role=carrier">
                 <Button variant="outline" className="w-full h-16 rounded-2xl border-amber-500/50 text-amber-500 font-black text-lg gap-3 bg-amber-500/5 hover:bg-amber-500 hover:text-white shadow-2xl hover:scale-[1.02] transition-all">
                    {t('carrier.myTrip')} <ArrowLeft className="h-5 w-5" />
                 </Button>
               </Link>
            </CardContent>
          </Card>

        </div>

        {/* 🏢 Bottom Artery */}
        <div className="flex flex-col items-center gap-4 mt-8 opacity-40 hover:opacity-100 transition-opacity">
           <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.4em] text-gray-500">
              <Globe className="h-3 w-3" /> Cross-Border Intelligence
           </div>
           <p className="text-[9px] font-mono text-gray-600">© 2026 SAFAR GATE • SOVEREIGN GENOME V2.0</p>
        </div>

      </main>

      {/* 🔐 Sovereign Admin Portal (Our Logic) */}
      <Dialog open={showAdminModal} onOpenChange={setShowAdminModal}>
        <DialogContent className="sm:max-w-md bg-card/95 backdrop-blur-3xl border-2 border-primary/20 rounded-[3rem] shadow-[0_0_100px_rgba(0,0,0,0.8)] z-[100]" dir="rtl">
          <form onSubmit={handleAdminLogin}>
            <DialogHeader className="text-center">
              <div className="mx-auto p-4 bg-primary/10 rounded-2xl w-fit mb-2 border border-primary/20">
                <Shield className="h-8 w-8 text-primary animate-pulse" />
              </div>
              <DialogTitle className="text-2xl font-black italic uppercase tracking-tighter">{t('admin.login')}</DialogTitle>
              <DialogDescription className="text-xs font-bold text-muted-foreground uppercase tracking-widest">{t('admin.title')}</DialogDescription>
            </DialogHeader>
            <div className="grid gap-6 py-6">
              {error && (
                <div className="bg-destructive/10 p-4 rounded-xl border border-destructive/20 text-destructive text-xs text-center font-bold animate-in shake duration-300">
                  <AlertCircle className="h-4 w-4 inline mr-2" /> {error}
                </div>
              )}
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-widest text-primary mr-1">البريد السيادي</Label>
                <Input id="email-secret" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required dir="ltr" className="font-mono h-12 bg-muted/20 border-primary/10 rounded-xl" />
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-widest text-primary mr-1">مفتاح الدخول</Label>
                <Input id="password-secret" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required dir="ltr" className="font-mono h-12 bg-muted/20 border-primary/10 rounded-xl" />
              </div>
            </div>
            <DialogFooter className="gap-3">
              <Button type="button" variant="ghost" onClick={() => setShowAdminModal(false)} disabled={isLoading} className="rounded-xl font-bold">إلغاء</Button>
              <Button type="submit" disabled={isLoading} className="flex-1 h-12 rounded-xl font-black shadow-xl">
                {isLoading ? <Loader2 className="animate-spin h-5 w-5" /> : "دخول القائد"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
