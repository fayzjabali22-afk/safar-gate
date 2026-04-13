"use client";

import { useState, useCallback } from "react";
import { useFirestore } from "@/firebase";
import { doc, serverTimestamp, collection, runTransaction, increment, deleteField, updateDoc } from "firebase/firestore";
import { useToast } from "@/hooks/use-toast";
import { getErrorMessage } from "@/lib/error-dictionary";
import type { Trip, Offer, Booking } from "@/lib/data";

/**
 * @hook useHistoryOps
 * @description THE REINFORCED OPERATIONAL REACTOR (STERILIZED - V2.0 - SCR-955)
 * [SCR-955]: Diamond Sterilization. Enforced memoized handlers and pure SSOT logic.
 * Protocol 18: Sovereign Fission. Decoupled from UI components.
 */
export function useHistoryOps(user: any) {
  const firestore = useFirestore();
  const { toast } = useToast();

  const [isProcessingOffer, setIsProcessingOffer] = useState(false);
  const [isConfirmingPayment, setIsConfirmingPayment] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  /**
   * handleAcceptOffer
   * Atomic transition from Intent to Booking phase.
   */
  const handleAcceptOffer = useCallback(
    async (trip: Trip, offer: Offer, onSuccess: () => void) => {
      if (!firestore || !user) return;
      setIsProcessingOffer(true);
      try {
        await runTransaction(firestore, async (transaction) => {
          const tripRef = doc(firestore, "trips", trip.id);
          const offerRef = doc(firestore, "offers", offer.id);
          const bookingRef = doc(collection(firestore, "bookings"));
          const userRef = doc(firestore, "users", user.uid);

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

          transaction.set(bookingRef, {
            id: bookingRef.id,
            tripId: trip.id,
            userId: user.uid,
            carrierId: offer.carrierId,
            seats: trip.passengers || 1,
            status: "Pending-Carrier-Confirmation",
            totalPrice: offer.price,
            currency: offer.currency || "JOD",
            passengersDetails: trip.passengersDetails || [],
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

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
    },
    [firestore, user, toast],
  );

  /**
   * handleConfirmPayment
   * Confirms the manual deposit payment and updates trip capacity.
   */
  const handleConfirmPayment = useCallback(
    async (booking: Booking, onSuccess: () => void) => {
      if (!firestore) return;
      setIsConfirmingPayment(true);
      try {
        const bookingRef = doc(firestore, "bookings", booking.id);
        const tripRef = doc(firestore, "trips", booking.tripId);
        const carrierTripId = (booking as any).carrierTripId;
        const carrierTripRef = carrierTripId ? doc(firestore, "trips", carrierTripId) : null;

        await runTransaction(firestore, async (transaction) => {
          const tripSnap = await transaction.get(tripRef);
          const currentBookingIds = tripSnap.data()?.bookingIds || [];
          const mergedBookingIds = currentBookingIds.includes(booking.id) ? currentBookingIds : [...currentBookingIds, booking.id];

          transaction.update(bookingRef, {
            status: "Confirmed",
            paidAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          transaction.update(tripRef, {
            availableSeats: increment(-booking.seats),
            bookingIds: mergedBookingIds,
            updatedAt: serverTimestamp(),
          });

          if (carrierTripRef) {
            transaction.update(carrierTripRef, {
              availableSeats: increment(-booking.seats),
              updatedAt: serverTimestamp(),
            });
          }
        });

        toast({ title: "تم تأكيد الحجز ودفع العربون! 🎉" });
        onSuccess();
      } catch (error: any) {
        toast({ variant: "destructive", title: getErrorMessage(error, "فشل تأكيد النبض المالي") });
      } finally {
        setIsConfirmingPayment(false);
      }
    },
    [firestore, toast],
  );

  /**
   * handleConfirmCancellation
   * Safely terminates a booking and releases seats.
   */
  const handleConfirmCancellation = useCallback(
    async (booking: Booking, reason: string, onSuccess: () => void) => {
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

          if (["Confirmed", "Pending-Payment"].includes(booking.status)) {
            const carrierTripId = (booking as any).carrierTripId;
            const targetTripId = carrierTripId || booking.tripId;
            transaction.update(doc(firestore, "trips", targetTripId), {
              availableSeats: increment(booking.seats || 1),
              updatedAt: serverTimestamp(),
            });
          }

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
    },
    [firestore, user, toast],
  );

  /**
   * handleWithdrawRequest
   * Removes an active intent from the market.
   */
  const handleWithdrawRequest = useCallback(
    async (tripId: string) => {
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
    },
    [firestore, user, toast],
  );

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
