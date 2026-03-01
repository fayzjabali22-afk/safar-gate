
'use client';

import { useState, useMemo, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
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
import { useFirestore, useUser, useCollection } from '@/firebase';
import { useUserProfile } from '@/hooks/use-user-profile';
import { collection, serverTimestamp, doc, addDoc, updateDoc, query, where, limit } from 'firebase/firestore';
import { 
  Loader2, 
  Send, 
  Clock, 
  PlaneTakeoff, 
  PlaneLanding, 
  Settings, 
  MapPin, 
  Info, 
  AlertCircle,
  Calendar as CalendarIcon 
} from 'lucide-react';
import { format } from "date-fns";
import { Label } from '@/components/ui/label';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { CITIES, getCityName } from '@/lib/constants';
import { combineDateAndTime } from '@/lib/formatters';
import { useLocale } from 'next-intl';

// [SC-514] ENFORCED: estimatedDurationHours is now MANDATORY with min 1 hour.
const addTripSchema = z.object({
  origin: z.string().min(1, 'مدينة الانطلاق مطلوبة'),
  destination: z.string().min(1, 'مدينة الوصول مطلوبة'),
  departureDate: z.date({ required_error: 'تاريخ المغادرة مطلوب' }),
  departureTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
    message: "الرجاء إدخال وقت صالح (صيغة 24 ساعة HH:MM)",
  }),
  meetingPoint: z.string().min(3, 'نقطة التجمع مطلوبة'),
  meetingPointLink: z.string().url('الرجاء إدخال رابط خرائط جوجل صالح').optional().or(z.literal('')),
  availableSeats: z.coerce.number().int().min(1, 'يجب توفر مقعد واحد على الأقل'),
  estimatedDurationHours: z.coerce.number().int().min(1, 'مدة الرحلة التقريبية بالساعات إلزامية لضمان تحرير المسار.'),
  conditions: z.string().max(200, 'الشروط يجب ألا تتجاوز 200 حرف').optional(),
});

type AddTripFormValues = z.infer<typeof addTripSchema>;

interface AddTripDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

/**
 * @component AddTripDialog
 * @description THE TRUTH-DRIVEN FORM (STERILIZED - SC-514)
 * Enforces mandatory duration and one-trip policy.
 */
