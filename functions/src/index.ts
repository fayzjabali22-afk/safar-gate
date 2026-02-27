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
 * [SC-440] Law 081: acceptOfferSafe (The Atomic Handshake)
 * [SC-443-HARDENED] Enforcing 'One Active Trip Rule' for both Carrier and Traveler.
 */
export const acceptOfferSafe = onCall(async (request) => {
  const { tripId, offerId } = request.data;
  const uid = request.auth?.uid;

  if (!uid) throw new HttpsError('unauthenticated', 'SOV_ERR_AUTH_EXPIRED');

  const db = getDb();
  const tripRef = db.collection('trips').doc(tripId);
  const offerRef = tripRef.collection('offers').doc(offerId);

  try {
    return await db.runTransaction(async (t) => {
      const tripDoc = await t.get(tripRef);
      const offerDoc = await t.get(offerRef);
      const travelerRef = db.collection('users').doc(uid);
      const travelerDoc = await t.get(travelerRef);

      if (!tripDoc.exists) throw new Error('TRIP_NOT_FOUND');
      if (!offerDoc.exists) throw new Error('OFFER_NOT_FOUND');

      const tripData = tripDoc.data();
      const offerData = offerDoc.data();
      const carrierId = offerData?.carrierId;

      if (tripData?.userId !== uid) throw new Error('UNAUTHORIZED_ACTION');
      if (tripData?.status !== 'Awaiting-Offers') throw new Error('TRIP_ALREADY_CLOSED');
      if (offerData?.status !== 'Pending') throw new Error('OFFER_NOT_PENDING');

      // [SC-444] Traveler Busy Check: Ensure the person accepting the offer isn't already active
      if (travelerDoc.data()?.currentActiveTripId) {
        throw new Error('SOV_ERR_ONE_TRIP_RULE');
      }

      // [SC-443] Carrier Busy Check
      const carrierRef = db.collection('users').doc(carrierId);
      const carrierDoc = await t.get(carrierRef);
      if (carrierDoc.data()?.currentActiveTripId) {
        throw new Error('SOV_ERR_ONE_TRIP_RULE_CARRIER');
      }

      // Atomic Handshake: assign carrier and lock BOTH profiles
      t.update(tripRef, {
        status: 'Pending-Carrier-Confirmation',
        carrierId: carrierId,
        carrierName: offerData?.carrierName || 'ناقل سفريات',
        acceptedOfferId: offerId,
        price: offerData?.price,
        currency: offerData?.currency || 'JOD',
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });

      t.update(offerRef, { 
        status: 'Accepted',
        updatedAt: admin.firestore.FieldValue.serverTimestamp() 
      });

      // Lock Carrier
      t.update(carrierRef, {
        currentActiveTripId: tripId,
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });

      // [SC-444] Lock Traveler
      t.update(travelerRef, {
        currentActiveTripId: tripId,
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });

      const logRef = db.collection("admin_logs").doc();
      t.set(logRef, {
        action: "ATOMIC_HANDSHAKE_EXECUTED",
        tripId,
        offerId,
        travelerId: uid,
        carrierId: carrierId,
        timestamp: admin.firestore.FieldValue.serverTimestamp()
      });

      return { success: true };
    });
  } catch (error: any) {
    logger.error(`[LAW_081_CRISIS] Handshake Failed for trip ${tripId}`, error);
    throw new HttpsError('internal', error.message || 'SOV_ERR_INTERNAL_CRISIS');
  }
});

/**
 * [TAB-FIREBASE] Atomic Booking Confirmation
 * [SC-444] Hardened to prevent traveler from having multiple confirmed bookings.
 */
