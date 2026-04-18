"use client";

/**
 * @hook useTripActions
 * @description THE REINFORCED OPERATIONAL ENGINE (V6.8 - DIAMOND FORTIFIED)
 * [SCR-088]: Absolute Idempotency (P13). Single point of verification.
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
  const { profile } = useUserProfile();
  const [isProcessing, setIsProcessing] = useState<string | null>(null);

  /**
   * verifyBookingReceipt: المفاعل الذري لختم استلام العربون
   * يمنع التكرار ويضمن استقرار المقاعد.
   */
  const verifyBookingReceipt = useCallback(async (booking: Booking) => {
    if (!firestore || !profile) return;
    
    const lockKey = `verify-${booking.id}`;
    if (isProcessing === lockKey) return;

    setIsProcessing(lockKey);
    try {
      await runTransaction(firestore, async (transaction) => {
        const bookingRef = doc(firestore, "bookings", booking.id);
        const tripRef = doc(firestore, "trips", booking.tripId);

        const bookingSnap = await transaction.get(bookingRef);
        if (!bookingSnap.exists()) throw new Error("BOOKING_NOT_FOUND");
        
        // منع الختم المزدوج
        if (bookingSnap.data().status === "Confirmed") {
            throw new Error("ALREADY_VERIFIED");
        }

        transaction.update(bookingRef, {
          status: "Confirmed",
          verifiedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        transaction.update(tripRef, {
          availableSeats: increment(-booking.seats),
          updatedAt: serverTimestamp(),
        });
      });

      toast({ title: "تم تأكيد استلام العربون سيادياً! ✅" });
    } catch (error: any) {
      SovereignBlackBox.reportLethalCrash(error, "VERIFY_RECEIPT_RUPTURE", { bookingId: booking.id });
      toast({ 
        variant: "destructive", 
        title: "فشل الختم", 
        description: getErrorMessage(error, "تعذر توثيق العملية الميدانية.") 
      });
    } finally {
      setIsProcessing(null);
    }
  }, [firestore, profile, isProcessing, toast]);

  return { isProcessing, verifyBookingReceipt };
}
