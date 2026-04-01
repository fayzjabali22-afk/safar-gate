"use client";

import { useState } from "react";
import { useFirestore } from "@/firebase";
// import { doc, serverTimestamp, collection, runTransaction, updateDoc, deleteDoc, addDoc } from "firebase/firestore";
import { doc, serverTimestamp, collection, runTransaction, updateDoc, deleteDoc, addDoc, increment, deleteField } from "firebase/firestore";
import { useToast } from "@/hooks/use-toast";
import { getErrorMessage } from "@/lib/error-dictionary";
import type { Trip, Offer, Booking } from "@/lib/data";
import { useLocale } from "next-intl";
// import { increment } from "firebase/firestore";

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
  // const handleAcceptOffer = async (trip: Trip, offer: Offer, onSuccess: () => void) => {
  //   if (!firestore || !user) return;
  //   setIsProcessingOffer(true);
  //   try {
  //     // 1. تحديث الرحلة والعرض فقط — مش بنخلق booking هنا
  //     await runTransaction(firestore, async (transaction) => {
  //       const tripRef = doc(firestore, "trips", trip.id);
  //       // const offerRef = doc(firestore, "trips", trip.id, "offers", offer.id);
  //       const offerRef = doc(firestore, "offers", offer.id);

  //       transaction.update(tripRef, {
  //         status: "Pending-Carrier-Confirmation",
  //         carrierId: offer.carrierId,
  //         carrierName: offer.carrierName || "",
  //         price: offer.price,
  //         currency: offer.currency,
  //         depositPercentage: offer.depositPercentage || 10,
  //         meetingPoint: offer.meetingPoint || trip.meetingPoint || "",
  //         acceptedOfferId: offer.id,
  //         updatedAt: serverTimestamp(),
  //       });
  //       transaction.update(offerRef, { status: "Accepted" }); // ✅

  //       // transaction.update(offerRef, { status: "Accepted" });
  //     });

  //     // 2. إرسال إيميل تأكيد للمسافر (نفس flow الرحلة المجدولة)
  //     const origin = typeof window !== "undefined" ? window.location.origin : "";
  //     const userEmail = user.email;

  //     if (!userEmail) {
  //       toast({ variant: "destructive", title: "لا يوجد بريد إلكتروني مرتبط بحسابك" });
  //       return;
  //     }
  //     // أضف هنا مؤقتاً
  //     console.log("Project:", firestore.app.options.projectId);
  //     console.log("DB:", (firestore as any)._databaseId?.database);
  //     // 3. احفظ التوكن
  //     const tokenDoc = await addDoc(collection(firestore, "booking_tokens"), {
  //       email: userEmail,
  //       tripId: trip.id,
  //       carrierId: offer.carrierId,
  //       seatCount: trip.passengers || 1,
  //       status: "pending",
  //       createdAt: serverTimestamp(),
  //       expiresAt: new Date(Date.now() + 30 * 60 * 1000), // 30 دقيقة
  //     });

  //     const confirmUrl = `${origin}/${locale}/confirm-booking?token=${tokenDoc.id}`;
  //     console.log("EmailJS Config:", {
  //       service: process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID,
  //       template: process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID,
  //       user: process.env.NEXT_PUBLIC_EMAILJS_USER_ID,
  //     });
  //     // 4. ابعت الإيميل
  //     try {
  //       const emailRes = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
  //         method: "POST",
  //         headers: { "Content-Type": "application/json" },
  //         body: JSON.stringify({
  //           // service_id: "service_uwp1oi3",
  //           // template_id: "template_gsa0ofn",
  //           // user_id: "v4uANy5gK0AVyX0by",
  //           service_id: process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID!,
  //           template_id: process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID!,
  //           user_id: process.env.NEXT_PUBLIC_EMAILJS_USER_ID!,
  //           template_params: {
  //             to_email: userEmail,
  //             trip_origin: trip.origin || "--",
  //             trip_destination: trip.destination || "--",
  //             carrier_name: offer.carrierName || "--",
  //             ticket_price: `${offer.price} ${offer.currency}`,
  //             deposit_amount: `${((offer.price ?? 0) * ((offer.depositPercentage ?? 10) / 100)).toFixed(2)}`,
  //             total_due: `${offer.price} ${offer.currency}`,
  //             departure_time: trip.departureDate || "--",
  //             meeting_point: trip.meetingPoint || "--",
  //             confirm_url: confirmUrl,
  //           },
  //         }),
  //       });

  //       if (!emailRes.ok) throw new Error(`EmailJS error: ${emailRes.status}`);

  //       toast({
  //         title: "تم قبول العرض! ✉️",
  //         description: `تحقق من بريدك ${userEmail} واضغط على "استكمال الحجز"`,
  //         duration: 8000,
  //       });
  //     } catch (emailError) {
  //       // لو الإيميل فشل، وضّح الرابط مباشرة
  //       toast({
  //         title: "تم قبول العرض ✅ — فشل إرسال الإيميل ⚠️",
  //         description: `استكمل الحجز من هذا الرابط: ${confirmUrl}`,
  //         duration: 15000,
  //       });
  //     }

  //     onSuccess();
  //   } catch (error: any) {
  //     toast({ variant: "destructive", title: getErrorMessage(error, "فشل قبول العرض") });
  //   } finally {
  //     setIsProcessingOffer(false);
  //   }
  // };
  // const handleAcceptOffer = async (trip: Trip, offer: Offer, onSuccess: () => void) => {
  //   if (!firestore || !user) return;
  //   setIsProcessingOffer(true);
  //   try {
  //     await runTransaction(firestore, async (transaction) => {
  //       const tripRef = doc(firestore, "trips", trip.id);
  //       const offerRef = doc(firestore, "offers", offer.id);
  //       const bookingRef = doc(collection(firestore, "bookings")); // ✅ جديد
  //       const userRef = doc(firestore, "users", user.uid); // ✅ جديد

  //       transaction.update(tripRef, {
  //         status: "Pending-Carrier-Confirmation",
  //         carrierId: offer.carrierId,
  //         carrierName: offer.carrierName || "",
  //         price: offer.price,
  //         currency: offer.currency,
  //         depositPercentage: offer.depositPercentage || 10,
  //         meetingPoint: offer.meetingPoint || trip.meetingPoint || "",
  //         acceptedOfferId: offer.id,
  //         updatedAt: serverTimestamp(),
  //       });
  //       transaction.update(offerRef, { status: "Accepted" });

  //       // ✅ خلق الـ booking
  //       transaction.set(bookingRef, {
  //         id: bookingRef.id,
  //         tripId: trip.id,
  //         userId: user.uid,
  //         carrierId: offer.carrierId,
  //         seats: trip.passengers || 1,
  //         status: "Pending-Carrier-Confirmation",
  //         totalPrice: offer.price,
  //         currency: offer.currency || "JOD",
  //         passengersDetails: trip.passengersDetails || [],
  //         createdAt: serverTimestamp(),
  //         updatedAt: serverTimestamp(),
  //       });
  //       // ✅ ربط الـ booking بالـ user عشان engagementType يتغير لـ BOOKING
  //       transaction.update(userRef, {
  //         activeBookingId: bookingRef.id,
  //         activeIntentId: null, // ✅ امسح الـ intent
  //         updatedAt: serverTimestamp(),
  //       });
  //     });

  //     toast({
  //       title: "تم قبول العرض! ✅",
  //       description: "في انتظار تأكيد الناقل",
  //       duration: 5000,
  //     });

  //     onSuccess(); // ✅ هيرجع للـ history
  //   } catch (error: any) {
  //     toast({ variant: "destructive", title: getErrorMessage(error, "فشل قبول العرض") });
  //   } finally {
  //     setIsProcessingOffer(false);
  //   }
  // };
  const handleAcceptOffer = async (trip: Trip, offer: Offer, onSuccess: () => void) => {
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

        // ✅ خطأ 3 — ربط الـ booking بالـ user
        transaction.update(userRef, {
          activeBookingId: bookingRef.id,
          activeIntentId: deleteField(),
          updatedAt: serverTimestamp(),
        });
      });

      toast({ title: "تم قبول العرض! ✅", description: "في انتظار تأكيد الناقل" });
      onSuccess();
    } catch (error: any) {
      toast({ variant: "destructive", title: getErrorMessage(error, "فشل قبول العرض") });
    } finally {
      setIsProcessingOffer(false);
    }
  };

  // ✅ خطأ 4 — خصم المقاعد وإضافة bookingId
  // const handleConfirmPayment = async (booking: Booking, onSuccess: () => void) => {
  //   if (!firestore) return;
  //   setIsConfirmingPayment(true);
  //   try {
  //     const bookingRef = doc(firestore, "bookings", booking.id);
  //     const tripRef = doc(firestore, "trips", booking.tripId); // ← trip المسافر
  //     const carrierTripRef = (booking as any).carrierTripId
  //       ? doc(firestore, "trips", (booking as any).carrierTripId) // ✅ trip الناقل
  //       : null;
  //     await runTransaction(firestore, async (transaction) => {
  //       const tripSnap = await transaction.get(tripRef);
  //       const currentBookingIds = tripSnap.data()?.bookingIds || [];

  //       // transaction.update(bookingRef, {
  //       //   status: "Confirmed",
  //       //   paidAt: serverTimestamp(),
  //       //   updatedAt: serverTimestamp(),
  //       // });
  //       // ✅ أخفِ طلب المسافر من السوق
  //       transaction.update(tripRef, {
  //         bookingIds: currentBookingIds.includes(booking.id) ? currentBookingIds : [...currentBookingIds, booking.id],
  //         updatedAt: serverTimestamp(),
  //         // ❌ مش تغير status هنا
  //       });
  //       transaction.update(tripRef, {
  //         availableSeats: increment(-booking.seats),
  //         bookingIds: [...currentBookingIds, booking.id],
  //         // status: "Confirmed", // ✅ يختفي من السوق
  //         updatedAt: serverTimestamp(),
  //       });

  //       // ✅ خصم المقاعد من رحلة الناقل
  //       if (carrierTripRef) {
  //         transaction.update(carrierTripRef, {
  //           availableSeats: increment(-booking.seats),
  //           updatedAt: serverTimestamp(),
  //         });
  //       }
  //     });

  //     toast({ title: "تم تأكيد الحجز ودفع العربون! 🎉" });
  //     onSuccess();
  //   } catch (error: any) {
  //     toast({ variant: "destructive", title: getErrorMessage(error, "فشل الدفع") });
  //   } finally {
  //     setIsConfirmingPayment(false);
  //   }
  // };
  const handleConfirmPayment = async (booking: Booking, onSuccess: () => void) => {
    if (!firestore) return;
    setIsConfirmingPayment(true);
    try {
      const bookingRef = doc(firestore, "bookings", booking.id);
      const tripRef = doc(firestore, "trips", booking.tripId);
      const carrierTripRef = (booking as any).carrierTripId ? doc(firestore, "trips", (booking as any).carrierTripId) : null;

      await runTransaction(firestore, async (transaction) => {
        const tripSnap = await transaction.get(tripRef);
        const currentBookingIds = tripSnap.data()?.bookingIds || [];
        const mergedBookingIds = currentBookingIds.includes(booking.id) ? currentBookingIds : [...currentBookingIds, booking.id];

        // ✅ تغيير status الـ booking لـ Confirmed — ده كان مفقود وهو سبب المشكلة
        transaction.update(bookingRef, {
          status: "Confirmed",
          paidAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        // خصم المقاعد وربط الـ bookingId برحلة المسافر
        transaction.update(tripRef, {
          availableSeats: increment(-booking.seats),
          bookingIds: mergedBookingIds,
          updatedAt: serverTimestamp(),
        });

        // خصم المقاعد من رحلة الناقل لو موجودة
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
      toast({ variant: "destructive", title: getErrorMessage(error, "فشل الدفع") });
    } finally {
      setIsConfirmingPayment(false);
    }
  };
  /**
   * ✅ المسافر يؤكد دفع العربون
   * بعد الدفع → Confirmed + خصم المقاعد
   */
  // const handleConfirmPayment = async (booking: Booking, onSuccess: () => void) => {
  //   if (!firestore) return;
  //   setIsConfirmingPayment(true);
  //   try {
  //     const bookingRef = doc(firestore, "bookings", booking.id);
  //     const tripRef = doc(firestore, "trips", booking.tripId);

  //     // تأكيد الحجز + خصم المقاعد في نفس الوقت
  //     await runTransaction(firestore, async (transaction) => {
  //       transaction.update(bookingRef, {
  //         status: "Confirmed",
  //         paidAt: serverTimestamp(),
  //         updatedAt: serverTimestamp(),
  //       });
  //       transaction.update(tripRef, {
  //         availableSeats: increment(-booking.seats),
  //         updatedAt: serverTimestamp(),
  //       });
  //     });

  //     toast({ title: "تم تأكيد الحجز ودفع العربون! 🎉" });
  //     onSuccess();
  //   } catch (error: any) {
  //     toast({ variant: "destructive", title: getErrorMessage(error, "فشل الدفع") });
  //   } finally {
  //     setIsConfirmingPayment(false);
  //   }
  // };
  // في use-history-ops.ts
  // const handleConfirmPayment = async (booking: Booking, onSuccess: () => void) => {
  //   if (!firestore) return;
  //   setIsConfirmingPayment(true);
  //   try {
  //     const bookingRef = doc(firestore, "bookings", booking.id);
  //     const tripRef = doc(firestore, "trips", booking.tripId);

  //     await runTransaction(firestore, async (transaction) => {
  //       const tripSnap = await transaction.get(tripRef); // ✅ اقرأ الـ trip الأول
  //       const currentBookingIds = tripSnap.data()?.bookingIds || [];
  //       transaction.update(bookingRef, {
  //         status: "Confirmed",
  //         paidAt: serverTimestamp(),
  //         updatedAt: serverTimestamp(),
  //       });
  //       transaction.update(tripRef, {
  //         availableSeats: increment(-booking.seats),
  //         // ✅ أضف الـ bookingId للـ trip عشان الناقل يشوفه
  //         // bookingIds: [...((booking as any).bookingIds || []), booking.id],
  //         bookingIds: [...currentBookingIds, booking.id], // ✅ صح
  //         updatedAt: serverTimestamp(),
  //       });
  //     });

  //     toast({ title: "تم تأكيد الحجز ودفع العربون! 🎉" });
  //     onSuccess();
  //   } catch (error: any) {
  //     toast({ variant: "destructive", title: getErrorMessage(error, "فشل الدفع") });
  //   } finally {
  //     setIsConfirmingPayment(false);
  //   }
  // };
  /**
   * ✅ إلغاء الحجز من المسافر
   */
  // const handleConfirmCancellation = async (booking: Booking, reason: string, onSuccess: () => void) => {
  //   if (!firestore) return;
  //   setIsCancelling(true);
  //   try {
  //     const bookingRef = doc(firestore, "bookings", booking.id);
  //     await updateDoc(bookingRef, {
  //       status: "Cancelled",
  //       cancelReason: reason,
  //       cancelledBy: "traveler",
  //       cancelledAt: serverTimestamp(),
  //       updatedAt: serverTimestamp(),
  //     });

  //     // إعادة المقاعد لو الحجز كان مؤكد
  //     if (["Confirmed", "Pending-Payment"].includes(booking.status)) {
  //       await updateDoc(doc(firestore, "trips", booking.tripId), {
  //         availableSeats: increment(booking.seats || 1),
  //         updatedAt: serverTimestamp(),
  //       });
  //     }

  //     toast({ title: "تم إلغاء الحجز بنجاح ✅" });
  //     onSuccess();
  //   } catch (error: any) {
  //     toast({ variant: "destructive", title: getErrorMessage(error, "فشل الإلغاء") });
  //   } finally {
  //     setIsCancelling(false);
  //   }
  // };
  // const handleConfirmCancellation = async (booking: Booking, reason: string, onSuccess: () => void) => {
  //   if (!firestore) return;
  //   setIsCancelling(true);
  //   try {
  //     const bookingRef = doc(firestore, "bookings", booking.id);
  //     await updateDoc(bookingRef, {
  //       status: "Cancelled",
  //       cancelReason: reason,
  //       cancelledBy: "traveler",
  //       cancelledAt: serverTimestamp(),
  //       updatedAt: serverTimestamp(),
  //     });

  //     // ✅ إعادة المقاعد لرحلة الناقل مش رحلة المسافر
  //     if (["Confirmed", "Pending-Payment"].includes(booking.status)) {
  //       const carrierTripId = (booking as any).carrierTripId;

  //       if (carrierTripId) {
  //         // ✅ إعادة المقاعد لرحلة الناقل
  //         await updateDoc(doc(firestore, "trips", carrierTripId), {
  //           availableSeats: increment(booking.seats || 1),
  //           updatedAt: serverTimestamp(),
  //         });
  //       } else {
  //         // ✅ حجز عادي من الداشبورد — رجّع لنفس الـ trip
  //         await updateDoc(doc(firestore, "trips", booking.tripId), {
  //           availableSeats: increment(booking.seats || 1),
  //           updatedAt: serverTimestamp(),
  //         });
  //       }
  //     }

  //     toast({ title: "تم إلغاء الحجز بنجاح ✅" });
  //     onSuccess();
  //   } catch (error: any) {
  //     toast({ variant: "destructive", title: getErrorMessage(error, "فشل الإلغاء") });
  //   } finally {
  //     setIsCancelling(false);
  //   }
  // };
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

      // ✅ إعادة المقاعد
      if (["Confirmed", "Pending-Payment"].includes(booking.status)) {
        const carrierTripId = (booking as any).carrierTripId;
        const targetTripId = carrierTripId || booking.tripId;
        await updateDoc(doc(firestore, "trips", targetTripId), {
          availableSeats: increment(booking.seats || 1),
          updatedAt: serverTimestamp(),
        });
      }

      // ✅ امسح activeBookingId و activeIntentId من الـ user
      if (user?.uid) {
        await updateDoc(doc(firestore, "users", user.uid), {
          activeBookingId: deleteField(), // ✅ بدل null
          activeIntentId: deleteField(), // ✅ بدل null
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
  // const handleWithdrawRequest = async (tripId: string) => {
  //   if (!firestore || !user) return;
  //   if (!confirm("هل أنت متأكد من رغبتك في سحب هذا الطلب؟")) return;
  //   try {
  //     await deleteDoc(doc(firestore, "trips", tripId));
  //     await updateDoc(doc(firestore, "users", user.uid), {
  //       activeIntentId: null,
  //       updatedAt: serverTimestamp(),
  //     });
  //     toast({ title: "تم سحب الطلب بنجاح" });
  //   } catch (error: any) {
  //     toast({ variant: "destructive", title: getErrorMessage(error, "فشل سحب الطلب") });
  //   }
  // };
  const handleWithdrawRequest = async (tripId: string) => {
    if (!firestore || !user) return;
    if (!confirm("هل أنت متأكد من رغبتك في سحب هذا الطلب؟")) return;
    try {
      // ✅ غير الـ status بدل الحذف
      await updateDoc(doc(firestore, "trips", tripId), {
        status: "Cancelled",
        updatedAt: serverTimestamp(),
      });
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
