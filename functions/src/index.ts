import * as admin from "firebase-admin";
import { onDocumentCreated, onDocumentUpdated } from "firebase-functions/v2/firestore";
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { onSchedule } from "firebase-functions/v2/scheduler";

/**
 * @file functions/src/index.ts
 * @description THE REINFORCED SOVEREIGN CLOUD NUCLEUS (V26.2 - SCR-2026-055)
 * [SCR-055]: Injected Geographic and Currency mapping for Staff Recruitment.
 */

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();

// --- 🧬 SECTION 1: THE ATOMIC ID FORGE (IDENTITY GENOME) ---

async function getNextAtomicId(counterName: string, prefix: string, padding: number): Promise<string> {
  const counterRef = db.collection("system_config").doc("counters");
  return db.runTransaction(async (t) => {
    const doc = await t.get(counterRef);
    let current = 0;
    if (doc.exists) {
      current = doc.data()?.[counterName] || 0;
    }
    const next = current + 1;
    t.set(counterRef, { [counterName]: next }, { merge: true });
    return `${prefix}${String(next).padStart(padding, "0")}`;
  });
}

export const generateUserAtomicId = onDocumentCreated("users/{userId}", async (event) => {
  const snap = event.data;
  if (!snap || snap.data().atomicId) return;
  const data = snap.data();
  const role = data.role || "traveler";
  let prefix = "T-26-";
  let counterName = "travelersCount";
  if (role === "carrier") {
    prefix = "C-26-";
    counterName = "carriersCount";
  } else if (role === "agent") {
    prefix = "A-26-";
    counterName = "agentsCount";
  }
  try {
    const newId = await getNextAtomicId(counterName, prefix, 4);
    await snap.ref.update({ atomicId: newId });
  } catch (e) {
    console.error(`[Atomic Forge] User Rupture:`, e);
  }
});

export const generateTripAtomicId = onDocumentCreated("trips/{tripId}", async (event) => {
  const snap = event.data;
  if (!snap || snap.data().atomicId) return;
  try {
    const newId = await getNextAtomicId("tripsCount", "TRP-", 5);
    await snap.ref.update({ atomicId: newId });
  } catch (e) {
    console.error(`[Atomic Forge] Trip Rupture:`, e);
  }
});

export const generateBookingAtomicId = onDocumentCreated("bookings/{bookingId}", async (event) => {
  const snap = event.data;
  if (!snap || snap.data().atomicId) return;
  try {
    const newId = await getNextAtomicId("bookingsCount", "BKG-", 5);
    await snap.ref.update({ atomicId: newId });
  } catch (e) {
    console.error(`[Atomic Forge] Booking Rupture:`, e);
  }
});

// --- 👑 SECTION 2: ADMINISTRATIVE MASTERY (THE CITADEL) ---

/**
 * [SCR-055] recruitSovereignStaff
 * Mapping Geographic and Currency fields to Public Profile.
 */
