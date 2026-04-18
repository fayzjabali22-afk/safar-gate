'use client';

/**
 * @component ProxyBookingForm
 * @description THE REINFORCED AGENT INTAKE (V33.0 - DIAMOND STERILIZED - SCR-086)
 * [PROTOCOL 16]: Diamond Sterilization. Single Responsibility. No repeated math.
 * [PROTOCOL 88]: Minimalist logic. Consumes unified search artery via URL persistence.
 * [PROTOCOL 13]: Optimized for PWA high-speed interaction with triggerHaptic.
 */

import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel } from '@/components/ui/form';
import { Zap, CheckCircle2, Loader2, Share2, PlusCircle, UserCheck, PlaneTakeoff, PlaneLanding } from 'lucide-react';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where, limit } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { triggerHaptic, cn } from '@/lib/utils';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { getCityName } from '@/lib/constants';
import { usePassengerShield } from '@/hooks/use-passenger-shield';
import { usePassengerMemory } from '@/hooks/use-passenger-memory';
import { useLocale } from 'next-intl';
import { useAgentOps } from '@/hooks/use-agent-ops';
import { useSovereignSearch } from '@/hooks/use-sovereign-search';

export function ProxyBookingForm() {
  const { user } = useUser();
  const firestore = useFirestore();
  const locale = useLocale();
  const { toast } = useToast();
  
  // [SSOT ARTERY]: Sharing context with the Radar via URL persistent filters
  const { filters: sharedRadarData } = useSovereignSearch();
  const { isSubmitting, magicLink, setMagicLink, submitProxyBooking } = useAgentOps(user?.uid || '');

  const [carrierSearch, setCarrierSearch] = useState('');
  const [selectedCarrier, setSelectedCarrier] = useState<{ id: string, name: string } | null>(null);

  const form = useForm({
    defaultValues: {
      passengers: [{ passengerName: '', passengerPhone: '', nationality: '', documentId: '', passengerType: 'adult' }],
      agentFee: 0
    }
  });

  const { fields, replace } = useFieldArray({ control: form.control, name: "passengers" });
  
  // [PROTOCOL 16]: Structural Hygiene - Keeps form in sync with Radar context
  useEffect(() => {
    const requiredSeats = sharedRadarData?.seats || 1;
    if (fields.length !== requiredSeats) {
      replace(Array.from({ length: requiredSeats }, () => ({
        passengerName: '', passengerPhone: '', nationality: '', documentId: '', passengerType: 'adult'
      })));
    }
  }, [sharedRadarData?.seats, replace, fields.length]);

  // [PROTOCOL 88]: Carrier Discovery - Limited to context and debounced input
  const carriersQuery = useMemoFirebase(() => {
    if (!firestore || !sharedRadarData?.originCity) return null;
    return query(collection(firestore, 'users'), where('role', '==', 'carrier'), where('jurisdiction.origin', '==', sharedRadarData.originCity), limit(20));
  }, [firestore, sharedRadarData?.originCity]);
  
  const { data: availableCarriers } = useCollection(carriersQuery);

  const filteredCarriers = useMemo(() => {
    if (!availableCarriers) return [];
    const term = carrierSearch.toLowerCase();
    return availableCarriers.filter(c => 
      c.firstName?.toLowerCase().includes(term) || 
      c.officeName?.toLowerCase().includes(term)
    ).slice(0, 5);
  }, [availableCarriers, carrierSearch]);

  // [PROTOCOL 16]: Identity Recall Reactor
  const watchPrimaryPhone = form.watch('passengers.0.passengerPhone');
  const { rememberedData } = usePassengerMemory(watchPrimaryPhone);
  const { hasActiveTrip } = usePassengerShield(watchPrimaryPhone);

  useEffect(() => {
    if (rememberedData && !form.getValues('passengers.0.passengerName')) {
      form.setValue('passengers.0.passengerName', rememberedData.name);
      form.setValue('passengers.0.nationality', rememberedData.nationality);
      form.setValue('passengers.0.documentId', rememberedData.documentId);
      form.setValue('passengers.0.passengerType', rememberedData.type as any);
      triggerHaptic('success');
    }
  }, [rememberedData, form]);

  const handleCarrierSelect = useCallback((c: any) => {
    triggerHaptic('light');
    setSelectedCarrier({ id: c.id, name: c.officeName || c.firstName });
    setCarrierSearch('');
  }, []);

  const onSubmit = useCallback(async (data: any) => {
    if (hasActiveTrip || !sharedRadarData?.originCity) return;
    
    await submitProxyBooking({
        passengers: data.passengers, 
        agentFee: Number(data.agentFee), 
        targetCarrierId: selectedCarrier?.id,
        originCountry: sharedRadarData.originCountry, 
        originCity: sharedRadarData.originCity,
        destCountry: sharedRadarData.destCountry, 
        destCity: sharedRadarData.destCity,
        departureDate: sharedRadarData.travelDate?.toISOString(), 
        passengersCount: sharedRadarData.seats || 1,
        requestType: selectedCarrier?.id ? 'Direct' : 'General'
    }, () => {
        triggerHaptic('success');
    });
  }, [submitProxyBooking, hasActiveTrip, sharedRadarData, selectedCarrier]);

  if (magicLink) return (
    <div className="bg-emerald-950/20 border-2 border-emerald-500/20 p-6 rounded-[2.5rem] text-center space-y-4 animate-in zoom-in shadow-2xl backdrop-blur-xl">
      <div className="bg-emerald-500/10 p-4 rounded-full w-fit mx-auto border border-emerald-500/20 shadow-inner">
        <CheckCircle2 className="h-10 w-10 text-emerald-500" />
      </div>
      <div className="space-y-1">
        <h3 className="font-black text-xl text-white italic uppercase tracking-tighter">الرابط السحري جاهز!</h3>
        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Sovereign Booking Link Generated</p>
      </div>
      <div className="flex items-center gap-2 bg-black/40 p-2 rounded-2xl border border-white/10 shadow-inner relative group">
        <Input value={magicLink} readOnly className="border-0 bg-transparent text-xs font-mono font-black text-emerald-400 text-center" dir="ltr" />
        <Button onClick={() => { navigator.clipboard.writeText(magicLink); toast({ title: "تم نسخ الختم الرقمي 📋" }); triggerHaptic('success'); }} size="icon" variant="secondary" className="rounded-xl bg-primary/10 text-primary hover:bg-primary hover:text-black transition-all">
          <Share2 className="h-4 w-4" />
        </Button>
      </div>
      <Button onClick={() => { setMagicLink(''); form.reset(); setSelectedCarrier(null); }} className="w-full h-14 rounded-2xl bg-primary text-black font-black uppercase italic tracking-tighter shadow-xl">بدء حجز سيادي جديد</Button>
    </div>
  );

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 bg-card/40 backdrop-blur-xl border-2 border-primary/10 p-6 rounded-[2.5rem] shadow-2xl relative overflow-hidden">
        {sharedRadarData?.originCity && sharedRadarData?.destCity ? (
          <div className="bg-primary/5 border border-primary/20 p-4 rounded-3xl flex items-center justify-between shadow-inner">
            <div className="flex flex-col items-center"><PlaneTakeoff className="h-4 w-4 text-primary mb-1 opacity-60" /><span className="text-[10px] font-black text-foreground">{getCityName(sharedRadarData.originCity, locale)}</span></div>
            <div className="flex-1 px-4"><div className="w-full h-px bg-primary/20 relative"><div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-background px-3 text-[8px] font-black text-primary border border-primary/10 rounded-full">{sharedRadarData.seats} مقاعد</div></div></div>
            <div className="flex flex-col items-center"><PlaneLanding className="h-4 w-4 text-primary mb-1 opacity-60" /><span className="text-[10px] font-black text-foreground">{getCityName(sharedRadarData.destCity, locale)}</span></div>
          </div>
        ) : (
          <div className="bg-muted/10 border-2 border-dashed border-primary/5 p-5 rounded-3xl text-center">
            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest italic">حدد المسار في الرادار لتفعيل مفاعل الحجز</p>
          </div>
        )}

        <div className="space-y-3 bg-muted/20 p-4 rounded-3xl border-2 border-dashed border-primary/10 shadow-inner">
          {!selectedCarrier ? (
            <div className="relative">
              <UserCheck className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-primary/40" />
              <Input placeholder="البحث عن كابتن مخصص (اختياري)..." value={carrierSearch} onChange={e => setCarrierSearch(e.target.value)} className="h-11 rounded-2xl bg-background/50 border-primary/10 pl-3 pr-10 text-[11px] font-black text-right shadow-sm focus:border-primary/40 transition-all" />
              {carrierSearch.length >= 2 && (
                <div className="absolute top-full left-0 right-0 z-50 bg-card border-2 border-primary/20 rounded-2xl mt-2 shadow-2xl overflow-hidden animate-in slide-in-from-top-2">
                  {filteredCarriers.map(c => (
                    <div key={c.id} className="p-3 flex items-center justify-between hover:bg-primary/10 cursor-pointer border-b border-white/5 last:border-0 transition-colors" onClick={() => handleCarrierSelect(c)}>
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center text-[10px] font-black text-primary">{c.firstName?.[0]}</div>
                        <span className="text-xs font-black text-foreground">{c.officeName || `${c.firstName} ${c.lastName}`}</span>
                      </div>
                      <PlusCircle className="h-4 w-4 text-primary opacity-40" />
                    </div>
                  ))}
                  {filteredCarriers.length === 0 && <div className="p-4 text-center text-[10px] font-bold text-muted-foreground italic">لا يوجد نواقل مطابقة.</div>}
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-between bg-primary/10 p-3 rounded-2xl border border-primary/20 animate-in slide-in-from-right-2 shadow-inner">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-xl bg-primary text-black flex items-center justify-center font-black text-xs shadow-lg">{selectedCarrier.name[0]}</div>
                <span className="text-sm font-black text-primary uppercase italic">{selectedCarrier.name}</span>
              </div>
              <button type="button" className="text-[10px] font-black text-muted-foreground hover:text-destructive px-3 uppercase tracking-tighter" onClick={() => { setSelectedCarrier(null); triggerHaptic('light'); }}>تغيير القائد</button>
            </div>
          )}
        </div>

        <div className="space-y-6">
          {fields.map((field, index) => (
            <div key={field.id} className="space-y-4 p-5 bg-muted/5 rounded-[2rem] border border-primary/10 relative shadow-sm group hover:border-primary/30 transition-all">
              <div className="flex items-center gap-2 border-b border-primary/5 pb-2 mb-2">
                <Badge className="bg-primary text-black h-5 w-5 rounded-full font-black flex items-center justify-center p-0">{index + 1}</Badge>
                <span className="text-[10px] font-black text-primary uppercase tracking-widest">بيانات الراكب {index === 0 ? '(السيادي)' : ''}</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField control={form.control} name={`passengers.${index}.passengerName`} render={({ field }) => (
                  <FormItem><FormControl><Input placeholder="الاسم الرباعي المعتمد" {...field} className="h-11 rounded-xl bg-background/40 border-primary/5 text-xs font-black text-right focus:bg-background/80 transition-all" /></FormControl></FormItem>
                )} />
                <FormField control={form.control} name={`passengers.${index}.passengerPhone`} render={({ field }) => (
                  <FormItem><FormControl><Input placeholder="+962..." {...field} dir="ltr" className={cn("h-11 rounded-xl bg-background/40 border-primary/5 font-mono text-xs text-center focus:bg-background/80 transition-all", index === 0 && hasActiveTrip && "border-destructive bg-destructive/5 text-destructive")} /></FormControl></FormItem>
                )} />
              </div>
              {index === 0 && hasActiveTrip && (
                <p className="text-[8px] font-black text-destructive uppercase tracking-widest flex items-center gap-1 mt-2">
                  <ShieldCheck className="h-3 w-3" /> تنبيه: هذا المسافر لديه رحلة نشطة حالياً.
                </p>
              )}
            </div>
          ))}
        </div>

        <div className="pt-4 border-t border-primary/10">
          <FormField control={form.control} name="agentFee" render={({ field }) => (
            <FormItem className="relative">
              <FormLabel className="text-[10px] font-black text-primary uppercase tracking-[0.3em] flex items-center justify-center gap-2 mb-4">
                <Zap className="h-3 w-3 animate-pulse" /> موازين العمولة الميدانية (JOD)
              </FormLabel>
              <FormControl>
                <div className="relative group">
                  <Input type="number" {...field} className="h-20 rounded-3xl bg-primary/5 border-2 border-primary/20 text-5xl font-black text-center text-primary shadow-inner group-hover:border-primary/40 transition-all" />
                  <div className="absolute inset-0 bg-primary/5 rounded-3xl blur-xl opacity-0 group-hover:opacity-40 pointer-events-none transition-opacity" />
                </div>
              </FormControl>
            </FormItem>
          )} />
        </div>

        <Button type="submit" className={cn("w-full font-black h-16 rounded-[2rem] text-xl shadow-2xl transition-all gap-3 uppercase italic tracking-tighter", (hasActiveTrip || !sharedRadarData?.originCity) ? "bg-muted cursor-not-allowed opacity-50" : "bg-primary text-black hover:bg-primary/90 hover:scale-[1.02] active:scale-95")} disabled={isSubmitting || hasActiveTrip || !sharedRadarData?.originCity}>
          {isSubmitting ? <Loader2 className="animate-spin h-7 w-7" /> : <><Zap className="h-7 w-7" /> حجز وتوليد الختم</>}
        </Button>
      </form>
    </Form>
  );
}
