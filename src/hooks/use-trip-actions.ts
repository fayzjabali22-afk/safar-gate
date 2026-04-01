"use client";

import { useState } from "react";
import { useFirestore, useFunctions } from "@/firebase";
import { useToast } from "@/hooks/use-toast";
import { useUserProfile } from "@/hooks/use-user-profile";
import { doc, serverTimestamp, Timestamp, updateDoc } from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import type { Trip, Booking } from "@/lib/data";
import { type EditTripFormValues } from "@/components/carrier/edit-trip-dialog";
import { useTranslations } from "next-intl";

/**
 * @hook useTripActions
 * @description THE OPERATIONAL ENGINE (REINFORCED - SC-806 V5.7)
 * [SC-806 V5.7]: Substantiating operational commands via Cloud Artery.
 * Protocol 16: Sterilized error handling.
 */
export function useTripActions() {
  const firestore = useFirestore();
  const functions = useFunctions();
  const { toast } = useToast();
  const t = useTranslations();
  const tError = useTranslations("errorDictionary");
  const { profile } = useUserProfile();
  const [isProcessing, setIsProcessing] = useState<string | null>(null);

  /**
   * @function getSovereignMessage
   * @description RESOLVES SSOT ERROR CODES (DIAMOND ALIGNMENT)
   */
  const getSovereignMessage = (code: string) => {
    const normalizedCode = code?.toUpperCase() || "DEFAULT";
    try {
      const message = tError(normalizedCode);
      if (message === normalizedCode) return tError("DEFAULT");
      return message;
    } catch {
      return tError("DEFAULT");
    }
  };

  const completeTrip = async (trip: Trip) => {
    if (!functions || trip.status === "Completed" || !profile) return;
    setIsProcessing(`complete-${trip.id}`);
    try {
      // ✅ امسح أولاً قبل الـ function عشان لو فشلت مش يبقى مقفول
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
        status: trip.status, // ✅ احتفظ بالـ status الأصلي مش "Planned" ثابت
        departureDate: Timestamp.fromDate(new Date(data.departureDate)), // ✅ Timestamp
        price: Number(data.price), // ✅ number
        availableSeats: Number(data.availableSeats),
        updatedAt: serverTimestamp(),
      });
      // await updateDoc(doc(firestore, "trips", trip.id), {
      //   // ...data,
      //   // status: trip.status,
      //   // status: "Planned", // ✅ ثابت مش من trip.status
      //   // departureDate: data.departureDate.toISOString(),
      //   // departureDate: new Date(data.departureDate).toISOString(),
      //   // price: Number(data.price),
      //   // departureDate: data.departureDate.toISOString(), // ✅ String
      //   departureDate: Timestamp.fromDate(new Date(data.departureDate)),
      //   price: Number(data.price), // ✅ String
      //   availableSeats: Number(data.availableSeats), // seats منطقي تبقى رقم
      //   updatedAt: serverTimestamp(),

      //   // availableSeats: Number(data.availableSeats),
      //   // updatedAt: serverTimestamp(),
      // });
      toast({ title: t("common.success" + { updateDoc }) });
      return true;
    } catch (error: any) {
      toast({ variant: "destructive", title: t("common.error"), description: getSovereignMessage(error.message) });
      return false;
    } finally {
      setIsProcessing(null);
    }
  };
  const changeSeats = async (trip: Trip, delta: number) => {
    if (!firestore) return;
    const newSeats = (trip.availableSeats || 0) + delta;
    if (newSeats < 0) return;
    setIsProcessing(`seats-${trip.id}`);
    try {
      await updateDoc(doc(firestore, "trips", trip.id), {
        availableSeats: newSeats,
        updatedAt: serverTimestamp(),
      });
    } catch (error: any) {
      toast({ variant: "destructive", title: t("common.error"), description: getSovereignMessage(error.message) });
    } finally {
      setIsProcessing(null);
    }
  };

  return { isProcessing, completeTrip, travelerConfirmArrival, cancelTrip, editTrip, changeSeats };
}
