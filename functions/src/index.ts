
import * as admin from "firebase-admin";
import { onDocumentCreated, onDocumentUpdated } from "firebase-functions/v2/firestore";
import { onCall, HttpsError } from "firebase-functions/v2/https";

/**
 * @file functions/src/index.ts
 * @description THE PURE SOVEREIGN CLOUD BRAIN (SC-515 STERILIZED)
 * Implements "Self-Healing Temporal Release", "Atomic Capacity Guard", 
 * and "Neutral Broker Notifications". All redundant logic purged.
 */

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();
const messaging = admin.messaging();

/**
 * @helper isTripStale
 * @description Central logic to check trip expiration (+4h sovereign buffer).
 */
function isTripStale(tripData: any): boolean {
    if (!tripData.departureDate || !tripData.estimatedDurationHours) return false;
    const departure = new Date(tripData.departureDate);
    const bufferHours = Number(tripData.estimatedDurationHours) + 4;
    const expiry = new Date(departure.getTime() + (bufferHours * 3600000));
    return new Date() > expiry;
}

/**
 * @helper sendNeutralNotification
 * @description Injects the Neutral Broker mandate into the user's inbox.
 */
async function sendNeutralNotification(userId: string, tripId: string) {
    const notifRef = db.collection('users').doc(userId).collection('notifications').doc();
    await notifRef.set({
        type: 'rating_request',
        title: '⚖️ سفريات - إشعار إغلاق الرحلة',
        message: 'عزيزي المسافر، بناءً على السجل الزمني، تم إغلاق الرحلة. بصفتنا وسيطاً محايداً، رأيك هو الضامن لجودة المنصة. نرجو توثيق تجربتك وتقييم الناقل بإنصاف.',
        isRead: false,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        link: '/history',
        userId: userId,
        relatedId: tripId
    });
}

// 1. New Offer Sensor
export const onNewOffer = onDocumentCreated(
  "trips/{tripId}/offers/{offerId}",
  async (event) => {
    const offer = event.data?.data();
    if (!offer) return;
    try {
      const tripSnap = await db.collection('trips').doc(event.params.tripId).get();
      const trip = tripSnap.data();
      if (!trip?.userId) return;

      const userSnap = await db.collection('users').doc(trip.userId).get();
      const tokens = userSnap.data()?.fcmTokens || [];

      await db.collection('users').doc(trip.userId).collection('notifications').add({
        type: 'new_offer',
        title: 'عرض سعر جديد! 🏷️',
        message: `لقد تلقيت عرضاً بقيمة ${offer.price} ${offer.currency} لرحلتك.`,
        isRead: false,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        link: '/history',
        userId: trip.userId,
        relatedId: event.params.offerId,
      });

      if (tokens.length > 0) {
        await messaging.sendEachForMulticast({
          tokens,
          notification: { title: 'عرض سعر جديد! 🏷️', body: `تم تقديم عرض بقيمة ${offer.price} ${offer.currency}.` },
          data: { tripId: event.params.tripId, link: '/history' }
        });
      }
    } catch (error) {
      console.error('[onNewOffer Error]', error);
    }
  }
);

// 2. Trip Lifecycle & Auto-Release Hub
export const onTripUpdated = onDocumentUpdated(
  'trips/{tripId}',
  async (event) => {
    const before = event.data?.before.data();
    const after = event.data?.after.data();
    if (!before || !after || before.status === after.status) return;

    // ATOMIC LOCK RELEASE
    if (after.status === 'Completed' || after.status === 'Cancelled') {
        const carrierId = after.carrierId;
        if (carrierId) {
            const carrierRef = db.collection('users').doc(carrierId);
            const carrierSnap = await carrierRef.get();
            if (carrierSnap.exists() && carrierSnap.data()?.currentActiveTripId === event.params.tripId) {
                await carrierRef.update({ currentActiveTripId: null, updatedAt: admin.firestore.FieldValue.serverTimestamp() });
            }
        }
    }

    // NEUTRAL BROKER NOTIFICATION PULSE
    if (after.status === 'Completed') {
        const bookingsSnap = await db.collection('bookings').where('tripId', '==', event.params.tripId).where('status', '==', 'Confirmed').get();
        const promises = bookingsSnap.docs.map(doc => sendNeutralNotification(doc.data().userId, event.params.tripId));
        await Promise.all(promises);
    }
  }
);