export const acceptBookingSafe = onCall(async (request) => {
    if (request.auth?.token.role !== 'carrier') {
        throw new HttpsError('permission-denied', 'SOV_ERR_AUTH_CARRIER_ONLY');
    }
    const { bookingId } = request.data;
    const db = getDb();
    try {
        await db.runTransaction(async (t) => {
            const bookingRef = db.collection('bookings').doc(bookingId);
            const bookingDoc = await t.get(bookingRef);
            if (!bookingDoc.exists) throw new Error('BOOKING_NOT_FOUND');
            
            const bData = bookingDoc.data();
            const travelerId = bData?.userId;
            const travelerRef = db.collection('users').doc(travelerId);
            const travelerDoc = await t.get(travelerRef);

            // [SC-444] Traveler Sovereign Check: Prevent confirmation if traveler is already committed
            if (travelerDoc.data()?.currentActiveTripId) {
                throw new Error('SOV_ERR_TRAVELER_BUSY');
            }

            const tripId = bData?.tripId;
            const requestedSeats = bData?.seats || 0;
            const tripRef = db.collection('trips').doc(tripId);
            const tripDoc = await t.get(tripRef);
            
            if (!tripDoc.exists) throw new Error('TRIP_NOT_FOUND');
            if ((tripDoc.data()?.availableSeats || 0) < requestedSeats) {
                throw new Error('INSUFFICIENT_SEATS');
            }

            t.update(bookingRef, { status: 'Pending-Payment', updatedAt: admin.firestore.FieldValue.serverTimestamp() });
            t.update(tripRef, { 
                availableSeats: admin.firestore.FieldValue.increment(-requestedSeats),
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
            });

            // [SC-444] Seal traveler to this trip
            t.update(travelerRef, {
                currentActiveTripId: tripId,
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
            });
        });
        return { success: true };
    } catch (error: any) { 
        logger.error(`[SC-442] acceptBookingSafe Failure: ${bookingId}`, error);
        throw new HttpsError('internal', error.message || 'SOV_ERR_INTERNAL_CRISIS'); 
    }
});

/**
 * [SC-438-TRIGGER] Checkpoint Timer Arming
 */
export const triggerCheckpointTimer = onDocumentUpdated('bookings/{bookingId}', async (event) => {
  const newData = event.data?.after.data();
  const oldData = event.data?.before.data();
  const db = getDb();

  if (newData?.status === 'Confirmed' && oldData?.status !== 'Confirmed') {
    try {
      const tripDoc = await db.collection('trips').doc(newData.tripId).get();
      const tripData = tripDoc.data();
      if (!tripData) return;

      const durationHours = tripData.estimatedDurationHours || 4;
      const bufferMinutes = 45;
      const totalDelayMs = (durationHours * 60 + bufferMinutes) * 60 * 1000;
      const checkpointDeadline = admin.firestore.Timestamp.fromMillis(Date.now() + totalDelayMs);

      await event.data?.after.ref.update({
        checkpointDeadline,
        checkpointStatus: 'ARMED',
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });

      logger.info(`[CHECKPOINT_ARMED] Booking ${event.params.bookingId} set for ${checkpointDeadline.toDate()}`);
    } catch (error) {
      logger.error(`[CHECKPOINT_FAILURE] Booking ${event.params.bookingId}`, error);
    }
  }
});

/**
 * [SC-438-EXPLOSION] Checkpoint Watchdog
 */
export const sovereignCheckpointExplosion = onSchedule("*/10 * * * *", async (event) => {
  const db = getDb();
  const now = admin.firestore.Timestamp.now();

  try {
    const armedCheckpoints = await db.collection("bookings")
      .where("checkpointStatus", "==", "ARMED")
      .where("checkpointDeadline", "<=", now)
      .where("status", "==", "Confirmed")
      .limit(100)
      .get();

    if (armedCheckpoints.empty) return;

    const batch = db.batch();
    const messagingPromises: Promise<any>[] = [];

    for (const bookingDoc of armedCheckpoints.docs) {
      const bookingData = bookingDoc.data();
      const travelerId = bookingData.userId;

      batch.update(bookingDoc.ref, {
        checkpointStatus: 'AWAITING_RESPONSE',
        awaiting_checkpoint_response: true,
        stagnationStartTime: admin.firestore.FieldValue.serverTimestamp()
      });

      const userDoc = await db.collection('users').doc(travelerId).get();
      const tokens = userDoc.data()?.fcmTokens || [];

      if (tokens.length > 0) {
        messagingPromises.push(admin.messaging().sendEachForMulticast({
          notification: { title: "إشعار سيادي: نقطة تفتيش ⏱️", body: "انقضى وقت الرحلة المقدر. هل بدأت الرحلة فعلاً؟ يرجى الرد فوراً." },
          tokens: tokens,
        }));
      }
    }

    await batch.commit();
    await Promise.all(messagingPromises);
    logger.info(`[CHECKPOINT_EXPLODED] Interrogated ${armedCheckpoints.size} travelers.`);
  } catch (error) {
    logger.error("[CHECKPOINT_CRISIS] Watchdog failed:", error);
  }
});

