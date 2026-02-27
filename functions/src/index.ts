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
 * دالة مركزية مطهرة لسك الأختام المشفرة (SSOT).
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
 * [SC-430] Sovereign Claims Sync triggers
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
 * [SC-436-GHOST] Sovereign Ghost Watchdog (وكيل مكافحة الأشباح)
 * الجدولة: كل 5 دقائق | المهمة: صيد الرحلات "الميتة سريرياً" قيد التنفيذ.
 * البروتوكول: 88 (تقنين الموارد) + 20 (جهاز المناعة).
 */
export const sovereignGhostWatchdog = onSchedule("*/5 * * * *", async (event) => {
  const db = getDb();
  // عتبة الجمود: 15 دقيقة بدون تحديث أثناء التنفيذ
  const GHOST_THRESHOLD_MS = 15 * 60 * 1000;
  const thresholdDate = admin.firestore.Timestamp.fromMillis(Date.now() - GHOST_THRESHOLD_MS);
  
  try {
    const ghostTrips = await db.collection("trips")
      .where("status", "==", "In-Transit")
      .where("updatedAt", "<", thresholdDate)
      .limit(100) // خنق آمن لمنع الانهيار
      .get();

    if (ghostTrips.empty) return;

    await db.runTransaction(async (transaction) => {
      for (const tripDoc of ghostTrips.docs) {
        const tripData = tripDoc.data();
        const carrierId = tripData.carrierId;

        logger.warn(`[GHOST_DETECTED] Trip ${tripDoc.id} is stagnant. Executing enforcement.`);

        // 1. إعدام الرحلة الشبحية
        transaction.update(tripDoc.ref, {
          status: "Cancelled",
          cancellationReason: "SOV_ERR_GHOST_CARRIER_DETECTED",
          updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });

        // 2. تحرير الناقل من القفل الجغرافي (مع وصمة عار في السجل)
        if (carrierId) {
          transaction.update(db.collection("users").doc(carrierId), {
            currentActiveTripId: null,
            lastGhostViolation: admin.firestore.FieldValue.serverTimestamp()
          });
        }

        // 3. توثيق الجريمة في سجل الرقابة
        const logRef = db.collection("admin_logs").doc();
        transaction.set(logRef, {
          action: "GHOST_ENFORCEMENT",
          targetUserId: carrierId,
          targetTripId: tripDoc.id,
          reason: "Carrier failed to provide location heartbeats while In-Transit.",
          timestamp: admin.firestore.FieldValue.serverTimestamp()
        });
      }
    });

    logger.info(`[GHOST_HUNTER] Cleaned up ${ghostTrips.size} ghost trips.`);
  } catch (error) {
    logger.error("[GHOST_CRISIS] Watchdog engine failed:", error);
  }
});

/**
 * [SC-435-STERILE] Sovereign Digital Burial (حفار القبور السحابي الموحد)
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

    const oldNotifications = await db.collectionGroup("notifications")
      .where("isRead", "==", true)
      .where("createdAt", "<", thresholdDate)
      .limit(200)
      .get();

    oldNotifications.forEach((doc) => {
      batch.delete(doc.ref);
      count++;
    });

    if (count > 0) {
      await batch.commit();
      logger.info(`[SOVEREIGN_BURIAL] Success: Archived and purged ${count} records.`);
    }
  } catch (error) {
    logger.error("[SOVEREIGN_BURIAL_CRISIS] Fatal failure in burial engine:", error);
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
