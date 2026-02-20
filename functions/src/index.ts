'use server';
import * as admin from 'firebase-admin';
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import { onSchedule } from "firebase-functions/v2/scheduler";

/**
 * [SC-406] Fast-Boot Engine (Lazy Initialization)
 * Minimizes memory footprint and Cold Start latency by initializing 
 * services only when a trigger occurs. 
 */
const getDb = () => {
  if (!admin.apps.length) {
    admin.initializeApp();
  }
  return admin.firestore();
};

/**
 * [SC-422] The Sovereign Daily Sweeper
 * Automated purge of dead records (Trips & Notifications) older than 72h.
 * Protocol 3/3: Resource Protection through Batching and Limits.
 * Schedule: Every day at 03:00 AM.
 */
export const sovereignDailySweeper = onSchedule("0 3 * * *", async (event) => {
  const db = getDb();
  const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;
  const thresholdDate = admin.firestore.Timestamp.fromMillis(Date.now() - THREE_DAYS_MS);

  const batch = db.batch();
  let count = 0;

  try {
    // 1. Purge Expired/Cancelled Trips updated > 3 days ago
    const expiredTrips = await db.collection("trips")
      .where("status", "in", ["Completed", "Cancelled"])
      .where("updatedAt", "<", thresholdDate)
      .limit(200)
      .get();

    expiredTrips.forEach((doc) => {
      batch.delete(doc.ref);
      count++;
    });

    // 2. Purge Read Notifications created > 3 days ago (across all users)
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
      console.log(`[SC-422] Sovereign Sweeper: Successfully eradicated ${count} dead records.`);
    } else {
      console.log("[SC-422] Sovereign Sweeper: No dead records found today.");
    }
  } catch (error) {
    console.error("[SC-422] Sovereign Sweeper Crisis:", error);
  }
});

/**
 * [SC-403] Sovereign Trust Shield Math
 * Atomic transaction to calculate multi-dimensional ratings and trends.
 * [SC-408] Document Lock Release: Updates reviewStatus to 'Completed' at the end.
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

        const getTrend = (newVal: number, oldVal: number): 'up' | 'down' | 'stable' => {
            if (newVal > oldVal + 0.5) return 'up';
            if (newVal < oldVal - 0.5) return 'down';
            return 'stable';
        };

        const trends = {
          price: getTrend(priceScore, oldStats.priceScore),
          driving: getTrend(drivingScore, oldStats.drivingScore),
          vehicle: getTrend(vehicleScore, oldStats.vehicleScore),
          service: getTrend(serviceScore, oldStats.serviceScore),
        };

        const totalScore100 = (priceScore * 0.35) + (drivingScore * 0.25) + (vehicleScore * 0.20) + (serviceScore * 0.20);
        const finalRatingValue = parseFloat(((totalScore100 / 100) * 5).toFixed(2));

        let newTier = 'BRONZE';
        if (finalRatingValue >= 4.8 && newCount > 50) newTier = 'PLATINUM';
        else if (finalRatingValue >= 4.5 && newCount > 20) newTier = 'GOLD';
        else if (finalRatingValue >= 4.0 && newCount > 10) newTier = 'SILVER';

        t.update(carrierRef, {
          ratingStats: {
            average: finalRatingValue,
            count: newCount,
            tier: newTier,
            priceScore: parseFloat(priceScore.toFixed(1)),
            drivingScore: parseFloat(drivingScore.toFixed(1)),
            vehicleScore: parseFloat(vehicleScore.toFixed(1)),
            serviceScore: parseFloat(serviceScore.toFixed(1)),
            trends: trends
          },
        });

        t.update(snap.ref, {
          finalCalculatedScore: finalRatingValue,
          processedAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        // [SC-408] Sovereign Unlock: Finalize both statuses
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
      console.error('[SC-403] Sovereign Judgment Failed:', error);
    }
  }
);

/**
 * [TAB-FIREBASE] New Offer Dispatcher
 */
export const onNewOffer = onDocumentCreated('trips/{tripId}/offers/{offerId}', async (event) => {
    const snap = event.data;
    if (!snap) return;
    const db = getDb();
    const offer = snap.data();
    const { tripId } = event.params;
    try {
      const tripSnap = await db.collection('trips').doc(tripId).get();
      const trip = tripSnap.data();
      if (!trip?.userId) return;
      await db.collection('users').doc(trip.userId).collection('notifications').add({
          type: 'new_offer',
          title: 'عرض سعر جديد! 🏷️',
          message: `تلقيت عرضاً بقيمة ${offer.price} ${offer.currency} لرحلتك.`,
          isRead: false,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
          link: '/history',
          userId: trip.userId,
      });
    } catch (e) { console.error(e); }
});

/**
 * [TAB-FIREBASE] Atomic Booking Confirmation
 */
export const acceptBookingSafe = onCall(async (request) => {
    if (request.auth?.token.role !== 'carrier') throw new HttpsError('permission-denied', 'Carrier only.');
    const { bookingId } = request.data;
    const db = getDb();
    try {
        await db.runTransaction(async (t) => {
            const bookingRef = db.collection('bookings').doc(bookingId);
            const bookingDoc = await t.get(bookingRef);
            if (!bookingDoc.exists) throw new HttpsError('not-found', 'No booking.');
            t.update(bookingRef, { status: 'Pending-Payment', updatedAt: admin.firestore.FieldValue.serverTimestamp() });
        });
        return { success: true };
    } catch (error: any) { throw new HttpsError('internal', error.message); }
});