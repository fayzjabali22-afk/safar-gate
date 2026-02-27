'use server';
import * as admin from 'firebase-admin';
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { onDocumentCreated, onDocumentUpdated } from 'firebase-functions/v2/firestore';
import { onSchedule } from "firebase-functions/v2/scheduler";
import { logger } from "firebase-functions";

/**
 * [SC-406] Fast-Boot Engine (Lazy Initialization)
 */
const getDb = () => {
  if (!admin.apps.length) admin.initializeApp();
  return admin.firestore();
};

const getAuth = () => {
  if (!admin.apps.length) admin.initializeApp();
  return admin.auth();
};

/**
 * --- SOVEREIGN POLICY ENFORCERS (Internal SSOT) ---
 * Logic extracted to decouple triggers from business rules.
 * Protocol 16: Eradicated Duplication.
 */

const isUserBusy = (userDoc: admin.firestore.DocumentSnapshot) => {
  return !!userDoc.data()?.currentActiveTripId;
};

const applyUserLock = (transaction: admin.firestore.Transaction, userRef: admin.firestore.DocumentReference, tripId: string) => {
  transaction.update(userRef, {
    currentActiveTripId: tripId,
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  });
};

const releaseUserLock = (transaction: admin.firestore.Transaction, userRef: admin.firestore.DocumentReference) => {
  transaction.update(userRef, {
    currentActiveTripId: null,
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  });
};

/**
 * [SC-434-STERILE] applySovereignClaim
 */
const applySovereignClaim = async (userId: string, role: string, context: string) => {
  try {
    await getAuth().setCustomUserClaims(userId, { role });
    logger.info(`[${context}] Seal Applied: User ${userId} is now officially [${role}]`);
  } catch (error) {
    logger.error(`[${context}] Critical: Failed to seal user ${userId}`, error);
  }
};

/**
 * [SC-430] Sovereign Claims Sync
 */
export const syncUserRoleToClaims = onDocumentUpdated('users/{userId}', async (event) => {
    const newData = event.data?.after.data();
    const oldData = event.data?.before.data();
    if (newData?.role === oldData?.role || !newData?.role) return; 
    await applySovereignClaim(event.params.userId, newData.role, 'SC-430-UPDATE');
});

export const syncUserRoleOnCreate = onDocumentCreated('users/{userId}', async (event) => {
    const data = event.data?.data();
    if (!data?.role) return;
    await applySovereignClaim(event.params.userId, data.role, 'SC-430-CREATE');
});

/**
 * [SC-440] Law 081: acceptOfferSafe (Decoupled & Hardened)
 */
export const acceptOfferSafe = onCall(async (request) => {
  const { tripId, offerId } = request.data;
  const uid = request.auth?.uid;

  if (!uid) throw new HttpsError('unauthenticated', 'SOV_ERR_AUTH_EXPIRED');

  const db = getDb();
  const tripRef = db.collection('trips').doc(tripId);
  const offerRef = tripRef.collection('offers').doc(offerId);
  const travelerRef = db.collection('users').doc(uid);

  try {
    return await db.runTransaction(async (t) => {
      const tripDoc = await t.get(tripRef);
      const offerDoc = await t.get(offerRef);
      const travelerDoc = await t.get(travelerRef);

      if (!tripDoc.exists || !offerDoc.exists) throw new Error('RESOURCE_NOT_FOUND');

      const offerData = offerDoc.data();
      const carrierId = offerData?.carrierId;
      const carrierRef = db.collection('users').doc(carrierId);
      const carrierDoc = await t.get(carrierRef);

      // Decoupled Rule Enforcement: Busy Checks
      if (isUserBusy(travelerDoc)) throw new Error('SOV_ERR_ONE_TRIP_RULE');
      if (isUserBusy(carrierDoc)) throw new Error('SOV_ERR_ONE_TRIP_RULE_CARRIER');

      if (tripDoc.data()?.status !== 'Awaiting-Offers') throw new Error('TRIP_ALREADY_CLOSED');

      // Atomic Execution
      t.update(tripRef, {
        status: 'Pending-Carrier-Confirmation',
        carrierId: carrierId,
        carrierName: offerData?.carrierName || 'ناقل سفريات',
        acceptedOfferId: offerId,
        price: offerData?.price,
        currency: offerData?.currency || 'JOD',
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });

      t.update(offerRef, { status: 'Accepted', updatedAt: admin.firestore.FieldValue.serverTimestamp() });
      
      // Use Decoupled Lock Policy
      applyUserLock(t, carrierRef, tripId);
      applyUserLock(t, travelerRef, tripId);

      return { success: true };
    });
  } catch (error: any) {
    logger.error(`[LAW_081_CRISIS] Handshake Failed: ${tripId}`, error);
    throw new HttpsError('internal', error.message || 'SOV_ERR_INTERNAL_CRISIS');
  }
});

