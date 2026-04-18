'use client';

/**
 * @component ProxyBookingForm
 * @description THE REINFORCED AGENT INTAKE (V34.0 - DIAMOND STERILIZED)
 * [PROTOCOL 16]: Structural Hygiene. Separated Form State from Operational Reactor.
 * [PROTOCOL 88]: Performance Optimized. Memoized field arrays and trigger reactors.
 * [SCR-087]: Fully translated to Arabic. Unified with Sovereign Monitoring.
 */

import React, { useState, useCallback, useEffect, useMemo, memo } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel } from '@/components/ui/form';
import { Zap, CheckCircle2, Loader2, Share2, PlusCircle, UserCheck, PlaneTakeoff, PlaneLanding, ShieldCheck, UserPlus, Info } from 'lucide-react';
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

// --- Sub-Component: Passenger Input Node (Structural Hygiene) ---
const PassengerNode = memo(({ index, form, hasActiveTrip }: any) => (
    <div className="space-y-4 p-6 bg-white/5 rounded-[2.5rem] border border-primary/10 relative shadow-inner group hover:border-primary/30 transition-all duration-500">
        <div className="flex items-center justify-between border-b border-primary/5 pb-3 mb-4">
            <div className="flex items-center gap-3">
                <div className="h-6 w-6 rounded-full bg-primary text-black flex items-center justify-center font-black text-[10px]">{index + 1}</div>
                <span className="text-[10px] font-black text-primary uppercase tracking-widest">بيانات الراكب {index === 0 ? '(رئيسي)' : ''}</span>
            </div>
            {index === 0 && hasActiveTrip && (
                <Badge variant="destructive" className="animate-pulse text-[8px] font-black uppercase tracking-tighter">رحلة نشطة ⚠️</Badge>
            )}
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField control={form.control} name={`passengers.${index}.passengerName`} render={({ field }) => (
                <FormItem>
                    <FormControl><Input placeholder="الاسم الرباعي المعتمد" {...field} className="h-12 rounded-2xl bg-background/50 border-primary/5 text-xs font-black text-right focus:border-primary/40 transition-all" /></FormControl>
                </FormItem>
            )} />
            <FormField control={form.control} name={`passengers.${index}.passengerPhone`} render={({ field }) => (
                <FormItem>
                    <FormControl>
                        <Input 
                            placeholder="+962..." 
                            {...field} 
                            dir="ltr" 
                            className={cn(
                                "h-12 rounded-2xl bg-background/50 border-primary/5 font-mono text-xs text-center focus:border-primary/40 transition-all",
                                index === 0 && hasActiveTrip && "border-destructive text-destructive bg-destructive/10"
                            )} 
                        />
                    </FormControl>
                </FormItem>
            )} />
        </div>
    </div>
));
PassengerNode.displayName = 'PassengerNode';

