"use client";

/**
 * @hook useHistoryOps
 * @description THE REINFORCED OPERATIONAL REACTOR (V6.5 - SCR-065)
 * [SCR-065]: Injected Financial Snapshotting and Atomic Voucher Generation.
 */

import { useState, useCallback } from "react";
import { useFirestore } from "@/firebase";
import { doc, serverTimestamp, collection, runTransaction, deleteField, getDoc } from "firebase/firestore";
import { useToast } from "@/hooks/use-toast";
import { getErrorMessage } from "@/lib/error-dictionary";
import type { Trip, Offer, Booking, UserProfile } from "@/lib/data";
import { SovereignBlackBox } from "@/lib/sovereign-monitor";

export function useHistoryOps(user: any) {
  const firestore = useFirestore();
  const { toast } = useToast();

  const [isProcessingOffer, setIsProcessingOffer] = useState(false);
  const [isConfirmingPayment, setIsConfirmingPayment] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  const handleAcceptOffer = useCallback(
    async (trip: Trip, offer: Offer, onSuccess: () => void) => {
      if (!firestore || !user) return;
      setIsProcessingOffer(true);
      try {
        const carrierSnap = await getDoc(doc(firestore, "users", offer.carrierId));
        const carrierData = carrierSnap.data() as UserProfile;
        const walletSnapshot = carrierData?.paymentWallets || [];

        await runTransaction(firestore, async (transaction) => {
          const tripRef = doc(firestore, "trips", trip.id);
          const offerRef = doc(firestore, "offers", offer.id);
          const bookingRef = doc(collection(firestore, "bookings"));
          const userRef = doc(firestore, "users", user.uid);

          transaction.update(tripRef, {
            status: "Pending-Carrier-Confirmation",
            carrierId: offer.carrierId,
            price: offer.price,
            currency: offer.currency,
            updatedAt: serverTimestamp(),
          });

          transaction.update(offerRef, { status: "Accepted" });

          transaction.set(bookingRef, {
            id: bookingRef.id,
            tripId: trip.id,
            userId: user.uid,
            carrierId: offer.carrierId,
            seats: trip.passengers || 1,
            status: "Pending-Carrier-Confirmation",
            totalPrice: offer.price,
            currency: offer.currency || "JOD",
            paymentSnapshot: walletSnapshot,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          transaction.update(userRef, {
            activeBookingId: bookingRef.id,
            activeIntentId: deleteField(),
            updatedAt: serverTimestamp(),
          });
        });

        toast({ title: "تم قبول العرض! ✅" });
        onSuccess();
      } catch (error: any) {
        SovereignBlackBox.reportLethalCrash(error, "ACCEPT_OFFER_RUPTURE");
        toast({ variant: "destructive", title: getErrorMessage(error, "فشل قبول العرض") });
      } finally {
        setIsProcessingOffer(false);
      }
    },
    [firestore, user, toast],
  );

  const handleConfirmPayment = useCallback(
    async (booking: Booking, onSuccess: () => void) => {
      if (!firestore) return;
      setIsConfirmingPayment(true);
      try {
        const voucherId = `PAY-${Date.now().toString().slice(-6)}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
        const bookingRef = doc(firestore, "bookings", booking.id);

        await runTransaction(firestore, async (transaction) => {
          transaction.update(bookingRef, {
            status: "Pending-Payment-Verification",
            depositVoucherId: voucherId,
            paymentDeclaredAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });

        toast({ title: "تم إرسال إقرار الدفع! 💳", description: `رقم السند: ${voucherId}` });
        onSuccess();
      } catch (error: any) {
        SovereignBlackBox.reportLethalCrash(error, "PAYMENT_CONFIRM_RUPTURE");
        toast({ variant: "destructive", title: getErrorMessage(error, "فشل تأكيد الدفع") });
      } finally {
        setIsConfirmingPayment(false);
      }
    },
    [firestore, toast],
  );

  return { isProcessingOffer, isConfirmingPayment, isCancelling, handleAcceptOffer, handleConfirmPayment };
}