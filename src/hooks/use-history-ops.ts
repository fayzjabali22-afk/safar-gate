// "use client";

// import { useState } from "react";
// import { useFirestore, useFunctions } from "@/firebase";
// import { doc, serverTimestamp, collection, runTransaction, updateDoc, deleteDoc, increment } from "firebase/firestore";
// import { httpsCallable } from "firebase/functions";
// import { useToast } from "@/hooks/use-toast";
// import { getErrorMessage } from "@/lib/error-dictionary"; // [P20] Immunity
// import type { Trip, Offer, Booking } from "@/lib/data";

// /**
//  * @hook useHistoryOps
//  * @description PROTOCOL P18: Logic extracted from HistoryPage.
//  * Handles all Sovereign cloud mutations (Accept, Pay, Cancel, Withdraw).
//  * Protocol 16: Sterilized. Protocol 20: Digital Immune System.
//  */
// export function useHistoryOps(user: any) {
//   const firestore = useFirestore();
//   const functions = useFunctions();
//   const { toast } = useToast();

//   const [isProcessingOffer, setIsProcessingOffer] = useState(false);
//   const [isConfirmingPayment, setIsConfirmingPayment] = useState(false);
//   const [isCancelling, setIsCancelling] = useState(false);

//   /**
//    * Executes an Atomic Transaction to accept a carrier's offer.
//    */
//   // const handleAcceptOffer = async (trip: Trip, offer: Offer, onSuccess: () => void) => {
//   //   if (!firestore || !user) return;
//   //   setIsProcessingOffer(true);
//   //   try {
//   //     await runTransaction(firestore, async (transaction) => {
//   //       const tripRef = doc(firestore, "trips", trip.id);
//   //       const userRef = doc(firestore, "users", user.uid);
//   //       // const offerRef = doc(firestore, "trips", trip.id, "offers", offer.id);
//   //       // ✅ الصح - الـ offer في collection مستقلة
//   //       const offerRef = doc(firestore, "offers", offer.id);
//   //       const bookingRef = doc(collection(firestore, "bookings"));

//   //       transaction.update(tripRef, {
//   //         status: "Pending-Carrier-Confirmation",
//   //         carrierId: offer.carrierId,
//   //         price: offer.price,
//   //         currency: offer.currency,
//   //         acceptedOfferId: offer.id,
//   //         updatedAt: serverTimestamp(),
//   //       });

//   //       // transaction.update(offerRef, { status: "Accepted" });
//   //       transaction.update(tripRef, {
//   //         status: "Pending-Carrier-Confirmation",
//   //         carrierId: offer.carrierId,
//   //         price: offer.price,
//   //         currency: offer.currency,
//   //         acceptedOfferId: offer.id,
//   //         availableSeats: increment(-(trip.passengers || 1)), // ✅ خصم المقاعد
//   //         updatedAt: serverTimestamp(),
//   //       });
//   //       transaction.set(bookingRef, {
//   //         id: bookingRef.id,
//   //         tripId: trip.id,
//   //         userId: user.uid,
//   //         carrierId: offer.carrierId,
//   //         seats: trip.passengers || 1,
//   //         // status: "Pending-Carrier-Confirmation",
//   //         status: "Pending-Payment",
//   //         totalPrice: offer.price,
//   //         currency: offer.currency,
//   //         passengersDetails: trip.passengersDetails || [],
//   //         createdAt: serverTimestamp(),
//   //         updatedAt: serverTimestamp(),
//   //       });
//   //       transaction.update(userRef, {
//   //         activeBookingId: bookingRef.id,
//   //         activeIntentId: null, // ✅ امسح الـ intent
//   //         updatedAt: serverTimestamp(),
//   //       });
//   //     });
//   //     toast({ title: "تم قبول العرض بنجاح! 🎉" });
//   //     onSuccess();
//   //   } catch (error: any) {
//   //     toast({ variant: "destructive", title: getErrorMessage(error, "فشل قبول العرض") });
//   //   } finally {
//   //     setIsProcessingOffer(false);
//   //   }
//   // };
//   const handleAcceptOffer = async (trip: Trip, offer: Offer, onSuccess: () => void) => {
//     if (!firestore || !user) return;
//     setIsProcessingOffer(true);
//     try {
//       await runTransaction(firestore, async (transaction) => {
//         // const tripRef = doc(firestore, "trips", trip.id);
//         const tripRef = doc(firestore, "trips", trip.id); // ← trip المسافر (request)
//         const carrierTripRef = doc(firestore, "trips", offer.carrierTripId!); // ✅ trip الناقل
//         const userRef = doc(firestore, "users", user.uid);
//         const offerRef = doc(firestore, "offers", offer.id);
//         const bookingRef = doc(collection(firestore, "bookings"));

