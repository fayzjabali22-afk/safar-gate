'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import type { Trip, UserProfile, Rating, CarrierTier } from '@/lib/data';
import { Loader2, Send, Star } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Separator } from '../ui/separator';
import { useFirestore, useUser } from '@/firebase';
import { collection, doc, serverTimestamp, runTransaction, increment, query, where, getDocs } from 'firebase/firestore';

interface RateTripDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  trip: Trip | null;
  onConfirm: () => void;
}

const ratingSchema = z.object({
  drivingProfessionalism: z.number().min(1, 'التقييم مطلوب').max(5),
  specificationCredibility: z.number().min(1, 'التقييم مطلوب').max(5),
  driverCourtesy: z.number().min(1, 'التقييم مطلوب').max(5),
  vehicleQuality: z.number().min(1, 'التقييم مطلوب').max(5),
  vehicleCleanliness: z.number().min(1, 'التقييم مطلوب').max(5),
  comment: z.string().optional(),
});

type RatingFormValues = z.infer<typeof ratingSchema>;

// أوزان المعايير (يجب أن يكون المجموع 1.0)
const RATING_WEIGHTS = {
    drivingProfessionalism: 0.30,
    specificationCredibility: 0.25,
    driverCourtesy: 0.20,
    vehicleQuality: 0.15,
    vehicleCleanliness: 0.10,
};

const ratingCriteria: { key: keyof Omit<RatingFormValues, 'comment'>; label: string; weight: number }[] = [
    { key: 'drivingProfessionalism', label: 'القيادة الآمنة والمهنية', weight: RATING_WEIGHTS.drivingProfessionalism },
    { key: 'specificationCredibility', label: 'مصداقية مواصفات المركبة', weight: RATING_WEIGHTS.specificationCredibility },
    { key: 'driverCourtesy', label: 'تهذيب ومساعدة السائق', weight: RATING_WEIGHTS.driverCourtesy },
    { key: 'vehicleQuality', label: 'جودة المركبة', weight: RATING_WEIGHTS.vehicleQuality },
    { key: 'vehicleCleanliness', label: 'نظافة المركبة', weight: RATING_WEIGHTS.vehicleCleanliness },
];

const StarRating = ({ value, onChange }: { value: number; onChange: (value: number) => void }) => {
  const [hoverValue, setHoverValue] = useState(0);
  return (
    <div className="flex gap-1" onMouseLeave={() => setHoverValue(0)}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={cn(
            'h-6 w-6 cursor-pointer transition-colors',
            (hoverValue || value) >= star ? 'text-yellow-400 fill-yellow-400' : 'text-muted-foreground/30'
          )}
          onClick={() => onChange(star)}
          onMouseEnter={() => setHoverValue(star)}
        />
      ))}
    </div>
  );
};

