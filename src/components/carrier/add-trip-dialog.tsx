'use client';

import { useState, useMemo, useEffect, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import {
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage,
} from '@/components/ui/form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useFirestore, useUser } from '@/firebase';
import { useUserProfile } from '@/hooks/use-user-profile';
import { collection, serverTimestamp, doc, updateDoc, addDoc } from 'firebase/firestore';
import {
  Loader2, Send, Clock, PlaneTakeoff, PlaneLanding, Settings, MapPin, Calendar as CalendarIcon, Lock, ShieldCheck, AlertTriangle
} from 'lucide-react';
import { format } from "date-fns";
import { Label } from '@/components/ui/label';
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
} from "@/components/ui/accordion";
import { getCityName } from '@/lib/constants';
import { combineDateAndTime } from '@/lib/formatters';
import { useLocale } from 'next-intl';
import { useActiveMarkets } from '@/hooks/use-active-markets';
import { useRouter } from '@/i18n/routing';
import { CarrierService } from '@/services/carrier-service';

const addTripSchema = z.object({
  origin: z.string().min(1, 'مدينة الانطلاق مطلوبة'),
  destination: z.string().min(1, 'مدينة الوصول مطلوبة'),
  departureDate: z.date({ required_error: 'تاريخ المغادرة مطلوب' }),
  departureTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-5]$/, {
    message: "الرجاء إدخل وقت صالح (HH:MM)",
  }),
  meetingPoint: z.string().min(3, 'نقطة التجمع مطلوبة'),
  meetingPointLink: z.string().url('الرجاء إدخال رابط خرائط جوجل صالح').optional().or(z.literal('')),
  availableSeats: z.coerce.number().int().min(1, 'يجب توفر مقعد واحد على الأقل'),
  estimatedDurationHours: z.coerce.number().int().min(1, 'مدة الرحلة التقديرية إجبارية'),
  price: z.coerce.number().min(0).optional(),
  conditions: z.string().max(200, 'الشروط يجب ألا تتجاوز 200 حرف').optional(),
});

type AddTripFormValues = z.infer<typeof addTripSchema>;

