import * as admin from "firebase-admin";
import { onDocumentCreated, onDocumentUpdated } from "firebase-functions/v2/firestore";
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { onSchedule } from "firebase-functions/v2/scheduler";

/**
 * @file functions/src/index.ts
 * @description THE REINFORCED SOVEREIGN CLOUD NUCLEUS (V26.0 - SCR-2026-053)
 * [SCR-053]: Internal Error Eradication. Enforced Global CORS & Explicit Error Mapping.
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

export const generateUserAtomicId = onDocumentCreated('users/{userId}', async (event) => {
    const snap = event.data;
    if (!snap || snap.data().atomicId) return;
    const data = snap.data();
    const role = data.role || 'traveler';
    let prefix = 'T-26-';
    let counterName = 'travelersCount';
    if (role === 'carrier') { prefix = 'C-26-'; counterName = 'carriersCount'; }
    else if (role === 'agent') { prefix = 'A-26-'; counterName = 'agentsCount'; }
    try {
        const newId = await getNextAtomicId(counterName, prefix, 4);
        await snap.ref.update({ atomicId: newId });
    } catch (e) { console.error(`[Atomic Forge] User Rupture:`, e); }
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
 * [SCR-053] recruitSovereignStaff
 * Global CORS enabled to prevent workstation rejection.
 * Case-insensitive Master email check.
 */
export const recruitSovereignStaff = onCall({ cors: true }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'AUTH_REQUIRED');
  
  // Authorization: Only Owner or Master can recruit
  const isMaster = request.auth.token.email?.toLowerCase() === "fayz@safar.com";
  if (!isMaster) {
    const callerSnap = await db.collection('users').doc(request.auth.uid).get();
    if (callerSnap.data()?.role !== 'owner') throw new HttpsError('permission-denied', 'UNAUTHORIZED_ACCESS');
  }

  const staffData = request.data;
  const { email, tempPassword, fullName, role, nationalId } = staffData;

  // Final validation checkpoint
  if (!fullName || !email || !tempPassword || (nationalId && nationalId.length < 10)) {
      throw new HttpsError('invalid-argument', 'MISSING_DATA_OR_PASSENGERS');
  }

  try {
    // 1. Create Firebase Auth Identity
    const userRecord = await admin.auth().createUser({
      email,
      password: tempPassword,
      displayName: fullName,
    });

    // 2. Hard-Weld Custom Claims (Protocol 30)
    const isAdmin = ['admin', 'owner', 'operations_manager', 'developer'].includes(role);
    await admin.auth().setCustomUserClaims(userRecord.uid, { 
      role, 
      isAdmin,
      isStaff: true 
    });

    // 3. Create Staff Registry Entry
    await db.collection('staff_registry').doc(userRecord.uid).set({
      ...staffData,
      id: userRecord.uid,
      authUid: userRecord.uid,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    // 4. Create Public User Profile
    await db.collection('users').doc(userRecord.uid).set({
      uid: userRecord.uid,
      id: userRecord.uid,
      email,
      firstName: fullName.split(' ')[0],
      lastName: fullName.split(' ').slice(1).join(' '),
      role,
      isAdmin,
      isActive: true,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return { success: true, uid: userRecord.uid };
  } catch (e: any) {
    console.error("[Recruitment Failure]:", e);
    // [SCR-053] Transform Auth errors to HttpsErrors for the client dictionary
    if (e.code === 'auth/email-already-in-use') {
        throw new HttpsError('already-exists', 'EMAIL_ALREADY_EXISTS');
    }
    throw new HttpsError('internal', e.message);
  }
});

export const toggleStaffStatusSovereign = onCall({ cors: true }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'AUTH_REQUIRED');
  const { staffId, currentStatus, reason } = request.data;

  try {
    const batch = db.batch();
    const staffRef = db.collection('staff_registry').doc(staffId);
    const userRef = db.collection('users').doc(staffId);
    const logRef = db.collection('admin_logs').doc();

    const newStatus = !currentStatus;

    batch.update(staffRef, { isActive: newStatus, updatedAt: admin.firestore.FieldValue.serverTimestamp() });
    batch.update(userRef, { isDeactivated: !newStatus, updatedAt: admin.firestore.FieldValue.serverTimestamp() });
    
    batch.set(logRef, {
      action: newStatus ? 'UNFREEZE' : 'FREEZE',
      targetUserId: staffId,
      adminId: request.auth.uid,
      adminEmail: request.auth.token.email,
      reason: `[Staff Action]: ${reason}`,
      timestamp: admin.firestore.FieldValue.serverTimestamp()
    });

    await batch.commit();
    return { success: true };
  } catch (e: any) {
    throw new HttpsError('internal', e.message);
  }
});

// --- 💰 SECTION 3: TREASURY & VAULT REACTORS ---

export const verifySovereignPin = onCall({ cors: true }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'AUTH_REQUIRED');
  const { pin } = request.data;

  const configSnap = await db.collection('system_config').doc('security').get();
  const masterPin = configSnap.data()?.masterPin || "9000";

  return { success: pin === masterPin };
});

