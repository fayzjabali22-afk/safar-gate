'use client';

/**
 * @page LandingPage
 * @description THE REINFORCED SOVEREIGN HUB (V2.3 - ROLE FIX - SCR-081)
 * [SCR-081]: Fixed Role Swapping. Strictly mapped Traveler and Carrier paths.
 * [HEGEMONY]: Mohamed's Luxury UI with Absolute Logical Separation.
 */

import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Shield, Zap, DollarSign, Users,
  ArrowLeft, Mail, Send,
  MenuIcon, Sparkles, MapPinned, Bus, Globe, Loader2
} from 'lucide-react';
import { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LanguageSwitcher } from '@/components/language-switcher';
import {
  Dialog, DialogContent, DialogDescription, DialogTitle,
  DialogFooter, DialogHeader
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { toast } from '@/hooks/use-toast';
import { signInWithEmail } from '@/lib/simple-auth';
import { useAuth, useFirestore } from '@/firebase';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { triggerHaptic } from '@/lib/utils';
import { Link } from '@/i18n/routing';

const LOGO_URL = '/logo.png';

function StatCard({ value, label }: { value: number; label: string }) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        let start = 0;
        const end = value;
        const duration = 2000;
        const step = end / (duration / 16);
        const timer = setInterval(() => {
          start += step;
          if (start >= end) { setCount(end); clearInterval(timer); }
          else setCount(Math.floor(start));
        }, 16);
        observer.disconnect();
      }
    }, { threshold: 0.3 });
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [value]);

  return (
    <div ref={ref} className="text-center group">
      <div className="text-5xl font-black mb-2 text-primary tracking-tighter drop-shadow-lg group-hover:scale-110 transition-transform duration-500">
        {count.toLocaleString()}+
      </div>
      <div className="text-[10px] font-black uppercase tracking-[0.2em] text-rose-200/50">
        {label}
      </div>
    </div>
  );
}

function ContactForm() {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const t = useTranslations('home');

  const handleSubmit = async () => {
    if (!form.name || !form.email || !form.message) return;
    setLoading(true);
    triggerHaptic('success');
    await new Promise(r => setTimeout(r, 1200));
    setSent(true);
    setLoading(false);
  };

  if (sent) {
    return (
      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center justify-center gap-4 py-16 bg-primary/5 rounded-[2.5rem] border border-primary/20">
        <div className="w-20 h-20 rounded-full bg-primary/20 border border-primary/40 flex items-center justify-center shadow-inner">
          <Send className="w-10 h-10 text-primary animate-pulse" />
        </div>
        <p className="text-primary font-black text-xl italic uppercase tracking-tighter">{t('contact.success')}</p>
      </motion.div>
    );
  }

  return (
    <div className="flex flex-col gap-6 p-8 bg-card/40 backdrop-blur-2xl rounded-[2.5rem] border border-white/5 shadow-2xl">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="text-[10px] font-black uppercase tracking-widest text-primary/70 mr-1">{t('contact.name')}</label>
          <input
            type="text"
            placeholder={t('contact.namePlaceholder')}
            value={form.name}
            onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
            className="w-full bg-black/40 border border-white/10 focus:border-primary/50 rounded-2xl px-5 py-4 text-white placeholder-white/20 outline-none transition-all font-bold"
          />
        </div>
        <div className="space-y-2">
          <label className="text-[10px] font-black uppercase tracking-widest text-primary/70 mr-1">{t('contact.email')}</label>
          <input
            type="email"
            placeholder={t('contact.emailPlaceholder')}
            value={form.email}
            onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
            className="w-full bg-black/40 border border-white/10 focus:border-primary/50 rounded-2xl px-5 py-4 text-white placeholder-white/20 outline-none transition-all font-bold"
          />
        </div>
      </div>
      <div className="space-y-2">
        <label className="text-[10px] font-black uppercase tracking-widest text-primary/70 mr-1">{t('contact.message')}</label>
        <textarea
          rows={5}
          placeholder={t('contact.messagePlaceholder')}
          value={form.message}
          onChange={e => setForm(p => ({ ...p, message: e.target.value }))}
          className="w-full bg-black/40 border border-white/10 focus:border-primary/50 rounded-2xl px-5 py-4 text-white placeholder-white/20 outline-none transition-all font-bold resize-none"
        />
      </div>
      <Button
        onClick={handleSubmit}
        disabled={loading}
        className="w-full h-16 bg-primary text-black font-black text-xl italic uppercase tracking-tighter rounded-2xl shadow-xl hover:scale-[1.02] active:scale-95 transition-all gap-3"
      >
        {loading ? <Loader2 className="animate-spin w-6 h-6" /> : <Send className="w-6 h-6" />}
        {t('contact.send')}
      </Button>
    </div>
  );
}