export function AddTripDialog({ isOpen, onOpenChange }: { isOpen: boolean; onOpenChange: (open: boolean) => void }) {
  const { toast } = useToast();
  const firestore = useFirestore();
  const { user } = useUser();
  const { profile } = useUserProfile();
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const locale = useLocale();
  const { activeMarkets } = useActiveMarkets();

  const [originCountry, setOriginCountry] = useState('');
  const [destinationCountry, setDestinationCountry] = useState('');

  const form = useForm<AddTripFormValues>({
    resolver: zodResolver(addTripSchema),
    defaultValues: {
      origin: '',
      destination: '',
      departureTime: '',
      meetingPoint: '',
      meetingPointLink: '',
      availableSeats: 4,
      estimatedDurationHours: 3,
      price: 0,
      conditions: '',
    }
  });

  useEffect(() => {
    if (isOpen && profile) {
      if (profile.jurisdiction?.origin) setOriginCountry(profile.jurisdiction.origin);
      if (profile.jurisdiction?.destination) setDestinationCountry(profile.jurisdiction.destination);
      
      form.reset({
        origin: '',
        destination: '',
        estimatedDurationHours: 3,
        departureTime: '',
        meetingPoint: '',
        meetingPointLink: '',
        availableSeats: profile.vehicleCapacity || 4,
        price: Number(profile.price) || 0,
        conditions: profile.conditions || '',
      });
    }
  }, [isOpen, profile, form]);

  const originCities = useMemo(() => {
    if (!originCountry) return [];
    return activeMarkets.find(m => m.id === originCountry)?.cities || [];
  }, [activeMarkets, originCountry]);

  const destinationCities = useMemo(() => {
    if (!destinationCountry) return [];
    return activeMarkets.find(m => m.id === destinationCountry)?.cities || [];
  }, [activeMarkets, destinationCountry]);

  const onSubmit = async (data: AddTripFormValues) => {
    if (!firestore || !user || !profile) return;

    // 1. [SCR-044] فحص المدى الزمني (45 يوماً)
    if (!CarrierService.isScheduleWindowValid(data.departureDate)) {
      toast({ variant: 'destructive', title: 'خارج النطاق الزمني ⏳', description: 'لا يمكن جدولة رحلات لأكثر من 45 يوماً من الآن.' });
      return;
    }

    setIsSubmitting(true);
    try {
      // 2. [SCR-044] فحص التداخل الزمني (قاعدة الرحلة الواحدة)
      const hasOverlap = await CarrierService.hasTemporalOverlap(firestore, user.uid, data.departureDate.toISOString(), data.estimatedDurationHours);
      if (hasOverlap) {
        toast({ variant: 'destructive', title: 'تداخل ميداني 🚫', description: 'لديك رحلة أخرى نشطة في هذا التوقيت. دستور سفريات يمنع التشتت.' });
        setIsSubmitting(false);
        return;
      }

      const combinedDepartureDateTime = combineDateAndTime(data.departureDate, data.departureTime);
      
      const tripData = {
        ...data,
        departureDate: combinedDepartureDateTime.toISOString(),
        userId: user.uid,
        carrierId: user.uid,
        carrierName: profile.firstName,
        vehicleType: profile.vehicleType || 'غير محدد',
        status: 'Planned' as const,
        price: Number(data.price),
        currency: profile.currency || 'د.أ',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const newTripRef = await addDoc(collection(firestore, 'trips'), tripData);

      await updateDoc(doc(firestore, 'users', user.uid), {
          currentActiveTripId: newTripRef.id,
          updatedAt: serverTimestamp(),
      });

      toast({ title: 'تم تأسيس الرحلة بنجاح ✅' });
      onOpenChange(false);
      form.reset();
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'فشل التأسيس', description: error?.message || 'حدث خطأ في النواة.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>تأسيس رحلة سيادية</DialogTitle>
          <DialogDescription>إدارة الأصول وفق مبدأ الوساطة المحايدة وقاعدة الرحلة الواحدة.</DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <Card className="bg-muted/30 border-accent/20">
              <CardContent className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className='space-y-2'>
                  <Label className='flex items-center gap-2 font-bold text-accent'><PlaneTakeoff className='h-4 w-4' /> الانطلاق</Label>
                  <Select onValueChange={setOriginCountry} value={originCountry}>
                    <SelectTrigger className="bg-background"><SelectValue placeholder="دولة الانطلاق" /></SelectTrigger>
                    <SelectContent>{activeMarkets.map((m) => (<SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>))}</SelectContent>
                  </Select>
                  <FormField control={form.control} name="origin" render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Select onValueChange={field.onChange} value={field.value} disabled={!originCountry}>
                          <SelectTrigger className="bg-background"><SelectValue placeholder="مدينة الانطلاق" /></SelectTrigger>
                          <SelectContent>{originCities.map(cityKey => (<SelectItem key={cityKey} value={cityKey}>{getCityName(cityKey, locale)}</SelectItem>))}</SelectContent>
                        </Select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
                <div className='space-y-2'>
                  <Label className='flex items-center gap-2 font-bold text-accent'><PlaneLanding className='h-4 w-4' /> الوجهة</Label>
                  <Select onValueChange={setDestinationCountry} value={destinationCountry}>
                    <SelectTrigger className="bg-background"><SelectValue placeholder="دولة الوصول" /></SelectTrigger>
                    <SelectContent>{activeMarkets.filter(m => m.id !== originCountry).map((m) => (<SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>))}</SelectContent>
                  </Select>
                  <FormField control={form.control} name="destination" render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Select onValueChange={field.onChange} value={field.value} disabled={!destinationCountry}>
                          <SelectTrigger className="bg-background"><SelectValue placeholder="مدينة الوصول" /></SelectTrigger>
                          <SelectContent>{destinationCities.map(cityKey => (<SelectItem key={cityKey} value={cityKey}>{getCityName(cityKey, locale)}</SelectItem>))}</SelectContent>
                        </Select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
              </CardContent>
            </Card>

            <Accordion type="single" collapsible className="w-full" defaultValue='pricing'>
              <AccordionItem value="pricing" className="border rounded-lg bg-primary/5 border-primary/20">
                <AccordionTrigger className="p-4 font-black text-sm hover:no-underline text-primary">
                  <div className='flex items-center gap-2'><ShieldCheck className='h-4 w-4' />سيادة التسعير (الوساطة المحايدة)</div>
                </AccordionTrigger>
                <AccordionContent className="p-4 pt-0 space-y-4">
                    <FormField control={form.control} name="price" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-bold">سعر المقعد المعتمد</FormLabel>
                        <FormControl><Input type="number" placeholder="أدخل سعرك..." className="h-12 bg-background font-black text-lg" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="details" className="border rounded-lg bg-muted/30 mt-4">
                <AccordionTrigger className="p-4 font-semibold text-sm hover:no-underline">
                  <div className='flex items-center gap-2'><Settings className='h-4 w-4' />النزاهة الزمنية والأصول</div>
                </AccordionTrigger>
                <AccordionContent className="p-4 pt-0 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField control={form.control} name="departureDate" render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel>تاريخ المغادرة (الحد الأقصى 45 يوماً)</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Input type="date" className="bg-card block w-full pl-10" {...field} value={field.value ? format(field.value, "yyyy-MM-dd") : ''} onChange={(e) => field.onChange(e.target.value ? new Date(e.target.value) : undefined)} min={new Date().toISOString().split('T')[0]} />
                            <CalendarIcon className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="departureTime" render={({ field }) => (
                      <FormItem className="flex flex-col"><FormLabel>وقت الانطلاق</FormLabel><FormControl><Input type="time" className="bg-card" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField control={form.control} name="availableSeats" render={({ field }) => (
                      <FormItem><FormLabel>المقاعد المتاحة</FormLabel><FormControl><Input className="bg-card" type="number" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="estimatedDurationHours" render={({ field }) => (
                      <FormItem><FormLabel className='flex items-center gap-1'><Clock className="h-4 w-4 text-primary font-bold" />مدة الرحلة التقديرية (ساعة)</FormLabel><FormControl><Input className="bg-card border-primary/50" type="number" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>

            <DialogFooter className="pt-4">
              <Button type="submit" disabled={isSubmitting} className="font-black text-lg h-14 rounded-2xl shadow-xl w-full">
                {isSubmitting ? <><Loader2 className="ml-2 h-5 w-5 animate-spin" /> جاري التحقق من النزاهة...</> : <><Send className="ml-2 h-5 w-5" /> تأسيس الرحلة السيادية</>}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
