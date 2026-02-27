'use server';
import * as admin from 'firebase-admin';
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { onDocumentCreated, onDocumentUpdated } from 'firebase-functions/v2/firestore';
import { onSchedule } from "firebase-functions/v2/scheduler";
import { logger } from "firebase-functions";

/**
 * [SC-451] Fast-Boot Sovereign Engine (Lazy Initialization)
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
 * --- SOVEREIGN POLICY ENFORCERS (Internal SSOT Logic) ---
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

const applySovereignClaim = async (userId: string, role: string, context: string) => {
  try {
    await getAuth().setCustomUserClaims(userId, { role });
    logger.info(`[${context}] Seal Applied: User ${userId} is now [${role}]`);
  } catch (error) {
    logger.error(`[${context}] Critical Seal Failure: ${userId}`, error);
  }
};

/**
 * --- IDENTITY & AUTH PROTECTORS ---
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
 * --- OPERATIONAL HANDSHAKES (Atomic Transactions) ---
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

      const carrierId = offerDoc.data()?.carrierId;
      const carrierRef = db.collection('users').doc(carrierId);
      const carrierDoc = await t.get(carrierRef);

      if (isUserBusy(travelerDoc)) throw new Error('SOV_ERR_ONE_TRIP_RULE');
      if (isUserBusy(carrierDoc)) throw new Error('SOV_ERR_ONE_TRIP_RULE_CARRIER');
      if (tripDoc.data()?.status !== 'Awaiting-Offers') throw new Error('TRIP_ALREADY_CLOSED');

      t.update(tripRef, {
        status: 'Pending-Carrier-Confirmation',
        carrierId: carrierId,
        carrierName: offerDoc.data()?.carrierName || 'ناقل سفريات',
        acceptedOfferId: offerId,
        price: offerDoc.data()?.price,
        currency: offerDoc.data()?.currency || 'JOD',
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });

      t.update(offerRef, { status: 'Accepted', updatedAt: admin.firestore.FieldValue.serverTimestamp() });
      applyUserLock(t, carrierRef, tripId);
      applyUserLock(t, travelerRef, tripId);

      return { success: true };
    });
  } catch (error: any) {
    logger.error(`[HANDSHAKE_CRISIS] ${tripId}`, error);
    throw new HttpsError('internal', error.message || 'SOV_ERR_INTERNAL_CRISIS');
  }
});

export const acceptBookingSafe = onCall(async (request) => {
    if (request.auth?.token.role !== 'carrier') throw new HttpsError('permission-denied', 'SOV_ERR_AUTH_CARRIER_ONLY');
    const { bookingId } = request.data;
    const db = getDb();
    try {
        await db.runTransaction(async (t) => {
            const bookingRef = db.collection('bookings').doc(bookingId);
            const bSnap = await t.get(bookingRef);
            if (!bSnap.exists) throw new Error('BOOKING_NOT_FOUND');
            
            const travelerId = bSnap.data()?.userId;
            const travelerRef = db.collection('users').doc(travelerId);
            const travelerDoc = await t.get(travelerRef);

            if (isUserBusy(travelerDoc)) throw new Error('SOV_ERR_TRAVELER_BUSY');

            const tripRef = db.collection('trips').doc(bSnap.data()?.tripId);
            const tripDoc = await t.get(tripRef);
            const availableSeats = tripDoc.data()?.availableSeats || 0;
            const requestedSeats = bSnap.data()?.seats || 0;

            if (availableSeats < requestedSeats) throw new Error('INSUFFICIENT_SEATS');

            t.update(bookingRef, { status: 'Pending-Payment', updatedAt: admin.firestore.FieldValue.serverTimestamp() });
            t.update(tripRef, { 
              availableSeats: admin.firestore.FieldValue.increment(-requestedSeats), 
              updatedAt: admin.firestore.FieldValue.serverTimestamp() 
            });
            applyUserLock(t, travelerRef, bSnap.data()?.tripId);
        });
        return { success: true };
    } catch (error: any) { 
        logger.error(`[BOOKING_CRISIS] ${bookingId}`, error);
        throw new HttpsError('internal', error.message || 'SOV_ERR_INTERNAL_CRISIS'); 
    }
});

/**
 * --- CHECKPOINT ENGINE (Fraud Detection) ---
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
    } catch (e) { logger.error(`[CHECKPOINT_TRIGGER_FAILURE] ${event.params.bookingId}`, e); }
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
      batch.update(bDoc.ref, { 
        checkpointStatus: 'AWAITING_RESPONSE', 
        awaiting_checkpoint_response: true, 
        stagnationStartTime: admin.firestore.FieldValue.serverTimestamp() 
      });
    }
    await batch.commit();
  } catch (e) { logger.error("[CHECKPOINT_EXPLOSION_CRISIS]", e); }
});

export const sovereignInvestigationEscalator = onSchedule("0 */2 * * *", async () => {
  const db = getDb();
  const threshold = admin.firestore.Timestamp.fromMillis(Date.now() - (12 * 60 * 60 * 1000));
  try {
    const silent = await db.collection("bookings")
      .where("checkpointStatus", "==", "AWAITING_RESPONSE")
      .where("stagnationStartTime", "<=", threshold)
      .limit(50).get();

    if (silent.empty) return;
    const batch = db.batch();
    for (const bDoc of silent.docs) {
      batch.update(bDoc.ref, { 
        status: 'Cancelled', 
        cancellationReason: 'SOV_ERR_INVESTIGATION_REQUIRED', 
        checkpointStatus: 'ESCALATED_TO_ADMIN'
      });
      const carrierId = bDoc.data().carrierId;
      if (carrierId) {
        batch.update(db.collection('users').doc(carrierId), { isFinancialFrozen: true, updatedAt: admin.firestore.FieldValue.serverTimestamp() });
      }
    }
    await batch.commit();
  } catch (e) { logger.error("[INVESTIGATION_ESCALATOR_CRISIS]", e); }
});

