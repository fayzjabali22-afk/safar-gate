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
import { doc, collection, serverTimestamp, writeBatch } from 'firebase/firestore';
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
 * @description RATING CONSOLE [STERILIZED SC-409]
 * Features:
 * - [SC-409] Sovereign Document Lock (Atomic Batch): Ensures locking and rating happen in a single sync pulse.
 * - [PROTOCOL 16] Sterilized: Removed all volatile memory references (sessionStorage).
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
      // --- [SC-409] Sovereign Document Lock (Atomic Batch) ---
      const batch = writeBatch(firestore);
      
      const bookingRef = doc(firestore, 'bookings', bookingId);
      const ratingRef = doc(collection(firestore, 'ratings'));

      // 1. زرع القفل الوثائقي في الحجز (لتفعيل الوميض الماسي سحابياً)
      batch.update(bookingRef, { reviewStatus: 'Processing' });
      
      // 2. إدراج التقييم في الوثيقة الجديدة
      batch.set(ratingRef, {
        userId: user.uid,
        tripId,
        bookingId,
        carrierId,
        ratingValue: stars,
        details: {
          priceAdherence,
          vehicleMatch,
          serviceStars: stars,
          drivingQuality: stars, 
          comment: comment.trim(),
        },
        createdAt: serverTimestamp(),
      });

      // 3. إطلاق النبضة الشبكية ككتلة واحدة غير قابلة للتجزئة
      await batch.commit();
      // -------------------------------------------------------

      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([30, 50, 30]);
      }

      toast({ title: "تم توثيق تقييمك بنجاح ✅" });
      onOpenChange(false);
    } catch (error) {
      console.error("[SC-409] Rating Batch Failed:", error);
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
          <DialogDescription className="text-xs opacity-70">
            رأيك يساهم في بناء مجتمع سفريات آمن وموثوق.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="flex justify-center gap-2">
            {[1, 2, 3, 4, 5].map((s) => (
              <button key={s} onClick={() => setStars(s)} disabled={isSubmitting} className="transition-transform active:scale-90">
                <Star className={`h-10 w-10 ${s <= stars ? 'fill-yellow-400 text-yellow-400' : 'text-muted opacity-30'}`} />
              </button>
            ))}
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 rounded-xl bg-muted/30 border border-primary/5">
              <div className="flex items-center gap-2">
                <Coins className="h-4 w-4 text-primary" />
                <Label className="text-sm font-bold">الالتزام بالسعر المتفق عليه</Label>
              </div>
              <Checkbox checked={priceAdherence} onCheckedChange={(c) => setPriceAdherence(c as boolean)} />
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-muted/30 border border-primary/5">
              <div className="flex items-center gap-2">
                <Car className="h-4 w-4 text-primary" />
                <Label className="text-sm font-bold">مطابقة المركبة للوصف</Label>
              </div>
              <Checkbox checked={vehicleMatch} onCheckedChange={(c) => setVehicleMatch(c as boolean)} />
            </div>
          </div>

          <Textarea 
            placeholder="ملاحظات إضافية (اختياري)..."
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            disabled={isSubmitting}
            className="resize-none h-24 rounded-xl"
            maxLength={200}
          />
        </div>

        <DialogFooter>
          <Button onClick={handleSubmit} disabled={isSubmitting} className="w-full h-12 text-lg font-black shadow-lg">
            {isSubmitting ? <><Loader2 className="ml-2 h-5 w-5 animate-spin" /> جاري التوثيق...</> : <><CheckCircle2 className="ml-2 h-5 w-5" /> إرسال التقييم النهائي</>}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