//         // ✅ واحدة بس لـ tripRef
//         // transaction.update(tripRef, {
//         //   status: "Pending-Carrier-Confirmation",
//         //   carrierId: offer.carrierId,
//         //   price: offer.price,
//         //   currency: offer.currency,
//         //   acceptedOfferId: offer.id,
//         //   availableSeats: increment(-(trip.passengers || 1)), // ✅ خصم المقاعد
//         //   updatedAt: serverTimestamp(),
//         // });
//         transaction.update(carrierTripRef, {
//           availableSeats: increment(-(trip.passengers || 1)),
//           updatedAt: serverTimestamp(),
//         });
//         // ✅ تحديث status على trip المسافر
//         transaction.update(tripRef, {
//           status: "Pending-Carrier-Confirmation",
//           carrierId: offer.carrierId,
//           price: offer.price,
//           currency: offer.currency,
//           acceptedOfferId: offer.id,
//           updatedAt: serverTimestamp(),
//         });

//         // ✅ أضفناها تاني
//         transaction.update(offerRef, { status: "Accepted" });

//         transaction.set(bookingRef, {
//           id: bookingRef.id,
//           tripId: trip.id,
//           userId: user.uid,
//           carrierId: offer.carrierId,
//           seats: trip.passengers || 1,
//           status: "Pending-Payment",
//           totalPrice: offer.price,
//           currency: offer.currency,
//           passengersDetails: trip.passengersDetails || [],
//           createdAt: serverTimestamp(),
//           updatedAt: serverTimestamp(),
//         });

//         transaction.update(userRef, {
//           activeBookingId: bookingRef.id,
//           activeIntentId: null,
//           updatedAt: serverTimestamp(),
//         });
//       });
//       toast({ title: "تم قبول العرض بنجاح! 🎉" });
//       onSuccess();
//     } catch (error: any) {
//       toast({ variant: "destructive", title: getErrorMessage(error, "فشل قبول العرض") });
//     } finally {
//       setIsProcessingOffer(false);
//     }
//   };
//   /**
//    * Confirms the payment of the deposit directly to the carrier.
//    */
//   const handleConfirmPayment = async (booking: Booking, onSuccess: () => void) => {
//     if (!firestore) return;
//     setIsConfirmingPayment(true);
//     try {
//       const bookingRef = doc(firestore, "bookings", booking.id);
//       await updateDoc(bookingRef, { status: "Confirmed", updatedAt: serverTimestamp() });
//       toast({ title: "تم تأكيد الحجز!" });
//       onSuccess();
//     } catch (error: any) {
//       toast({ variant: "destructive", title: getErrorMessage(error, "فشل الدفع") });
//     } finally {
//       setIsConfirmingPayment(false);
//     }
//   };

//   /**
//    * Invokes the Sovereign Cloud Function to cancel a booking.
//    */
//   // const handleConfirmCancellation = async (booking: Booking, reason: string, onSuccess: () => void) => {
//   //     if (!functions) return;
//   //     setIsCancelling(true);
//   //     try {
//   //         const cancelFn = httpsCallable(functions, 'cancelBookingSovereign');
//   //         await cancelFn({ bookingId: booking.id, reason, cancelledBy: 'traveler' });
//   //         toast({ title: 'تم إلغاء الحجز بنجاح ✅' });
//   //         onSuccess();
//   //     } catch (error: any) {
//   //         toast({ variant: 'destructive', title: getErrorMessage(error, "فشل الإلغاء") });
//   //     } finally {
//   //         setIsCancelling(false);
//   //     }
//   // };
//   const handleConfirmCancellation = async (booking: Booking, reason: string, onSuccess: () => void) => {
//     if (!firestore || !user) return;
//     setIsCancelling(true);
//     try {
//       await runTransaction(firestore, async (transaction) => {
//         const bookingRef = doc(firestore, "bookings", booking.id);
//         const bookingSnap = await transaction.get(bookingRef);
//         if (!bookingSnap.exists()) throw new Error("BOOKING_NOT_FOUND");

//         const bData = bookingSnap.data();

