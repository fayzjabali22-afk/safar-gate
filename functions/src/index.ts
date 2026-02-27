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
 * [SC-438-TRIGGER] Checkpoint Timer Arming
 * يراقب المصافحة الرقمية ويذخر "ساعة الصفر الجنائية".
 */
export const triggerCheckpointTimer = onDocumentUpdated('bookings/{bookingId}', async (event) => {
  const newData = event.data?.after.data();
  const oldData = event.data?.before.data();
  const db = getDb();

  // زناد التفجير: عند تحول الحجز إلى حالة مؤكدة (أو بدأت فعلياً)
  if (newData?.status === 'Confirmed' && oldData?.status !== 'Confirmed') {
    try {
      const tripDoc = await db.collection('trips').doc(newData.tripId).get();
      const tripData = tripDoc.data();
      
      if (!tripData) return;

      const durationHours = tripData.estimatedDurationHours || 4;
      const bufferMinutes = 45;
      const totalDelayMs = (durationHours * 60 + bufferMinutes) * 60 * 1000;
      
      // حساب ساعة الصفر
      const checkpointDeadline = admin.firestore.Timestamp.fromMillis(Date.now() + totalDelayMs);

      await event.data?.after.ref.update({
        checkpointDeadline,
        checkpointStatus: 'ARMED',
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });

      logger.info(`[CHECKPOINT_ARMED] Booking ${event.params.bookingId} scheduled to explode at ${checkpointDeadline.toDate()}`);
    } catch (error) {
      logger.error(`[CHECKPOINT_FAILURE] Failed to arm booking ${event.params.bookingId}`, error);
    }
  }
});

/**
 * [SC-438-EXPLOSION] Checkpoint Explosion Watchdog
 * ينفجر في وجه المسافر لاستجوابه عن حقيقة الرحلة.
 */
export const sovereignCheckpointExplosion = onSchedule("*/10 * * * *", async (event) => {
  const db = getDb();
  const now = admin.firestore.Timestamp.now();

  try {
    const armedCheckpoints = await db.collection("bookings")
      .where("checkpointStatus", "==", "ARMED")
      .where("checkpointDeadline", "<=", now)
      .where("status", "==", "Confirmed") // لم تنتهِ بعد
      .limit(100)
      .get();

    if (armedCheckpoints.empty) return;

    for (const bookingDoc of armedCheckpoints.docs) {
      const bookingData = bookingDoc.data();
      const travelerId = bookingData.userId;

      // 1. وسم الحجز بالحصار الاستجوابي
      await bookingDoc.ref.update({
        checkpointStatus: 'AWAITING_RESPONSE',
        awaiting_checkpoint_response: true,
        stagnationStartTime: admin.firestore.FieldValue.serverTimestamp()
      });

      // 2. إطلاق صاروخ الإشعار (FCM)
      const userDoc = await db.collection('users').doc(travelerId).get();
      const tokens = userDoc.data()?.fcmTokens || [];

      if (tokens.length > 0) {
        const message = {
          notification: {
            title: "إشعار سيادي: نقطة تفتيش ⏱️",
            body: "انقضى وقت الرحلة المقدر. هل بدأت الرحلة فعلاً أم أن هناك مشكلة؟ يرجى الرد فوراً."
          },
          tokens: tokens,
        };
        await admin.messaging().sendEachForMulticast(message);
        logger.warn(`[CHECKPOINT_EXPLODED] Interrogation sent to Traveler ${travelerId}`);
      }
    }
  } catch (error) {
    logger.error("[CHECKPOINT_CRISIS] Watchdog failed to explode:", error);
  }
});