export const submitCheckpointResponse = onCall(async (request) => {
  const { bookingId, didBoard } = request.data;
  const uid = request.auth?.uid;
  if (!uid) throw new HttpsError('unauthenticated', 'SOV_ERR_AUTH_EXPIRED');

  const db = getDb();
  const bookingRef = db.collection('bookings').doc(bookingId);

  try {
    await db.runTransaction(async (t) => {
      const bDoc = await t.get(bookingRef);
      if (!bDoc.exists || bDoc.data()?.userId !== uid) throw new Error('NOT_FOUND_OR_UNAUTHORIZED');

      if (didBoard) {
        t.update(bookingRef, { checkpointStatus: 'VERIFIED_BY_USER', awaiting_checkpoint_response: false, updatedAt: admin.firestore.FieldValue.serverTimestamp() });
      } else {
        t.update(bookingRef, { checkpointStatus: 'FRAUD_REPORTED', status: 'Cancelled', cancellationReason: 'USER_REPORTED_NO_BOARDING' });
        const carrierId = bDoc.data()?.carrierId;
        if (carrierId) t.update(db.collection('users').doc(carrierId), { isFinancialFrozen: true, isDeactivated: true });
      }
    });
    return { success: true };
  } catch (e) { throw new HttpsError('internal', 'SOV_ERR_INTERNAL_CRISIS'); }
});

/**
 * --- RECOVERY & PURGE ENGINES (Protocol 88) ---
 */

export const sovereignGhostWatchdog = onSchedule("*/5 * * * *", async () => {
  const db = getDb();
  const threshold = admin.firestore.Timestamp.fromMillis(Date.now() - (15 * 60 * 1000));
  try {
    const ghosts = await db.collection("trips")
      .where("status", "==", "In-Transit")
      .where("updatedAt", "<", threshold)
      .limit(100).get();

    if (ghosts.empty) return;
    const batch = db.batch();
    for (const tDoc of ghosts.docs) {
      batch.update(tDoc.ref, { status: "Cancelled", cancellationReason: "SOV_ERR_GHOST_CARRIER_DETECTED", updatedAt: admin.firestore.FieldValue.serverTimestamp() });
      const carrierId = tDoc.data().carrierId;
      if (carrierId) batch.update(db.collection("users").doc(carrierId), { currentActiveTripId: null, lastGhostViolation: admin.firestore.FieldValue.serverTimestamp() });
    }
    await batch.commit();
  } catch (e) { logger.error("[GHOST_WATCHDOG_CRISIS]", e); }
});

export const sovereignDigitalBurial = onSchedule("0 0 * * *", async () => {
  const db = getDb();
  const threshold = admin.firestore.Timestamp.fromMillis(Date.now() - (30 * 24 * 60 * 60 * 1000));
  try {
    const dead = await db.collection("trips")
      .where("status", "in", ["Completed", "Cancelled"])
      .where("updatedAt", "<", threshold)
      .limit(500).get();

    if (dead.empty) return;
    const batch = db.batch();
    for (const tDoc of dead.docs) {
      batch.delete(tDoc.ref);
      const offers = await tDoc.ref.collection('offers').get();
      offers.forEach(o => batch.delete(o.ref));
    }
    await batch.commit();
  } catch (e) { logger.error("[DIGITAL_BURIAL_CRISIS]", e); }
});

/**
 * --- TRUST & SCORING ---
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
        
        t.update(carrierRef, { 
          ratingStats: { average: final, count: newCount, priceScore: parseFloat(pS.toFixed(1)), drivingScore: parseFloat(dS.toFixed(1)), vehicleScore: parseFloat(vS.toFixed(1)), serviceScore: parseFloat(sS.toFixed(1)) } 
        });
        t.update(snap.ref, { finalCalculatedScore: final, processedAt: admin.firestore.FieldValue.serverTimestamp() });
        if (bookingId) {
          t.update(db.collection('bookings').doc(bookingId), { status: 'Rated', reviewStatus: 'Completed', updatedAt: admin.firestore.FieldValue.serverTimestamp() });
          const bDoc = await t.get(db.collection('bookings').doc(bookingId));
          if (bDoc.data()?.userId) releaseUserLock(t, db.collection('users').doc(bDoc.data().userId));
        }
      });
    } catch (e) { logger.error('[RATING_TRANS_FAILURE]', e); }
});