export function ProxyBookingForm() {
  const { user } = useUser();
  const firestore = useFirestore();
  const locale = useLocale();
  const { toast } = useToast();
  
  // [SSOT ARTERY]: Global search context persistence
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
  
  // [PROTOCOL 88]: Keep form synchronized with seats count from Radar
  useEffect(() => {
    const requiredSeats = sharedRadarData?.seats || 1;
    if (fields.length !== requiredSeats) {
      replace(Array.from({ length: requiredSeats }, () => ({
        passengerName: '', passengerPhone: '', nationality: '', documentId: '', passengerType: 'adult'
      })));
    }
  }, [sharedRadarData?.seats, replace, fields.length]);

  // [PROTOCOL 88]: Optimized Carrier Discovery
  const carriersQuery = useMemoFirebase(() => {
    if (!firestore || !sharedRadarData?.originCity) return null;
    return query(collection(firestore, 'users'), where('role', '==', 'carrier'), where('jurisdiction.origin', '==', sharedRadarData.originCity), limit(10));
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

  // [IDENTITY RECALL REACTOR]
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
        triggerHaptic('success'); // Double beat for success
    });
  }, [submitProxyBooking, hasActiveTrip, sharedRadarData, selectedCarrier]);

  if (magicLink) return (
    <div className="bg-emerald-950/20 border-2 border-emerald-500/20 p-8 rounded-[3rem] text-center space-y-6 animate-in zoom-in shadow-[0_0_80px_rgba(16,185,129,0.1)] backdrop-blur-2xl">
      <div className="bg-emerald-500/10 p-6 rounded-full w-fit mx-auto border border-emerald-500/20 shadow-inner">
        <ShieldCheck className="h-14 w-14 text-emerald-500 animate-pulse" />
      </div>
      <div className="space-y-1">
        <h3 className="font-black text-3xl text-white italic uppercase tracking-tighter">الختم السحري جاهز!</h3>
        <p className="text-xs font-bold text-emerald-500/60 uppercase tracking-widest">Sovereign Booking Link Generated</p>
      </div>
      <div className="p-4 bg-black/40 rounded-[1.5rem] border border-white/10 shadow-inner flex flex-col gap-3">
        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">رابط التذكرة السيادي للمسافر</p>
        <div className="flex items-center gap-2">
            <Input value={magicLink} readOnly className="border-0 bg-transparent text-xs font-mono font-black text-emerald-400 text-center" dir="ltr" />
            <Button onClick={() => { navigator.clipboard.writeText(magicLink); toast({ title: "تم نسخ الختم الرقمي 📋" }); triggerHaptic('success'); }} size="icon" variant="secondary" className="h-10 w-10 rounded-xl bg-primary/20 text-primary hover:bg-primary hover:text-black transition-all">
                <Share2 className="h-4 w-4" />
            </Button>
        </div>
      </div>
      <Button onClick={() => { setMagicLink(''); form.reset(); setSelectedCarrier(null); }} className="w-full h-16 rounded-[1.5rem] bg-primary text-black font-black uppercase italic tracking-tighter shadow-2xl text-lg hover:scale-[1.02] active:scale-95 transition-all">بدء حجز سيادي جديد</Button>
    </div>
  );

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8 bg-card/40 backdrop-blur-2xl border-2 border-primary/10 p-8 rounded-[3rem] shadow-[0_30px_100px_rgba(0,0,0,0.5)] relative overflow-hidden">
        <div className="absolute top-0 left-0 w-1.5 h-full bg-primary/20" />
        
        {/* Route Snapshot */}
        {sharedRadarData?.originCity && sharedRadarData?.destCity ? (
          <div className="bg-primary/5 border border-primary/20 p-6 rounded-[2rem] flex items-center justify-between shadow-inner animate-in fade-in slide-in-from-top-4 duration-700">
            <div className="flex flex-col items-center gap-1"><PlaneTakeoff className="h-5 w-5 text-primary opacity-60" /><span className="text-xs font-black text-white">{getCityName(sharedRadarData.originCity, locale)}</span></div>
            <div className="flex-1 px-8"><div className="w-full h-px bg-primary/20 relative"><div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-background px-4 py-1 text-[10px] font-black text-primary border border-primary/10 rounded-full shadow-lg">{sharedRadarData.seats} مقاعد</div></div></div>
            <div className="flex flex-col items-center gap-1"><PlaneLanding className="h-5 w-5 text-primary opacity-60" /><span className="text-xs font-black text-white">{getCityName(sharedRadarData.destCity, locale)}</span></div>
          </div>
        ) : (
          <div className="bg-muted/10 border-2 border-dashed border-primary/10 p-8 rounded-[2rem] text-center space-y-2 opacity-50">
            <Info className="h-8 w-8 mx-auto text-primary/40 animate-pulse" />
            <p className="text-sm font-black text-muted-foreground uppercase tracking-widest italic">حدد المسار في الرادار لتفعيل مفاعل الحجز</p>
          </div>
        )}

        {/* Carrier Snipe Reactor */}
        <div className="space-y-4 bg-muted/20 p-6 rounded-[2rem] border-2 border-dashed border-primary/10 shadow-inner">
          <Label className="text-[10px] font-black text-primary uppercase tracking-[0.3em] px-1">استهداف قائد محدد (اختياري)</Label>
          {!selectedCarrier ? (
            <div className="relative">
              <UserPlus className="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-primary/30" />
              <Input 
                placeholder="ابحث عن اسم الكابتن أو المكتب..." 
                value={carrierSearch} 
                onChange={e => setCarrierSearch(e.target.value)} 
                className="h-14 rounded-2xl bg-background/50 border-primary/10 pl-4 pr-12 text-sm font-black text-right focus:border-primary/40 transition-all shadow-md" 
              />
              {carrierSearch.length >= 2 && (
                <div className="absolute top-full left-0 right-0 z-50 bg-card border-2 border-primary/20 rounded-[1.5rem] mt-3 shadow-2xl overflow-hidden animate-in slide-in-from-top-2">
                  {filteredCarriers.map(c => (
                    <div key={c.id} className="p-4 flex items-center justify-between hover:bg-primary/10 cursor-pointer border-b border-white/5 last:border-0 transition-colors" onClick={() => handleCarrierSelect(c)}>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8 border border-primary/20 shadow-sm"><AvatarFallback className="bg-primary/10 text-primary text-[10px] font-black">{c.firstName?.[0]}</AvatarFallback></Avatar>
                        <span className="text-xs font-black text-white">{c.officeName || `${c.firstName} ${c.lastName}`}</span>
                      </div>
                      <PlusCircle className="h-4 w-4 text-primary opacity-40" />
                    </div>
                  ))}
                  {filteredCarriers.length === 0 && <div className="p-6 text-center text-xs font-bold text-muted-foreground italic">لا يوجد نواقل مطابقة لهذا المسار.</div>}
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-between bg-primary/10 p-4 rounded-[1.5rem] border border-primary/20 animate-in zoom-in-95 shadow-inner">
              <div className="flex items-center gap-4">
                <div className="h-11 w-11 rounded-xl bg-primary text-black flex items-center justify-center font-black text-sm shadow-xl">{selectedCarrier.name[0]}</div>
                <span className="text-lg font-black text-primary uppercase italic tracking-tighter">{selectedCarrier.name}</span>
              </div>
              <button type="button" className="text-[10px] font-black text-muted-foreground hover:text-destructive px-4 uppercase tracking-tighter underline underline-offset-4" onClick={() => { setSelectedCarrier(null); triggerHaptic('light'); }}>تغيير القائد</button>
            </div>
          )}
        </div>

        {/* Passenger Matrix */}
        <div className="space-y-6">
          {fields.map((field, index) => (
            <PassengerNode key={field.id} index={index} form={form} hasActiveTrip={index === 0 && hasActiveTrip} />
          ))}
        </div>

        {/* Commission Engine */}
        <div className="pt-6 border-t border-primary/10">
          <FormField control={form.control} name="agentFee" render={({ field }) => (
            <FormItem className="relative">
              <FormLabel className="text-[10px] font-black text-primary uppercase tracking-[0.4em] flex items-center justify-center gap-3 mb-6 animate-pulse">
                <Zap className="h-4 w-4" /> موازين العمولة الميدانية (JOD)
              </FormLabel>
              <FormControl>
                <div className="relative group max-w-[200px] mx-auto">
                  <Input type="number" {...field} className="h-24 rounded-[2.5rem] bg-primary/5 border-2 border-primary/30 text-5xl font-black text-center text-primary shadow-[inset_0_0_30px_rgba(190,174,119,0.1)] group-hover:border-primary/60 transition-all duration-700" />
                  <div className="absolute -inset-4 bg-primary/5 rounded-[3rem] blur-2xl opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity duration-1000" />
                </div>
              </FormControl>
            </FormItem>
          )} />
        </div>

        {/* Final Execution */}
        <Button 
            type="submit" 
            className={cn(
                "w-full font-black h-20 rounded-[2.5rem] text-2xl shadow-2xl transition-all duration-500 gap-4 uppercase italic tracking-tighter mt-4", 
                (hasActiveTrip || !sharedRadarData?.originCity) ? "bg-muted text-muted-foreground grayscale cursor-not-allowed" : "bg-primary text-black hover:bg-primary/90 hover:scale-[1.02] active:scale-95 shadow-[0_20px_50px_rgba(190,174,119,0.2)]"
            )} 
            disabled={isSubmitting || hasActiveTrip || !sharedRadarData?.originCity}
        >
          {isSubmitting ? <Loader2 className="animate-spin h-8 w-8" /> : <><Zap className="h-8 w-8" /> حجز وتوليد الختم</>}
        </Button>
      </form>
    </Form>
  );
}