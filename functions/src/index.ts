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
  if (!admin.apps.length) {
    admin.initializeApp();
  }
  return admin.firestore();
};

const getAuth = () => {
  if (!admin.apps.length) {
    admin.initializeApp();
  }
  return admin.auth();
};

/**
 * [SC-430] Sovereign Claims Sync (Order #1)
 * Triggers whenever a user profile is created or updated to inject the 'role' 
 * into the Auth Custom Claims for Zero-Trust security.
 */
export const syncUserRoleToClaims = onDocumentUpdated('users/{userId}', async (event) => {
    const newData = event.data?.after.data();
    const oldData = event.data?.before.data();
    
    if (newData?.role === oldData?.role) return; // No change in role

    const userId = event.params.userId;
    const auth = getAuth();

    try {
        await auth.setCustomUserClaims(userId, { role: newData?.role });
        logger.info(`[SC-430] Claims Updated: User ${userId} now has role ${newData?.role}`);
    } catch (error) {
        // [SC-433] Immune System 20: No silent errors
        logger.error(`[SC-430] Critical: Failed to sync claims for ${userId}`, error);
    }
});

export const syncUserRoleOnCreate = onDocumentCreated('users/{userId}', async (event) => {
    const data = event.data?.data();
    if (!data?.role) return;

    const userId = event.params.userId;
    const auth = getAuth();

    try {
        await auth.setCustomUserClaims(userId, { role: data.role });
        logger.info(`[SC-430] Initial Claims Set: User ${userId} as ${data.role}`);
    } catch (error) {
        logger.error(`[SC-430] Critical: Failed initial claims set for ${userId}`, error);
    }
});

/**
 * [SC-422] The Sovereign Daily Sweeper
 */
export const sovereignDailySweeper = onSchedule("0 3 * * *", async (event) => {
  const db = getDb();
  const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;
  const thresholdDate = admin.firestore.Timestamp.fromMillis(Date.now() - THREE_DAYS_MS);

  const batch = db.batch();
  let count = 0;

  try {
    const expiredTrips = await db.collection("trips")
      .where("status", "in", ["Completed", "Cancelled"])
      .where("updatedAt", "<", thresholdDate)
      .limit(200)
      .get();

    expiredTrips.forEach((doc) => {
      batch.delete(doc.ref);
      count++;
    });

    const readNotifications = await db.collectionGroup("notifications")
      .where("isRead", "==", true)
      .where("createdAt", "<", thresholdDate)
      .limit(200)
      .get();

    readNotifications.forEach((doc) => {
      batch.delete(doc.ref);
      count++;
    });

    if (count > 0) {
      await batch.commit();
      logger.info(`[SC-422] Sweeper: Successfully eradicated ${count} dead records.`);
    }
  } catch (error) {
    logger.error("[SC-422] Sweeper Crisis:", error);
  }
});

/**
 * [SC-403] Sovereign Trust Shield Math
 */
export const onRatingCreated = onDocumentCreated(
  'ratings/{ratingId}',
  async (event) => {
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

        const carrierData = carrierDoc.data();
        const oldStats = carrierData?.ratingStats || { 
          average: 0, count: 0, 
          priceScore: 100, drivingScore: 100, vehicleScore: 100, serviceScore: 100 
        };

        const newCount = oldStats.count + 1;
        const priceScore = ((oldStats.priceScore * oldStats.count) + newPriceVal) / newCount;
        const drivingScore = ((oldStats.drivingScore * oldStats.count) + newDrivingVal) / newCount;
        const vehicleScore = ((oldStats.vehicleScore * oldStats.count) + newVehicleVal) / newCount;
        const serviceScore = ((oldStats.serviceScore * oldStats.count) + newServiceVal) / newCount;

        const totalScore100 = (priceScore * 0.35) + (drivingScore * 0.25) + (vehicleScore * 0.20) + (serviceScore * 0.20);
        const finalRatingValue = parseFloat(((totalScore100 / 100) * 5).toFixed(2));

        t.update(carrierRef, {
          ratingStats: {
            average: finalRatingValue,
            count: newCount,
            priceScore: parseFloat(priceScore.toFixed(1)),
            drivingScore: parseFloat(drivingScore.toFixed(1)),
            vehicleScore: parseFloat(vehicleScore.toFixed(1)),
            serviceScore: parseFloat(serviceScore.toFixed(1))
          },
        });

        t.update(snap.ref, {
          finalCalculatedScore: finalRatingValue,
          processedAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        if (bookingId) {
          const bookingRef = db.collection('bookings').doc(bookingId);
          t.update(bookingRef, { 
            status: 'Rated', 
            reviewStatus: 'Completed',
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
          });
        }
      });
    } catch (error) {
      logger.error('[SC-403] Judgment Failed:', error);
    }
  }
);

/**
 * [TAB-FIREBASE] Atomic Booking Confirmation
 */
export const acceptBookingSafe = onCall(async (request) => {
    // [SC-431] Dictionary Check: Using Claims instead of DB reads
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
