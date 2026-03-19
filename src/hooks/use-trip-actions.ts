"use client";

import { useState } from "react";
import { useFirestore, useFunctions } from "@/firebase";
import { useToast } from "@/hooks/use-toast";
import { useUserProfile } from "@/hooks/use-user-profile";
import { doc, serverTimestamp, updateDoc } from "firebase/firestore";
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
        // ...data,
        status: trip.status,
        departureDate: data.departureDate.toISOString(),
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

// ----------------
// "use client";

// import { useState } from "react";
// import { useFirestore } from "@/firebase";
// import { useToast } from "@/hooks/use-toast";
// import { useUserProfile } from "@/hooks/use-user-profile";
// import {
//   doc, serverTimestamp, updateDoc, collection,
//   query, where, getDocs, writeBatch, increment
// } from "firebase/firestore";
// import type { Trip, Booking } from "@/lib/data";
// import { type EditTripFormValues } from "@/components/carrier/edit-trip-dialog";
// import { useTranslations } from "next-intl";

// /**
//  * @hook useTripActions
//  * @description THE OPERATIONAL ENGINE (REINFORCED - SC-806 V5.8 - DIRECT FIRESTORE)
//  * [SC-CORS]: Migrated from Cloud Functions to direct Firestore writes to bypass CORS.
//  * Protocol 16: Sterilized error handling.
//  */
// export function useTripActions() {
//   const firestore = useFirestore();
//   const { toast } = useToast();
//   const t = useTranslations();
//   const tError = useTranslations("errorDictionary");
//   const { profile } = useUserProfile();
//   const [isProcessing, setIsProcessing] = useState<string | null>(null);

//   const getSovereignMessage = (code: string) => {
//     const normalizedCode = code?.toUpperCase() || "DEFAULT";
//     try {
//       const message = tError(normalizedCode);
//       if (message === normalizedCode) return tError("DEFAULT");
//       return message;
//     } catch {
//       return tError("DEFAULT");
//     }
//   };

//   /**
//    * الناقل ينهي الرحلة
//    */
//   const completeTrip = async (trip: Trip) => {
//     if (!firestore || trip.status === "Completed" || !profile) return;
//     setIsProcessing(`complete-${trip.id}`);
//     try {
//       const batch = writeBatch(firestore);

//       // تحديث الرحلة
//       batch.update(doc(firestore, "trips", trip.id), {
//         status: "Completed",
//         completedAt: serverTimestamp(),
//         updatedAt: serverTimestamp(),
//       });

//       // تحرير الناقل
//       if (trip.carrierId) {
//         batch.update(doc(firestore, "users", trip.carrierId), {
//           currentActiveTripId: null,
//           updatedAt: serverTimestamp(),
//         });
//       }

//       // تحديث الحجوزات المرتبطة
//       const bookingsSnap = await getDocs(
//         query(
//           collection(firestore, "bookings"),
//           where("tripId", "==", trip.id),
//           where("status", "in", ["Confirmed", "Pending-Payment"])
//         )
//       );
//       bookingsSnap.docs.forEach((bookingDoc) => {
//         batch.update(bookingDoc.ref, {
//           status: "Completed",
//           updatedAt: serverTimestamp(),
//         });
//       });

//       await batch.commit();
//       toast({ title: t("common.success") });
//     } catch (error: any) {
//       toast({ variant: "destructive", title: t("common.error"), description: getSovereignMessage(error.message) });
//     } finally {
//       setIsProcessing(null);
//     }
//   };

//   /**
//    * المسافر يؤكد الوصول
//    */
//   const travelerConfirmArrival = async (tripId: string) => {
//     if (!firestore) return;
//     setIsProcessing(`traveler-confirm-${tripId}`);
//     try {
//       const batch = writeBatch(firestore);

//       const tripRef = doc(firestore, "trips", tripId);
//       batch.update(tripRef, {
//         status: "Completed",
//         completedAt: serverTimestamp(),
//         updatedAt: serverTimestamp(),
//       });