/**
 * [TAB-FIREBASE] Atomic Booking Confirmation (Decoupled & Hardened)
 */
export const acceptBookingSafe = onCall(async (request) => {
    if (request.auth?.token.role !== 'carrier') throw new HttpsError('permission-denied', 'SOV_ERR_AUTH_CARRIER_ONLY');
    
    const { bookingId } = request.data;
    const db = getDb();
    try {
        await db.runTransaction(async (t) => {
            const bookingRef = db.collection('bookings').doc(bookingId);
            const bSnap = await t.get(bookingRef);
            if (!bSnap.exists) throw new Error('BOOKING_NOT_FOUND');
            
            const bData = bSnap.data();
            const travelerId = bData?.userId;
            const travelerRef = db.collection('users').doc(travelerId);
            const travelerDoc = await t.get(travelerRef);

            // Decoupled Rule Enforcement
            if (isUserBusy(travelerDoc)) throw new Error('SOV_ERR_TRAVELER_BUSY');

            const tripRef = db.collection('trips').doc(bData?.tripId);
            const tripDoc = await t.get(tripRef);
            const availableSeats = tripDoc.data()?.availableSeats || 0;
            const requestedSeats = bData?.seats || 0;

            if (availableSeats < requestedSeats) throw new Error('INSUFFICIENT_SEATS');

            t.update(bookingRef, { status: 'Pending-Payment', updatedAt: admin.firestore.FieldValue.serverTimestamp() });
            t.update(tripRef, { availableSeats: admin.firestore.FieldValue.increment(-requestedSeats), updatedAt: admin.firestore.FieldValue.serverTimestamp() });
            
            // Use Decoupled Lock Policy
            applyUserLock(t, travelerRef, bData?.tripId);
        });
        return { success: true };
    } catch (error: any) { 
        logger.error(`[SC-442] acceptBookingSafe Failure: ${bookingId}`, error);
        throw new HttpsError('internal', error.message || 'SOV_ERR_INTERNAL_CRISIS'); 
    }
});

/**
 * [SC-438] Checkpoint Engine
 */
export const triggerCheckpointTimer = onDocumentUpdated('bookings/{bookingId}', async (event) => {
  const newData = event.data?.after.data();
  const oldData = event.data?.before.data();
  if (newData?.status === 'Confirmed' && oldData?.status !== 'Confirmed') {
    const db = getDb();
    try {
      const tripSnap = await db.collection('trips').doc(newData.tripId).get();
      const tripData = tripSnap.data();
      if (!tripData) return;

      const totalDelayMs = ((tripData.estimatedDurationHours || 4) * 60 + 45) * 60 * 1000;
      const checkpointDeadline = admin.firestore.Timestamp.fromMillis(Date.now() + totalDelayMs);

      await event.data?.after.ref.update({
        checkpointDeadline,
        checkpointStatus: 'ARMED',
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });
    } catch (e) { logger.error(`[CHECKPOINT_FAILURE] ${event.params.bookingId}`, e); }
  }
});