//         transaction.update(bookingRef, {
//           status: "Cancelled",
//           cancelReason: reason,
//           cancelledBy: "traveler",
//           updatedAt: serverTimestamp(),
//         });

//         if (["Confirmed", "Pending-Payment"].includes(bData.status)) {
//           const tripRef = doc(firestore, "trips", bData.tripId);
//           transaction.update(tripRef, {
//             availableSeats: increment(bData.seats || 1),
//           });
//         }
//       });

//       toast({ title: "تم إلغاء الحجز بنجاح ✅" });
//       onSuccess();
//     } catch (error: any) {
//       toast({ variant: "destructive", title: getErrorMessage(error, "فشل الإلغاء") });
//     } finally {
//       setIsCancelling(false);
//     }
//   };
//   /**
//    * Withdraws a trip request from the marketplace.
//    */
//   const handleWithdrawRequest = async (tripId: string) => {
//     if (!firestore || !user) return;
//     if (!confirm("هل أنت متأكد من رغبتك في سحب هذا الطلب؟")) return;
//     try {
//       await deleteDoc(doc(firestore, "trips", tripId));
//       await updateDoc(doc(firestore, "users", user.uid), { activeIntentId: null });
//       toast({ title: "تم سحب الطلب بنجاح" });
//     } catch (error: any) {
//       toast({ variant: "destructive", title: getErrorMessage(error, "فشل سحب الطلب") });
//     }
//   };

//   return {
//     isProcessingOffer,
//     isConfirmingPayment,
//     isCancelling,
//     handleAcceptOffer,
//     handleConfirmPayment,
//     handleConfirmCancellation,
//     handleWithdrawRequest,
//   };
// }
"use client";

import { useState } from "react";
import { useFirestore } from "@/firebase";
import { doc, serverTimestamp, collection, runTransaction, updateDoc, deleteDoc, addDoc } from "firebase/firestore";
import { useToast } from "@/hooks/use-toast";
import { getErrorMessage } from "@/lib/error-dictionary";
import type { Trip, Offer, Booking } from "@/lib/data";
import { useLocale } from "next-intl";
import { increment } from "firebase/firestore";

/**
 * @hook useHistoryOps
 * @description PROTOCOL P18: Logic extracted from HistoryPage.
 * [SC-FIX]: Added email verification step after accepting offer (same flow as scheduled trips).
 */