//       // تحديث الحجوزات المرتبطة
//       const bookingsSnap = await getDocs(
//         query(
//           collection(firestore, "bookings"),
//           where("tripId", "==", tripId),
//           where("status", "in", ["Confirmed", "Pending-Payment"])
//         )
//       );
//       bookingsSnap.docs.forEach((bookingDoc) => {
//         batch.update(bookingDoc.ref, {
//           status: "Completed",
//           updatedAt: serverTimestamp(),
//         });
//       });

//       await batch.commit();
//       toast({ title: t("common.success") });
//     } catch (error: any) {
//       toast({ variant: "destructive", title: t("common.error"), description: getSovereignMessage(error.message) });
//     } finally {
//       setIsProcessing(null);
//     }
//   };

//   /**
//    * إلغاء حجز أو رحلة
//    */
//   const cancelTrip = async (trip: Trip, booking?: Booking): Promise<"cancelled" | "error"> => {
//     if (!firestore) return "error";
//     const cancelledBy = profile?.role === "carrier" ? "carrier" : "traveler";
//     setIsProcessing(`cancel-${booking?.id || trip.id}`);
//     try {
//       const batch = writeBatch(firestore);

//       if (booking?.id) {
//         // إلغاء حجز محدد
//         batch.update(doc(firestore, "bookings", booking.id), {
//           status: "Cancelled",
//           cancelReason: cancelledBy === "carrier" ? "إلغاء من طرف الناقل" : "إلغاء من طرف المسافر",
//           cancelledBy,
//           cancelledAt: serverTimestamp(),
//           updatedAt: serverTimestamp(),
//         });

//         // إعادة المقاعد لو الحجز كان مؤكد
//         if (["Confirmed", "Pending-Payment"].includes(booking.status)) {
//           batch.update(doc(firestore, "trips", booking.tripId), {
//             availableSeats: increment(booking.seats || 1),
//             updatedAt: serverTimestamp(),
//           });
//         }
//       } else {
//         // إلغاء الرحلة كلها
//         batch.update(doc(firestore, "trips", trip.id), {
//           status: "Cancelled",
//           cancelReason: "إلغاء من طرف الناقل",
//           updatedAt: serverTimestamp(),
//         });
//       }

//       await batch.commit();
//       toast({ title: t("common.success") });
//       return "cancelled";
//     } catch (error: any) {
//       toast({ variant: "destructive", title: t("common.error"), description: getSovereignMessage(error.message) });
//       return "error";
//     } finally {
//       setIsProcessing(null);
//     }
//   };

//   /**
//    * تعديل بيانات الرحلة
//    */
//   const editTrip = async (trip: Trip, data: EditTripFormValues): Promise<boolean> => {
//     if (!firestore) return false;
//     if (trip.bookingIds && trip.bookingIds.length > 0) {
//       toast({
//         variant: "destructive",
//         title: "لا يمكن التعديل",
//         description: "لا يمكن تعديل الرحلة بعد تأكيد أول حجز.",
//       });
//       return false;
//     }
//     setIsProcessing(`edit-${trip.id}`);
//     try {
//       await updateDoc(doc(firestore, "trips", trip.id), {
//         status: trip.status,
//         departureDate: data.departureDate.toISOString(),
//         updatedAt: serverTimestamp(),
//       });
//       toast({ title: t("common.success") });
//       return true;
//     } catch (error: any) {
//       toast({ variant: "destructive", title: t("common.error"), description: getSovereignMessage(error.message) });
//       return false;
//     } finally {
//       setIsProcessing(null);
//     }
//   };

//   /**
//    * تغيير عدد المقاعد
//    */
//   const changeSeats = async (trip: Trip, delta: number) => {
//     if (!firestore) return;
//     const newSeats = (trip.availableSeats || 0) + delta;
//     if (newSeats < 0) return;
//     setIsProcessing(`seats-${trip.id}`);
//     try {
//       await updateDoc(doc(firestore, "trips", trip.id), {
//         availableSeats: newSeats,
//         updatedAt: serverTimestamp(),
//       });
//     } catch (error: any) {
//       toast({ variant: "destructive", title: t("common.error"), description: getSovereignMessage(error.message) });
//     } finally {
//       setIsProcessing(null);
//     }
//   };

//   return { isProcessing, completeTrip, travelerConfirmArrival, cancelTrip, editTrip, changeSeats };
// }
