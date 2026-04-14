
"use client";

/**
 * @hook useHistoryOps
 * @description THE REINFORCED OPERATIONAL REACTOR (STERILIZED - V6.0 - INTEGRITY SEAL)
 * [SCR-065]: Eradicated State Desync in the Intent-to-Booking transition.
 * [SCR-063]: Enforced Financial Snapshotting. 
 */

import { useState, useCallback } from "react";
import { useFirestore } from "@/firebase";
import { doc, serverTimestamp, collection, runTransaction, increment, deleteField, getDoc } from "firebase/firestore";
import { useToast } from "@/hooks/use-toast";
import { getErrorMessage } from "@/lib/error-dictionary";
import type { Trip, Offer, Booking, UserProfile } from "@/lib/data";

export function useHistoryOps(user: any) {
  const firestore = useFirestore();
  const { toast } = useToast();

  const [isProcessingOffer, setIsProcessingOffer] = useState(false);
  const [isConfirmingPayment, setIsConfirmingPayment] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  /**
   * handleAcceptOffer
   * [SSOT]: Atomic migration from Intent (Trip) to Booking.
   */
  const handleAcceptOffer = useCallback(async (trip: Trip, offer: Offer, onSuccess: () => void) => {
    if (!firestore || !user) return;
    setIsProcessingOffer(true);
    try {
      // 1. Capture Carrier Wallet Snapshot (Protocol 30 Security)
      const carrierSnap = await getDoc(doc(firestore, "users", offer.carrierId));
      const carrierData = carrierSnap.data() as UserProfile;
      const walletSnapshot = carrierData?.paymentWallets || [];

      // 2. ATOMIC TRANSITION: One write, one truth.
      await runTransaction(firestore, async (transaction) => {
        const tripRef = doc(firestore, "trips", trip.id);
        const offerRef = doc(firestore, "offers", offer.id);
        const bookingRef = doc(collection(firestore, "bookings"));
        const userRef = doc(firestore, "users", user.uid);

        // Update Trip status and link the accepted offer
        transaction.update(tripRef, {
          status: "Pending-Carrier-Confirmation",
          carrierTripId: offer.carrierTripId || null,
          carrierId: offer.carrierId,
          carrierName: offer.carrierName || "",
          price: offer.price,
          currency: offer.currency,
          depositPercentage: offer.depositPercentage || 10,
          meetingPoint: offer.meetingPoint || trip.meetingPoint || "",
          acceptedOfferId: offer.id,
          updatedAt: serverTimestamp(),
        });

        transaction.update(offerRef, { status: "Accepted" });

        // Create the official Booking document with frozen wallets
        transaction.set(bookingRef, {
          id: bookingRef.id,
          tripId: trip.id,
          carrierTripId: offer.carrierTripId || null,
          userId: user.uid,
          carrierId: offer.carrierId,
          seats: trip.passengers || 1,
          status: "Pending-Carrier-Confirmation",
          totalPrice: offer.price,
          currency: offer.currency || "JOD",
          passengersDetails: trip.passengersDetails || [],
          paymentSnapshot: walletSnapshot, 
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        // SHIFT THE PULSE: Purge Intent, Inject Booking
        transaction.update(userRef, {
          activeBookingId: bookingRef.id,
          activeIntentId: deleteField(),
          updatedAt: serverTimestamp(),
        });
      });

      toast({ title: "تم قبول العرض! ✅", description: "في انتظار تأكيد الناقل النهائي." });
      onSuccess();
    } catch (error: any) {
      toast({ variant: "destructive", title: getErrorMessage(error, "فشل قبول العرض السيادي") });
    } finally {
      setIsProcessingOffer(false);
    }
  }, [firestore, user, toast]);

  /**
   * handleConfirmPayment
   * [SCR-061]: Unique Voucher ID generation.
   */
  const handleConfirmPayment = useCallback(async (booking: Booking, onSuccess: () => void) => {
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

      toast({ 
        title: "تم إرسال إقرار الدفع! 💳", 
        description: `رقم سند الدفع: ${voucherId}. بانتظار مطابقة الناقل.` 
      });
      onSuccess();
    } catch (error: any) {
      toast({ variant: "destructive", title: getErrorMessage(error, "فشل تأكيد النبض المالي") });
    } finally {
      setIsConfirmingPayment(false);
    }
  }, [firestore, toast]);

  /**
   * handleConfirmCancellation
   * [PROTOCOL 88]: Correctly restores seats to the right Trip source.
   */
  const handleConfirmCancellation = useCallback(async (booking: Booking, reason: string, onSuccess: () => void) => {
    if (!firestore || !user) return;
    setIsCancelling(true);
    try {
      const bookingRef = doc(firestore, "bookings", booking.id);
      const userRef = doc(firestore, "users", user.uid);

      await runTransaction(firestore, async (transaction) => {
        transaction.update(bookingRef, {
          status: "Cancelled",
          cancelReason: reason,
          cancelledBy: "traveler",
          cancelledAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        // Restore seats if they were already locked
        if (["Confirmed", "Pending-Payment", "Pending-Payment-Verification"].includes(booking.status)) {
          const targetTripId = booking.carrierTripId || booking.tripId;
          transaction.update(doc(firestore, "trips", targetTripId), {
            availableSeats: increment(booking.seats || 1),
            updatedAt: serverTimestamp(),
          });
        }

        // Hard Purge from user pulse
        transaction.update(userRef, {
          activeBookingId: deleteField(),
          activeIntentId: deleteField(),
          updatedAt: serverTimestamp(),
        });
      });

      toast({ title: "تم إلغاء الحجز بنجاح ✅" });
      onSuccess();
    } catch (error: any) {
      toast({ variant: "destructive", title: getErrorMessage(error, "فشل إلغاء الحجز الموثق") });
    } finally {
      setIsCancelling(false);
    }
  }, [firestore, user, toast]);

  const handleWithdrawRequest = useCallback(async (tripId: string) => {
    if (!firestore || !user) return;
    try {
      await updateDoc(doc(firestore, "trips", tripId), {
        status: "Cancelled",
        updatedAt: serverTimestamp(),
      });
      await updateDoc(doc(firestore, "users", user.uid), {
        activeIntentId: deleteField(),
        updatedAt: serverTimestamp(),
      });
      toast({ title: "تم سحب الطلب بنجاح" });
    } catch (error: any) {
      toast({ variant: "destructive", title: getErrorMessage(error, "فشل سحب الطلب من السوق") });
    }
  }, [firestore, user, toast]);

  return {
    isProcessingOffer,
    isConfirmingPayment,
    isCancelling,
    handleAcceptOffer,
    handleConfirmPayment,
    handleConfirmCancellation,
    handleWithdrawRequest,
  };
}
