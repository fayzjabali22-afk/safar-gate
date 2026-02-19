'use client';

/**
 * @file src/app/carrier/add-trip-dialog.tsx
 * @description CARRIER OPERATIONAL DIALOG [STERILIZED CMD-352]
 * Features:
 * - [CMD-352] Atomic Sync: Uses writeBatch to create trip and lock carrier profile.
 * - [PROTOCOL 16] Sterilized: Removed unused icons and cleaned naming logic.
 */

import { useState, useEffect } from 'react';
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
import { useToast } from '@/hooks/use-toast';
import { useFirestore, useUser } from '@/firebase';
import { useUserProfile } from '@/hooks/use-user-profile';
import { collection, serverTimestamp, writeBatch, doc } from 'firebase/firestore';
import { Loader2, Send } from 'lucide-react';
import { format } from "date-fns";
import { Label } from '@/components/ui/label';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { CITIES, getCityName } from '@/lib/constants';
import { combineDateAndTime } from '@/lib/formatters';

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

export function AddTripDialog({ isOpen, onOpenChange }: { isOpen: boolean; onOpenChange: (open: boolean) => void }) {
  const { toast } = useToast();
  const firestore = useFirestore();
  const { user } = useUser();
  const { profile, loading: loadingProfile } = useUserProfile(user?.uid);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [originCountry, setOriginCountry] = useState('');
  const [destinationCountry, setDestinationCountry] = useState('');

  const form = useForm<AddTripFormValues>({
    resolver: zodResolver(addTripSchema),
    defaultValues: { origin: '', destination: '', departureTime: '', meetingPoint: '', currency: 'JOD', depositPercentage: 10 }
  });

  useEffect(() => {
    if (isOpen && profile) {
      setOriginCountry(profile.jurisdiction?.origin || '');
      setDestinationCountry(profile.jurisdiction?.destination || '');
      form.reset({
        ...form.getValues(),
        availableSeats: profile.vehicleCapacity || 4,
        estimatedDurationHours: profile.usualDurationHours,
      });
    }
  }, [isOpen, profile, form]);

  const onSubmit = async (data: AddTripFormValues) => {
    if (!firestore || !user || !profile) return;
    setIsSubmitting(true);
    try {
      const batch = writeBatch(firestore);
      const tripsCollection = collection(firestore, 'trips');
      const newTripRef = doc(tripsCollection);

      batch.set(newTripRef, {
        ...data,
        id: newTripRef.id,
        origin: data.origin.toLowerCase(),
        destination: data.destination.toLowerCase(),
        departureDate: combineDateAndTime(data.departureDate, data.departureTime).toISOString(),
        userId: user.uid,
        carrierId: user.uid,
        carrierName: profile.firstName || profile.fullName || 'ناقل',
        vehicleType: profile.vehicleType || 'غير محدد',
        status: 'Planned',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const userRef = doc(firestore, 'users', user.uid);
      batch.update(userRef, {
        currentActiveTripId: newTripRef.id,
        updatedAt: serverTimestamp()
      });

      await batch.commit();

      toast({ title: 'تم نشر الرحلة وقفل الحساب بنجاح ✅' });
      onOpenChange(false);
      form.reset();
    } catch (error) {
      console.error('Batch Execution Failed:', error);
      toast({ variant: 'destructive', title: 'فشل النشر التشغيلي' });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loadingProfile && !profile) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>تأسيس رحلة جديدة</DialogTitle>
          <DialogDescription>أدخل تفاصيل رحلتك الدولية القادمة. سيتم قفل حسابك لهذه المهمة.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label>بلد الانطلاق</Label>
                <Select value={originCountry} onValueChange={setOriginCountry}>
                  <SelectTrigger><SelectValue placeholder="اختر البلد" /></SelectTrigger>
                  <SelectContent>{Object.entries(CITIES).map(([k, v]) => <SelectItem key={k} value={k}>{v.name}</SelectItem>)}</SelectContent>
                </Select>
                <FormField control={form.control} name="origin" render={({ field }) => (
                  <FormItem>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl><SelectTrigger><SelectValue placeholder="اختر المدينة" /></SelectTrigger></FormControl>
                      <SelectContent>{originCountry && CITIES[originCountry]?.cities.map(c => <SelectItem key={c} value={c}>{getCityName(c)}</SelectItem>)}</SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}/>
              </div>
              <div className="space-y-2">
                <Label>بلد الوصول</Label>
                <Select value={destinationCountry} onValueChange={setDestinationCountry}>
                  <SelectTrigger><SelectValue placeholder="اختر البلد" /></SelectTrigger>
                  <SelectContent>{Object.entries(CITIES).map(([k, v]) => <SelectItem key={k} value={k}>{v.name}</SelectItem>)}</SelectContent>
                </Select>
                <FormField control={form.control} name="destination" render={({ field }) => (
                  <FormItem>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl><SelectTrigger><SelectValue placeholder="اختر المدينة" /></SelectTrigger></FormControl>
                      <SelectContent>{destinationCountry && CITIES[destinationCountry]?.cities.map(c => <SelectItem key={c} value={c}>{getCityName(c)}</SelectItem>)}</SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}/>
              </div>
            </div>

            <Accordion type="single" collapsible className="w-full">
              <AccordionItem value="details" className="border rounded-lg px-4 bg-muted/20">
                <AccordionTrigger>التفاصيل التشغيلية</AccordionTrigger>
                <AccordionContent className="space-y-4 pt-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField control={form.control} name="departureDate" render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel>تاريخ المغادرة</FormLabel>
                        <FormControl><Input type="date" value={field.value ? format(field.value, "yyyy-MM-dd") : ''} onChange={e => field.onChange(new Date(e.target.value))} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}/>
                    <FormField control={form.control} name="departureTime" render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel>وقت المغادرة</FormLabel>
                        <FormControl><Input type="time" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}/>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <FormField control={form.control} name="price" render={({ field }) => (
                      <FormItem><FormLabel>السعر للمقعد</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="availableSeats" render={({ field }) => (
                      <FormItem><FormLabel>المقاعد المتاحة</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>

            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>إلغاء</Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? <Loader2 className="animate-spin ml-2" /> : <Send className="ml-2 h-4 w-4" />}
                نشر الرحلة والالتزام
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