export const sovereignCheckpointExplosion = onSchedule("*/10 * * * *", async () => {
  const db = getDb();
  const now = admin.firestore.Timestamp.now();
  try {
    const armed = await db.collection("bookings")
      .where("checkpointStatus", "==", "ARMED")
      .where("checkpointDeadline", "<=", now)
      .where("status", "==", "Confirmed")
      .limit(100).get();

    if (armed.empty) return;
    const batch = db.batch();
    for (const bDoc of armed.docs) {
      batch.update(bDoc.ref, { checkpointStatus: 'AWAITING_RESPONSE', awaiting_checkpoint_response: true, stagnationStartTime: admin.firestore.FieldValue.serverTimestamp() });
      const uDoc = await db.collection('users').doc(bDoc.data().userId).get();
      const tokens = uDoc.data()?.fcmTokens || [];
      if (tokens.length > 0) {
        admin.messaging().sendEachForMulticast({
          notification: { title: "إشعار سيادي: نقطة تفتيش ⏱️", body: "هل بدأت الرحلة فعلاً؟ يرجى الرد فوراً." },
          tokens: tokens,
        });
      }
    }
    await batch.commit();
  } catch (e) { logger.error("[CHECKPOINT_CRISIS]", e); }
});

export const sovereignInvestigationEscalator = onSchedule("0 */2 * * *", async () => {
  const db = getDb();
  const threshold = admin.firestore.Timestamp.fromMillis(Date.now() - (12 * 60 * 60 * 1000));
  try {
    const silent = await db.collection("bookings").where("checkpointStatus", "==", "AWAITING_RESPONSE").where("stagnationStartTime", "<=", threshold).limit(50).get();
    if (silent.empty) return;
    const batch = db.batch();
    for (const bDoc of silent.docs) {
      const bData = bDoc.data();
      batch.update(bDoc.ref, { status: 'Cancelled', cancellationReason: 'SOV_ERR_INVESTIGATION_REQUIRED', checkpointStatus: 'ESCALATED_TO_ADMIN' });
      if (bData.carrierId) batch.update(db.collection('users').doc(bData.carrierId), { isFinancialFrozen: true, updatedAt: admin.firestore.FieldValue.serverTimestamp() });
    }
    await batch.commit();
  } catch (e) { logger.error("[INVESTIGATION_CRISIS]", e); }
});

export const submitCheckpointResponse = onCall(async (request) => {
  const { bookingId, didBoard } = request.data;
  const uid = request.auth?.uid;
  if (!uid) throw new HttpsError('unauthenticated', 'SOV_ERR_AUTH_EXPIRED');
  const db = getDb();
  const bRef = db.collection('bookings').doc(bookingId);
  try {
    await db.runTransaction(async (t) => {
      const bSnap = await t.get(bRef);
      if (!bSnap.exists || bSnap.data()?.userId !== uid) throw new Error('UNAUTHORIZED');
      if (didBoard) {
        t.update(bRef, { checkpointStatus: 'VERIFIED_BY_USER', awaiting_checkpoint_response: false, updatedAt: admin.firestore.FieldValue.serverTimestamp() });
      } else {
        t.update(bRef, { checkpointStatus: 'FRAUD_REPORTED', status: 'Cancelled', cancellationReason: 'USER_REPORTED_NO_BOARDING' });
        const carrierId = bSnap.data()?.carrierId;
        if (carrierId) t.update(db.collection('users').doc(carrierId), { isFinancialFrozen: true, isDeactivated: true });
      }
    });
    return { success: true };
  } catch (e) { throw new HttpsError('internal', 'SOV_ERR_INTERNAL_CRISIS'); }
});

/**
 * [SC-436] Ghost Watchdog
 */