/**
 * [SC-438-ESCALATE] Investigation Escalator
 */
export const sovereignInvestigationEscalator = onSchedule("0 */2 * * *", async (event) => {
  const db = getDb();
  const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000;
  const threshold = admin.firestore.Timestamp.fromMillis(Date.now() - TWELVE_HOURS_MS);

  try {
    const silentBookings = await db.collection("bookings")
      .where("checkpointStatus", "==", "AWAITING_RESPONSE")
      .where("stagnationStartTime", "<=", threshold)
      .limit(50)
      .get();

    if (silentBookings.empty) return;

    const batch = db.batch();

    for (const bookingDoc of silentBookings.docs) {
      const bData = bookingDoc.data();
      
      batch.update(bookingDoc.ref, {
        status: 'Cancelled',
        cancellationReason: 'SOV_ERR_INVESTIGATION_REQUIRED',
        checkpointStatus: 'ESCALATED_TO_ADMIN'
      });

      if (bData.carrierId) {
        batch.update(db.collection('users').doc(bData.carrierId), {
          isFinancialFrozen: true,
          updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });
      }

      const logRef = db.collection("admin_logs").doc();
      batch.set(logRef, {
        action: "FRAUD_INVESTIGATION_INITIATED",
        targetBookingId: bookingDoc.id,
        targetCarrierId: bData.carrierId || null,
        reason: "Traveler failed to respond within 12h.",
        timestamp: admin.firestore.FieldValue.serverTimestamp()
      });
    }

    await batch.commit();
    logger.warn(`[FRAUD_DETECTOR] Escalated ${silentBookings.size} silent bookings.`);
  } catch (error) {
    logger.error("[INVESTIGATION_CRISIS] Escalator failed:", error);
  }
});

/**
 * [SC-438-API] submitCheckpointResponse
 */
export const submitCheckpointResponse = onCall(async (request) => {
  const { bookingId, didBoard } = request.data;
  const uid = request.auth?.uid;

  if (!uid) throw new HttpsError('unauthenticated', 'SOV_ERR_AUTH_EXPIRED');

  const db = getDb();
  const bookingRef = db.collection('bookings').doc(bookingId);

  try {
    await db.runTransaction(async (transaction) => {
      const bDoc = await transaction.get(bookingRef);
      if (!bDoc.exists) throw new Error('NOT_FOUND');
      if (bDoc.data()?.userId !== uid) throw new Error('UNAUTHORIZED');

      if (didBoard) {
        transaction.update(bookingRef, {
          checkpointStatus: 'VERIFIED_BY_USER',
          awaiting_checkpoint_response: false,
          updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });
      } else {
        transaction.update(bookingRef, {
          checkpointStatus: 'FRAUD_REPORTED',
          status: 'Cancelled',
          cancellationReason: 'USER_REPORTED_NO_BOARDING'
        });
        
        const carrierId = bDoc.data()?.carrierId;
        if (carrierId) {
          transaction.update(db.collection('users').doc(carrierId), {
            isFinancialFrozen: true,
            isDeactivated: true
          });
        }
      }
    });
    return { success: true };
  } catch (error: any) {
    logger.error(`[CHECKPOINT_RESPONSE_ERR] ${bookingId}`, error);
    throw new HttpsError('internal', 'SOV_ERR_INTERNAL_CRISIS');
  }
});

/**
 * [SC-436-GHOST] Sovereign Ghost Watchdog
 */
