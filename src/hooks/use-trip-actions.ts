"use client";

import { useState, useCallback } from "react";
import { useFirestore } from "@/firebase";
import { useToast } from "@/hooks/use-toast";
import { useUserProfile } from "@/hooks/use-user-profile";
import { doc, serverTimestamp, runTransaction, increment } from "firebase/firestore";
import type { Booking } from "@/lib/data";
import { SovereignBlackBox } from "@/lib/sovereign-monitor";
import { getErrorMessage } from "@/lib/error-dictionary";

/**
 * @hook useTripActions
 * @description THE REINFORCED OPERATIONAL ENGINE (V7.0 - DIAMOND FORTIFIED)
 * [SCR-2026-099]: Injected Idempotency Shield (ALREADY_VERIFIED).
 * Protocol 16: Sterilized. Protocol 30: Backend-First Authority.
 */
export function useTripActions() {
  const firestore = useFirestore();
  const { toast } = useToast();
  const { profile, isLoading: profileLoading } = useUserProfile();
  const [isProcessing, setIsProcessing] = useState<string | null>(null);

  /**
   * verifyBookingReceipt: المفاعل الذري لختم استلام العربون وتأكيد الحجز
   * [SCR-099]: يمنع خصم المقاعد مرتين عبر فحص الحالة داخل العملية الذرية.
   */
  const verifyBookingReceipt = useCallback(async (booking: Booking) => {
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
        
        // [SOVEREIGN LOCK]: منع تكرار الختم المالي واستنزاف المقاعد
        const currentStatus = bookingSnap.data().status;
        if (currentStatus === "Confirmed") {
           throw new Error("ALREADY_VERIFIED");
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

      toast({ title: "تم تأكيد الحجز وتشميعه بنجاح! ✅" });
    } catch (error: any) {
      SovereignBlackBox.reportLethalCrash(error, "VERIFY_RECEIPT_RUPTURE", { bookingId: booking.id });
      
      const errorMessage = getErrorMessage(error, "فشل في تنفيذ العملية الميدانية.");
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
