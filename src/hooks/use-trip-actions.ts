
"use client";

/**
 * @hook useTripActions
 * @description THE OPERATIONAL ENGINE (REINFORCED - SC-806 V6.5 - SEALED)
 * [SCR-065]: Fixed ID Collision and enforced Atomic Seat Handshake.
 * [SCR-060]: Carrier Double Handshake Verification.
 */

import { useState } from "react";
import { useFirestore, useFunctions } from "@/firebase";
import { useToast } from "@/hooks/use-toast";
import { useUserProfile } from "@/hooks/use-user-profile";
import { doc, serverTimestamp, Timestamp, updateDoc, runTransaction, increment } from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import type { Trip, Booking } from "@/lib/data";
import { type EditTripFormValues } from "@/components/carrier/edit-trip-dialog";
import { useTranslations } from "next-intl";

export function useTripActions() {
  const firestore = useFirestore();
  const functions = useFunctions();
  const { toast } = useToast();
  const t = useTranslations();
  const tError = useTranslations("errorDictionary");
  const { profile } = useUserProfile();
  const [isProcessing, setIsProcessing] = useState<string | null>(null);

  const getSovereignMessage = (code: string) => {
    const normalizedCode = code?.toUpperCase() || "DEFAULT";
    try {
      const message = tError(normalizedCode);
      return message === normalizedCode ? tError("DEFAULT") : message;
    } catch {
      return tError("DEFAULT");
    }
  };

  /**
   * verifyBookingReceipt
   * [SCR-065]: THE ATOMIC HANDSHAKE. 
   * Verifies the passenger's deposit and locks the seat in one transaction.
   */
  const verifyBookingReceipt = async (booking: Booking) => {
    if (!firestore || !profile) return;
    setIsProcessing(`verify-${booking.id}`);
    try {
      await runTransaction(firestore, async (transaction) => {
        const bookingRef = doc(firestore, "bookings", booking.id);
        const passengerTripRef = doc(firestore, "trips", booking.tripId);
        
        // Handle dual trip source (Carrier-Scheduled vs Passenger-Requested)
        const carrierTripId = booking.carrierTripId;
        const carrierTripRef = carrierTripId ? doc(firestore, "trips", carrierTripId) : null;

        // 1. Confirm the Booking
        transaction.update(bookingRef, {
          status: "Confirmed",
          verifiedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        // 2. Reduce seats from the Passenger's Request Trip (Intent)
        transaction.update(passengerTripRef, {
          availableSeats: increment(-booking.seats),
          updatedAt: serverTimestamp(),
        });

        // 3. Reduce seats from the Carrier's Main Schedule (The Vessel)
        if (carrierTripRef) {
          transaction.update(carrierTripRef, {
            availableSeats: increment(-booking.seats),
            updatedAt: serverTimestamp(),
          });
        }
      });

      toast({ title: "تم تأكيد استلام العربون! ✅", description: "أصبح الحجز مؤكداً والمقاعد محجوزة الآن." });
    } catch (error: any) {
      toast({ variant: "destructive", title: t("common.error"), description: getSovereignMessage(error.message) });
    } finally {
      setIsProcessing(null);
    }
  };

  const completeTrip = async (trip: Trip) => {
    if (!functions || trip.status === "Completed" || !profile) return;
    setIsProcessing(`complete-${trip.id}`);
    try {
      if (firestore && profile.id) {
        await updateDoc(doc(firestore, "users", profile.id), {
          currentActiveTripId: null,
          updatedAt: serverTimestamp(),
        });
      }

      const completeFn = httpsCallable(functions, "confirmArrivalSovereign");
      await completeFn({ tripId: trip.id });

      toast({ title: t("common.success") });
    } catch (error: any) {
      toast({ variant: "destructive", title: t("common.error"), description: getSovereignMessage(error.message) });
    } finally {
      setIsProcessing(null);
    }
  };

  const travelerConfirmArrival = async (tripId: string) => {
    if (!functions) return;
    setIsProcessing(`traveler-confirm-${tripId}`);
    try {
      const confirmFn = httpsCallable(functions, "confirmArrivalSovereign");
      await confirmFn({ tripId });
      toast({ title: t("common.success") });
    } catch (error: any) {
      toast({ variant: "destructive", title: t("common.error"), description: getSovereignMessage(error.message) });
    } finally {
      setIsProcessing(null);
    }
  };

  const cancelTrip = async (trip: Trip, booking?: Booking): Promise<"cancelled" | "error"> => {
    if (!functions) return "error";
    const bookingId = booking?.id;
    const cancelledBy = profile?.role === "carrier" ? "carrier" : "traveler";
    setIsProcessing(`cancel-${bookingId || trip.id}`);
    try {
      const cancelFn = httpsCallable(functions, "cancelBookingSovereign");
      await cancelFn({
        bookingId,
        reason: cancelledBy === "carrier" ? "إلغاء من طرف الناقل" : "إلغاء من طرف المسافر",
        cancelledBy,
      });
      toast({ title: t("common.success") });
      return "cancelled";
    } catch (error: any) {
      toast({ variant: "destructive", title: t("common.error"), description: getSovereignMessage(error.message) });
      return "error";
    } finally {
      setIsProcessing(null);
    }
  };

  const editTrip = async (trip: Trip, data: EditTripFormValues): Promise<boolean> => {
    if (!firestore) return false;
    if (trip.bookingIds && trip.bookingIds.length > 0) {
      toast({
        variant: "destructive",
        title: "لا يمكن التعديل",
        description: "لا يمكن تعديل الرحلة بعد تأكيد أول حجز.",
      });
      return false;
    }
    setIsProcessing(`edit-${trip.id}`);

    try {
      await updateDoc(doc(firestore, "trips", trip.id), {
        status: trip.status, 
        departureDate: Timestamp.fromDate(new Date(data.departureDate)), 
        price: Number(data.price), 
        availableSeats: Number(data.availableSeats),
        updatedAt: serverTimestamp(),
      });
      toast({ title: t("common.success") });
      return true;
    } catch (error: any) {
      toast({ variant: "destructive", title: t("common.error"), description: getSovereignMessage(error.message) });
      return false;
    } finally {
      setIsProcessing(null);
    }
  };

  return { isProcessing, completeTrip, travelerConfirmArrival, cancelTrip, editTrip, verifyBookingReceipt };
}