export const sovereignGhostWatchdog = onSchedule("*/5 * * * *", async () => {
  const db = getDb();
  const threshold = admin.firestore.Timestamp.fromMillis(Date.now() - (15 * 60 * 1000));
  try {
    const ghosts = await db.collection("trips").where("status", "==", "In-Transit").where("updatedAt", "<", threshold).limit(100).get();
    if (ghosts.empty) return;
    const batch = db.batch();
    for (const tDoc of ghosts.docs) {
      const carrierId = tDoc.data().carrierId;
      batch.update(tDoc.ref, { status: "Cancelled", cancellationReason: "SOV_ERR_GHOST_CARRIER_DETECTED", updatedAt: admin.firestore.FieldValue.serverTimestamp() });
      if (carrierId) batch.update(db.collection("users").doc(carrierId), { currentActiveTripId: null, lastGhostViolation: admin.firestore.FieldValue.serverTimestamp() });
    }
    await batch.commit();
  } catch (e) { logger.error("[GHOST_CRISIS]", e); }
});

/**
 * [SC-435] Digital Burial (Decoupled Sub-collection cleaning)
 */
export const sovereignDigitalBurial = onSchedule("0 0 * * *", async () => {
  const db = getDb();
  const threshold = admin.firestore.Timestamp.fromMillis(Date.now() - (30 * 24 * 60 * 60 * 1000));
  const batch = db.batch();
  try {
    const dead = await db.collection("trips").where("status", "in", ["Completed", "Cancelled"]).where("updatedAt", "<", threshold).limit(500).get();
    for (const tDoc of dead.docs) {
      const offers = await tDoc.ref.collection('offers').get();
      offers.forEach(o => batch.delete(o.ref));
      batch.delete(tDoc.ref);
    }
    await batch.commit();
  } catch (e) { logger.error("[SOVEREIGN_BURIAL_CRISIS]", e); }
});

/**
 * [SC-403] Trust Math
 */
export const onRatingCreated = onDocumentCreated('ratings/{ratingId}', async (event) => {
    const snap = event.data;
    if (!snap) return;
    const db = getDb();
    const rating = snap.data();
    const { carrierId, bookingId, details, processedAt } = rating;
    if (processedAt || !carrierId) return;
    try {
      const carrierRef = db.collection('users').doc(carrierId);
      await db.runTransaction(async (t) => {
        const cDoc = await t.get(carrierRef);
        if (!cDoc.exists) return;
        const old = cDoc.data()?.ratingStats || { average: 0, count: 0, priceScore: 100, drivingScore: 100, vehicleScore: 100, serviceScore: 100 };
        const newCount = old.count + 1;
        const pS = ((old.priceScore * old.count) + (details?.priceAdherence ? 100 : 0)) / newCount;
        const dS = ((old.drivingScore * old.count) + ((details?.drivingQuality || 5) / 5 * 100)) / newCount;
        const vS = ((old.vehicleScore * old.count) + (details?.vehicleMatch ? 100 : 0)) / newCount;
        const sS = ((old.serviceScore * old.count) + ((details?.serviceStars || 5) / 5 * 100)) / newCount;
        const final = parseFloat((((pS*0.35 + dS*0.25 + vS*0.20 + sS*0.20) / 100) * 5).toFixed(2));
        t.update(carrierRef, { ratingStats: { average: final, count: newCount, priceScore: parseFloat(pS.toFixed(1)), drivingScore: parseFloat(dS.toFixed(1)), vehicleScore: parseFloat(vS.toFixed(1)), serviceScore: parseFloat(sS.toFixed(1)) } });
        t.update(snap.ref, { finalCalculatedScore: final, processedAt: admin.firestore.FieldValue.serverTimestamp() });
        if (bookingId) t.update(db.collection('bookings').doc(bookingId), { status: 'Rated', reviewStatus: 'Completed', updatedAt: admin.firestore.FieldValue.serverTimestamp() });
      });
    } catch (e) { logger.error('[SC-403] Judgment Failed', e); }
});