export const recruitSovereignStaff = onCall({ cors: true }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'UNAUTHENTICATED');
  
  const isMaster = request.auth.token.email?.toLowerCase() === "fayz@safar.com";
  if (!isMaster) {
    const callerSnap = await db.collection('users').doc(request.auth.uid).get();
    if (callerSnap.data()?.role !== 'owner') throw new HttpsError('permission-denied', 'PERMISSION-DENIED');
  }

  const staffData = request.data;
  const { email, tempPassword, fullName, role, nationalId, operatingCountry, operatingCity, currency } = staffData;

  if (!fullName || !email || !tempPassword) {
      throw new HttpsError('invalid-argument', 'MISSING_DATA_OR_PASSENGERS');
  }

  if (!nationalId || nationalId.length < 10) {
      throw new HttpsError('invalid-argument', 'INVALID_NATIONAL_ID');
  }

  try {
    const userRecord = await admin.auth().createUser({
      email,
      password: tempPassword,
      displayName: fullName,
    });

    const isAdmin = ['admin', 'owner', 'operations_manager', 'developer'].includes(role);
    await admin.auth().setCustomUserClaims(userRecord.uid, { 
      role, 
      isAdmin,
      isStaff: true 
    });

    await db.collection('staff_registry').doc(userRecord.uid).set({
      ...staffData,
      id: userRecord.uid,
      authUid: userRecord.uid,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    await db.collection('users').doc(userRecord.uid).set({
      uid: userRecord.uid,
      id: userRecord.uid,
      email,
      firstName: fullName.split(' ')[0],
      lastName: fullName.split(' ').slice(1).join(' '),
      role,
      isAdmin,
      isActive: true,
      operatingCountry: operatingCountry || 'JO',
      operatingCity: operatingCity || '',
      currency: currency || 'JOD',
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return { success: true, uid: userRecord.uid };
  } catch (e: any) {
    console.error("[Recruitment Failure]:", e);
    if (e.code === 'auth/email-already-in-use') throw new HttpsError('already-exists', 'EMAIL_ALREADY_EXISTS');
    throw new HttpsError('internal', `INTERNAL: ${e.message}`);
  }
});

export const toggleStaffStatusSovereign = onCall({ cors: true }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'UNAUTHENTICATED');
  const { staffId, currentStatus, reason } = request.data;

/**
 * [SCR-919] ATOMIC TRANSFER REACTOR
 * Ensures full consistency between Trip, Bookings, and Transfer Requests.
 */
export const acceptTransferSovereign = onCall({ cors: CORS_ORIGINS }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "AUTH_REQUIRED");
  const { transferRequestId } = request.data;
  if (!transferRequestId) throw new HttpsError("invalid-argument", "MISSING_REQUEST_ID");

  const transferRef = db.collection("transferRequests").doc(transferRequestId);

  return db.runTransaction(async (transaction) => {
    const transferSnap = await transaction.get(transferRef);
    if (!transferSnap.exists) throw new Error("REQUEST_NOT_FOUND");

    const tData = transferSnap.data()!;
    if (tData.status !== "pending") throw new Error("REQUEST_NOT_PENDING");
    // if (tData.toCarrierId !== request.auth.uid) throw new Error("NOT_TARGET_CARRIER");
    if (!request.auth?.uid) {
      throw new HttpsError("unauthenticated", "AUTH_REQUIRED");
    }

    const tripId = tData.originalTripId;
    const tripRef = db.collection("trips").doc(tripId);
    const tripSnap = await transaction.get(tripRef);
    if (!tripSnap.exists) throw new Error("TRIP_NOT_FOUND");

    // 1. Update Trip Ownership & Status
    transaction.update(tripRef, {
      carrierId: tData.toCarrierId,
      originalCarrierId: tData.fromCarrierId,
      transferStatus: "Transferred",
      transferredAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    // 2. Update all associated active Bookings
    const bookingsQuery = db
      .collection("bookings")
      .where("tripId", "==", tripId)
      .where("status", "in", ["Confirmed", "Pending-Payment", "Pending-Carrier-Confirmation", "Rated"]);

    const bookingsSnap = await transaction.get(bookingsQuery);
    bookingsSnap.docs.forEach((bDoc) => {
      transaction.update(bDoc.ref, {
        carrierId: tData.toCarrierId,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    });

    // 3. Close the Transfer Request
    transaction.update(transferRef, {
      status: "accepted",
      acceptedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    // 4. Inject Forensic System Message
    const chatMsgRef = db.collection("chats").doc(tripId).collection("messages").doc();
    transaction.set(chatMsgRef, {
      content: `إشعار سيادي: تم نقل مسؤولية هذه الرحلة لقائد جديد لضمان استمرار الخدمة بأمان.`,
      senderId: "SYSTEM",
      senderName: "نظام سفريات",
      type: "system",
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
    });

    return { success: true };
  });
});

// export const cancelBookingSovereign = onCall({ cors: CORS_ORIGINS }, async (request) => {
//   if (!request.auth?.uid) throw new HttpsError("unauthenticated", "AUTH_REQUIRED");
//   const { bookingId, tripId, reason, cancelledBy } = request.data;

//   return db.runTransaction(async (transaction) => {
//     if (bookingId) {
//       const bookingRef = db.collection("bookings").doc(bookingId);
//       const bookingSnap = await transaction.get(bookingRef);
//       if (!bookingSnap.exists) throw new Error("BOOKING_NOT_FOUND");

//       const bData = bookingSnap.data()!;
//       transaction.update(bookingRef, {
//         status: "Cancelled",
//         cancelReason: reason || "إلغاء سيادي",
//         cancelledBy: cancelledBy || "system",
//         updatedAt: admin.firestore.FieldValue.serverTimestamp(),
//       });

//       if (["Confirmed", "Pending-Payment"].includes(bData.status)) {
//         transaction.update(db.collection("trips").doc(bData.tripId), {
//           availableSeats: admin.firestore.FieldValue.increment(bData.seats || 1),
//         });
//       }
//       return { success: true };
//     }

//     if (tripId) {
//       const tripRef = db.collection("trips").doc(tripId);
//       transaction.update(tripRef, { status: "Cancelled", cancelReason: reason || "سحب الطلب" });
//       return { success: true };
//     }
//     throw new Error("MISSING_DATA");
//   });
// });

export const cancelBookingSovereign = onCall({ cors: CORS_ORIGINS }, async (request) => {
  if (!request.auth?.uid) {
    throw new HttpsError("unauthenticated", "AUTH_REQUIRED");
  }

  const { bookingId, tripId, reason, cancelledBy } = request.data;

  const bookingRef = db.collection("bookings").doc(bookingId);
  return db.runTransaction(async (transaction) => {
    if (bookingId) {
      const bookingRef = db.collection("bookings").doc(bookingId);
      const bookingSnap = await transaction.get(bookingRef);

      if (!bookingSnap.exists) {
        throw new HttpsError("not-found", "BOOKING_NOT_FOUND");
      }

      const bData = bookingSnap.data()!;

      transaction.update(bookingRef, {
        status: "Cancelled",
        cancelReason: reason || "إلغاء سيادي",
        cancelledBy: cancelledBy || "system",
        cancelledAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      if (["Confirmed", "Pending-Payment"].includes(bData.status)) {
        transaction.update(db.collection("trips").doc(bData.tripId), {
          availableSeats: admin.firestore.FieldValue.increment(bData.seats || 1),
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      }

      return { success: true, mode: "booking" };
    }

    if (tripId) {
      const tripRef = db.collection("trips").doc(tripId);
      const tripSnap = await transaction.get(tripRef);

      if (!tripSnap.exists) {
        throw new HttpsError("not-found", "TRIP_NOT_FOUND");
      }

      const tripData = tripSnap.data()!;

      transaction.update(tripRef, {
        status: "Cancelled",
        cancelReason: reason || "سحب الطلب",
        cancelledBy: cancelledBy || "system",
        cancelledAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      if (tripData.carrierId) {
        transaction.update(db.collection("users").doc(tripData.carrierId), {
          currentActiveTripId: null,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      }

      return { success: true, mode: "trip" };
    }

    throw new HttpsError("invalid-argument", "MISSING_DATA");
  });
});

export const confirmArrivalSovereign = onCall({ cors: true }, async (request) => {
  if (!request.auth?.uid) throw new HttpsError("unauthenticated", "UNAUTHENTICATED");
  const { tripId } = request.data;

  return db.runTransaction(async (transaction) => {
    const tripRef = db.collection("trips").doc(tripId);
    const tripSnap = await transaction.get(tripRef);
    if (!tripSnap.exists) throw new HttpsError("not-found", "TRIP_NOT_FOUND");

    transaction.update(tripRef, {
      status: "Completed",
      completedAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    if (tripSnap.data()?.carrierId) {
      transaction.update(db.collection("users").doc(tripSnap.data()?.carrierId), {
        currentActiveTripId: null,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    }

    return { success: true };
  });
});
/**
 * ✅ confirmArrivalSovereign
 * يُستدعى من المسافر أو الناقل لتأكيد الوصول وإنهاء الرحلة.
 */
// export const confirmArrivalSovereign = onCall({ cors: CORS_ORIGINS }, async (request) => {
//   if (!request.auth?.uid) throw new HttpsError("unauthenticated", "AUTH_REQUIRED");
//   const { tripId } = request.data;
//   if (!tripId) throw new HttpsError("invalid-argument", "TRIP_ID_REQUIRED");

//   return db.runTransaction(async (transaction) => {
//     const tripRef = db.collection("trips").doc(tripId);
//     const tripSnap = await transaction.get(tripRef);
//     if (!tripSnap.exists) throw new HttpsError("not-found", "TRIP_NOT_FOUND");

//     const tripData = tripSnap.data()!;
//     if (tripData.status === "Completed") throw new HttpsError("failed-precondition", "ALREADY_CANCELLED");

//     // تحديث الرحلة لـ Completed
//     transaction.update(tripRef, {
//       status: "Completed",
//       completedAt: admin.firestore.FieldValue.serverTimestamp(),
//       updatedAt: admin.firestore.FieldValue.serverTimestamp(),
//     });

//     // تحديث الحجوزات المرتبطة لـ Completed
//     const bookingsSnap = await db.collection("bookings").where("tripId", "==", tripId).where("status", "in", ["Confirmed", "Pending-Payment"]).get();

//     bookingsSnap.docs.forEach((bookingDoc) => {
//       transaction.update(bookingDoc.ref, {
//         status: "Completed",
//         updatedAt: admin.firestore.FieldValue.serverTimestamp(),
//       });
//     });

//     // تحرير الناقل من الرحلة النشطة
//     if (tripData.carrierId) {
//       transaction.update(db.collection("users").doc(tripData.carrierId), {
//         currentActiveTripId: null,
//         updatedAt: admin.firestore.FieldValue.serverTimestamp(),
//       });
//     }

//     return { success: true };
//   });
// });

// --- 🛠️ SECTION 5: BLACK BOX & COMMUNICATIONS ---

/**
 * [SCR-927] 24h Early Warning Reactor
 * Scans for carriers whose subscription expires in the next 24 hours.
 * Protocol 88: Targeted query to minimize read volume.
 */
export const checkCarrierSubscriptionExpiry = onSchedule("every 24 hours", async (event) => {
  const now = admin.firestore.Timestamp.now();
  // Tomorrow Window: now + 24h
  const tomorrowSeconds = now.seconds + 86400;
  const tomorrow = new admin.firestore.Timestamp(tomorrowSeconds, now.nanoseconds);

  try {
    const expiringSnap = await db
      .collection("users")
      .where("role", "==", "carrier")
      .where("expiryDate", ">", now)
      .where("expiryDate", "<=", tomorrow)
      .get();

    if (expiringSnap.empty) return;

    const batch = db.batch();
    expiringSnap.docs.forEach((doc) => {
      const notifRef = db.collection("users").doc(doc.id).collection("notifications").doc();
      batch.set(notifRef, {
        title: "⚠️ تنبيه سيادي: انتهاء التصريح",
        message: "يتبقى 24 ساعة فقط على انتهاء تصريحك التشغيلي. جدد اشتراكك الآن لضمان استمرار ظهورك في رادار الرحلات.",
        type: "SOVEREIGN",
        isRead: false,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        link: "/carrier/Permanent",
      });
    });

    await batch.commit();
    console.log(`[SCR-927] Sent warning pulses to ${expiringSnap.size} carriers.`);
  } catch (e) {
    console.error("[SCR-927] Early Warning Reactor Failure:", e);
  }
});

export const broadcastSovereignAlert = onCall({ cors: true }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'UNAUTHENTICATED');
  const { target, title, message } = request.data;

  await db.collection('admin_logs').add({
    action: 'BROADCAST',
    target,
    adminId: request.auth.uid,
    adminEmail: request.auth.token.email,
    reason: title,
    message,
    timestamp: admin.firestore.FieldValue.serverTimestamp()
  });

  return { success: true };
});

// --- 🧹 SECTION 6: TIME SWEEPERS (CRON GHOSTS) ---

export const archiveStaleTrips = onSchedule("every 60 minutes", async () => {
  const now = new Date();
  const snapshot = await db.collection("trips").where("status", "in", ["Planned", "In-Transit"]).get();

  if (snapshot.empty) return;
  const batch = db.batch();

  snapshot.docs.forEach((doc) => {
    const data = doc.data();
    const departure = new Date(data.departureDate);
    const duration = data.estimatedDurationHours || 3;
    const arrivalPlusBuffer = new Date(departure.getTime() + (duration + 2) * 3600000);

    if (now > arrivalPlusBuffer) {
      batch.update(doc.ref, {
        status: "Completed",
        autoCompletedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      if (data.carrierId) {
        batch.update(db.collection("users").doc(data.carrierId), { currentActiveTripId: null });
      }
    }
  });
  await batch.commit();
});
