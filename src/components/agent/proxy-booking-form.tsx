'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel } from '@/components/ui/form';
import { Zap, Copy, CheckCircle2, Loader2, RefreshCw } from 'lucide-react';
import { useFunctions } from '@/firebase';
import { httpsCallable } from 'firebase/functions';
import { useToast } from '@/hooks/use-toast';

/**
 * @component ProxyBookingForm
 * @description THE REINFORCED PROXY INJECTOR (SC-702 V1.0)
 * Allows agents to create ghost traveler profiles and generate magic booking links.
 * Protocol 16: Diamond Sterilization. Protocol 88: Zero Network Waste.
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

  const onSubmit = async (data: any) => {
    if (!functions) return;
    
    // Quick Validation
    if (!data.passengerPhone.startsWith('+')) {
        toast({ variant: "destructive", title: "تنسيق الهاتف", description: "يجب إدخال الرقم الدولي مسبوقاً بـ +" });
        return;
    }

    setIsSubmitting(true);
    try {
      const createProxy = httpsCallable(functions, 'createProxyBooking');
      const result = await createProxy(data);
      const link = (result.data as any).magicLink;
      setMagicLink(link);
      toast({ title: "تم الحجز بالنيابة ✅", description: "تم توليد الرابط السحري بنجاح." });
    } catch (error: any) {
      toast({ variant: "destructive", title: "فشل الحجز", description: error.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyLink = () => {
    navigator.clipboard.writeText(magicLink);
    toast({ title: "تم النسخ 📋", description: "الرابط جاهز للإرسال للمسافر عبر واتساب أو SMS." });
  };

  if (magicLink) {
    return (
      <div className="bg-emerald-50 border-2 border-emerald-200 p-6 rounded-3xl text-center space-y-4 animate-in zoom-in duration-500 shadow-lg">
        <div className="bg-emerald-100 p-3 rounded-full w-fit mx-auto">
            <CheckCircle2 className="h-12 w-12 text-emerald-600" />
        </div>
        <h3 className="font-black text-xl text-emerald-900 tracking-tight">الرابط السحري جاهز!</h3>
        <p className="text-sm text-emerald-700 font-bold leading-relaxed">
            قم بنسخ الرابط وإرساله للمسافر. بمجرد دخوله، سيوثق السحاب عمولتك آلياً.
        </p>
        <div className="flex items-center gap-2 bg-white p-2 rounded-2xl border border-emerald-100 shadow-inner">
          <Input value={magicLink} readOnly className="border-0 bg-transparent text-xs font-mono font-bold" dir="ltr" />
          <Button onClick={copyLink} size="icon" variant="secondary" className="rounded-xl h-10 w-10"><Copy className="h-4 w-4" /></Button>
        </div>
        <div className="pt-2">
            <Button onClick={() => { setMagicLink(''); form.reset(); }} variant="outline" className="w-full h-12 rounded-2xl border-emerald-200 text-emerald-700 hover:bg-emerald-100 font-black">
                <RefreshCw className="ml-2 h-4 w-4" /> حجز جديد لراكب آخر
            </Button>
        </div>
      </div>
    );
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 bg-white p-6 rounded-3xl shadow-xl border border-slate-100">
        <div className="flex items-center justify-between border-b pb-4">
            <h3 className="font-black text-xl flex items-center gap-2 text-slate-900">
                <Zap className="h-6 w-6 text-primary animate-pulse" /> 
                الحجز السريع (Proxy)
            </h3>
            <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground bg-muted px-2 py-1 rounded-full">Secure Agent Node</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField control={form.control} name="passengerName" render={({ field }) => (
            <FormItem>
                <FormLabel className="text-xs font-bold">اسم المسافر الكامل</FormLabel>
                <FormControl><Input placeholder="الاسم كما في الهوية" {...field} className="h-12 rounded-xl bg-slate-50" /></FormControl>
            </FormItem>
          )} />
          <FormField control={form.control} name="passengerPhone" render={({ field }) => (
            <FormItem>
                <FormLabel className="text-xs font-bold">رقم الهاتف (دولي)</FormLabel>
                <FormControl><Input placeholder="+9627XXXXXXXX" {...field} dir="ltr" className="h-12 rounded-xl bg-slate-50 font-mono" /></FormControl>
            </FormItem>
          )} />
          <FormField control={form.control} name="origin" render={({ field }) => (
            <FormItem>
                <FormLabel className="text-xs font-bold">مدينة الانطلاق</FormLabel>
                <FormControl><Input placeholder="مثل: عمّان" {...field} className="h-12 rounded-xl bg-slate-50" /></FormControl>
            </FormItem>
          )} />
          <FormField control={form.control} name="destination" render={({ field }) => (
            <FormItem>
                <FormLabel className="text-xs font-bold">مدينة الوصول</FormLabel>
                <FormControl><Input placeholder="مثل: الرياض" {...field} className="h-12 rounded-xl bg-slate-50" /></FormControl>
            </FormItem>
          )} />
          <FormField control={form.control} name="agentFee" render={({ field }) => (
            <FormItem className="md:col-span-2">
                <FormLabel className="text-xs font-black text-primary">أتعاب الخدمة (تضاف للفاتورة)</FormLabel>
                <FormControl><Input type="number" {...field} className="h-14 rounded-xl bg-primary/5 border-primary/20 text-xl font-black text-center" /></FormControl>
            </FormItem>
          )} />
        </div>

        <Button type="submit" className="w-full font-black h-14 rounded-2xl text-lg shadow-lg active:scale-95 transition-all" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="animate-spin h-6 w-6" /> : "اعتماد الطلب وتوليد الرابط"}
        </Button>
      </form>
    </Form>
  );
}
