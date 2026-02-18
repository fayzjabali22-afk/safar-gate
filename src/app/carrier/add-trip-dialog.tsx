'use client';

import { useState, useEffect } from 'react';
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
  PlaneTakeoff, 
  PlaneLanding, 
  ShieldCheck,
  Lock,
  Info
} from 'lucide-react';
import { format } from "date-fns";
import { Label } from '@/components/ui/label';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { CITIES, getCityName } from '@/lib/constants';
import { combineDateAndTime } from '@/lib/formatters';
import { ToastAction } from '@/components/ui/toast';

const addTripSchema = z.object({
  origin: z.string().min(1, 'مدينة الانطلاق مطلوبة'),
  destination: z.string().min(1, 'مدينة الوصول مطلوبة'),
  departureDate: z.date({ required_error: 'تاريخ المغادرة مطلوب' }),
  departureTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, { message: "وقت غير صالح" }),
  meetingPoint: z.string().min(3, 'نقطة التجمع مطلوبة'),
  price: z.coerce.number().positive('السعر مطلوب'),
  currency: z.string().min(1, "العملة مطلوبة"),
  availableSeats: z.coerce.number().int().min(1, 'مقعد واحد على الأقل'),
  depositPercentage: z.coerce.number().min(0),
  estimatedDurationHours: z.coerce.number().positive('المدة مطلوبة'),
  conditions: z.string().max(200).optional(),
});

type AddTripFormValues = z.infer<typeof addTripSchema>;

/**
 * @file src/app/carrier/add-trip-dialog.tsx
 * @description TRIP CREATION UNIT [STERILIZED CMD-337]
 * Final Sterilization: Fixed JSX tag consistency and enforced capacity guards.
 */
