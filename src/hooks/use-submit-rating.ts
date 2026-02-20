'use client';

import { useState } from 'react';
import { useFirestore, useUser } from '@/firebase';
import { doc, collection, serverTimestamp, writeBatch } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';

interface SubmitRatingParams {
  bookingId: string;
  tripId: string;
  carrierId: string;
  stars: number;
  priceAdherence: boolean;
  vehicleMatch: boolean;
  comment: string;
}

/**
 * @file src/hooks/use-submit-rating.ts
 * @description SOVEREIGN RATING ENGINE [SC-410 / STERILIZED SC-412]
 * Handles atomic document locks and rating submission.
 * Protocol 16: Removed 'any' types, enforced strict schema compliance.
 */
export function useSubmitRating() {
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submitRating = async (params: SubmitRatingParams, onSuccess: () => void) => {
    if (!firestore || !user || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const batch = writeBatch(firestore);
      const bookingRef = doc(firestore, 'bookings', params.bookingId);
      const ratingRef = doc(collection(firestore, 'ratings'));

      // 1. القفل الوثائقي السحابي (Atomic Lock)
      batch.update(bookingRef, { reviewStatus: 'Processing' });
      
      // 2. توثيق السجل الجنائي للتقييم (SSOT)
      batch.set(ratingRef, {
        userId: user.uid,
        tripId: params.tripId,
        bookingId: params.bookingId,
        carrierId: params.carrierId,
        ratingValue: params.stars,
        details: {
          priceAdherence: params.priceAdherence,
          vehicleMatch: params.vehicleMatch,
          serviceStars: params.stars,
          drivingQuality: params.stars, 
          comment: params.comment,
        },
        createdAt: serverTimestamp(),
      });

      await batch.commit();

      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([30, 50, 30]);
      }

      toast({ title: "تم توثيق تقييمك بنجاح ✅" });
      onSuccess();
    } catch (error) {
      console.error("[SC-412] Sovereign Execution Failed:", error);
      toast({ variant: 'destructive', title: "فشل إرسال التقييم" });
    } finally {
      setIsSubmitting(false);
    }
  };

  return { submitRating, isSubmitting };
}
