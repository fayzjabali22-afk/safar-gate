"use client";

/**
 * @hook useTripActions
 * @description THE REINFORCED OPERATIONAL ENGINE (V7.0 - DIAMOND FORTIFIED)
 * [SCR-089]: Enforced ALREADY_CONFIRMED shield and Transaction Idempotency.
 * Protocol 16: Sterilized. Protocol 30: Token/Backend Authority.
 * Protocol 20: Immune System Integrated via Error Dictionary.
 */

import { useState, useCallback } from "react";
import { useFirestore } from "@/firebase";
import { useToast } from "@/hooks/use-toast";
import { useUserProfile } from "@/hooks/use-user-profile";
import { doc, serverTimestamp, runTransaction, increment } from "firebase/firestore";
import type { Booking } from "@/lib/data";
import { SovereignBlackBox } from "@/lib/sovereign-monitor";
import { getErrorMessage } from "@/lib/error-dictionary";

export function useTripActions() {
  const firestore = useFirestore();
  const { toast } = useToast();
  const { profile, isLoading: profileLoading } = useUserProfile();
  const [isProcessing, setIsProcessing] = useState<string | null>(null);

  /**
   * verifyBookingReceipt: المفاعل الذري لختم استلام العربون
   * يمنع التكرار (Idempotency Shield) ويضمن استقرار المقاعد.
   */
  const verifyBookingReceipt = useCallback(async (booking: Booking) => {
    if (!firestore || !profile) {
        if (!profileLoading) {
            toast({ variant: "destructive", title: "توقف سيادي", description: "يجب تسجيل الدخول كقائد معتمد." });
        }
        return;
    }
    
    const lockKey = `verify-${booking.id}`;
    if (isProcessing === lockKey) return;

    setIsProcessing(lockKey);
    try {
      await runTransaction(firestore, async (transaction) => {
        const bookingRef = doc(firestore, "bookings", booking.id);
        const tripRef = doc(firestore, "trips", booking.tripId);

        const bookingSnap = await transaction.get(bookingRef);
        if (!bookingSnap.exists()) throw new Error("BOOKING_NOT_FOUND");
        
        const bData = bookingSnap.data();
        
        // [SOVEREIGN LOCK]: التحقق الجنائي لمنع التلاعب بالمقاعد (Protocol 88)
        if (bData.status === "Confirmed" || bData.verifiedAt) {
            throw new Error("ALREADY_CONFIRMED");
        }

        // 1. Update Booking Status to Confirmed
        transaction.update(bookingRef, {
          status: "Confirmed",
          verifiedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        // 2. Decrement Available Seats Atomically
        transaction.update(tripRef, {
          availableSeats: increment(-booking.seats),
          updatedAt: serverTimestamp(),
        });
      });

      toast({ title: "تم تأكيد استلام العربون سيادياً! ✅" });
    } catch (error: any) {
      // [PROTOCOL 20]: Digital Immune System Injection
      if (error.message !== "ALREADY_CONFIRMED") {
        SovereignBlackBox.reportLethalCrash(error, "VERIFY_RECEIPT_RUPTURE", { bookingId: booking.id });
      }

      const msg = error.message === "ALREADY_CONFIRMED" 
        ? "تم تأكيد هذا الحجز وتشميعه مسبقاً." 
        : getErrorMessage(error, "تعذر توثيق العملية الميدانية.");

      toast({ 
        variant: "destructive", 
        title: "تنبيه سيادي", 
        description: msg 
      });
    } finally {
      setIsProcessing(null);
    }
  }, [firestore, profile, profileLoading, isProcessing, toast]);

  return { isProcessing, verifyBookingReceipt };
}
