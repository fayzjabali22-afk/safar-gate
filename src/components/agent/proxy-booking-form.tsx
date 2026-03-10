
'use client';

import { useState, useCallback, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel } from '@/components/ui/form';
import { Zap, CheckCircle2, Loader2, Share2, PlusCircle, Search, UserCheck } from 'lucide-react';
import { useFunctions, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where, limit } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { useToast } from '@/hooks/use-toast';
import { triggerHaptic } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';

/**
 * @component ProxyBookingForm
 * @description THE REINFORCED PROXY INJECTOR (STERILIZED - SCR-824 - DISPATCH EDITION)
 * [SCR-824]: Injected Carrier Search for Direct Dispatch.
 */
export function ProxyBookingForm() {
  const functions = useFunctions();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [magicLink, setMagicLink] = useState('');
  
  // Carrier Search State
  const [carrierSearch, setCarrierSearch] = useState('');
  const [selectedCarrierId, setSelectedCarrierId] = useState<string | null>(null);
  const [selectedCarrierName, setSelectedCarrierName] = useState<string | null>(null);

  const form = useForm({
    defaultValues: { 
      passengerName: '', 
      passengerPhone: '', 
      origin: '', 
      destination: '', 
      agentFee: 0 
    }
  });

  // Fetch Carriers for Direct Selection
  const carriersQuery = useMemoFirebase(() => {
    if (!firestore || carrierSearch.length < 2) return null;
    return query(
      collection(firestore, 'users'),
      where('role', '==', 'carrier'),
      limit(5)
    );
  }, [firestore, carrierSearch]);

  const { data: carrierList, isLoading: isLoadingCarriers } = useCollection(carriersQuery);

  const filteredCarriers = useMemo(() => {
    if (!carrierList) return [];
    return carrierList.filter(c => 
      c.firstName?.toLowerCase().includes(carrierSearch.toLowerCase()) ||
      c.officeName?.toLowerCase().includes(carrierSearch.toLowerCase())
    );
  }, [carrierList, carrierSearch]);

  const onSubmit = useCallback(async (data: any) => {
    if (!functions) return;
    
    if (!data.passengerPhone.startsWith('+')) {
        toast({ variant: "destructive", title: "تنسيق الهاتف", description: "يجب إدخل الرقم الدولي مسبوقاً بـ +" });
        return;
    }

    setIsSubmitting(true);
    try {
      const createProxy = httpsCallable(functions, 'createProxyBooking');
      const result = await createProxy({
        ...data,
        targetCarrierId: selectedCarrierId // [SCR-824] Direct dispatch target
      });
      const link = (result.data as any).magicLink;
      setMagicLink(link);
      triggerHaptic('success');
      toast({ title: "تم الحجز والتعيين المباشر ✅" });
    } catch (error: any) {
      toast({ variant: "destructive", title: "فشل الحجز", description: error.message });
    } finally {
      setIsSubmitting(false);
    }
  }, [functions, toast, selectedCarrierId]);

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
      <div className="bg-emerald-950/20 border-2 border-emerald-500/20 p-6 rounded-3xl text-center space-y-4 animate-in zoom-in duration-500 shadow-2xl backdrop-blur-xl">
        <div className="bg-emerald-500/10 p-3 rounded-full w-fit mx-auto border border-emerald-500/20">
            <CheckCircle2 className="h-12 w-12 text-emerald-500" />
        </div>
        <h3 className="font-black text-xl text-white tracking-tight text-right">الرابط السحري جاهز!</h3>
        <p className="text-sm text-emerald-400 font-bold text-right">قم بمشاركة الرابط مع المسافر. الرحلة {selectedCarrierName ? `موجهة للكابتن ${selectedCarrierName}` : 'منشورة في السوق'}.</p>
        <div className="flex items-center gap-2 bg-black/40 p-2 rounded-2xl border border-white/10 shadow-inner">
          <Input value={magicLink} readOnly className="border-0 bg-transparent text-xs font-mono font-bold text-emerald-400" dir="ltr" />
          <Button onClick={() => { navigator.clipboard.writeText(magicLink); toast({ title: "تم النسخ للحافظة 📋" }); }} size="icon" variant="secondary" className="rounded-xl h-10 w-10 bg-primary/10 text-primary">
            <Share2 className="h-4 w-4" />
          </Button>
        </div>
        <Button onClick={handleResetReactor} className="w-full h-14 rounded-2xl bg-primary text-black font-black hover:bg-primary/90 gap-2 shadow-lg shadow-primary/10">
            <PlusCircle className="h-5 w-5" /> حجز جديد لراكب آخر
        </Button>
      </div>
    );
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 bg-black p-6 rounded-3xl shadow-2xl border border-white/5 text-white relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary/50 to-transparent opacity-50" />
        
        {/* Carrier Discovery Section [SCR-824] */}
        <div className="space-y-3 bg-zinc-900/50 p-4 rounded-2xl border border-white/5">
            <div className="flex items-center justify-between">
                <h4 className="text-xs font-black text-primary uppercase tracking-widest flex items-center gap-2">
                    <UserCheck className="h-4 w-4" /> تعيين ناقل (Dispatch)
                </h4>
                {selectedCarrierId && (
                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20 text-[8px] uppercase">Selected</Badge>
                )}
            </div>
            
            {!selectedCarrierId ? (
                <div className="relative">
                    <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
                    <Input 
                        placeholder="ابحث عن اسم الناقل أو المكتب لتعيينه..." 
                        value={carrierSearch}
                        onChange={e => setCarrierSearch(e.target.value)}
                        className="h-10 rounded-xl bg-zinc-900 border-white/10 pl-3 pr-10 text-xs text-right"
                    />
                    {carrierSearch.length >= 2 && (
                        <div className="absolute top-full left-0 right-0 z-50 bg-zinc-900 border border-white/10 rounded-xl mt-1 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                            {isLoadingCarriers ? (
                                <div className="p-4 text-center"><Loader2 className="h-4 w-4 animate-spin mx-auto opacity-20" /></div>
                            ) : filteredCarriers.length === 0 ? (
                                <div className="p-4 text-center text-[10px] text-zinc-500">لا توجد نتائج مطابقة.</div>
                            ) : (
                                filteredCarriers.map(carrier => (
                                    <div 
                                        key={carrier.id} 
                                        className="p-3 flex items-center justify-between hover:bg-white/5 cursor-pointer border-b border-white/5 last:border-0"
                                        onClick={() => { 
                                            setSelectedCarrierId(carrier.id); 
                                            setSelectedCarrierName(carrier.officeName || carrier.firstName);
                                            setCarrierSearch(''); 
                                        }}
                                    >
                                        <div className="flex items-center gap-2">
                                            <Avatar className="h-6 w-6">
                                                <AvatarImage src={carrier.photoURL} />
                                                <AvatarFallback className="bg-zinc-800 text-[8px]">{carrier.firstName?.[0]}</AvatarFallback>
                                            </Avatar>
                                            <span className="text-[10px] font-bold">{carrier.officeName || `${carrier.firstName} ${carrier.lastName}`}</span>
                                        </div>
                                        <PlusCircle className="h-3 w-3 text-zinc-600" />
                                    </div>
                                ))
                            )}
                        </div>
                    )}
                </div>
            ) : (
                <div className="flex items-center justify-between bg-zinc-800 p-2 rounded-xl">
                    <div className="flex items-center gap-2">
                        <Avatar className="h-8 w-8 border border-white/10">
                            <AvatarFallback className="bg-primary/10 text-primary text-[10px]">{selectedCarrierName?.[0]}</AvatarFallback>
                        </Avatar>
                        <span className="text-xs font-black">{selectedCarrierName}</span>
                    </div>
                    <Button 
                        variant="ghost" 
                        size="sm" 
                        className="text-[10px] text-zinc-500 hover:text-white"
                        onClick={() => setSelectedCarrierId(null)}
                    >
                        تغيير
                    </Button>
                </div>
            )}
            <p className="text-[8px] text-zinc-500 font-medium">* اتركه فارغاً لنشر الرحلة في السوق العام (سوق الفرص).</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField control={form.control} name="passengerName" render={({ field }) => (
            <FormItem>
                <FormLabel className="text-xs font-bold text-zinc-400 text-right block w-full">اسم المسافر الكامل</FormLabel>
                <FormControl>
                  <Input 
                    placeholder="الاسم كما في الهوية" 
                    {...field} 
                    className="h-12 rounded-xl bg-zinc-900 border-white/10 text-white placeholder:text-zinc-600 focus:ring-primary/30 text-right" 
                  />
                </FormControl>
            </FormItem>
          )} />
          <FormField control={form.control} name="passengerPhone" render={({ field }) => (
            <FormItem>
                <FormLabel className="text-xs font-bold text-zinc-400 text-right block w-full">رقم الهاتف (دولي)</FormLabel>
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
                <FormLabel className="text-xs font-bold text-zinc-400 text-right block w-full">مدينة الانطلاق</FormLabel>
                <FormControl>
                  <Input 
                    placeholder="مثل: عمّان" 
                    {...field} 
                    className="h-12 rounded-xl bg-zinc-900 border-white/10 text-white placeholder:text-zinc-600 focus:ring-primary/30 text-right" 
                  />
                </FormControl>
            </FormItem>
          )} />
          <FormField control={form.control} name="destination" render={({ field }) => (
            <FormItem>
                <FormLabel className="text-xs font-bold text-zinc-400 text-right block w-full">مدينة الوصول</FormLabel>
                <FormControl>
                  <Input 
                    placeholder="مثل: الرياض" 
                    {...field} 
                    className="h-12 rounded-xl bg-zinc-900 border-white/10 text-white placeholder:text-zinc-600 focus:ring-primary/30 text-right" 
                  />
                </FormControl>
            </FormItem>
          )} />
          <FormField control={form.control} name="agentFee" render={({ field }) => (
            <FormItem className="md:col-span-2">
                <FormLabel className="text-xs font-black text-primary uppercase tracking-widest text-right block w-full">أتعاب الخدمة (تضاف للفاتورة)</FormLabel>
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
          {isSubmitting ? <Loader2 className="animate-spin h-6 w-6" /> : selectedCarrierId ? "تعيين الناقل وتوليد الرابط" : "نشر في السوق وتوليد الرابط"}
        </Button>
      </form>
    </Form>
  );
}
