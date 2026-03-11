'use client';

import { useState, useCallback, useMemo, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Zap, CheckCircle2, Loader2, Share2, PlusCircle, Search, UserCheck, Phone, User, PlaneTakeoff, PlaneLanding, AlertTriangle, ShieldAlert } from 'lucide-react';
import { useFunctions, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where, limit } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { useToast } from '@/hooks/use-toast';
import { triggerHaptic } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useActiveMarkets } from '@/hooks/use-active-markets';
import { getCityName } from '@/lib/constants';
import { useLocale } from 'next-intl';
import { useDebounce } from '@/hooks/use-debounce';
import { usePassengerShield } from '@/hooks/use-passenger-shield';

/**
 * @component ProxyBookingForm
 * @description THE REINFORCED PROXY INJECTOR (STERILIZED - V14.0 - SCR-845)
 * [V14.0]: SCR-845: Injected Identity Shield and Debounced Search (Protocol 88).
 * Protocol 16: Sterilized handlers. Protocol 14: Surgical Injection.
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

export function ProxyBookingForm({ prefilledData }: ProxyBookingFormProps = {}) {
  const functions = useFunctions();
  const firestore = useFirestore();
  const locale = useLocale();
  const { toast } = useToast();
  const { activeMarkets, isLoading: isLoadingMarkets } = useActiveMarkets();
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [magicLink, setMagicLink] = useState('');
  
  // --- 👤 DISPATCH STATE ---
  const [carrierSearch, setCarrierSearch] = useState('');
  const [selectedCarrierId, setSelectedCarrierId] = useState<string | null>(null);
  const [selectedCarrierName, setSelectedCarrierName] = useState<string | null>(null);

  const form = useForm({
    defaultValues: { 
      passengerName: '', 
      passengerPhone: '', 
      origin: '', 
      destination: '', 
      originCountry: '',
      destCountry: '',
      agentFee: 0 
    }
  });

  const watchOriginCountry = form.watch('originCountry');
  const watchDestCountry = form.watch('destCountry');
  const watchPassengerPhone = form.watch('passengerPhone');

  // [SCR-845]: Arterial Debounce for Carrier Search (Protocol 88)
  const debouncedCarrierSearch = useDebounce(carrierSearch, 500);

  // [SCR-845]: Sovereign Identity Shield (Article 3/1)
  const { hasActiveTrip, isLoading: isShieldLoading } = usePassengerShield(watchPassengerPhone);

  useEffect(() => {
    if (prefilledData?.originCountry) form.setValue('originCountry', prefilledData.originCountry);
    if (prefilledData?.originCity) form.setValue('origin', prefilledData.originCity);
    if (prefilledData?.destCountry) form.setValue('destCountry', prefilledData.destCountry);
    if (prefilledData?.destCity) form.setValue('destination', prefilledData.destCity);
  }, [prefilledData, form]);

  // [PROTOCOL 88]: Debounced Dispatch Query
  const carriersQuery = useMemoFirebase(() => {
    if (!firestore || debouncedCarrierSearch.length < 2) return null;
    return query(
      collection(firestore, 'users'),
      where('role', '==', 'carrier'),
      limit(5)
    );
  }, [firestore, debouncedCarrierSearch]);

  const { data: carrierList, isLoading: isLoadingCarriers } = useCollection(carriersQuery);

  const filteredCarriers = useMemo(() => {
    if (!carrierList) return [];
    return carrierList.filter(c => 
      c.firstName?.toLowerCase().includes(debouncedCarrierSearch.toLowerCase()) ||
      c.officeName?.toLowerCase().includes(debouncedCarrierSearch.toLowerCase())
    );
  }, [carrierList, debouncedCarrierSearch]);

  const onSubmit = useCallback(async (data: any) => {
    if (!functions) return;
    
    // [SCR-845]: Final Identity Guard
    if (hasActiveTrip) {
        triggerHaptic('heavy');
        toast({ variant: "destructive", title: "تم تفعيل الدرع السيادي", description: "عذراً، هذا المسافر يمتلك رحلة نشطة بالفعل ولا يمكن الحجز له حالياً." });
        return;
    }

    if (!data.passengerPhone.startsWith('+')) {
        toast({ variant: "destructive", title: "تنسيق الهاتف", description: "يجب إدخل الرقم الدولي مسبوقاً بـ +" });
        return;
    }

    setIsSubmitting(true);
    try {
      const createProxy = httpsCallable(functions, 'createProxyBooking');
      const result = await createProxy({
        passengerName: data.passengerName,
        passengerPhone: data.passengerPhone,
        origin: data.origin,
        destination: data.destination,
        agentFee: data.agentFee,
        targetCarrierId: selectedCarrierId
      });
      const link = (result.data as any).magicLink;
      setMagicLink(link);
      triggerHaptic('success');
      toast({ title: "تم الحجز وتوليد الرابط ✅" });
    } catch (error: any) {
      toast({ variant: "destructive", title: "فشل الحجز", description: error.message });
    } finally {
      setIsSubmitting(false);
    }
  }, [functions, toast, selectedCarrierId, hasActiveTrip]);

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
        <p className="text-sm text-emerald-400 font-bold">قم بمشاركة الرابط مع المسافر. الرحلة {selectedCarrierName ? `موجهة للكابتن ${selectedCarrierName}` : 'منشورة في السوق'}.</p>
        <div className="flex items-center gap-2 bg-black/40 p-2 rounded-2xl border border-white/10 shadow-inner">
          <Input value={magicLink} readOnly className="border-0 bg-transparent text-xs font-mono font-bold text-emerald-400" dir="ltr" />
          <Button onClick={() => { navigator.clipboard.writeText(magicLink); toast({ title: "تم النسخ للحافظة 📋" }); }} size="icon" variant="secondary" className="rounded-xl h-10 w-10 bg-primary/10 text-primary">
            <Share2 className="h-4 w-4" />
          </Button>
        </div>
        <Button onClick={handleResetReactor} className="w-full h-14 rounded-2xl bg-primary text-black font-black hover:bg-primary/90 gap-2 shadow-lg shadow-primary/10 transition-all active:scale-95">
            <PlusCircle className="h-5 w-5" /> حجز لراكب آخر
        </Button>
      </div>
    );
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 bg-card border border-primary/10 p-6 rounded-[2.5rem] shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary/50 to-transparent opacity-50" />
        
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
                    <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input 
                        placeholder="ابحث عن كابتن أو مكتب لتعيينه..." 
                        value={carrierSearch}
                        onChange={e => setCarrierSearch(e.target.value)}
                        className="h-11 rounded-2xl bg-background border-primary/5 pl-3 pr-10 text-xs font-bold text-right shadow-sm"
                    />
                    {carrierSearch.length >= 2 && (
                        <div className="absolute top-full left-0 right-0 z-50 bg-background border border-primary/10 rounded-2xl mt-1 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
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
                  <Input 
                    placeholder="الاسم الرباعي" 
                    {...field} 
                    className="h-12 rounded-2xl bg-muted/20 border-primary/5 text-xs font-bold text-right focus:ring-primary/30" 
                  />
                </FormControl>
            </FormItem>
          )} />
          <FormField control={form.control} name="passengerPhone" render={({ field }) => (
            <FormItem>
                <div className="flex justify-between items-center">
                    <FormLabel className="text-[10px] font-black text-muted-foreground uppercase flex items-center gap-1 mb-1">
                        <Phone className="h-3 w-3 text-primary" /> رقم الهاتف (دولي)
                    </Label>
                    {isShieldLoading && <Loader2 className="h-3 w-3 animate-spin text-primary" />}
                </div>
                <FormControl>
                  <Input 
                    placeholder="+9627XXXXXXXX" 
                    {...field} 
                    dir="ltr" 
                    className={cn(
                        "h-12 rounded-2xl bg-muted/20 border-primary/5 font-mono text-sm focus:ring-primary/30",
                        hasActiveTrip && "border-destructive text-destructive bg-destructive/5"
                    )} 
                  />
                </FormControl>
            </FormItem>
          )} />

          <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-primary/5 pt-4 mt-2">
              <div className="space-y-4">
                  <FormField control={form.control} name="originCountry" render={({ field }) => (
                    <FormItem>
                        <FormLabel className="text-[10px] font-black text-primary uppercase flex items-center gap-1">
                            <PlaneTakeoff className="h-3 w-3" /> دولة الانطلاق
                        </FormLabel>
                        <Select 
                            onValueChange={(val) => {
                                field.onChange(val);
                                form.setValue('origin', '');
                            }} 
                            value={field.value || undefined} 
                            disabled={isLoadingMarkets}
                        >
                            <FormControl>
                                <SelectTrigger className="h-11 rounded-2xl bg-muted/20 border-primary/5"><SelectValue placeholder="اختر دولة" /></SelectTrigger>
                            </FormControl>
                            <SelectContent className="rounded-2xl">
                                {activeMarkets.map(m => (
                                    <SelectItem key={m.id} value={m.id} className="font-bold">{m.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="origin" render={({ field }) => (
                    <FormItem>
                        <FormLabel className="text-[10px] font-black text-muted-foreground uppercase">المدينة</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value || undefined} disabled={!watchOriginCountry}>
                            <FormControl>
                                <SelectTrigger className="h-11 rounded-2xl bg-muted/20 border-primary/5"><SelectValue placeholder="اختر مدينة" /></SelectTrigger>
                            </FormControl>
                            <SelectContent className="rounded-2xl">
                                {activeMarkets.find(m => m.id === watchOriginCountry)?.cities.map((c: string) => (
                                    <SelectItem key={c} value={c}>{getCityName(c, locale)}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <FormMessage />
                    </FormItem>
                  )} />
              </div>

              <div className="space-y-4">
                  <FormField control={form.control} name="destCountry" render={({ field }) => (
                    <FormItem>
                        <FormLabel className="text-[10px] font-black text-primary uppercase flex items-center gap-1">
                            <PlaneLanding className="h-3 w-3" /> دولة الوصول
                        </FormLabel>
                        <Select 
                            onValueChange={(val) => {
                                field.onChange(val);
                                form.setValue('destination', '');
                            }} 
                            value={field.value || undefined} 
                            disabled={isLoadingMarkets}
                        >
                            <FormControl>
                                <SelectTrigger className="h-11 rounded-2xl bg-muted/20 border-primary/5"><SelectValue placeholder="اختر دولة" /></SelectTrigger>
                            </FormControl>
                            <SelectContent className="rounded-2xl">
                                {activeMarkets.map(m => (
                                    <SelectItem key={m.id} value={m.id} className="font-bold">{m.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="destination" render={({ field }) => (
                    <FormItem>
                        <FormLabel className="text-[10px] font-black text-muted-foreground uppercase">المدينة</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value || undefined} disabled={!watchDestCountry}>
                            <FormControl>
                                <SelectTrigger className="h-11 rounded-2xl bg-muted/20 border-primary/5"><SelectValue placeholder="اختر مدينة" /></SelectTrigger>
                            </FormControl>
                            <SelectContent className="rounded-2xl">
                                {activeMarkets.find(m => m.id === watchDestCountry)?.cities.map((c: string) => (
                                    <SelectItem key={c} value={c}>{getCityName(c, locale)}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <FormMessage />
                    </FormItem>
                  )} />
              </div>
          </div>

          <FormField control={form.control} name="agentFee" render={({ field }) => (
            <FormItem className="md:col-span-2 mt-4">
                <FormLabel className="text-[10px] font-black text-primary uppercase tracking-[0.2em] flex items-center justify-center gap-2 mb-2">
                    <Zap className="h-4 w-4" /> أتعاب الخدمة والعمولة السيادية
                </FormLabel>
                <FormControl>
                  <Input 
                    type="number" 
                    {...field} 
                    className="h-16 rounded-[1.5rem] bg-primary/5 border-primary/20 text-3xl font-black text-center text-primary focus:ring-primary/40 shadow-inner" 
                  />
                </FormControl>
            </FormItem>
          )} />
        </div>

        {/* [SCR-845]: Sovereign Identity Shield UI Warning */}
        {hasActiveTrip && (
            <div className="bg-destructive/10 border border-destructive/20 p-4 rounded-2xl flex items-start gap-3 animate-in shake duration-500">
                <ShieldAlert className="h-5 w-5 text-destructive shrink-0" />
                <p className="text-[10px] font-bold text-destructive leading-relaxed">
                    <strong>تحذير الدرع السيادي:</strong> هذا الرقم يمتلك رحلة نشطة أو طلب حجز معلق في النظام. دستور "سفريات" يمنع الازدواجية لحماية موارد الناقلين.
                </p>
            </div>
        )}

        <Button 
            type="submit" 
            className={cn(
                "w-full font-black h-16 rounded-3xl text-xl shadow-2xl active:scale-95 transition-all gap-3",
                hasActiveTrip ? "bg-muted text-muted-foreground cursor-not-allowed" : "bg-primary text-black hover:bg-primary/90"
            )} 
            disabled={isSubmitting || hasActiveTrip}
        >
          {isSubmitting ? <Loader2 className="animate-spin h-6 w-6" /> : hasActiveTrip ? "الحجز محظور" : <><Zap className="h-6 w-6" /> {selectedCarrierId ? "تعيين الناقل وتوليد الرابط" : "نشر في السوق وتوليد الرابط"}</>}
        </Button>
      </form>
    </Form>
  );
}
