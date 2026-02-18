
'use client';

import { useState, useMemo, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'next/navigation';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useFirestore, useUser, addDocumentNonBlocking } from '@/firebase';
import { useUserProfile } from '@/hooks/use-user-profile';
import { collection, serverTimestamp } from 'firebase/firestore';
import { 
  Loader2, 
  Send, 
  Clock, 
  PlaneTakeoff, 
  PlaneLanding, 
  Settings, 
  MapPin, 
  Wallet, 
  Info, 
  Link as LinkIcon, 
  Calendar as CalendarIcon,
  ShieldCheck
} from 'lucide-react';
import { format } from "date-fns";
import { Label } from '@/components/ui/label';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Textarea } from '@/components/ui/textarea';
import { CITIES, getCityName } from '@/lib/constants';
import { combineDateAndTime } from '@/lib/formatters';
import { ToastAction } from '@/components/ui/toast';

/**
 * @file src/app/carrier/add-trip-dialog.tsx
 * @description TRIP ESTABLISHMENT UNIT [STERILIZED CMD-327]
 * Enforces "Destination Lock": Only allows routes defined in carrier's jurisdiction.
 * Prevents "Semantic Noise" by using atomic city keys from constants.ts.
 */

const addTripSchema = z.object({
  origin: z.string().min(1, 'مدينة الانطلاق مطلوبة'),
  destination: z.string().min(1, 'مدينة الوصول مطلوبة'),
  departureDate: z.date({ required_error: 'تاريخ المغادرة مطلوب' }),
  departureTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
    message: "الرجاء إدخال وقت صالح (صيغة 24 ساعة HH:MM)",
  }),
  meetingPoint: z.string().min(3, 'نقطة التجمع مطلوبة'),
  meetingPointLink: z.string().url('الرجاء إدخال رابط خرائط جوجل صالح').optional().or(z.literal('')),
  price: z.coerce.number().positive('السعر يجب أن يكون رقماً موجباً'),
  currency: z.string().min(1, "العملة مطلوبة"),
  availableSeats: z.coerce.number().int().min(1, 'يجب توفر مقعد واحد على الأقل'),
  depositPercentage: z.coerce.number().min(0, "النسبة لا يمكن أن تكون سالبة"),
  estimatedDurationHours: z.coerce.number().positive('مدة الرحلة التقريبية بالساعات إلزامية لتفعيل نظام التقييم.'),
  conditions: z.string().max(200, 'الشروط يجب ألا تتجاوز 200 حرف').optional(),
});

type AddTripFormValues = z.infer<typeof addTripSchema>;

interface AddTripDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