export const sovereignGhostWatchdog = onSchedule("*/5 * * * *", async (event) => {
  const db = getDb();
  const GHOST_THRESHOLD_MS = 15 * 60 * 1000;
  const thresholdDate = admin.firestore.Timestamp.fromMillis(Date.now() - GHOST_THRESHOLD_MS);
  
  try {
    const ghostTrips = await db.collection("trips")
      .where("status", "==", "In-Transit")
      .where("updatedAt", "<", thresholdDate)
      .limit(100)
      .get();

    if (ghostTrips.empty) return;

    const batch = db.batch();

    for (const tripDoc of ghostTrips.docs) {
      const tripData = tripDoc.data();
      const carrierId = tripData.carrierId;

      batch.update(tripDoc.ref, {
        status: "Cancelled",
        cancellationReason: "SOV_ERR_GHOST_CARRIER_DETECTED",
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });

      if (carrierId) {
        batch.update(db.collection("users").doc(carrierId), {
          currentActiveTripId: null,
          lastGhostViolation: admin.firestore.FieldValue.serverTimestamp()
        });
      }

      const logRef = db.collection("admin_logs").doc();
      batch.set(logRef, {
        action: "GHOST_ENFORCEMENT",
        targetUserId: carrierId || null,
        targetTripId: tripDoc.id,
        reason: "No heartbeats while In-Transit.",
        timestamp: admin.firestore.FieldValue.serverTimestamp()
      });
    }
    await batch.commit();
  } catch (error) {
    logger.error("[GHOST_CRISIS] Watchdog engine failed:", error);
  }
});

/**
 * [SC-435-STERILE] Sovereign Digital Burial
 */
export const sovereignDigitalBurial = onSchedule("0 0 * * *", async (event) => {
  const db = getDb();
  const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
  const thresholdDate = admin.firestore.Timestamp.fromMillis(Date.now() - THIRTY_DAYS_MS);
  const batch = db.batch();
  let count = 0;

  try {
    const deadTrips = await db.collection("trips")
      .where("status", "in", ["Completed", "Cancelled"])
      .where("updatedAt", "<", thresholdDate)
      .limit(500)
      .get();

    for (const tripDoc of deadTrips.docs) {
      const offers = await tripDoc.ref.collection('offers').get();
      offers.forEach(o => batch.delete(o.ref));
      batch.delete(tripDoc.ref);
      count++;
    }

    if (count > 0) {
      await batch.commit();
      logger.info(`[SOVEREIGN_BURIAL] Purged ${count} records.`);
    }
  } catch (error) {
    logger.error("[SOVEREIGN_BURIAL_CRISIS] failure:", error);
  }
});

/**
 * [SC-403] Sovereign Trust Shield Math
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
      const newPriceVal = details?.priceAdherence ? 100 : 0;
      const newVehicleVal = details?.vehicleMatch ? 100 : 0;
      const newDrivingVal = ((details?.drivingQuality || 5) / 5) * 100;
      const newServiceVal = ((details?.serviceStars || 5) / 5) * 100;

      await db.runTransaction(async (t) => {
        const carrierDoc = await t.get(carrierRef);
        if (!carrierDoc.exists) return;
        const oldStats = carrierDoc.data()?.ratingStats || { average: 0, count: 0, priceScore: 100, drivingScore: 100, vehicleScore: 100, serviceScore: 100 };
        const newCount = oldStats.count + 1;
        const priceScore = ((oldStats.priceScore * oldStats.count) + newPriceVal) / newCount;
        const drivingScore = ((oldStats.drivingScore * oldStats.count) + newDrivingVal) / newCount;
        const vehicleScore = ((oldStats.vehicleScore * oldStats.count) + newVehicleVal) / newCount;
        const serviceScore = ((oldStats.serviceScore * oldStats.count) + newServiceVal) / newCount;
        const totalScore100 = (priceScore * 0.35) + (drivingScore * 0.25) + (vehicleScore * 0.20) + (serviceScore * 0.20);
        const finalRatingValue = parseFloat(((totalScore100 / 100) * 5).toFixed(2));

        t.update(carrierRef, {
          ratingStats: {
            average: finalRatingValue, count: newCount,
            priceScore: parseFloat(priceScore.toFixed(1)), drivingScore: parseFloat(drivingScore.toFixed(1)),
            vehicleScore: parseFloat(vehicleScore.toFixed(1)), serviceScore: parseFloat(serviceScore.toFixed(1))
          },
        });
        t.update(snap.ref, { finalCalculatedScore: finalRatingValue, processedAt: admin.firestore.FieldValue.serverTimestamp() });
        if (bookingId) {
          t.update(db.collection('bookings').doc(bookingId), { status: 'Rated', reviewStatus: 'Completed', updatedAt: admin.firestore.FieldValue.serverTimestamp() });
        }
      });
    } catch (error) {
      logger.error('[SC-403] Judgment Failed:', error);
    }
});