export const addManualLedgerEntry = onCall({ cors: true }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'AUTH_REQUIRED');
  const data = request.data;

  try {
    const ledgerRef = db.collection('central_ledger').doc();
    await ledgerRef.set({
      ...data,
      adminId: request.auth.uid,
      adminEmail: request.auth.token.email,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      status: 'completed'
    });

    // Update Sovereign Balance Atomic Pulse
    const summaryRef = db.collection('finance_summary').doc(data.currency || 'JOD');
    const increment = data.type === 'credit' ? data.amount : -data.amount;
    
    await summaryRef.set({
      sovereignBalance: admin.firestore.FieldValue.increment(increment),
      lastUpdated: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: true });

    return { success: true };
  } catch (e: any) {
    throw new HttpsError('internal', e.message);
  }
});

// --- 🌩️ SECTION 4: OPERATIONAL REACTORS (FIELD COMMAND) ---

export const acceptTransferSovereign = onCall({ cors: true }, async (request) => {
    if (!request.auth) throw new HttpsError('unauthenticated', 'AUTH_REQUIRED');
    const { transferRequestId } = request.data;
    if (!transferRequestId) throw new HttpsError('invalid-argument', 'MISSING_REQUEST_ID');

    const transferRef = db.collection('transferRequests').doc(transferRequestId);
    
    return db.runTransaction(async (transaction) => {
        const transferSnap = await transaction.get(transferRef);
        if (!transferSnap.exists) throw new Error("REQUEST_NOT_FOUND");
        
        const tData = transferSnap.data()!;
        if (tData.status !== 'pending' && tData.status !== 'Pending') throw new Error("REQUEST_NOT_PENDING");
        if (tData.toCarrierId !== request.auth.uid) throw new Error("NOT_TARGET_CARRIER");

        const tripId = tData.originalTripId;
        const tripRef = db.collection('trips').doc(tripId);
        
        transaction.update(tripRef, {
            carrierId: tData.toCarrierId,
            originalCarrierId: tData.fromCarrierId,
            transferStatus: 'Transferred',
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });

        transaction.update(transferRef, {
            status: 'accepted',
            acceptedAt: admin.firestore.FieldValue.serverTimestamp()
        });

        return { success: true };
    });
});

export const cancelBookingSovereign = onCall({ cors: true }, async (request) => {
  if (!request.auth?.uid) throw new HttpsError("unauthenticated", "AUTH_REQUIRED");
  const { bookingId, reason, cancelledBy } = request.data;

  const bookingRef = db.collection("bookings").doc(bookingId);
  return db.runTransaction(async (transaction) => {
    const bookingSnap = await transaction.get(bookingRef);
    if (!bookingSnap.exists) throw new Error("BOOKING_NOT_FOUND");

    const bData = bookingSnap.data()!;
    transaction.update(bookingRef, {
      status: "Cancelled",
      cancelReason: reason,
      cancelledBy: cancelledBy || "system",
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    if (["Confirmed", "Pending-Payment"].includes(bData.status)) {
      transaction.update(db.collection("trips").doc(bData.tripId), {
        availableSeats: admin.firestore.FieldValue.increment(bData.seats || 1),
      });
    }
    return { success: true };
  });
});

export const confirmArrivalSovereign = onCall({ cors: true }, async (request) => {
  if (!request.auth?.uid) throw new HttpsError("unauthenticated", "AUTH_REQUIRED");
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

// --- 🛠️ SECTION 5: BLACK BOX & COMMUNICATIONS ---

export const repairSystemRupture = onCall({ cors: true }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'AUTH_REQUIRED');
  const { crashId, resolveNote } = request.data;

  try {
    const crashRef = db.collection('fatal_crashes').doc(crashId);
    const logRef = db.collection('admin_logs').doc();

    await db.runTransaction(async (t) => {
      t.update(crashRef, {
        status: 'resolved',
        resolveNote,
        resolvedAt: admin.firestore.FieldValue.serverTimestamp(),
        resolverId: request.auth?.uid
      });

      t.set(logRef, {
        action: 'SYSTEM_REPAIR',
        targetUserId: crashId,
        adminId: request.auth?.uid,
        reason: resolveNote,
        timestamp: admin.firestore.FieldValue.serverTimestamp()
      });
    });

    return { success: true };
  } catch (e: any) {
    throw new HttpsError('internal', e.message);
  }
});

export const broadcastSovereignAlert = onCall({ cors: true }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'AUTH_REQUIRED');
  const { target, title, message } = request.data;

  // Audit Log Entry
  await db.collection('admin_logs').add({
    action: 'BROADCAST',
    target,
    adminId: request.auth.uid,
    adminEmail: request.auth.token.email,
    reason: title,
    message,
    timestamp: admin.firestore.FieldValue.serverTimestamp()
  });

  // Future: Integration with FCM for mass push notifications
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