export function AddTripDialog({ isOpen, onOpenChange }: AddTripDialogProps) {
  const { toast } = useToast();
  const firestore = useFirestore();
  const { user } = useUser();
  const { profile } = useUserProfile();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const locale = useLocale();
  
  const [originCountry, setOriginCountry] = useState('');
  const [destinationCountry, setDestinationCountry] = useState('');

  // [SC-496] Sovereign Sensor: Verify truth directly from database
  const activeTripsQuery = useMemo(() => {
    if (!user?.uid || !firestore) return null;
    return query(
      collection(firestore, 'trips'), 
      where('carrierId', '==', user.uid), 
      where('status', 'in', ['Planned', 'In-Transit']),
      limit(1)
    );
  }, [user?.uid, firestore]);

  const { data: activeTrips } = useCollection(activeTripsQuery);
  const hasActiveTrip = !!(activeTrips && activeTrips.length > 0);

  const form = useForm<AddTripFormValues>({
    resolver: zodResolver(addTripSchema),
    defaultValues: {
      origin: '',
      destination: '',
      departureTime: '',
      meetingPoint: '',
      meetingPointLink: '',
      availableSeats: 4,
      estimatedDurationHours: undefined,
      conditions: '',
    }
  });

  useEffect(() => {
    if (isOpen && profile) {
      const defaultValues: Partial<AddTripFormValues> = {};
      if (profile.jurisdiction?.origin) setOriginCountry(profile.jurisdiction.origin);
      if (profile.jurisdiction?.destination) setDestinationCountry(profile.jurisdiction.destination);
      defaultValues.availableSeats = profile.vehicleCapacity || 4;
      
      let autoConditions = "";
      if (profile.bagsPerSeat !== undefined) autoConditions += `- عدد الحقائب: ${profile.bagsPerSeat}\n`;
      if (profile.numberOfStops === 0) autoConditions += "- الرحلة مباشرة.\n";
      else if (profile.numberOfStops) autoConditions += `- التوقفات: ${profile.numberOfStops}\n`;
      if (profile.paymentInformation) autoConditions += `${profile.paymentInformation}\n`;
      
      defaultValues.conditions = autoConditions;

      form.reset({
        origin: '',
        destination: '',
        estimatedDurationHours: undefined,
        departureTime: '',
        meetingPoint: '',
        meetingPointLink: '',
        ...defaultValues,
      });
    }
  }, [isOpen, profile, form]);

  const onSubmit = async (data: AddTripFormValues) => {
    if (!firestore || !user || !profile) return;

    if (hasActiveTrip) {
      toast({ variant: 'destructive', title: 'فشل التأسيس', description: 'لديك رحلة نشطة بالفعل في النظام.' });
      onOpenChange(false);
      return;
    }

    const price = profile.price;
    if (!price || price <= 0) {
      toast({ variant: "destructive", title: "السعر غير محدد", description: "حدد سعر المقعد في الشروط الدائمة أولاً." });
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
        vehiclePlateNumber: profile?.plateNumber || '',
        vehicleCapacity: profile?.vehicleCapacity || 0,
        vehicleCategory: profile.vehicleCapacity && profile.vehicleCapacity > 7 ? 'bus' : 'small',
        status: 'Planned' as const,
        price,
        currency: profile.currency || 'د.أ',
        depositPercentage: profile.depositPercentage ?? 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        // [SC-514] System Buffer: Adding 4 hours to the lock expiry logic
        systemLockBufferHours: 4,
      };
      delete (tripData as any).departureTime;

      const newTripRef = await addDoc(collection(firestore, 'trips'), tripData);
      await updateDoc(doc(firestore, 'users', user.uid), {
        currentActiveTripId: newTripRef.id,
        updatedAt: serverTimestamp(),
      });

      toast({ title: 'تمت إضافة الرحلة بنجاح! ✅' });
      onOpenChange(false);
      form.reset();
    } catch (error) {
      toast({ variant: 'destructive', title: 'فشل الإضافة' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>تأسيس رحلة جديدة</DialogTitle>
          <DialogDescription>أدخل تفاصيل رحلتك لجعلها متاحة للحجز.</DialogDescription>
        </DialogHeader>
        {hasActiveTrip ? (
          <div className="p-8 text-center space-y-4">
            <AlertCircle className="h-12 w-12 text-destructive mx-auto" />
            <p className="font-bold text-lg">عذراً، لا يمكنك إضافة رحلة جديدة حالياً.</p>
            <p className="text-muted-foreground text-sm">يجب إنهاء أو إلغاء رحلتك القائمة أولاً لتتمكن من فتح مسار جديد.</p>
            <Button onClick={() => onOpenChange(false)} className="w-full">فهمت ذلك</Button>
          </div>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className='p-2 bg-blue-950/50 border border-blue-800 rounded-lg text-blue-300 text-xs flex items-center gap-2'>
                <Info className='h-4 w-4'/>
                <span>يتم جلب السعر والعربون آلياً من إعداداتك الدائمة.</span>
              </div>
              
              <Card className="bg-muted/30 border-accent/20">
                <CardContent className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className='space-y-2'>
                    <Label className='flex items-center gap-2 font-bold text-accent'><PlaneTakeoff className='h-4 w-4' /> من</Label>
                    <Select onValueChange={setOriginCountry} value={originCountry}>
                      <SelectTrigger className="bg-background"><SelectValue placeholder="دولة الانطلاق" /></SelectTrigger>
                      <SelectContent>
                        {Object.entries(CITIES).map(([key, {name}]) => (<SelectItem key={key} value={key}>{name}</SelectItem>))}
                      </SelectContent>
                    </Select>
                    <FormField control={form.control} name="origin" render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Select onValueChange={field.onChange} value={field.value} disabled={!originCountry}>
                            <SelectTrigger className="bg-background"><SelectValue placeholder="مدينة الانطلاق" /></SelectTrigger>
                            <SelectContent>
                              {originCountry && CITIES[originCountry as keyof typeof CITIES]?.cities.map(cityKey => (
                                <SelectItem key={cityKey} value={cityKey}>{getCityName(cityKey, locale)}</SelectItem>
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
                    <Select onValueChange={setDestinationCountry} value={destinationCountry}>
                      <SelectTrigger className="bg-background"><SelectValue placeholder="دولة الوصول" /></SelectTrigger>
                      <SelectContent>
                        {Object.entries(CITIES).filter(([key]) => key !== originCountry).map(([key, {name}]) => (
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
                                <SelectItem key={cityKey} value={cityKey}>{getCityName(cityKey, locale)}</SelectItem>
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
                <AccordionItem value="details" className="border rounded-lg bg-muted/30">
                  <AccordionTrigger className="p-4 font-semibold text-sm hover:no-underline">
                    <div className='flex items-center gap-2'><Settings className='h-4 w-4'/>التفاصيل التشغيلية</div>
                  </AccordionTrigger>
                  <AccordionContent className="p-4 pt-0 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <FormField control={form.control} name="departureDate" render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>تاريخ المغادرة</Label>
                          <FormControl>
                            <div className="relative">
                              <Input type="date" className="bg-card block w-full pl-10" {...field} value={field.value ? format(field.value, "yyyy-MM-dd") : ''} onChange={(e) => field.onChange(e.target.value ? new Date(e.target.value) : undefined)} min={new Date().toISOString().split('T')[0]} />
                              <CalendarIcon className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground pointer-events-none" />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}/>
                      <FormField control={form.control} name="departureTime" render={({ field }) => (
                        <FormItem className="flex flex-col"><FormLabel>وقت المغادرة</FormLabel><FormControl><Input type="time" className="bg-card" {...field} /></FormControl><FormMessage /></FormItem>
                      )}/>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <FormField control={form.control} name="meetingPoint" render={({ field }) => (
                        <FormItem><FormLabel className='flex items-center gap-1'><MapPin className="h-4 w-4"/>نقطة التجمع</FormLabel><FormControl><Input className="bg-card" placeholder="مثال: العبدلي" {...field} /></FormControl><FormMessage /></FormItem>
                      )}/>
                      <FormField control={form.control} name="availableSeats" render={({ field }) => (
                        <FormItem><FormLabel>المقاعد المتاحة</FormLabel><FormControl><Input className="bg-card" type="number" {...field} /></FormControl><FormMessage /></FormItem>
                      )}/>
                    </div>
                    {/* [SC-514] MANDATORY DURATION FIELD */}
                    <div className="grid grid-cols-1 gap-4">
                      <FormField control={form.control} name="estimatedDurationHours" render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <Clock className="h-4 w-4 text-primary" />
                            مدة الرحلة التقريبية (ساعات)
                          </FormLabel>
                          <FormControl>
                            <Input 
                              className="bg-card" 
                              type="number" 
                              placeholder="مثال: 8" 
                              {...field} 
                            />
                          </FormControl>
                          <p className="text-[10px] text-muted-foreground">
                            * هذا الوقت ضروري لتحرير مسارك وتوثيق الالتزام الزمني. النظام يضيف 4 ساعات إضافية كصمام أمان.
                          </p>
                          <FormMessage />
                        </FormItem>
                      )}/>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>

              <DialogFooter className="gap-2 sm:gap-0 pt-4">
                <Button type="button" variant="secondary" onClick={() => onOpenChange(false)} disabled={isSubmitting}>إلغاء</Button>
                <Button type="submit" disabled={isSubmitting || hasActiveTrip}>
                  {isSubmitting ? <><Loader2 className="ml-2 h-4 w-4 animate-spin" /> جاري الحفظ...</> : <><Send className="ml-2 h-4 w-4" /> نشر الرحلة</>}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
}