/**
 * [SC-438-ESCALATE] Investigation Escalator
 * يحول الرحلات الصامتة إلى لجنة التحقيق ويجمد الأرصدة.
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

    await db.runTransaction(async (transaction) => {
      for (const bookingDoc of silentBookings.docs) {
        const bData = bookingDoc.data();
        
        // 1. تحويل الحجز للتحقيق
        transaction.update(bookingDoc.ref, {
          status: 'Cancelled',
          cancellationReason: 'SOV_ERR_INVESTIGATION_REQUIRED',
          checkpointStatus: 'ESCALATED_TO_ADMIN'
        });

        // 2. تجميد الناقل احترازياً
        if (bData.carrierId) {
          transaction.update(db.collection('users').doc(bData.carrierId), {
            isFinancialFrozen: true,
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
          });
        }

        // 3. توثيق الجريمة في سجل الرقابة
        const logRef = db.collection("admin_logs").doc();
        transaction.set(logRef, {
          action: "FRAUD_INVESTIGATION_INITIATED",
          targetBookingId: bookingDoc.id,
          targetCarrierId: bData.carrierId,
          reason: "Traveler failed to respond to checkpoint interrogation within 12h.",
          timestamp: admin.firestore.FieldValue.serverTimestamp()
        });
      }
    });

    logger.error(`[FRAUD_DETECTOR] Escalated ${silentBookings.size} silent bookings to investigation.`);
  } catch (error) {
    logger.error("[INVESTIGATION_CRISIS] Escalator failed:", error);
  }
});

/**
 * [SC-438-API] submitCheckpointResponse
 * بوابة الرد على الاستجواب للمسافر.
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
        // فك الحصار: المسافر أكد الركوب
        transaction.update(bookingRef, {
          checkpointStatus: 'VERIFIED_BY_USER',
          awaiting_checkpoint_response: false,
          updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });
      } else {
        // إثبات الجريمة: المسافر ينكر الركوب
        transaction.update(bookingRef, {
          checkpointStatus: 'FRAUD_REPORTED',
          status: 'Cancelled',
          cancellationReason: 'USER_REPORTED_NO_BOARDING'
        });
        
        // تجميد فوري للناقل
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

    await db.runTransaction(async (transaction) => {
      for (const tripDoc of ghostTrips.docs) {
        const tripData = tripDoc.data();
        const carrierId = tripData.carrierId;

        transaction.update(tripDoc.ref, {
          status: "Cancelled",
          cancellationReason: "SOV_ERR_GHOST_CARRIER_DETECTED",
          updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });

        if (carrierId) {
          transaction.update(db.collection("users").doc(carrierId), {
            currentActiveTripId: null,
            lastGhostViolation: admin.firestore.FieldValue.serverTimestamp()
          });
        }

        const logRef = db.collection("admin_logs").doc();
        transaction.set(logRef, {
          action: "GHOST_ENFORCEMENT",
          targetUserId: carrierId,
          targetTripId: tripDoc.id,
          reason: "Carrier failed to provide heartbeats while In-Transit.",
          timestamp: admin.firestore.FieldValue.serverTimestamp()
        });
      }
    });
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

    deadTrips.forEach((doc) => {
      logger.info(`[ARCHIVE_EXTRACTION] ID: ${doc.id}, Data: ${JSON.stringify(doc.data())}`);
      batch.delete(doc.ref);
      count++;
    });

    if (count > 0) {
      await batch.commit();
      logger.info(`[SOVEREIGN_BURIAL] Success: Archived and purged ${count} records.`);
    }
  } catch (error) {
    logger.error("[SOVEREIGN_BURIAL_CRISIS] Fatal failure:", error);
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

/**
 * [TAB-FIREBASE] Atomic Booking Confirmation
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
            if (!bookingDoc.exists) throw new HttpsError('not-found', 'SOV_ERR_BOOKING_NOT_FOUND');
            t.update(bookingRef, { status: 'Pending-Payment', updatedAt: admin.firestore.FieldValue.serverTimestamp() });
        });
        return { success: true };
    } catch (error: any) { 
        logger.error(`[SC-433] acceptBookingSafe Failed for ${bookingId}`, error);
        throw new HttpsError('internal', error.message || 'SOV_ERR_INTERNAL_CRISIS'); 
    }
});
