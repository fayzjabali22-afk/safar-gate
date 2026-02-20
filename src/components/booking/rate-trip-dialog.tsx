'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useFirestore, useUser } from '@/firebase';
import { doc, setDoc, collection, serverTimestamp, getDoc } from 'firebase/firestore';
import { Star, CheckCircle2, Loader2, Car, Coins } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

interface RateTripDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  bookingId: string;
  tripId: string;
  carrierId: string;
  carrierName: string;
}

/**
 * @file src/components/booking/rate-trip-dialog.tsx
 * @description SOVEREIGN RATING INTERFACE [STERILIZED SC-405]
 * Features: Intelligent Reactive Pulse, Haptic Feedback, and Atomic Idempotency Lock.
 */
export function RateTripDialog({ 
  isOpen, 
  onOpenChange, 
  bookingId, 
  tripId, 
  carrierId, 
  carrierName 
}: RateTripDialogProps) {
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  
  const [stars, setStars] = useState(5);
  const [priceAdherence, setPriceAdherence] = useState(true);
  const [vehicleMatch, setVehicleMatch] = useState(true);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!firestore || !user || isSubmitting) return;

    setIsSubmitting(true);
    try {
      // --- [SC-405] Intelligent Pulse Trigger Preparation ---
      const carrierRef = doc(firestore, 'users', carrierId);
      const carrierSnap = await getDoc(carrierRef);
      const currentCount = carrierSnap.data()?.ratingStats?.count || 0;

      const ratingRef = doc(collection(firestore, 'ratings'));
      
      await setDoc(ratingRef, {
        userId: user.uid,
        tripId,
        bookingId,
        carrierId,
        ratingValue: stars,
        details: {
          priceAdherence,
          vehicleMatch,
          serviceStars: stars,
          comment: comment.trim(),
        },
        createdAt: serverTimestamp(),
      });

      // --- [SC-405] Sovereign Intelligent Pulse Activation ---
      // تخزين عدد التقييمات الحالي كمرجع للنبضة الذكية لمنع الارتداد البصري
      sessionStorage.setItem(`is_calculating_tier_${carrierId}`, String(currentCount));
      
      // إطلاق حدث محلي لتحديث الواجهات المفتوحة فوراً
      window.dispatchEvent(new Event('tier_calculation_started'));

      // تنظيف تلقائي (Auto-Cleanup) كصمام أمان بعد 10 ثوانٍ
      setTimeout(() => {
        sessionStorage.removeItem(`is_calculating_tier_${carrierId}`);
        window.dispatchEvent(new Event('tier_calculation_ended'));
      }, 10000);
      
      // استجابة لمسية (Protocol 13)
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([30, 50, 30]);
      }
      // -------------------------------------------------------

      toast({ 
        title: "تم توثيق تقييمك بنجاح ✅", 
        description: `شكراً لك! تقييمك يساهم في بناء مجتمع سفريات آمن.` 
      });
      
      onOpenChange(false);
    } catch (error) {
      toast({ variant: 'destructive', title: "فشل إرسال التقييم" });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !isSubmitting && onOpenChange(open)}>
      <DialogContent className="sm:max-w-md rounded-3xl border-primary/20">
        <DialogHeader className="text-right">
          <DialogTitle className="flex items-center gap-2 text-xl font-black">
            <Star className="h-6 w-6 text-yellow-500 fill-yellow-500" />
            كيف كانت رحلتك مع {carrierName}؟
          </DialogTitle>
          <DialogDescription className="text-xs">
            رأيك هو "صمام الأمان" للمسافرين الآخرين. كن دقيقاً ومنصفاً.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="flex justify-center gap-2">
            {[1, 2, 3, 4, 5].map((s) => (
              <button
                key={s}
                onClick={() => setStars(s)}
                disabled={isSubmitting}
                className="transition-transform active:scale-90"
              >
                <Star 
                  className={`h-10 w-10 ${s <= stars ? 'fill-yellow-500 text-yellow-500' : 'text-muted opacity-30'}`} 
                />
              </button>
            ))}
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 rounded-xl bg-muted/30 border border-primary/5">
              <div className="flex items-center gap-2">
                <Coins className="h-4 w-4 text-primary" />
                <Label className="text-sm font-bold">هل التزم الناقل بالسعر المتفق عليه؟</Label>
              </div>
              <Checkbox checked={priceAdherence} onCheckedChange={(c) => setPriceAdherence(c as boolean)} />
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-muted/30 border border-primary/5">
              <div className="flex items-center gap-2">
                <Car className="h-4 w-4 text-primary" />
                <Label className="text-sm font-bold">هل كانت المركبة مطابقة للوصف؟</Label>
              </div>
              <Checkbox checked={vehicleMatch} onCheckedChange={(c) => setVehicleMatch(c as boolean)} />
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-xs text-muted-foreground mr-1">ملاحظات إباتية (اختياري)</Label>
            <Textarea 
              placeholder="شاركنا تفاصيل مريحة أو ملاحظات للتحسين..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              disabled={isSubmitting}
              className="resize-none h-24 rounded-xl"
              maxLength={200}
            />
          </div>
        </div>

        <DialogFooter className="pt-2">
          <Button 
            onClick={handleSubmit} 
            disabled={isSubmitting} 
            className="w-full h-12 text-lg font-black shadow-lg"
          >
            {isSubmitting ? (
              <><Loader2 className="ml-2 h-5 w-5 animate-spin" /> جاري التوثيق...</>
            ) : (
              <><CheckCircle2 className="ml-2 h-5 w-5" /> إرسال التقييم النهائي</>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