export default function LandingPage() {
  const router = useRouter();
  const locale = useLocale();
  const auth = useAuth();
  const firestore = useFirestore();
  const t = useTranslations('home');
  const ta = useTranslations();
  
  const [email, setEmail] = useState('FAYZ@safar.com');
  const [password, setPassword] = useState('');
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);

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
    <main dir={locale === 'ar' ? 'rtl' : 'ltr'} className="min-h-screen bg-background text-white font-body overflow-x-hidden selection:bg-primary selection:text-black">
      
      {/* 🧭 Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 h-20 bg-background/60 backdrop-blur-2xl border-b border-white/5 flex items-center justify-between px-6 md:px-12">
        <div onClick={handleLogoClick} className="cursor-pointer hover:scale-110 transition-transform duration-500 active:scale-90 relative h-10 w-40">
           <Image src={LOGO_URL} alt="Safar Gate" fill className="object-contain" priority />
        </div>

        <div className="hidden md:flex items-center gap-6">
          <LanguageSwitcher />
          <Button
            variant="outline"
            className="border-primary/40 text-primary bg-primary/5 hover:bg-primary hover:text-black font-black italic uppercase text-xs tracking-widest h-11 px-6 rounded-xl shadow-lg transition-all"
            onClick={() => router.push(`/email-login`)}
          >
            <Shield className="w-4 h-4 mr-2" />
            {locale === 'ar' ? 'دخول الكوادر' : 'Staff Access'}
          </Button>
        </div>

        <button className="md:hidden text-primary p-2" onClick={() => setMenuOpen(p => !p)}>
          <MenuIcon className="w-8 h-8" />
        </button>

        <AnimatePresence>
          {menuOpen && (
            <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="absolute top-full left-0 right-0 bg-background/95 backdrop-blur-3xl border-b border-white/10 p-6 flex flex-col gap-4 shadow-2xl">
              <LanguageSwitcher fullWidth />
              <Button
                variant="outline"
                className="border-primary/40 text-primary bg-primary/5 h-14 font-black italic uppercase tracking-widest rounded-2xl"
                onClick={() => { router.push(`/email-login`); setMenuOpen(false); }}
              >
                <Shield className="w-5 h-5 mr-2" />
                دخول الكوادر
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* 🌌 Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center pt-20 px-4 overflow-hidden">
        <div className="absolute inset-0 z-0">
           <div className="absolute inset-0 bg-gradient-to-b from-primary/10 via-background to-background" />
           <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-primary/5 rounded-full blur-[120px] animate-pulse" />
        </div>

        <div className="max-w-5xl mx-auto text-center z-10 space-y-10">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
             <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 px-6 py-2 rounded-full text-[10px] font-black uppercase tracking-[0.4em] shadow-2xl mb-6">
                <Sparkles className="h-4 w-4 mr-2 animate-pulse" />
                The Sovereign Brokerage Gateway
             </Badge>
             <h1 className="text-6xl md:text-9xl font-black tracking-tighter italic uppercase leading-none drop-shadow-2xl">
                {t('hero.title1')} <br />
                <span className="text-primary">{t('hero.brand')}</span>
             </h1>
             <p className="text-xl md:text-3xl text-gray-400 max-w-3xl mx-auto mt-8 font-medium leading-relaxed drop-shadow-md">
                {t('hero.subtitle')}
             </p>
          </motion.div>

          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.4, duration: 0.8 }} className="flex flex-col sm:flex-row gap-6 justify-center">
            {/* [SCR-081] FIXED ROLES: Strictly mapped to prevent context sliding. */}
            <Link href="/login?role=traveler">
              <Button
                size="lg"
                className="h-20 px-12 rounded-3xl bg-primary text-black font-black text-2xl italic uppercase tracking-tighter shadow-[0_20px_50px_rgba(190,174,119,0.3)] hover:scale-105 active:scale-95 transition-all gap-4"
              >
                {t('hero.cta1')} <ArrowLeft className="w-6 h-6" />
              </Button>
            </Link>
            <Link href="/login?role=carrier">
              <Button
                size="lg"
                variant="outline"
                className="h-20 px-12 rounded-3xl border-2 border-primary/30 text-primary bg-white/5 font-black text-2xl italic uppercase tracking-tighter hover:bg-primary hover:text-black shadow-2xl transition-all"
              >
                {t('hero.cta2')}
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* 🏛️ Portal Cards Section */}
      <section className="py-32 px-4 relative bg-black/20">
        <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* 🧳 Traveler Portal (Hegemony: Mohamed) */}
          <Card className="group relative overflow-hidden rounded-[2.5rem] border-2 border-white/5 bg-card/40 backdrop-blur-2xl transition-all duration-500 hover:border-primary/40 hover:shadow-[0_0_50px_rgba(190,174,119,0.15)]">
            <div className="absolute top-0 left-0 w-1.5 h-full bg-primary/40 group-hover:bg-primary transition-all" />
            <div className="p-10 space-y-6">
              <div className="flex justify-between items-start">
                <MapPinned className="h-12 w-12 text-primary group-hover:scale-110 transition-transform duration-700" />
                <Badge variant="outline" className="font-black text-[8px] tracking-widest uppercase border-primary/20 text-primary">Traveler Node</Badge>
              </div>
              <div>
                <h3 className="text-3xl font-black text-white italic uppercase tracking-tighter">{ta('traveler.title')}</h3>
                <p className="text-rose-200/60 leading-relaxed font-medium mt-2">{ta('traveler.searchTrips')}</p>
              </div>
              <Link href="/login?role=traveler">
                <Button className="w-full h-16 rounded-2xl bg-primary text-black font-black text-lg gap-3 shadow-2xl hover:scale-[1.02] transition-all">
                  {ta('traveler.bookNow')} <ArrowLeft className="h-5 w-5" />
                </Button>
              </Link>
            </div>
          </Card>

          {/* 🚌 Carrier Portal (Hegemony: Mohamed) */}
          <Card className="group relative overflow-hidden rounded-[2.5rem] border-2 border-white/5 bg-card/40 backdrop-blur-2xl transition-all duration-500 hover:border-amber-500/40 hover:shadow-[0_0_50px_rgba(245,158,11,0.1)]">
            <div className="absolute top-0 left-0 w-1.5 h-full bg-amber-500/40 group-hover:bg-amber-500 transition-all" />
            <div className="p-10 space-y-6">
              <div className="flex justify-between items-start">
                <Bus className="h-12 w-12 text-amber-500 group-hover:scale-110 transition-transform duration-700" />
                <Badge variant="outline" className="font-black text-[8px] tracking-widest uppercase border-amber-500/20 text-amber-500">Carrier Node</Badge>
              </div>
              <div>
                <h3 className="text-3xl font-black text-white italic uppercase tracking-tighter">{ta('carrier.title')}</h3>
                <p className="text-rose-200/60 leading-relaxed font-medium mt-2">{ta('carrier.addTrip')}</p>
              </div>
              <Link href="/login?role=carrier">
                <Button variant="outline" className="w-full h-16 rounded-2xl border-amber-500/50 text-amber-500 font-black text-lg gap-3 bg-amber-500/5 hover:bg-amber-500 hover:text-white shadow-2xl hover:scale-[1.02] transition-all">
                  {ta('carrier.myTrip')} <ArrowLeft className="h-5 w-5" />
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      </section>

      {/* ✉️ Contact Section */}
      <section className="py-32 px-4">
        <div className="max-w-4xl mx-auto space-y-16">
           <div className="text-center">
              <h2 className="text-4xl md:text-6xl font-black italic uppercase tracking-tighter mb-4 text-[#BFAF78]">{t('contact.title')}</h2>
              <div className="h-1 w-24 bg-primary mx-auto rounded-full" />
           </div>
           <ContactForm />
        </div>
      </section>

      {/* 🏢 Footer */}
      <footer className="border-t border-white/5 py-20 px-6">
        <div className="max-w-7xl mx-auto flex flex-col items-center gap-12">
           <div className="relative h-12 w-48 grayscale opacity-50 hover:grayscale-0 hover:opacity-100 transition-all duration-500">
              <Image src={LOGO_URL} alt="Safar Gate" fill className="object-contain" />
           </div>
           <div className="text-center space-y-4">
              <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.5em]">Sovereign Logistics • Digital Constitution 2.0</p>
              <p className="text-[8px] text-muted-foreground/30">© 2026 SAFAR GATE — ALL RIGHTS RESERVED IN THE BLACK BOX</p>
           </div>
        </div>
      </footer>

      {/* 🔐 Admin Modal */}
      <Dialog open={showAdminModal} onOpenChange={setShowAdminModal}>
        <DialogContent className="sm:max-w-md bg-card/95 backdrop-blur-3xl border-2 border-primary/20 rounded-[3rem] shadow-[0_0_100px_rgba(0,0,0,0.8)] z-[100]" dir="rtl">
          <form onSubmit={handleAdminLogin}>
            <DialogHeader className="text-center space-y-4">
              <div className="mx-auto p-5 bg-primary/10 rounded-[1.5rem] w-fit border border-primary/20 shadow-inner">
                <Shield className="h-10 w-10 text-primary animate-pulse" />
              </div>
              <DialogTitle className="text-3xl font-black italic uppercase tracking-tighter text-white">{ta('admin.login')}</DialogTitle>
            </DialogHeader>
            <div className="grid gap-6 py-8">
              {error && <div className="bg-destructive/10 p-4 rounded-2xl text-destructive text-xs text-center font-bold">{error}</div>}
              <div className="space-y-2">
                <Label className="text-[10px] font-black text-primary/70">البريد السيادي</Label>
                <Input type="email" value={email} onChange={e => setEmail(e.target.value)} required dir="ltr" className="bg-black/40 border-white/5 rounded-2xl text-white" />
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-black text-primary/70">مفتاح الدخول</Label>
                <Input type="password" value={password} onChange={e => setPassword(e.target.value)} required dir="ltr" className="bg-black/40 border-white/5 rounded-2xl text-white text-center" />
              </div>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={isLoading} className="w-full h-14 rounded-2xl bg-primary text-black font-black text-lg">إلغاء القفل</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </main>
  );
}