export function useHistoryOps(user: any) {
  const firestore = useFirestore();
  const { toast } = useToast();
  const locale = useLocale();

  const [isProcessingOffer, setIsProcessingOffer] = useState(false);
  const [isConfirmingPayment, setIsConfirmingPayment] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  /**
   * ✅ المسافر يقبل عرض الناقل
   * الـ Flow: قبول العرض → إرسال إيميل تأكيد → confirm-booking → Pending-Carrier-Confirmation
   */
  const handleAcceptOffer = async (trip: Trip, offer: Offer, onSuccess: () => void) => {
    if (!firestore || !user) return;
    setIsProcessingOffer(true);
    try {
      // 1. تحديث الرحلة والعرض فقط — مش بنخلق booking هنا
      await runTransaction(firestore, async (transaction) => {
        const tripRef = doc(firestore, "trips", trip.id);
        const offerRef = doc(firestore, "trips", trip.id, "offers", offer.id);

        transaction.update(tripRef, {
          status: "Pending-Carrier-Confirmation",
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
      });

      // 2. إرسال إيميل تأكيد للمسافر (نفس flow الرحلة المجدولة)
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      const userEmail = user.email;

      if (!userEmail) {
        toast({ variant: "destructive", title: "لا يوجد بريد إلكتروني مرتبط بحسابك" });
        return;
      }

      // 3. احفظ التوكن
      const tokenDoc = await addDoc(collection(firestore, "booking_tokens"), {
        email: userEmail,
        tripId: trip.id,
        carrierId: offer.carrierId,
        seatCount: trip.passengers || 1,
        status: "pending",
        createdAt: serverTimestamp(),
        expiresAt: new Date(Date.now() + 30 * 60 * 1000), // 30 دقيقة
      });

      const confirmUrl = `${origin}/${locale}/confirm-booking?token=${tokenDoc.id}`;

      // 4. ابعت الإيميل
      try {
        const emailRes = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            // service_id: "service_uwp1oi3",
            // template_id: "template_gsa0ofn",
            // user_id: "v4uANy5gK0AVyX0by",
            service_id: process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID!,
            template_id: process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID!,
            user_id: process.env.NEXT_PUBLIC_EMAILJS_USER_ID!,
            template_params: {
              to_email: userEmail,
              trip_origin: trip.origin || "--",
              trip_destination: trip.destination || "--",
              carrier_name: offer.carrierName || "--",
              ticket_price: `${offer.price} ${offer.currency}`,
              deposit_amount: `${((offer.price ?? 0) * ((offer.depositPercentage ?? 10) / 100)).toFixed(2)}`,
              total_due: `${offer.price} ${offer.currency}`,
              departure_time: trip.departureDate || "--",
              meeting_point: trip.meetingPoint || "--",
              confirm_url: confirmUrl,
            },
          }),
        });

        if (!emailRes.ok) throw new Error(`EmailJS error: ${emailRes.status}`);

        toast({
          title: "تم قبول العرض! ✉️",
          description: `تحقق من بريدك ${userEmail} واضغط على "استكمال الحجز"`,
          duration: 8000,
        });
      } catch (emailError) {
        // لو الإيميل فشل، وضّح الرابط مباشرة
        toast({
          title: "تم قبول العرض ✅ — فشل إرسال الإيميل ⚠️",
          description: `استكمل الحجز من هذا الرابط: ${confirmUrl}`,
          duration: 15000,
        });
      }

      onSuccess();
    } catch (error: any) {
      toast({ variant: "destructive", title: getErrorMessage(error, "فشل قبول العرض") });
    } finally {
      setIsProcessingOffer(false);
    }
  };

  /**
   * ✅ المسافر يؤكد دفع العربون
   * بعد الدفع → Confirmed + خصم المقاعد
   */
  const handleConfirmPayment = async (booking: Booking, onSuccess: () => void) => {
    if (!firestore) return;
    setIsConfirmingPayment(true);
    try {
      const bookingRef = doc(firestore, "bookings", booking.id);
      const tripRef = doc(firestore, "trips", booking.tripId);

      // تأكيد الحجز + خصم المقاعد في نفس الوقت
      await runTransaction(firestore, async (transaction) => {
        transaction.update(bookingRef, {
          status: "Confirmed",
          paidAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        transaction.update(tripRef, {
          availableSeats: increment(-booking.seats),
          updatedAt: serverTimestamp(),
        });
      });

      toast({ title: "تم تأكيد الحجز ودفع العربون! 🎉" });
      onSuccess();
    } catch (error: any) {
      toast({ variant: "destructive", title: getErrorMessage(error, "فشل الدفع") });
    } finally {
      setIsConfirmingPayment(false);
    }
  };

  /**
   * ✅ إلغاء الحجز من المسافر
   */
  const handleConfirmCancellation = async (booking: Booking, reason: string, onSuccess: () => void) => {
    if (!firestore) return;
    setIsCancelling(true);
    try {
      const bookingRef = doc(firestore, "bookings", booking.id);
      await updateDoc(bookingRef, {
        status: "Cancelled",
        cancelReason: reason,
        cancelledBy: "traveler",
        cancelledAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      // إعادة المقاعد لو الحجز كان مؤكد
      if (["Confirmed", "Pending-Payment"].includes(booking.status)) {
        await updateDoc(doc(firestore, "trips", booking.tripId), {
          availableSeats: increment(booking.seats || 1),
          updatedAt: serverTimestamp(),
        });
      }

      toast({ title: "تم إلغاء الحجز بنجاح ✅" });
      onSuccess();
    } catch (error: any) {
      toast({ variant: "destructive", title: getErrorMessage(error, "فشل الإلغاء") });
    } finally {
      setIsCancelling(false);
    }
  };

  /**
   * ✅ سحب الطلب من السوق
   */
  const handleWithdrawRequest = async (tripId: string) => {
    if (!firestore || !user) return;
    if (!confirm("هل أنت متأكد من رغبتك في سحب هذا الطلب؟")) return;
    try {
      await deleteDoc(doc(firestore, "trips", tripId));
      await updateDoc(doc(firestore, "users", user.uid), {
        activeIntentId: null,
        updatedAt: serverTimestamp(),
      });
      toast({ title: "تم سحب الطلب بنجاح" });
    } catch (error: any) {
      toast({ variant: "destructive", title: getErrorMessage(error, "فشل سحب الطلب") });
    }
  };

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
