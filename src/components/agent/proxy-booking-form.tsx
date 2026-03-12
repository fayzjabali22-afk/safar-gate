'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel } from '@/components/ui/form';
import { Zap, CheckCircle2, Loader2, Share2, PlusCircle, UserCheck, Phone, User, PlaneTakeoff, PlaneLanding, ShieldAlert, FileText, Globe } from 'lucide-react';
import { useFunctions, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { httpsCallable } from 'firebase/functions';
import { collection, query, where, limit } from 'firebase/firestore';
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
 * @description THE REINFORCED PROXY INJECTOR (STERILIZED - V29.0 - SCR-859)
 * [PROTOCOL 43]: Independent Island. Logic for pre-filling and carrier search is modular.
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
}

export function ProxyBookingForm({ prefilledData }: ProxyBookingFormProps) {
  const functions = useFunctions();
  const firestore = useFirestore();
  const locale = useLocale();
  const { toast } = useToast();
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [magicLink, setMagicLink] = useState('');
  const [carrierSearch, setCarrierSearch] = useState('');
  const [selectedCarrier, setSelectedCarrier] = useState<{id: string, name: string} | null>(null);

  const form = useForm({
    defaultValues: { 
      passengers: [{ passengerName: '', passengerPhone: '', nationality: '', documentId: '', passengerType: 'adult' }],
      agentFee: 0 
    }
  });

  const { fields, replace } = useFieldArray({ control: form.control, name: "passengers" });
  const currentFormValues = form.watch();

  // [PROTOCOL 88]: Independent Carrier Artery
  const carriersQuery = useMemoFirebase(() => {
    if (!firestore || !prefilledData?.originCity) return null;
    return query(collection(firestore, 'users'), where('role', '==', 'carrier'), where('jurisdiction.origin', '==', prefilledData.originCity), limit(20));
  }, [firestore, prefilledData?.originCity]);
  const { data: availableCarriers } = useCollection(carriersQuery);

  const filteredCarriers = (availableCarriers || []).filter(c => {
    const term = carrierSearch.toLowerCase();
    return c.firstName?.toLowerCase().includes(term) || c.officeName?.toLowerCase().includes(term);
  }).slice(0, 5);

  useEffect(() => {
    const requiredSeats = prefilledData?.seats || 1;
    if (fields.length !== requiredSeats) {
        replace(Array.from({ length: requiredSeats }, (_, i) => ({
            passengerName: currentFormValues.passengers[i]?.passengerName || '',
            passengerPhone: currentFormValues.passengers[i]?.passengerPhone || '',
            nationality: currentFormValues.passengers[i]?.nationality || '',
            documentId: currentFormValues.passengers[i]?.documentId || '',
            passengerType: currentFormValues.passengers[i]?.passengerType || 'adult'
        })));
    }
  }, [prefilledData?.seats, replace, fields.length]);

  const watchPrimaryPhone = form.watch('passengers.0.passengerPhone');
  const { rememberedData } = usePassengerMemory(watchPrimaryPhone);
  const { hasActiveTrip, isLoading: isShieldLoading } = usePassengerShield(watchPrimaryPhone);

  useEffect(() => {
    if (rememberedData && !form.getValues('passengers.0.passengerName')) {
        form.setValue('passengers.0.passengerName', rememberedData.name);
        form.setValue('passengers.0.nationality', rememberedData.nationality);
        form.setValue('passengers.0.documentId', rememberedData.documentId);
        form.setValue('passengers.0.passengerType', rememberedData.type as any);
    }
  }, [rememberedData, form]);

  const onSubmit = useCallback(async (data: any) => {
    if (!functions || hasActiveTrip || !prefilledData?.originCity) return;
    setIsSubmitting(true);
    try {
      const createProxy = httpsCallable(functions, 'createProxyBooking');
      const result = await createProxy({
        passengers: data.passengers, agentFee: Number(data.agentFee), targetCarrierId: selectedCarrier?.id,
        originCountry: prefilledData.originCountry, originCity: prefilledData.originCity,
        destCountry: prefilledData.destCountry, destCity: prefilledData.destCity,
        travelDate: prefilledData.travelDate?.toISOString(), totalSeats: prefilledData.seats || 1
      });
      setMagicLink((result.data as any).magicLink);
      triggerHaptic('success');
    } catch (error: any) {
      toast({ variant: "destructive", title: "فشل الحجز", description: error.message });
    } finally { setIsSubmitting(false); }
  }, [functions, toast, selectedCarrier, hasActiveTrip, prefilledData]);

  if (magicLink) return (
    <div className="bg-emerald-950/20 border-2 border-emerald-500/20 p-6 rounded-[2.5rem] text-center space-y-4 animate-in zoom-in shadow-2xl backdrop-blur-xl">
      <div className="bg-emerald-500/10 p-3 rounded-full w-fit mx-auto"><CheckCircle2 className="h-12 w-12 text-emerald-500" /></div>
      <h3 className="font-black text-xl text-white">الرابط السحري جاهز!</h3>
      <div className="flex items-center gap-2 bg-black/40 p-2 rounded-2xl border border-white/10 shadow-inner">
        <Input value={magicLink} readOnly className="border-0 bg-transparent text-xs font-mono font-bold text-emerald-400" dir="ltr" />
        <Button onClick={() => { navigator.clipboard.writeText(magicLink); toast({ title: "تم النسخ 📋" }); }} size="icon" variant="secondary" className="rounded-xl bg-primary/10 text-primary"><Share2 className="h-4 w-4" /></Button>
      </div>
      <Button onClick={() => { setMagicLink(''); form.reset(); setSelectedCarrier(null); }} className="w-full h-14 rounded-2xl bg-primary text-black font-black">حجز جديد</Button>
    </div>
  );

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 bg-card border border-primary/10 p-6 rounded-[2.5rem] shadow-2xl relative overflow-hidden">
        {prefilledData?.originCity && prefilledData?.destCity ? (
            <div className="bg-primary/5 border border-primary/20 p-4 rounded-3xl flex items-center justify-between shadow-inner">
                <div className="flex flex-col items-center"><PlaneTakeoff className="h-4 w-4 text-primary mb-1" /><span className="text-[10px] font-black">{getCityName(prefilledData.originCity, locale)}</span></div>
                <div className="flex-1 px-4"><div className="w-full h-px bg-primary/20 relative"><div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-background px-2 text-[8px] font-black text-primary">{prefilledData.seats} مقاعد</div></div></div>
                <div className="flex flex-col items-center"><PlaneLanding className="h-4 w-4 text-primary mb-1" /><span className="text-[10px] font-black">{getCityName(prefilledData.destCity, locale)}</span></div>
            </div>
        ) : (
            <div className="bg-muted/20 border border-dashed border-muted p-4 rounded-3xl text-center text-[10px] font-bold text-muted-foreground">حدد المسار في الرادار أولاً</div>
        )}

        <div className="space-y-3 bg-muted/30 p-4 rounded-3xl border border-dashed border-primary/20">
            {!selectedCarrier ? (
                <div className="relative">
                    <UserCheck className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input placeholder="ابحث عن كابتن..." value={carrierSearch} onChange={e => setCarrierSearch(e.target.value)} className="h-11 rounded-2xl bg-background border-primary/5 pl-3 pr-10 text-xs font-bold text-right shadow-sm" />
                    {carrierSearch.length >= 2 && (
                        <div className="absolute top-full left-0 right-0 z-50 bg-background border border-primary/10 rounded-2xl mt-1 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95">
                             {filteredCarriers.map(c => (
                                <div key={c.id} className="p-3 flex items-center justify-between hover:bg-primary/5 cursor-pointer border-b border-primary/5 last:border-0" onClick={() => { setSelectedCarrier({id: c.id, name: c.officeName || c.firstName}); setCarrierSearch(''); }}>
                                    <div className="flex items-center gap-2"><Avatar className="h-7 w-7"><AvatarImage src={c.photoURL} /><AvatarFallback className="text-[10px]">{c.firstName?.[0]}</AvatarFallback></Avatar><span className="text-[11px] font-black">{c.officeName || `${c.firstName} ${c.lastName}`}</span></div>
                                    <PlusCircle className="h-4 w-4 text-primary opacity-40" />
                                </div>
                             ))}
                        </div>
                    )}
                </div>
            ) : (
                <div className="flex items-center justify-between bg-primary/10 p-2 rounded-2xl border border-primary/20 animate-in slide-in-from-right-2">
                    <div className="flex items-center gap-2"><Avatar className="h-8 w-8"><AvatarFallback className="bg-primary text-black text-[10px] font-black">{selectedCarrier.name[0]}</AvatarFallback></Avatar><span className="text-xs font-black text-primary">{selectedCarrier.name}</span></div>
                    <button type="button" className="text-[10px] font-black text-muted-foreground hover:text-destructive px-3" onClick={() => setSelectedCarrier(null)}>تغيير</button>
                </div>
            )}
        </div>

        <div className="space-y-6">
            {fields.map((field, index) => (
                <div key={field.id} className="space-y-4 p-4 bg-muted/10 rounded-[2rem] border border-primary/5 relative">
                    <div className="flex items-center gap-2 border-b border-primary/5 pb-2 mb-2"><Badge className="bg-primary text-black h-5 w-5 rounded-full font-black">{index + 1}</Badge><span className="text-[10px] font-black text-primary uppercase">بيانات الراكب {index === 0 ? '(الأساسي)' : ''}</span></div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField control={form.control} name={`passengers.${index}.passengerName`} render={({ field }) => (
                            <FormItem><FormControl><Input placeholder="الاسم الرباعي" {...field} className="h-11 rounded-xl bg-background border-primary/5 text-xs font-bold text-right" /></FormControl></FormItem>
                        )} />
                        <FormField control={form.control} name={`passengers.${index}.passengerPhone`} render={({ field }) => (
                            <FormItem><FormControl><Input placeholder="+962..." {...field} dir="ltr" className={cn("h-11 rounded-xl bg-background border-primary/5 font-mono text-xs", index === 0 && hasActiveTrip && "border-destructive bg-destructive/5")} /></FormControl></FormItem>
                        )} />
                    </div>
                </div>
            ))}
        </div>

        <FormField control={form.control} name="agentFee" render={({ field }) => (
            <FormItem className="mt-4"><FormLabel className="text-[10px] font-black text-primary uppercase tracking-[0.2em] flex items-center justify-center gap-2 mb-2"><Zap className="h-4 w-4" /> العمولة الميدانية (JOD)</FormLabel><FormControl><Input type="number" {...field} className="h-16 rounded-[1.5rem] bg-primary/5 border-primary/20 text-3xl font-black text-center text-primary" /></FormControl></FormItem>
        )} />

        <Button type="submit" className={cn("w-full font-black h-16 rounded-3xl text-xl shadow-2xl transition-all gap-3", (hasActiveTrip || !prefilledData?.originCity) ? "bg-muted cursor-not-allowed" : "bg-primary text-black hover:bg-primary/90")} disabled={isSubmitting || hasActiveTrip || !prefilledData?.originCity}>
          {isSubmitting ? <Loader2 className="animate-spin h-6 w-6" /> : <><Zap className="h-6 w-6" /> حجز وتوليد الرابط</>}
        </Button>
      </form>
    </Form>
  );
}
