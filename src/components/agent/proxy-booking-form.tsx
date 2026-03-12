'use client';

import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel } from '@/components/ui/form';
import { Zap, CheckCircle2, Loader2, Share2, PlusCircle, UserCheck, Phone, User, PlaneTakeoff, PlaneLanding, ShieldAlert, FileText, Globe } from 'lucide-react';
import { useFunctions } from '@/firebase';
import { httpsCallable } from 'firebase/functions';
import { useToast } from '@/hooks/use-toast';
import { triggerHaptic, cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { getCityName } from '@/lib/constants';
import { usePassengerShield } from '@/hooks/use-passenger-shield';
import { usePassengerMemory } from '@/hooks/use-passenger-memory';
import { getSovereignError } from '@/lib/error-dictionary';
import { useLocale } from 'next-intl';

/**
 * @component ProxyBookingForm
 * @description THE REINFORCED PROXY INJECTOR (STERILIZED - V28.0 - PROTOCOL 16)
 * [V28.0]: Diamond Sterilization. Purged dead logic and stabilized memory effects.
 * Protocol 16: Structural Hygiene. Protocol 88: Resource Protection.
 */

interface ProxyBookingFormProps {
  prefilledData?: {
    originCountry?: string;
    originCity?: string;
    destCountry?: string;
    destCity?: string;
    travelDate?: Date;
    seats?: number;
    vehicleCategory?: 'any' | 'small' | 'bus';
  };
  availableCarriers?: any[];
}

export function ProxyBookingForm({ prefilledData, availableCarriers }: ProxyBookingFormProps) {
  const functions = useFunctions();
  const locale = useLocale();
  const { toast } = useToast();
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [magicLink, setMagicLink] = useState('');
  
  const [carrierSearch, setCarrierSearch] = useState('');
  const [selectedCarrierId, setSelectedCarrierId] = useState<string | null>(null);
  const [selectedCarrierName, setSelectedCarrierName] = useState<string | null>(null);

  // [PROTOCOL 16]: Clean form initialization
  const form = useForm({
    defaultValues: { 
      passengers: [{ 
        passengerName: '', 
        passengerPhone: '', 
        nationality: '', 
        documentId: '', 
        passengerType: 'adult' 
      }],
      agentFee: 0 
    }
  });

  const { fields, replace } = useFieldArray({
    control: form.control,
    name: "passengers"
  });

  const currentFormValues = form.watch();

  // [PROTOCOL 55]: Restore draft from session memory
  useEffect(() => {
    const savedDraft = sessionStorage.getItem('sovereign_booking_draft');
    if (savedDraft) {
      try {
        const parsed = JSON.parse(savedDraft);
        if (parsed.passengers && parsed.passengers.length > 0) {
          form.reset(parsed);
        }
      } catch (e) {
        console.warn("[Sovereign Draft] Restoration failed.");
      }
    }
  }, [form]);

  // [PROTOCOL 88]: Debounced draft saving
  useEffect(() => {
    if (currentFormValues.passengers?.[0]?.passengerPhone) {
        const timer = setTimeout(() => {
            sessionStorage.setItem('sovereign_booking_draft', JSON.stringify(currentFormValues));
        }, 1000);
        return () => clearTimeout(timer);
    }
  }, [currentFormValues]);

  // [PROTOCOL 16]: Dynamic field array adjustment
  useEffect(() => {
    const requiredSeats = prefilledData?.seats || 1;
    if (fields.length !== requiredSeats) {
        const newFields = Array.from({ length: requiredSeats }, (_, i) => ({
            passengerName: currentFormValues.passengers[i]?.passengerName || '',
            passengerPhone: currentFormValues.passengers[i]?.passengerPhone || '',
            nationality: currentFormValues.passengers[i]?.nationality || '',
            documentId: currentFormValues.passengers[i]?.documentId || '',
            passengerType: currentFormValues.passengers[i]?.passengerType || 'adult'
        }));
        replace(newFields);
    }
  }, [prefilledData?.seats, replace, fields.length]);

  const watchPrimaryPhone = form.watch('passengers.0.passengerPhone');
  const { rememberedData, isRecalling } = usePassengerMemory(watchPrimaryPhone);

  // [PROTOCOL 16]: Identity Recall Logic (SSOT)
  useEffect(() => {
    if (rememberedData) {
      const currentName = form.getValues('passengers.0.passengerName');
      if (!currentName) {
          form.setValue('passengers.0.passengerName', rememberedData.name);
          form.setValue('passengers.0.nationality', rememberedData.nationality);
          form.setValue('passengers.0.documentId', rememberedData.documentId);
          form.setValue('passengers.0.passengerType', rememberedData.type as any);
          toast({ title: "الذاكرة السيادية نشطة 🧠", description: `تم التعرف على ${rememberedData.name}.` });
      }
    }
  }, [rememberedData, form, toast]);

  // [PROTOCOL 88]: Memoized Carrier Filter
  const filteredCarriers = useMemo(() => {
    if (!availableCarriers || availableCarriers.length === 0) return [];
    const term = carrierSearch.toLowerCase();
    if (term.length < 2) return availableCarriers.slice(0, 5);
    
    return availableCarriers.filter(c => 
      c.firstName?.toLowerCase().includes(term) ||
      c.officeName?.toLowerCase().includes(term) ||
      c.phoneNumber?.includes(term)
    ).slice(0, 5);
  }, [availableCarriers, carrierSearch]);

  const { hasActiveTrip, isLoading: isShieldLoading } = usePassengerShield(watchPrimaryPhone);

  const onSubmit = useCallback(async (data: any) => {
    if (!functions) return;
    
    if (hasActiveTrip) {
        triggerHaptic('heavy');
        toast({ variant: "destructive", title: "حجز محظور", description: "المسافر الرئيسي لديه حجز نشط." });
        return;
    }

    if (!prefilledData?.originCity || !prefilledData?.destCity) {
        toast({ variant: "destructive", title: "بيانات المسار ناقصة", description: "حدد الوجهة في الرادار أولاً." });
        return;
    }

    setIsSubmitting(true);
    try {
      const createProxy = httpsCallable(functions, 'createProxyBooking');
      const result = await createProxy({
        passengers: data.passengers,
        agentFee: Number(data.agentFee),
        targetCarrierId: selectedCarrierId,
        originCountry: prefilledData.originCountry,
        originCity: prefilledData.originCity,
        destCountry: prefilledData.destCountry,
        destCity: prefilledData.destCity,
        travelDate: prefilledData.travelDate?.toISOString(),
        totalSeats: prefilledData.seats || 1
      });
      
      setMagicLink((result.data as any).magicLink);
      sessionStorage.removeItem('sovereign_booking_draft');
      triggerHaptic('success');
      toast({ title: "تم توليد الرابط السيادي ✅" });
    } catch (error: any) {
      const sovereignError = getSovereignError(error?.code || error?.message);
      toast({ variant: "destructive", title: sovereignError.title, description: sovereignError.description });
    } finally {
      setIsSubmitting(false);
    }
  }, [functions, toast, selectedCarrierId, hasActiveTrip, prefilledData]);

  if (magicLink) {
    return (
      <div className="bg-emerald-950/20 border-2 border-emerald-500/20 p-6 rounded-[2.5rem] text-center space-y-4 animate-in zoom-in duration-500 shadow-2xl backdrop-blur-xl">
        <div className="bg-emerald-500/10 p-3 rounded-full w-fit mx-auto border border-emerald-500/20"><CheckCircle2 className="h-12 w-12 text-emerald-500" /></div>
        <h3 className="font-black text-xl text-white">الرابط السحري جاهز!</h3>
        <div className="flex items-center gap-2 bg-black/40 p-2 rounded-2xl border border-white/10 shadow-inner">
          <Input value={magicLink} readOnly className="border-0 bg-transparent text-xs font-mono font-bold text-emerald-400" dir="ltr" />
          <Button onClick={() => { navigator.clipboard.writeText(magicLink); toast({ title: "تم النسخ 📋" }); }} size="icon" variant="secondary" className="rounded-xl h-10 w-10 bg-primary/10 text-primary">
            <Share2 className="h-4 w-4" />
          </Button>
        </div>
        <Button onClick={() => { setMagicLink(''); form.reset(); setSelectedCarrierId(null); }} className="w-full h-14 rounded-2xl bg-primary text-black font-black hover:bg-primary/90 gap-2">
            <PlusCircle className="h-5 w-5" /> حجز جديد
        </Button>
      </div>
    );
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 bg-card border border-primary/10 p-6 rounded-[2.5rem] shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary/50 to-transparent opacity-50" />
        
        {prefilledData?.originCity && prefilledData?.destCity ? (
            <div className="bg-primary/5 border border-primary/20 p-4 rounded-3xl flex items-center justify-between shadow-inner animate-in slide-in-from-top-4">
                <div className="flex flex-col items-center">
                    <PlaneTakeoff className="h-4 w-4 text-primary mb-1" />
                    <span className="text-[10px] font-black">{getCityName(prefilledData.originCity, locale)}</span>
                </div>
                <div className="flex-1 flex flex-col items-center px-4">
                    <div className="w-full h-px bg-primary/20 relative">
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-background px-2 text-[8px] font-black text-primary uppercase tracking-widest border border-primary/10 rounded-full">
                            {prefilledData.seats} {prefilledData.seats === 1 ? 'مقعد' : 'مقاعد'}
                        </div>
                    </div>
                </div>
                <div className="flex flex-col items-center">
                    <PlaneLanding className="h-4 w-4 text-primary mb-1" />
                    <span className="text-[10px] font-black">{getCityName(prefilledData.destCity, locale)}</span>
                </div>
            </div>
        ) : (
            <div className="bg-muted/20 border border-dashed border-muted p-4 rounded-3xl text-center text-[10px] font-bold text-muted-foreground">حدد المسار في الرادار أولاً</div>
        )}

        <div className="space-y-3 bg-muted/30 p-4 rounded-3xl border border-dashed border-primary/20">
            {!selectedCarrierId ? (
                <div className="relative">
                    <UserCheck className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input placeholder="ابحث عن كابتن..." value={carrierSearch} onChange={e => setCarrierSearch(e.target.value)} className="h-11 rounded-2xl bg-background border-primary/5 pl-3 pr-10 text-xs font-bold text-right shadow-sm" />
                    {carrierSearch.length >= 2 && (
                        <div className="absolute top-full left-0 right-0 z-50 bg-background border border-primary/10 rounded-2xl mt-1 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95">
                             {filteredCarriers.length === 0 ? <div className="p-4 text-center text-[10px] text-muted-foreground font-bold">لا نتائج.</div> :
                             filteredCarriers.map(carrier => (
                                <div key={carrier.id} className="p-3 flex items-center justify-between hover:bg-primary/5 cursor-pointer border-b border-primary/5 last:border-0" onClick={() => { setSelectedCarrierId(carrier.id); setSelectedCarrierName(carrier.officeName || carrier.firstName); setCarrierSearch(''); }}>
                                    <div className="flex items-center gap-2">
                                        <Avatar className="h-7 w-7 border border-primary/10"><AvatarImage src={carrier.photoURL} /><AvatarFallback className="bg-muted text-[10px]">{carrier.firstName?.[0]}</AvatarFallback></Avatar>
                                        <span className="text-[11px] font-black">{carrier.officeName || `${carrier.firstName} ${carrier.lastName}`}</span>
                                    </div>
                                    <PlusCircle className="h-4 w-4 text-primary opacity-40" />
                                </div>
                             ))}
                        </div>
                    )}
                </div>
            ) : (
                <div className="flex items-center justify-between bg-primary/10 p-2 rounded-2xl border border-primary/20 animate-in slide-in-from-right-2">
                    <div className="flex items-center gap-2">
                        <Avatar className="h-8 w-8 border-2 border-background"><AvatarFallback className="bg-primary text-black text-[10px] font-black">{selectedCarrierName?.[0]}</AvatarFallback></Avatar>
                        <span className="text-xs font-black text-primary">{selectedCarrierName}</span>
                    </div>
                    <button type="button" className="text-[10px] font-black text-muted-foreground hover:text-destructive px-3 h-8" onClick={() => setSelectedCarrierId(null)}>تغيير</button>
                </div>
            )}
        </div>

        <div className="space-y-6">
            {fields.map((field, index) => (
                <div key={field.id} className="space-y-4 p-4 bg-muted/10 rounded-[2rem] border border-primary/5 relative">
                    <div className="flex items-center gap-2 border-b border-primary/5 pb-2 mb-2">
                        <Badge className="bg-primary text-black h-5 w-5 rounded-full p-0 flex items-center justify-center font-black">{index + 1}</Badge>
                        <span className="text-[10px] font-black text-primary uppercase tracking-widest">بيانات الراكب {index === 0 ? '(الأساسي)' : ''}</span>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField control={form.control} name={`passengers.${index}.passengerName`} render={({ field }) => (
                            <FormItem><FormLabel className="text-[10px] font-black text-muted-foreground uppercase flex items-center gap-1"><User className="h-3 w-3 text-primary" /> الاسم</FormLabel>
                            <FormControl><Input placeholder="الاسم الرباعي" {...field} className="h-11 rounded-xl bg-background border-primary/5 text-xs font-bold text-right" /></FormControl></FormItem>
                        )} />
                        <FormField control={form.control} name={`passengers.${index}.passengerPhone`} render={({ field }) => (
                            <FormItem><div className="flex justify-between items-center"><FormLabel className="text-[10px] font-black text-muted-foreground uppercase flex items-center gap-1"><Phone className="h-3 w-3 text-primary" /> الهاتف</FormLabel>
                            {index === 0 && (isShieldLoading || isRecalling) && <Loader2 className="h-3 w-3 animate-spin text-primary" />}</div>
                            <FormControl><Input placeholder="+962..." {...field} dir="ltr" className={cn("h-11 rounded-xl bg-background border-primary/5 font-mono text-xs", index === 0 && hasActiveTrip && "border-destructive text-destructive bg-destructive/5")} /></FormControl></FormItem>
                        )} />
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                        <FormField control={form.control} name={`passengers.${index}.nationality`} render={({ field }) => (
                            <FormItem><FormLabel className="text-[9px] font-black uppercase text-muted-foreground"><Globe className="h-2.5 w-2.5 inline" /> الجنسية</FormLabel>
                            <FormControl><Input placeholder="..." {...field} className="h-10 rounded-xl bg-background border-primary/5 text-[10px] font-bold text-right" /></FormControl></FormItem>
                        )} />
                        <FormField control={form.control} name={`passengers.${index}.documentId`} render={({ field }) => (
                            <FormItem><FormLabel className="text-[9px] font-black uppercase text-muted-foreground"><FileText className="h-2.5 w-2.5 inline" /> الوثيقة</FormLabel>
                            <FormControl><Input placeholder="ID/Pass" {...field} className="h-10 rounded-xl bg-background border-primary/5 text-[10px] font-black text-right font-mono" /></FormControl></FormItem>
                        )} />
                        <FormField control={form.control} name={`passengers.${index}.passengerType`} render={({ field }) => (
                            <FormItem><FormLabel className="text-[9px] font-black uppercase text-muted-foreground">الفئة</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value} value={form.watch(`passengers.${index}.passengerType`) as any}>
                                <FormControl><SelectTrigger className="h-10 rounded-xl bg-background border-primary/5 text-[10px] font-bold"><SelectValue /></SelectTrigger></FormControl>
                                <SelectContent className="rounded-xl"><SelectItem value="adult" className="text-[10px] font-bold">بالغ</SelectItem><SelectItem value="child" className="text-[10px] font-bold">قاصر</SelectItem><SelectItem value="infant" className="text-[10px] font-bold">رضيع</SelectItem></SelectContent>
                            </Select></FormItem>
                        )} />
                    </div>
                </div>
            ))}
        </div>

        <FormField control={form.control} name="agentFee" render={({ field }) => (
            <FormItem className="mt-4">
                <FormLabel className="text-[10px] font-black text-primary uppercase tracking-[0.2em] flex items-center justify-center gap-2 mb-2">
                    <Zap className="h-4 w-4" /> العمولة الميدانية من الناقل (JOD)
                </FormLabel>
                <FormControl>
                    <Input type="number" {...field} className="h-16 rounded-[1.5rem] bg-primary/5 border-primary/20 text-3xl font-black text-center text-primary" />
                </FormControl>
                <p className="text-[9px] font-bold text-muted-foreground text-center mt-2 leading-relaxed">
                    هذه العمولة تُضاف لسعر الرحلة ليدفعها المسافر وتُسجل كحق لك من الناقل.<br/>
                    <span className="text-primary/80">انتبه: تُطبق عليك رسوم منصة سفريات (مجانًا فقط إذا كنت ضمن فترة السماح).</span>
                </p>
            </FormItem>
        )} />

        {hasActiveTrip && <div className="bg-destructive/10 border border-destructive/20 p-4 rounded-2xl flex items-start gap-3 animate-in shake"><ShieldAlert className="h-5 w-5 text-destructive shrink-0" /><p className="text-[10px] font-bold text-destructive">قانون الرحلة الواحدة: المسافر الرئيسي لديه حجز نشط بالفعل.</p></div>}

        <Button type="submit" className={cn("w-full font-black h-16 rounded-3xl text-xl shadow-2xl transition-all gap-3", (hasActiveTrip || !prefilledData?.originCity) ? "bg-muted text-muted-foreground cursor-not-allowed" : "bg-primary text-black hover:bg-primary/90")} disabled={isSubmitting || hasActiveTrip || !prefilledData?.originCity}>
          {isSubmitting ? <Loader2 className="animate-spin h-6 w-6" /> : hasActiveTrip ? "الحجز محظور" : <><Zap className="h-6 w-6" /> حجز وتوليد الرابط</>}
        </Button>
      </form>
    </Form>
  );
}
