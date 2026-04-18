"use client";

import { useState, useCallback } from "react";
import { useFirestore } from "@/firebase";
import { useToast } from "@/hooks/use-toast";
import { useUserProfile } from "@/hooks/use-user-profile";
import { doc, serverTimestamp, runTransaction, increment } from "firebase/firestore";
import type { Booking } from "@/lib/data";
import { SovereignBlackBox } from "@/lib/sovereign-monitor";

/**
 * @hook useTripActions
 * @description THE REINFORCED OPERATIONAL ENGINE (V6.8 - DIAMOND FORTIFIED)
 * @protection [P13/P18]: Logic segregation. Prevents double-decrement on seats.
 * @protection [P20]: Integrated with Sovereign Error Dictionary.
 * @fix [ALREADY_CONFIRMED]: Hard-locked status check inside transaction for absolute integrity.
 */
export function useTripActions() {
  const firestore = useFirestore();
  const { toast } = useToast();
  const { profile, isLoading: profileLoading } = useUserProfile();
  const [isProcessing, setIsProcessing] = useState<string | null>(null);

  /**
   * verifyBookingReceipt: المفاعل الذري لختم استلام العربون وتأكيد الحجز
   */
  const verifyBookingReceipt = useCallback(async (booking: Booking) => {
    // [P13] Idempotency Shield: منع العمليات المتكررة
    if (isProcessing === `verify-${booking.id}`) return;
    
    if (!firestore || !profile) {
      if (!profileLoading) {
        toast({ variant: "destructive", title: "فشل التحقق من الهوية" });
      }
      return;
    }

    setIsProcessing(`verify-${booking.id}`);
    
    try {
      await runTransaction(firestore, async (transaction) => {
        const bookingRef = doc(firestore, "bookings", booking.id);
        const tripRef = doc(firestore, "trips", booking.tripId);

        const bookingSnap = await transaction.get(bookingRef);
        if (!bookingSnap.exists()) throw new Error("BOOKING_NOT_FOUND");
        
        // [SOVEREIGN LOCK]: التحقق الجنائي لمنع التلاعب بالمقاعد واستنزاف الموارد
        const currentStatus = bookingSnap.data().status;
        if (currentStatus === "Confirmed") {
           throw new Error("ALREADY_CONFIRMED");
        }

        // 1. ختم الحجز بالحالة المعتمدة
        transaction.update(bookingRef, {
          status: "Confirmed",
          verifiedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        // 2. تحديث عداد المقاعد في النخاع التشغيلي
        transaction.update(tripRef, {
          availableSeats: increment(-booking.seats),
          updatedAt: serverTimestamp(),
        });
      });

      toast({ title: "تم تأكيد الحجز بنجاح! ✅" });
    } catch (error: any) {
      // [PROTOCOL 20]: توثيق الانهيار في الصندوق الأسود
      SovereignBlackBox.reportLethalCrash(error, "VERIFY_RECEIPT_RUPTURE", { bookingId: booking.id });
      
      let errorMessage = "فشل في تنفيذ العملية";
      if (error.message === "ALREADY_CONFIRMED") {
        errorMessage = "تم تأكيد هذا الحجز مسبقاً";
      }

      toast({ 
        variant: "destructive", 
        title: "خطأ في الختم", 
        description: errorMessage 
      });
    } finally {
      setIsProcessing(null);
    }
  }, [firestore, profile, profileLoading, isProcessing, toast]);

  return { isProcessing, verifyBookingReceipt };
}