// 3. THE ATOMIC HANDOVER (Capacity Guard + Self-Healing)
export const acceptTransferSovereign = onCall(async (request) => {
  if (request.auth?.token.role !== 'carrier') throw new HttpsError('permission-denied', 'Carrier only.');
  
  const { transferRequestId } = request.data;
  const newCarrierId = request.auth.uid;

  return db.runTransaction(async (t) => {
    const reqRef = db.collection('transferRequests').doc(transferRequestId);
    const reqSnap = await t.get(reqRef);
    if (!reqSnap.exists || reqSnap.data()?.status !== 'pending') throw new HttpsError('failed-precondition', 'INVALID_REQUEST');

    const reqData = reqSnap.data()!;
    const newCarrierRef = db.collection('users').doc(newCarrierId);
    const newCarrierSnap = await t.get(newCarrierRef);
    const newCarrierProfile = newCarrierSnap.data()!;
    
    // CAPACITY GUARD
    if ((newCarrierProfile.vehicleCapacity || 0) < (reqData.tripDetails.passengerCount || 0)) {
        throw new HttpsError('failed-precondition', 'INSUFFICIENT_CAPACITY');
    }

    // SELF-HEALING: Auto-release if existing lock is stale
    if (newCarrierProfile.currentActiveTripId) {
        const activeTripSnap = await t.get(db.collection('trips').doc(newCarrierProfile.currentActiveTripId));
        if (activeTripSnap.exists() && isTripStale(activeTripSnap.data())) {
            t.update(activeTripSnap.ref, { status: 'Completed', autoClosed: true, completedBy: 'SYSTEM_TRANSFER_OVERRIDE' });
        } else {
            throw new HttpsError('failed-precondition', 'CARRIER_BUSY');
        }
    }

    const tripId = reqData.originalTripId;
    const oldCarrierRef = db.collection('users').doc(reqData.fromCarrierId);

    t.update(db.collection('trips').doc(tripId), { 
      carrierId: newCarrierId, 
      transferStatus: 'Transferred',
      originalCarrierId: reqData.fromCarrierId,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    t.update(oldCarrierRef, { currentActiveTripId: null, updatedAt: admin.firestore.FieldValue.serverTimestamp() });
    t.update(newCarrierRef, { currentActiveTripId: tripId, updatedAt: admin.firestore.FieldValue.serverTimestamp() });
    t.update(reqRef, { status: 'accepted', updatedAt: admin.firestore.FieldValue.serverTimestamp() });

    const bookingsSnap = await db.collection('bookings').where('tripId', '==', tripId).where('status', '==', 'Confirmed').get();
    bookingsSnap.forEach(doc => t.update(doc.ref, { carrierId: newCarrierId, updatedAt: admin.firestore.FieldValue.serverTimestamp() }));

    return { success: true };
  });
});

// 4. CREATE TRIP (Mandatory Duration + Self-Healing)
export const createSovereignTrip = onCall(async (request) => {
  if (request.auth?.token.role !== 'carrier') throw new HttpsError('permission-denied', 'Carrier only.');
  const tripData = request.data;
  const carrierId = request.auth.uid;

  if (!tripData.estimatedDurationHours || Number(tripData.estimatedDurationHours) < 1) {
      throw new HttpsError('invalid-argument', 'DURATION_REQUIRED');
  }

  return db.runTransaction(async (t) => {
    const carrierRef = db.collection('users').doc(carrierId);
    const carrierSnap = await t.get(carrierRef);
    const activeTripId = carrierSnap.data()?.currentActiveTripId;

    if (activeTripId) {
        const activeTripSnap = await t.get(db.collection('trips').doc(activeTripId));
        if (activeTripSnap.exists() && isTripStale(activeTripSnap.data())) {
            t.update(activeTripSnap.ref, { status: 'Completed', autoClosed: true, completedBy: 'SYSTEM_RE-ENTRY' });
        } else {
            throw new HttpsError('failed-precondition', 'ACTIVE_TRIP_EXISTS');
        }
    }

    const tripRef = db.collection('trips').doc();
    const now = admin.firestore.FieldValue.serverTimestamp();
    t.set(tripRef, { ...tripData, carrierId, createdAt: now, updatedAt: now });
    t.update(carrierRef, { currentActiveTripId: tripRef.id, updatedAt: now });
    
    return { success: true, tripId: tripRef.id };
  });
});

// 5. TRAVELER ARRIVAL CONFIRMATION (SC-513)
export const confirmArrivalSovereign = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Auth required.');
  const { tripId } = request.data;

  return db.runTransaction(async (t) => {
    const tripRef = db.collection('trips').doc(tripId);
    const tripSnap = await t.get(tripRef);
    if (!tripSnap.exists) throw new HttpsError('not-found', 'Not found.');

    t.update(tripRef, { status: 'Completed', completedBy: 'traveler', updatedAt: admin.firestore.FieldValue.serverTimestamp() });
    t.update(db.collection('users').doc(tripSnap.data()?.carrierId), { currentActiveTripId: null });

    return { success: true };
  });
});