export function RateTripDialog({ isOpen, onOpenChange, trip, onConfirm }: RateTripDialogProps) {
  const { toast } = useToast();
  const firestore = useFirestore();
  const { user } = useUser();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<RatingFormValues>({
    resolver: zodResolver(ratingSchema),
    defaultValues: {
      drivingProfessionalism: 0,
      specificationCredibility: 0,
      driverCourtesy: 0,
      vehicleQuality: 0,
      vehicleCleanliness: 0,
      comment: '',
    },
  });
  
  useEffect(() => {
    if (!isOpen) {
        form.reset();
    }
  }, [isOpen, form]);

  // --- المنطق الحسابي لنظام الرتب الآسيوي ---
  const calculateTier = (avg: number): CarrierTier => {
    if (avg >= 4.8) return 'PLATINUM';
    if (avg >= 4.3) return 'GOLD';
    if (avg >= 3.6) return 'SILVER';
    return 'BRONZE';
  };

  const onSubmit = async (values: RatingFormValues) => {
    // التحقق المسبق من صحة البيانات والاتصال
    if (!firestore || !trip || !trip.carrierId || !user) {
        toast({ variant: 'destructive', title: 'خطأ في النظام', description: 'بيانات الرحلة أو المستخدم غير مكتملة.' });
        return;
    }

    setIsSubmitting(true);

    try {
      // 1. حساب المتوسط المرجح بدقة
      const weightedScore = 
        (values.drivingProfessionalism * RATING_WEIGHTS.drivingProfessionalism) +
        (values.specificationCredibility * RATING_WEIGHTS.specificationCredibility) +
        (values.driverCourtesy * RATING_WEIGHTS.driverCourtesy) +
        (values.vehicleQuality * RATING_WEIGHTS.vehicleQuality) +
        (values.vehicleCleanliness * RATING_WEIGHTS.vehicleCleanliness);

      // ضمان الحدود المنطقية للتقييم (1-5)
      const finalTripRating = Math.max(1, Math.min(5, weightedScore));

      // 2. فصل التعليق عن معايير التقييم لتنظيف البيانات (التصحيح الجنائي)
      const { comment, ...ratingDetails } = values;

      // 3. بدء العملية الذرية (Transaction)
      await runTransaction(firestore, async (transaction) => {
        const carrierRef = doc(firestore, "users", trip.carrierId!);
        const newRatingRef = doc(collection(firestore, "ratings"));

        // أ. قراءة ملف الناقل (تأمين القفل للقراءة)
        const carrierDoc = await transaction.get(carrierRef);
        if (!carrierDoc.exists()) throw "لم يتم العثور على ملف الناقل!";
        
        const carrierData = carrierDoc.data() as UserProfile;
        const currentAvg = carrierData.ratingStats?.average || 0;
        const currentCount = carrierData.ratingStats?.count || 0;

        // ب. الحساب التراكمي الجديد
        const newTotalCount = currentCount + 1;
        // معادلة المتوسط التراكمي: (المتوسط القديم * العدد القديم + التقييم الجديد) / العدد الجديد
        const newAverage = ((currentAvg * currentCount) + finalTripRating) / newTotalCount;
        const newTier = calculateTier(newAverage);
        
        // ج. تحضير بيانات وثيقة التقييم
        const ratingData: Omit<Rating, 'id'> = {
            tripId: trip.id,
            carrierId: trip.carrierId!,
            userId: user.uid,
            ratingValue: finalTripRating,
            details: ratingDetails, // تم التصحيح: إرسال الأرقام فقط هنا
            comment: comment || "",
            createdAt: serverTimestamp() as any,
        };

        // د. تنفيذ الكتابة (Writes)
        // 1. إنشاء التقييم
        transaction.set(newRatingRef, ratingData);

        // 2. تحديث ملف الناقل
        transaction.update(carrierRef, {
          "ratingStats.average": newAverage,
          "ratingStats.count": increment(1),
          "ratingStats.tier": newTier,
        });
        
        // 3. البحث عن الحجز المرتبط وتحديث حالته
        // ملاحظة: بما أننا لا نملك bookingId كـ prop، نقوم بالاستعلام عنه
        // يتم إجراء الاستعلام خارج القفل المباشر للقراءة، ولكن التحديث يتم ضمن الترانزاكشن
        const bookingQuery = query(
            collection(firestore, 'bookings'),
            where('tripId', '==', trip.id),
            where('userId', '==', user.uid),
            where('status', 'in', ['Completed', 'Confirmed']) // تأكيد إضافي
        );
        
        const bookingSnapshot = await getDocs(bookingQuery);
        if (!bookingSnapshot.empty) {
            // نأخذ أول حجز يطابق الشروط (عادة لا يوجد غيره لهذه الرحلة)
            const bookingDocRef = bookingSnapshot.docs[0].ref;
            transaction.update(bookingDocRef, { status: "Rated" });
        }
      });

      toast({ title: "تم إرسال التقييم بنجاح!", description: "شكراً لمساهمتك، تم تحديث رتبة الناقل." });
      onOpenChange(false);
      if (onConfirm) onConfirm();
      
    } catch (error) {
      console.error("Critical Rating Error:", error);
      toast({ variant: "destructive", title: "فشل الحفظ", description: "حدث خطأ تقني أثناء معالجة التقييم. حاول مرة أخرى." });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>التقييم المعياري للرحلة</DialogTitle>
          <DialogDescription>
            تقييمك المفصل يساعدنا على ضمان أعلى مستويات الجودة وتحديد رتبة الناقل.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 pt-2">
            
            <div className="space-y-4">
                {ratingCriteria.map((criterion) => (
                    <FormField
                        key={criterion.key}
                        control={form.control}
                        name={criterion.key}
                        render={({ field }) => (
                            <FormItem className="flex flex-col sm:flex-row sm:items-center sm:justify-between rounded-lg border p-3 bg-secondary/10">
                                <FormLabel className="text-sm font-semibold mb-2 sm:mb-0">
                                    {criterion.label} <span className="text-muted-foreground text-xs">({criterion.weight * 100}%)</span>
                                </FormLabel>
                                <FormControl>
                                    <StarRating value={field.value as number} onChange={field.onChange} />
                                </FormControl>
                            </FormItem>
                        )}
                    />
                ))}
            </div>

            <Separator />

            <FormField
              control={form.control}
              name="comment"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>ملاحظات إضافية (اختياري)</FormLabel>
                  <FormControl>
                    <Textarea placeholder="صف لنا تجربتك بشكل عام..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter className="gap-2 sm:gap-0 pt-4">
              <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
                العودة
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                    <><Loader2 className="ml-2 h-4 w-4 animate-spin" /> جاري المعالجة...</>
                ) : (
                    <><Send className="ml-2 h-4 w-4" /> إرسال التقييم</>
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

    