'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Zap, CheckCircle2, Loader2, Share2, PlusCircle, UserCheck, Phone, User, PlaneTakeoff, PlaneLanding, ShieldAlert, FileText, Globe } from 'lucide-react';
import { useFunctions } from '@/firebase';
import { httpsCallable } from 'firebase/functions';
import { useToast } from '@/hooks/use-toast';
import { triggerHaptic, cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { getCityName } from '@/lib/constants';
import { useLocale } from 'next-intl';
import { usePassengerShield } from '@/hooks/use-passenger-shield';
import { useCarrierDispatch } from '@/hooks/use-carrier-dispatch';
import { usePassengerMemory } from '@/hooks/use-passenger-memory';

/**
 * @component ProxyBookingForm
 * @description THE REINFORCED PROXY INJECTOR (STERILIZED - V22.0 - SCR-848)
 * [V22.0]: SCR-848: Atomic Binding & Identity Fusion.
 * Inherits route from Radar. Enforces Identity Matrix: Nationality, DocumentID, and PassengerType.
 * [V22.5]: SCR-847: Injected Steel Memory autofill logic.
 * Protocol 16: Sterilized. Protocol 43: Modular.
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
  const locale = useLocale();
  const { toast } = useToast();
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [magicLink, setMagicLink] = useState('');
  
  const [carrierSearch, setCarrierSearch] = useState('');
  const [selectedCarrierId, setSelectedCarrierId] = useState<string | null>(null);
  const [selectedCarrierName, setSelectedCarrierName] = useState<string | null>(null);

  const form = useForm({
    defaultValues: { 
      passengerName: '', 
      passengerPhone: '',
      nationality: '',      
      documentId: '',       
      passengerType: 'adult', 
      agentFee: 0 
    }
  });

  const watchPassengerPhone = form.watch('passengerPhone');

  // [SCR-847]: THE IRON MEMORY SYNAPSE
  const { rememberedData, isRecalling } = usePassengerMemory(watchPassengerPhone);

  useEffect(() => {
    if (rememberedData) {
      triggerHaptic('success');
      // Autofill only if fields are empty to respect manual overrides
      if (!form.getValues('passengerName')) form.setValue('passengerName', rememberedData.name);
      if (!form.getValues('nationality')) form.setValue('nationality', rememberedData.nationality);
      if (!form.getValues('documentId')) form.setValue('documentId', rememberedData.documentId);
      if (!form.getValues('passengerType')) form.setValue('passengerType', rememberedData.type as any);
      
      toast({
        title: "الذاكرة السيادية نشطة 🧠",
        description: `تم التعرف على ${rememberedData.name} وتعبئة بياناته آلياً.`
      });
    }
  }, [rememberedData, form, toast]);

  const { carriers: filteredCarriers, isLoading: isLoadingCarriers } = useCarrierDispatch(carrierSearch);
  const { hasActiveTrip, isLoading: isShieldLoading } = usePassengerShield(watchPassengerPhone);

  const onSubmit = useCallback(async (data: any) => {
    if (!functions) return;
    
    if (hasActiveTrip) {
        triggerHaptic('heavy');
        toast({ 
            variant: "destructive", 
            title: "قانون الرحلة الواحدة", 
            description: "عذراً، هذا الرقم يمتلك حجزاً نشطاً بالفعل. يمنع النظام الحجز المزدوج." 
        });
        return;
    }

    if (!prefilledData?.originCity || !prefilledData?.destCity) {
        toast({ variant: "destructive", title: "بيانات المسار ناقصة", description: "يرجى تحديد وجهة الرحلة في الرادار أولاً." });
        return;
    }

    setIsSubmitting(true);
    try {
      const createProxy = httpsCallable(functions, 'createProxyBooking');
      const result = await createProxy({
        passengerName: data.passengerName,
        passengerPhone: data.passengerPhone,
        nationality: data.nationality,
        documentId: data.documentId,
        passengerType: data.passengerType,
        agentFee: Number(data.agentFee),
        targetCarrierId: selectedCarrierId,
        originCountry: prefilledData.originCountry,
        origin: prefilledData.originCity,
        destCountry: prefilledData.destCountry,
        destination: prefilledData.destCity,
        travelDate: prefilledData.travelDate?.toISOString(),
        passengers: prefilledData.seats || 1
      });
      
      const link = (result.data as any).magicLink;
      setMagicLink(link);
      triggerHaptic('success');
      toast({ title: "تم توليد الرابط السيادي بنجاح ✅" });
    } catch (error: any) {
      toast({ variant: "destructive", title: "فشل الإرسال السحابي", description: error.message });
    } finally {
      setIsSubmitting(false);
    }
  }, [functions, toast, selectedCarrierId, hasActiveTrip, prefilledData]);

  const handleResetReactor = useCallback(() => {
    triggerHaptic('light');
    setMagicLink('');
    setSelectedCarrierId(null);
    setSelectedCarrierName(null);
    setCarrierSearch('');
    form.reset();
  }, [form]);

  if (magicLink) {
    return (
      <div className="bg-emerald-950/20 border-2 border-emerald-500/20 p-6 rounded-[2.5rem] text-center space-y-4 animate-in zoom-in duration-500 shadow-2xl backdrop-blur-xl">
        <div className="bg-emerald-500/10 p-3 rounded-full w-fit mx-auto border border-emerald-500/20">
            <CheckCircle2 className="h-12 w-12 text-emerald-500" />
        </div>
        <h3 className="font-black text-xl text-white tracking-tight">الرابط السحري جاهز!</h3>
        <p className="text-sm text-emerald-400 font-bold">شارك الرابط مع المسافر لتأكيد حجز مقعده.</p>
        <div className="flex items-center gap-2 bg-black/40 p-2 rounded-2xl border border-white/10 shadow-inner">
          <Input value={magicLink} readOnly className="border-0 bg-transparent text-xs font-mono font-bold text-emerald-400" dir="ltr" />
          <Button onClick={() => { navigator.clipboard.writeText(magicLink); toast({ title: "تم النسخ للحافظة 📋" }); }} size="icon" variant="secondary" className="rounded-xl h-10 w-10 bg-primary/10 text-primary">
            <Share2 className="h-4 w-4" />
          </Button>
        </div>
        <Button onClick={handleResetReactor} className="w-full h-14 rounded-2xl bg-primary text-black font-black hover:bg-primary/90 gap-2 shadow-lg transition-all active:scale-95">
            <PlusCircle className="h-5 w-5" /> حجز جديد
        </Button>
      </div>
    );
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 bg-card border border-primary/10 p-6 rounded-[2.5rem] shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary/50 to-transparent opacity-50" />
        
        {/* [SCR-848]: Read-Only Sovereign Route Badge (Inherited from Radar) */}
        {prefilledData?.originCity && prefilledData?.destCity ? (
            <div className="bg-primary/5 border border-primary/20 p-4 rounded-3xl flex items-center justify-between shadow-inner animate-in slide-in-from-top-4 duration-500">
                <div className="flex flex-col items-center">
                    <PlaneTakeoff className="h-4 w-4 text-primary mb-1" />
                    <span className="text-[10px] font-black">{getCityName(prefilledData.originCity, locale)}</span>
                </div>
                <div className="flex-1 flex flex-col items-center px-4">
                    <div className="w-full h-px bg-primary/20 relative">
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-background px-2 text-[8px] font-black text-primary uppercase tracking-widest border border-primary/10 rounded-full whitespace-nowrap">
                            {prefilledData.seats} {prefilledData.seats === 1 ? 'مقعد' : 'مقاعد'}
                        </div>
                    </div>
                    {prefilledData.travelDate && (
                        <span className="text-[8px] font-bold text-muted-foreground mt-2 uppercase tracking-tighter">
                            {new Date(prefilledData.travelDate).toLocaleDateString('ar-SA')}
                        </span>
                    )}
                </div>
                <div className="flex flex-col items-center">
                    <PlaneLanding className="h-4 w-4 text-primary mb-1" />
                    <span className="text-[10px] font-black">{getCityName(prefilledData.destCity, locale)}</span>
                </div>
            </div>
        ) : (
            <div className="bg-muted/20 border border-dashed border-muted p-4 rounded-3xl text-center text-[10px] font-bold text-muted-foreground">
                حدد المسار في الرادار بالأعلى لوراثة البيانات آلياً
            </div>
        )}

        <div className="space-y-3 bg-muted/30 p-4 rounded-3xl border border-dashed border-primary/20">
            <div className="flex items-center justify-between">
                <h4 className="text-[10px] font-black text-primary uppercase tracking-widest flex items-center gap-2">
                    <UserCheck className="h-4 w-4" /> تعيين ناقل (Dispatch)
                </h4>
                {selectedCarrierId && (
                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20 text-[8px] uppercase font-black rounded-full">Selected</Badge>
                )}
            </div>
            
            {!selectedCarrierId ? (
                <div className="relative">
                    <UserCheck className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input 
                        placeholder="ابحث عن كابتن أو مكتب..." 
                        value={carrierSearch}
                        onChange={e => setCarrierSearch(e.target.value)}
                        className="h-11 rounded-2xl bg-background border-primary/5 pl-3 pr-10 text-xs font-bold text-right shadow-sm"
                    />
                    {carrierSearch.length >= 2 && (
                        <div className="absolute top-full left-0 right-0 z-50 bg-background border border-primary/10 rounded-2xl mt-1 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95">
                            {isLoadingCarriers ? (
                                <div className="p-4 text-center"><Loader2 className="h-4 w-4 animate-spin mx-auto opacity-20" /></div>
                            ) : filteredCarriers.length === 0 ? (
                                <div className="p-4 text-center text-[10px] text-muted-foreground font-bold">لا توجد نتائج مطابقة.</div>
                            ) : (
                                filteredCarriers.map(carrier => (
                                    <div 
                                        key={carrier.id} 
                                        className="p-3 flex items-center justify-between hover:bg-primary/5 cursor-pointer border-b border-primary/5 last:border-0 transition-colors"
                                        onClick={() => { 
                                            setSelectedCarrierId(carrier.id); 
                                            setSelectedCarrierName(carrier.officeName || carrier.firstName);
                                            setCarrierSearch(''); 
                                        }}
                                    >
                                        <div className="flex items-center gap-2">
                                            <Avatar className="h-7 w-7 border border-primary/10">
                                                <AvatarImage src={carrier.photoURL} alt={carrier.firstName} />
                                                <AvatarFallback className="bg-muted text-[10px]">{carrier.firstName?.[0]}</AvatarFallback>
                                            </Avatar>
                                            <span className="text-[11px] font-black">{carrier.officeName || `${carrier.firstName} ${carrier.lastName}`}</span>
                                        </div>
                                        <PlusCircle className="h-4 w-4 text-primary opacity-40" />
                                    </div>
                                ))
                            )}
                        </div>
                    )}
                </div>
            ) : (
                <div className="flex items-center justify-between bg-primary/10 p-2 rounded-2xl border border-primary/20 animate-in slide-in-from-right-2">
                    <div className="flex items-center gap-2">
                        <Avatar className="h-8 w-8 border-2 border-background">
                            <AvatarFallback className="bg-primary text-black text-[10px] font-black">{selectedCarrierName?.[0]}</AvatarFallback>
                        </Avatar>
                        <span className="text-xs font-black text-primary">{selectedCarrierName}</span>
                    </div>
                    <button 
                        type="button"
                        className="text-[10px] font-black text-muted-foreground hover:text-destructive h-8 px-3 rounded-xl transition-colors"
                        onClick={() => setSelectedCarrierId(null)}
                    >
                        تغيير
                    </button>
                </div>
            )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField control={form.control} name="passengerName" render={({ field }) => (
            <FormItem>
                <FormLabel className="text-[10px] font-black text-muted-foreground uppercase flex items-center gap-1 mb-1">
                    <User className="h-3 w-3 text-primary" /> اسم المسافر
                </FormLabel>
                <FormControl>
                  <Input placeholder="الاسم الرباعي" {...field} className="h-12 rounded-2xl bg-muted/20 border-primary/5 text-xs font-bold text-right" />
                </FormControl>
            </FormItem>
          )} />
          <FormField control={form.control} name="passengerPhone" render={({ field }) => (
            <FormItem>
                <div className="flex justify-between items-center">
                    <FormLabel className="text-[10px] font-black text-muted-foreground uppercase flex items-center gap-1 mb-1">
                        <Phone className="h-3 w-3 text-primary" /> الهاتف
                    </FormLabel>
                    {(isShieldLoading || isRecalling) && <Loader2 className="h-3 w-3 animate-spin text-primary" />}
                </div>
                <FormControl>
                  <Input 
                    placeholder="+9627XXXXXXXX" 
                    {...field} 
                    dir="ltr" 
                    className={cn(
                        "h-12 rounded-2xl bg-muted/20 border-primary/5 font-mono text-sm",
                        hasActiveTrip && "border-destructive text-destructive bg-destructive/5"
                    )} 
                  />
                </FormControl>
            </FormItem>
          )} />

          {/* [SCR-848]: Identity Matrix Fields */}
          <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-primary/5 pt-4 mt-2">
              <FormField control={form.control} name="nationality" render={({ field }) => (
                <FormItem>
                    <FormLabel className="text-[10px] font-black text-muted-foreground uppercase mb-1 flex items-center gap-1">
                        <Globe className="h-3 w-3" /> الجنسية
                    </FormLabel>
                    <FormControl>
                        <Input placeholder="أردني، سوري..." {...field} className="h-12 rounded-2xl bg-muted/20 border-primary/5 text-xs font-bold text-right" />
                    </FormControl>
                </FormItem>
              )} />
              
              <FormField control={form.control} name="documentId" render={({ field }) => (
                <FormItem>
                    <FormLabel className="text-[10px] font-black text-muted-foreground uppercase mb-1 flex items-center gap-1">
                        <FileText className="h-3 w-3" /> الوثيقة
                    </FormLabel>
                    <FormControl>
                        <Input placeholder="رقم الجواز / الهوية" {...field} className="h-12 rounded-2xl bg-muted/20 border-primary/5 text-xs font-bold text-right font-mono" />
                    </FormControl>
                </FormItem>
              )} />

              <FormField control={form.control} name="passengerType" render={({ field }) => (
                <FormItem>
                    <FormLabel className="text-[10px] font-black text-muted-foreground uppercase mb-1">الفئة</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value} value={form.watch('passengerType')}>
                        <FormControl>
                            <SelectTrigger className="h-12 rounded-2xl bg-muted/20 border-primary/5 text-xs font-bold">
                                <SelectValue placeholder="اختر الفئة" />
                            </SelectTrigger>
                        </FormControl>
                        <SelectContent className="rounded-2xl">
                            <SelectItem value="adult" className="text-xs font-bold text-right">بالغ</SelectItem>
                            <SelectItem value="child" className="text-xs font-bold text-right">قاصر</SelectItem>
                            <SelectItem value="infant" className="text-xs font-bold text-right">رضيع</SelectItem>
                        </SelectContent>
                    </Select>
                </FormItem>
              )} />
          </div>

          <FormField control={form.control} name="agentFee" render={({ field }) => (
            <FormItem className="md:col-span-2 mt-4">
                <FormLabel className="text-[10px] font-black text-primary uppercase tracking-[0.2em] flex items-center justify-center gap-2 mb-2">
                    <Zap className="h-4 w-4" /> العمولة السيادية (JOD)
                </FormLabel>
                <FormControl>
                  <Input type="number" {...field} className="h-16 rounded-[1.5rem] bg-primary/5 border-primary/20 text-3xl font-black text-center text-primary" />
                </FormControl>
            </FormItem>
          )} />
        </div>

        {hasActiveTrip && (
            <div className="bg-destructive/10 border border-destructive/20 p-4 rounded-2xl flex items-start gap-3 animate-in shake duration-300">
                <ShieldAlert className="h-5 w-5 text-destructive shrink-0" />
                <p className="text-[10px] font-bold text-destructive leading-relaxed">
                    <strong>قانون الرحلة الواحدة:</strong> هذا المسافر يمتلك حجزاً نشطاً بالفعل. يمنع النظام الحجز المزدوج.
                </p>
            </div>
        )}

        <Button 
            type="submit" 
            className={cn(
                "w-full font-black h-16 rounded-3xl text-xl shadow-2xl transition-all gap-3",
                (hasActiveTrip || !prefilledData?.originCity) ? "bg-muted text-muted-foreground cursor-not-allowed" : "bg-primary text-black hover:bg-primary/90"
            )} 
            disabled={isSubmitting || hasActiveTrip || !prefilledData?.originCity}
        >
          {isSubmitting ? <Loader2 className="animate-spin h-6 w-6" /> : hasActiveTrip ? "الحجز محظور" : <><Zap className="h-6 w-6" /> حجز وتوليد الرابط</>}
        </Button>
      </form>
    </Form>
  );
}