export function AddTripDialog({ isOpen, onOpenChange }: AddTripDialogProps) {
  const { toast } = useToast();
  const firestore = useFirestore();
  const { user } = useUser();
  const { profile } = useUserProfile(user?.uid);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter(); 
  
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
      price: undefined,
      currency: 'JOD',
      availableSeats: 4,
      depositPercentage: 10,
      estimatedDurationHours: undefined,
      conditions: '',
    }
  });

  // [CMD-327] JURISDICTION LOCK INJECTION
  useEffect(() => {
    if (isOpen && profile) {
      const defaultValues: Partial<AddTripFormValues> = {};
      
      // Enforce the "Sovereign Path": Lock countries based on professional data
      if (profile.jurisdiction?.origin) {
          setOriginCountry(profile.jurisdiction.origin);
      }
      if (profile.jurisdiction?.destination) {
          setDestinationCountry(profile.jurisdiction.destination);
      }
      
      defaultValues.availableSeats = profile.vehicleCapacity || 4;
      defaultValues.currency = profile.operatingCountry === 'Saudi Arabia' ? 'SAR' : 'JOD';
      defaultValues.estimatedDurationHours = profile.usualDurationHours || undefined;
      
      let autoConditions = "";
      if (profile.bagsPerSeat !== undefined) autoConditions += `- عدد الحقائب المسموح: ${profile.bagsPerSeat}\n`;
      if (profile.numberOfStops !== undefined) {
          autoConditions += profile.numberOfStops === 0 ? "- الرحلة مباشرة بدون توقف.\n" : `- عدد التوقفات: ${profile.numberOfStops}\n`;
      }
      if (profile.paymentInformation) autoConditions += `${profile.paymentInformation}\n`;
      
      defaultValues.conditions = autoConditions;

      form.reset({
        ...form.getValues(),
        ...defaultValues,
      });
    }
  }, [isOpen, profile, form]);

  const priceValue = form.watch('price');
  const depositPercentageValue = form.watch('depositPercentage');

  const depositAmount = useMemo(() => {
    const price = priceValue || 0;
    const percentage = depositPercentageValue || 0;
    return (price * (percentage / 100)).toFixed(2);
  }, [priceValue, depositPercentageValue]);

  const onSubmit = async (data: AddTripFormValues) => {
    if (!firestore || !user || !profile) return;
    
    if (data.depositPercentage > 0 && (!profile.paymentInformation || profile.paymentInformation.trim().length < 5)) {
        toast({
            variant: "destructive",
            title: "بيانات الدفع ناقصة",
            description: "لطلب عربون، يرجى تحديث بيانات استلام الدفع في صفحة 'الشروط الدائمة'.",
        });
        return;
    }

    setIsSubmitting(true);
    try {
      const combinedDepartureDateTime = combineDateAndTime(data.departureDate, data.departureTime);

      const tripData = {
        ...data,
        departureDate: combinedDepartureDateTime.toISOString(),
        userId: user.uid,
        carrierId: user.uid,
        carrierName: profile.firstName,
        vehicleType: profile.vehicleType || 'غير محدد',
        vehicleImageUrls: profile.vehicleImageUrls || [],
        vehiclePlateNumber: profile?.plateNumber || '',
        vehicleCapacity: profile?.vehicleCapacity || 0,
        vehicleCategory: (profile?.vehicleCapacity || 0) > 7 ? 'bus' : 'small',
        status: 'Planned' as const,
        bagsPerSeat: profile.bagsPerSeat,
        numberOfStops: profile.numberOfStops,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      await addDocumentNonBlocking(collection(firestore, 'trips'), tripData);

      toast({ 
        title: '✅ تم نشر رحلتك بنجاح!', 
        description: 'يمكنك الآن متابعة الحجوزات أو البحث عن ركاب عودة.',
        action: (
          <ToastAction altText="السوق" onClick={() => router.push('/carrier/opportunities')}>🔍 رادار العودة</ToastAction>
        ),
      });

      onOpenChange(false);
      form.reset();
    } catch (error) {
      toast({ variant: 'destructive', title: 'فشل النشر' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
              <ShieldCheck className="h-6 w-6 text-primary" />
              تأسيس رحلة موثقة
          </DialogTitle>
          <DialogDescription>
            النظام مفعل بوضع "قفل المسار" بناءً على اختصاصك الموثق.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            
            <Card className="bg-muted/30 border-primary/10">
              <CardContent className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className='space-y-2'>
                      <Label className='flex items-center gap-2 font-bold text-accent'><PlaneTakeoff className='h-4 w-4' /> من</Label>
                        <Select onValueChange={setOriginCountry} value={originCountry} disabled={!!profile?.jurisdiction?.origin}>
                          <SelectTrigger className="bg-background"><SelectValue placeholder="بلد الانطلاق" /></SelectTrigger>
                          <SelectContent>
                            {Object.entries(CITIES).map(([key, {name}]) => (
                              <SelectItem key={key} value={key}>{name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      <FormField control={form.control} name="origin" render={({ field }) => (
                          <FormItem>
                              <FormControl>
                                  <Select onValueChange={field.onChange} value={field.value} disabled={!originCountry}>
                                      <SelectTrigger className="bg-background"><SelectValue placeholder="مدينة الانطلاق" /></SelectTrigger>
                                      <SelectContent>
                                      {originCountry && CITIES[originCountry as keyof typeof CITIES]?.cities.map(cityKey => (
                                          <SelectItem key={cityKey} value={cityKey}>{getCityName(cityKey)}</SelectItem>
                                      ))}
                                      </SelectContent>
                                  </Select>
                              </FormControl>
                              <FormMessage />
                          </FormItem>
                        )}/>
                  </div>
                   <div className='space-y-2'>
                      <Label className='flex items-center gap-2 font-bold text-accent'><PlaneLanding className='h-4 w-4' /> إلى</Label>
                      <Select onValueChange={setDestinationCountry} value={destinationCountry} disabled={!!profile?.jurisdiction?.destination}>
                          <SelectTrigger className="bg-background"><SelectValue placeholder="بلد الوصول" /></SelectTrigger>
                          <SelectContent>
                          {Object.entries(CITIES).map(([key, {name}]) => (
                              <SelectItem key={key} value={key}>{name}</SelectItem>
                          ))}
                          </SelectContent>
                      </Select>
                       <FormField control={form.control} name="destination" render={({ field }) => (
                          <FormItem>
                              <FormControl>
                                  <Select onValueChange={field.onChange} value={field.value} disabled={!destinationCountry}>
                                      <SelectTrigger className="bg-background"><SelectValue placeholder="مدينة الوصول" /></SelectTrigger>
                                      <SelectContent>
                                      {destinationCountry && CITIES[destinationCountry as keyof typeof CITIES]?.cities.map(cityKey => (
                                          <SelectItem key={cityKey} value={cityKey}>{getCityName(cityKey)}</SelectItem>
                                      ))}
                                      </SelectContent>
                                  </Select>
                              </FormControl>
                              <FormMessage />
                          </FormItem>
                      )}/>
                  </div>
              </CardContent>
            </Card>

            <Accordion type="single" collapsible className="w-full" defaultValue='details'>
              <AccordionItem value="details" className="border rounded-xl bg-muted/30">
                <AccordionTrigger className="p-4 font-semibold text-sm hover:no-underline">
                    <div className='flex items-center gap-2'><Settings className='h-4 w-4'/>التفاصيل التشغيلية</div>
                </AccordionTrigger>
                <AccordionContent className="p-4 pt-0 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField control={form.control} name="departureDate" render={({ field }) => (
                        <FormItem className="flex flex-col">
                            <FormLabel>تاريخ المغادرة</FormLabel>
                            <FormControl>
                                <div className="relative">
                                    <Input 
                                        type="date" 
                                        className="bg-card block w-full pl-10 text-left" 
                                        {...field}
                                        value={field.value ? format(field.value, "yyyy-MM-dd") : ''}
                                        onChange={(e) => field.onChange(e.target.value ? new Date(e.target.value) : undefined)}
                                        min={new Date().toISOString().split('T')[0]}
                                    />
                                    <CalendarIcon className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground pointer-events-none" />
                                </div>
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}/>
                     <FormField control={form.control} name="departureTime" render={({ field }) => (
                        <FormItem className="flex flex-col">
                            <FormLabel>وقت المغادرة</FormLabel>
                            <FormControl><Input type="time" className="bg-card" {...field} value={field.value ?? ''} /></FormControl>
                            <FormMessage />
                        </FormItem>
                     )}/>
                  </div>
                   <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                     <FormField control={form.control} name="meetingPoint" render={({ field }) => (<FormItem><FormLabel className='flex items-center gap-1'><MapPin className="h-4 w-4"/>نقطة التجمع</FormLabel><FormControl><Input className="bg-card" placeholder="مثال: العبدلي" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)} />
                     <FormField control={form.control} name="meetingPointLink" render={({ field }) => (<FormItem><FormLabel className='flex items-center gap-1'><LinkIcon className="h-4 w-4"/>رابط الخريطة</FormLabel><FormControl><Input className="bg-card" dir="ltr" placeholder="Google Maps Link" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)} />
                   </div>
                   <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField control={form.control} name="availableSeats" render={({ field }) => (
                          <FormItem><FormLabel>المقاعد المتاحة</FormLabel><FormControl><Input className="bg-card" type="number" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>
                        )}/>
                        <FormField control={form.control} name="estimatedDurationHours" render={({ field }) => (
                            <FormItem><FormLabel className="flex items-center gap-1"><Clock className="h-4 w-4 text-primary"/>المدة المتوقعة (ساعة)</FormLabel><FormControl><Input className="bg-card" type="number" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>
                        )}/>
                   </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
            
            <Accordion type="single" collapsible className="w-full">
              <AccordionItem value="financials" className="border rounded-xl bg-muted/30">
                 <AccordionTrigger className="p-4 font-semibold text-sm hover:no-underline"><div className='flex items-center gap-2'><Wallet className='h-4 w-4'/>التفاصيل المالية</div></AccordionTrigger>
                 <AccordionContent className="p-4 pt-0 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <FormField control={form.control} name="price" render={({ field }) => (<FormItem><FormLabel>سعر المقعد</FormLabel><FormControl><Input className="bg-card" type="number" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)}/>
                        <FormField control={form.control} name="currency" render={({ field }) => (
                            <FormItem><FormLabel>العملة</FormLabel><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl><SelectContent><SelectItem value="JOD">JOD</SelectItem><SelectItem value="SAR">SAR</SelectItem><SelectItem value="USD">USD</SelectItem></SelectContent></Select><FormMessage /></FormItem>
                        )}/>
                        <FormField control={form.control} name="depositPercentage" render={({ field }) => (
                            <FormItem><FormLabel>العربون (%)</FormLabel><Select onValueChange={(v) => field.onChange(parseInt(v))} defaultValue={String(field.value)}><FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl><SelectContent>{[0, 5, 10, 15, 20, 25, 50].map(p => <SelectItem key={p} value={String(p)}>{p}%</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>
                        )}/>
                    </div>
                    <div className="p-2 bg-primary/5 border rounded-md text-center text-xs font-bold text-primary">العربون لكل مقعد: {depositAmount} {form.watch('currency')}</div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
            
            <Accordion type="single" collapsible className="w-full">
              <AccordionItem value="conditions" className="border rounded-xl bg-muted/30">
                 <AccordionTrigger className="p-4 font-semibold text-sm hover:no-underline"><div className='flex items-center gap-2'><Info className='h-4 w-4'/>الشروط الإضافية</div></AccordionTrigger>
                 <AccordionContent className="p-4 pt-0">
                     <FormField control={form.control} name="conditions" render={({ field }) => (
                        <FormItem><FormControl><Textarea placeholder="شروط خاصة بهذه الرحلة..." className="resize-none bg-card" {...field} maxLength={200} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>
                     )}/>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
            
            <DialogFooter className="gap-2 sm:gap-0 pt-4">
              <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>إلغاء</Button>
              <Button type="submit" disabled={isSubmitting} className="min-w-[140px]">
                {isSubmitting ? <Loader2 className="ml-2 h-4 w-4 animate-spin" /> : <Send className="ml-2 h-4 w-4" />}
                نشر الرحلة
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
