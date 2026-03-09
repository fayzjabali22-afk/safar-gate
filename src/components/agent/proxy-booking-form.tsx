'use client';

import { useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel } from '@/components/ui/form';
import { Zap, CheckCircle2, Loader2, RefreshCw, Share2, Activity, Coins } from 'lucide-react';
import { useFunctions } from '@/firebase';
import { httpsCallable } from 'firebase/functions';
import { useToast } from '@/hooks/use-toast';
import { triggerHaptic } from '@/lib/utils';

/**
 * @component ProxyBookingForm
 * @description THE REINFORCED PROXY INJECTOR (STERILIZED - V8.7 - BLACK EDITION)
 * [V8.7]: Applied Black UI Theme for the Proxy container as per Sovereign Command.
 * Protocols: 16 (Hygiene), 88 (Zero Waste), 14 (Surgical Injection).
 */
export function ProxyBookingForm() {
  const functions = useFunctions();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [magicLink, setMagicLink] = useState('');
  
  const form = useForm({
    defaultValues: { 
      passengerName: '', 
      passengerPhone: '', 
      origin: '', 
      destination: '', 
      agentFee: 0 
    }
  });

  const onSubmit = useCallback(async (data: any) => {
    if (!functions) return;
    
    // Strict Phone Integrity Check
    if (!data.passengerPhone.startsWith('+')) {
        toast({ variant: "destructive", title: "تنسيق الهاتف", description: "يجب إدخل الرقم الدولي مسبوقاً بـ +" });
        return;
    }

    setIsSubmitting(true);
    try {
      const createProxy = httpsCallable(functions, 'createProxyBooking');
      const result = await createProxy(data);
      const link = (result.data as any).magicLink;
      setMagicLink(link);
      triggerHaptic('success');
      toast({ title: "تم الحجز بالنيابة ✅" });
    } catch (error: any) {
      toast({ variant: "destructive", title: "فشل الحجز", description: error.message });
    } finally {
      setIsSubmitting(false);
    }
  }, [functions, toast]);

  /**
   * @function handleNativeShare
   * @description THE SOVEREIGN SHARE ENGINE
   * Leverages Mobile Native Share with fallback to Clipboard.
   */
  const handleNativeShare = useCallback(async () => {
    if (!magicLink) return;

    const shareData = {
      title: 'تذكرة سفر - سفريات',
      text: `مرحباً، لقد حجزت رحلتك عبر سفريات. قم بتأكيد بياناتك وحجز مقعدك عبر هذا الرابط السيادي: \n${magicLink}`,
      url: magicLink,
    };

    triggerHaptic('heavy');

    if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        console.log("Share cancelled or failed");
      }
    } else {
      // Fallback for Desktop/Unsupported Browsers
      navigator.clipboard.writeText(magicLink);
      toast({ title: "تم النسخ للحافظة 📋", description: "المشاركة الأصلية غير مدعومة في هذا المتصفح." });
    }
  }, [magicLink, toast]);

  if (magicLink) {
    return (
      <div className="bg-emerald-950/20 border-2 border-emerald-500/20 p-6 rounded-3xl text-center space-y-4 animate-in zoom-in duration-500 shadow-2xl backdrop-blur-xl">
        <div className="bg-emerald-500/10 p-3 rounded-full w-fit mx-auto border border-emerald-500/20">
            <CheckCircle2 className="h-12 w-12 text-emerald-500" />
        </div>
        <h3 className="font-black text-xl text-white tracking-tight">الرابط السحري جاهز!</h3>
        <p className="text-sm text-emerald-400 font-bold">قم بمشاركة الرابط مع المسافر فوراً عبر واتساب أو الرسائل.</p>
        <div className="flex items-center gap-2 bg-black/40 p-2 rounded-2xl border border-white/10 shadow-inner">
          <Input value={magicLink} readOnly className="border-0 bg-transparent text-xs font-mono font-bold text-emerald-400" dir="ltr" />
          <Button onClick={handleNativeShare} size="icon" variant="secondary" className="rounded-xl h-10 w-10 bg-primary/10 text-primary hover:bg-primary/20 border border-primary/20">
            <Share2 className="h-4 w-4" />
          </Button>
        </div>
        <Button onClick={() => { setMagicLink(''); form.reset(); }} variant="outline" className="w-full h-12 rounded-2xl border-white/10 text-white font-black hover:bg-white/5">
            <RefreshCcw className="ml-2 h-4 w-4" /> حجز جديد لراكب آخر
        </Button>
      </div>
    );
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 bg-black p-6 rounded-3xl shadow-2xl border border-white/5 text-white relative overflow-hidden">
        {/* Subtle Gradient Overlay */}
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary/50 to-transparent opacity-50" />
        
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <h3 className="font-black text-xl flex items-center gap-2 text-white">
                <Zap className="h-6 w-6 text-primary animate-pulse" /> 
                الحجز السريع (Proxy)
            </h3>
            <span className="text-[10px] font-black uppercase text-zinc-500 bg-zinc-900 px-2 py-1 rounded-full border border-white/5">Secure Node</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField control={form.control} name="passengerName" render={({ field }) => (
            <FormItem>
                <FormLabel className="text-xs font-bold text-zinc-400">اسم المسافر الكامل</FormLabel>
                <FormControl>
                  <Input 
                    placeholder="الاسم كما في الهوية" 
                    {...field} 
                    className="h-12 rounded-xl bg-zinc-900 border-white/10 text-white placeholder:text-zinc-600 focus:ring-primary/30" 
                  />
                </FormControl>
            </FormItem>
          )} />
          <FormField control={form.control} name="passengerPhone" render={({ field }) => (
            <FormItem>
                <FormLabel className="text-xs font-bold text-zinc-400">رقم الهاتف (دولي)</FormLabel>
                <FormControl>
                  <Input 
                    placeholder="+9627XXXXXXXX" 
                    {...field} 
                    dir="ltr" 
                    className="h-12 rounded-xl bg-zinc-900 border-white/10 text-white font-mono placeholder:text-zinc-600 focus:ring-primary/30" 
                  />
                </FormControl>
            </FormItem>
          )} />
          <FormField control={form.control} name="origin" render={({ field }) => (
            <FormItem>
                <FormLabel className="text-xs font-bold text-zinc-400">مدينة الانطلاق</FormLabel>
                <FormControl>
                  <Input 
                    placeholder="مثل: عمّان" 
                    {...field} 
                    className="h-12 rounded-xl bg-zinc-900 border-white/10 text-white placeholder:text-zinc-600 focus:ring-primary/30" 
                  />
                </FormControl>
            </FormItem>
          )} />
          <FormField control={form.control} name="destination" render={({ field }) => (
            <FormItem>
                <FormLabel className="text-xs font-bold text-zinc-400">مدينة الوصول</FormLabel>
                <FormControl>
                  <Input 
                    placeholder="مثل: الرياض" 
                    {...field} 
                    className="h-12 rounded-xl bg-zinc-900 border-white/10 text-white placeholder:text-zinc-600 focus:ring-primary/30" 
                  />
                </FormControl>
            </FormItem>
          )} />
          <FormField control={form.control} name="agentFee" render={({ field }) => (
            <FormItem className="md:col-span-2">
                <FormLabel className="text-xs font-black text-primary uppercase tracking-widest">أتعاب الخدمة (تضاف للفاتورة)</FormLabel>
                <FormControl>
                  <Input 
                    type="number" 
                    {...field} 
                    className="h-14 rounded-xl bg-primary/5 border-primary/20 text-xl font-black text-center text-primary focus:ring-primary/40" 
                  />
                </FormControl>
            </FormItem>
          )} />
        </div>

        <Button type="submit" className="w-full font-black h-14 rounded-2xl text-lg shadow-lg active:scale-95 transition-all bg-primary text-black hover:bg-primary/90" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="animate-spin h-6 w-6" /> : "اعتماد الطلب وتوليد الرابط"}
        </Button>
      </form>
    </Form>
  );
}