export function AddTripDialog({ isOpen, onOpenChange }: { isOpen: boolean; onOpenChange: (open: boolean) => void }) {
  const { toast } = useToast();
  const firestore = useFirestore();
  const { user } = useUser();
  const { profile } = useUserProfile(user?.uid);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter(); 
  
  const [originCountry, setOriginCountry] = useState('');
  const [destinationCountry, setDestinationCountry] = useState('');

  const maxCapacity = profile?.vehicleCapacity ? parseInt(profile.vehicleCapacity.toString()) : 4;

  const form = useForm<AddTripFormValues>({
    resolver: zodResolver(addTripSchema),
    defaultValues: { 
      origin: '', 
      destination: '', 
      departureTime: '', 
      meetingPoint: '', 
      price: undefined, 
      currency: 'JOD', 
      availableSeats: maxCapacity, 
      depositPercentage: 10, 
      estimatedDurationHours: undefined, 
      conditions: '' 
    }
  });

  useEffect(() => {
    if (isOpen && profile) {
      setOriginCountry(profile.jurisdiction?.origin || '');
      setDestinationCountry(profile.jurisdiction?.destination || '');
      
      form.reset({
        ...form.getValues(),
        availableSeats: profile.vehicleCapacity || 4,
        currency: profile.operatingCountry === 'Saudi Arabia' ? 'SAR' : 'JOD',
        estimatedDurationHours: profile.usualDurationHours || undefined,
        conditions: (profile.bagsPerSeat ? `- حقائب: ${profile.bagsPerSeat}\n` : '') + (profile.paymentInformation || '')
      });
    }
  }, [isOpen, profile, form]);

  const onSubmit = async (data: AddTripFormValues) => {
    if (!firestore || !user || !profile) return;

    if (data.availableSeats > maxCapacity) {
        toast({ 
            variant: "destructive", 
            title: "تجاوز السعة المسموحة", 
            description: `لا يمكن تأسيس رحلة بـ ${data.availableSeats} مقعد بينما سعة مركبتك المسجلة هي ${maxCapacity}.` 
        });
        return;
    }

    setIsSubmitting(true);
    try {
      await addDocumentNonBlocking(collection(firestore, 'trips'), {
        ...data,
        origin: data.origin.toLowerCase().trim(),
        destination: data.destination.toLowerCase().trim(),
        departureDate: combineDateAndTime(data.departureDate, data.departureTime).toISOString(),
        userId: user.uid,
        carrierId: user.uid,
        carrierName: profile.firstName,
        vehicleType: profile.vehicleType || 'غير محدد',
        vehicleCapacity: profile.vehicleCapacity || 0,
        vehicleCategory: (profile.vehicleCapacity || 0) > 7 ? 'bus' : 'small',
        status: 'Planned',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      toast({ title: '✅ تم النشر بنجاح!', action: <ToastAction altText="السوق" onClick={() => router.push('/carrier/opportunities')}>🔍 العودة</ToastAction> });
      onOpenChange(false);
      form.reset();
    } catch { toast({ variant: 'destructive', title: 'فشل النشر' }); } finally { setIsSubmitting(false); }
  };

  const hasJurisdiction = !!profile?.jurisdiction?.origin;

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-primary" />
            تأسيس رحلة سيادية
          </DialogTitle>
          <DialogDescription>
            يتم قفل المسار والحمولة بناءً على أمانتك الموثقة في ملف الناقل.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <Card className="bg-muted/30 border-primary/10">
              <CardContent className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className='space-y-2'>
                      <Label className='flex items-center gap-2 font-bold text-accent'>
                        <PlaneTakeoff className='h-4 w-4' /> 
                        نقطة الانطلاق (المنشأ)
                        {hasJurisdiction && <Lock className="h-3 w-3 opacity-50" />}
                      </Label>
                      <Select onValueChange={setOriginCountry} value={originCountry} disabled={hasJurisdiction}>
                          <SelectTrigger className="bg-background"><SelectValue placeholder="بلد الانطلاق" /></SelectTrigger>
                          <SelectContent>{Object.entries(CITIES).map(([k, {name}]) => <SelectItem key={k} value={k}>{name}</SelectItem>)}</SelectContent>
                      </Select>
                      <FormField control={form.control} name="origin" render={({ field }) => (
                          <FormItem><FormControl>
                              <Select onValueChange={field.onChange} value={field.value} disabled={!originCountry}>
                                  <SelectTrigger className="bg-background"><SelectValue placeholder="مدينة الانطلاق" /></SelectTrigger>
                                  <SelectContent>{originCountry && CITIES[originCountry]?.cities.map(c => <SelectItem key={c} value={c}>{getCityName(c)}</SelectItem>)}</SelectContent>
                              </Select>
                          </FormControl><FormMessage /></FormItem>
                      )}/>
                  </div>

                  <div className='space-y-2'>
                      <Label className='flex items-center gap-2 font-bold text-accent'>
                        <PlaneLanding className='h-4 w-4' /> 
                        نقطة الوصول (الهدف)
                        {hasJurisdiction && <Lock className="h-3 w-3 opacity-50" />}
                      </Label>
                      <Select onValueChange={setDestinationCountry} value={destinationCountry} disabled={hasJurisdiction}>
                          <SelectTrigger className="bg-background"><SelectValue placeholder="بلد الوصول" /></SelectTrigger>
                          <SelectContent>{Object.entries(CITIES).map(([k, {name}]) => <SelectItem key={k} value={k}>{name}</SelectItem>)}</SelectContent>
                      </Select>
                      <FormField control={form.control} name="destination" render={({ field }) => (
                          <FormItem><FormControl>
                              <Select onValueChange={field.onChange} value={field.value} disabled={!destinationCountry}>
                                  <SelectTrigger className="bg-background"><SelectValue placeholder="مدينة الوصول" /></SelectTrigger>
                                  <SelectContent>{destinationCountry && CITIES[destinationCountry]?.cities.map(c => <SelectItem key={c} value={c}>{getCityName(c)}</SelectItem>)}</SelectContent>
                              </Select>
                          </FormControl><FormMessage /></FormItem>
                      )}/>
                  </div>
              </CardContent>
            </Card>

            <Accordion type="single" collapsible className="w-full" defaultValue='details'>
              <AccordionItem value="details" className="border rounded-xl bg-muted/30">
                <AccordionTrigger className="p-4 font-semibold text-sm">التفاصيل التشغيلية</AccordionTrigger>
                <AccordionContent className="p-4 pt-0 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField control={form.control} name="departureDate" render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>تاريخ المغادرة</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} value={field.value ? format(field.value, "yyyy-MM-dd") : ''} onChange={e => field.onChange(e.target.value ? new Date(e.target.value) : undefined)} min={new Date().toISOString().split('T')[0]} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                    )}/>
                    <FormField control={form.control} name="departureTime" render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>وقت المغادرة</FormLabel>
                          <FormControl>
                            <Input type="time" {...field} value={field.value ?? ''} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                    )}/>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField control={form.control} name="meetingPoint" render={({ field }) => (
                      <FormItem>
                        <FormLabel>نقطة التجمع</FormLabel>
                        <FormControl>
                          <Input placeholder="مثال: مجمع العبدلي" {...field} value={field.value ?? ''} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    
                    <FormField control={form.control} name="availableSeats" render={({ field }) => (
                        <FormItem>
                            <FormLabel className="flex items-center justify-between">
                                <span>المقاعد المتاحة</span>
                                <span className="text-[10px] text-primary font-bold bg-primary/10 px-1.5 rounded">السعة القصوى: {maxCapacity}</span>
                            </FormLabel>
                            <FormControl>
                                <div className="relative">
                                    <Input 
                                        type="number" 
                                        {...field} 
                                        className="pr-10 font-mono font-bold"
                                        onChange={(e) => {
                                            const val = parseInt(e.target.value);
                                            if (val > maxCapacity) {
                                                field.onChange(maxCapacity);
                                                toast({ title: "تنبيه السعة", description: `سعة مركبتك المسجلة هي ${maxCapacity} مقعداً فقط.` });
                                            } else {
                                                field.onChange(e.target.value);
                                            }
                                        }}
                                    />
                                    <Info className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground opacity-50" />
                                </div>
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )} />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField control={form.control} name="price" render={({ field }) => (
                      <FormItem>
                        <FormLabel>السعر للمقعد الواحد ({form.watch('currency')})</FormLabel>
                        <FormControl>
                          <Input type="number" {...field} value={field.value ?? ''} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="estimatedDurationHours" render={({ field }) => (
                      <FormItem>
                        <FormLabel>مدة الرحلة المتوقعة (ساعات)</FormLabel>
                        <FormControl>
                          <Input type="number" {...field} value={field.value ?? ''} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>

            <DialogFooter className="gap-2 pt-4">
              <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>إلغاء</Button>
              <Button type="submit" disabled={isSubmitting} className="min-w-[150px]">
                {isSubmitting ? <Loader2 className="animate-spin ml-2 h-4 w-4" /> : <Send className="ml-2 h-4 w-4" />}
                نشر الرحلة الموثقة
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
