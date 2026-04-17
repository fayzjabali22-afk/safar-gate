"use client";

/**
 * @hook useTripActions
 * @description THE REINFORCED OPERATIONAL ENGINE (V6.6 - HANDSHAKE)
 * [SCR-061]: Injected verifyBookingReceipt for Carrier Handshake.
 */

import { useState } from "react";
import { useFirestore, useFunctions } from "@/firebase";
import { useToast } from "@/hooks/use-toast";
import { useUserProfile } from "@/hooks/use-user-profile";
import { doc, serverTimestamp, runTransaction, increment } from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import type { Booking } from "@/lib/data";
import { SovereignBlackBox } from "@/lib/sovereign-monitor";

export function useTripActions() {
  const firestore = useFirestore();
  const functions = useFunctions();
  const { toast } = useToast();
  const { profile } = useUserProfile();
  const [isProcessing, setIsProcessing] = useState<string | null>(null);

  const verifyBookingReceipt = async (booking: Booking) => {
    if (!firestore || !profile) return;
    setIsProcessing(`verify-${booking.id}`);
    try {
      await runTransaction(firestore, async (transaction) => {
        const bookingRef = doc(firestore, "bookings", booking.id);
        const tripRef = doc(firestore, "trips", booking.tripId);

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

      toast({ title: "تم تأكيد استلام العربون! ✅" });
    } catch (error: any) {
      SovereignBlackBox.reportLethalCrash(error, "VERIFY_RECEIPT_RUPTURE");
      toast({ variant: "destructive", title: "خطأ في الختم" });
    } finally {
      setIsProcessing(null);
    }
  };

  return { isProcessing, verifyBookingReceipt };
}