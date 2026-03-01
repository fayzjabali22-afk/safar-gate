
import * as admin from "firebase-admin";
import { onDocumentCreated, onDocumentUpdated } from "firebase-functions/v2/firestore";
import { onCall, HttpsError } from "firebase-functions/v2/https";

/**
 * @file functions/src/index.ts
 * @description THE PURE SOVEREIGN CLOUD BRAIN (SC-515 FINAL ENFORCEMENT)
 * Implements "Self-Healing Temporal Release", "Atomic Capacity Guard", 
 * and "Neutral Broker Notifications".
 */

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();
const messaging = admin.messaging();

async function sendPush(tokens: string[], title: string, body: string, data: any) {
  if (!tokens || tokens.length === 0) return;
  try {
    await messaging.sendEachForMulticast({
      tokens,
      notification: { title, body },
      data: { ...data, link: data.link || '/history' }
    });
  } catch (error) {
    console.error("[FCM Error]", error);
  }
}

/**
 * @function isTripStale
 * @description Internal logic to check if a trip has exceeded its temporal mandate (+4h buffer).
 */
function isTripStale(tripData: any): boolean {
    if (!tripData.departureDate || !tripData.estimatedDurationHours) return false;
    const departure = new Date(tripData.departureDate);
    const bufferHours = Number(tripData.estimatedDurationHours) + 4; // The Sovereign +4 Buffer
    const expiry = new Date(departure.getTime() + (bufferHours * 3600000));
    return new Date() > expiry;
}

// 1. New Offer Notification
export const onNewOffer = onDocumentCreated(
  "trips/{tripId}/offers/{offerId}",
  async (event) => {
    const offer = event.data?.data();
    if (!offer) return;
    try {
      const tripSnap = await db.collection('trips').doc(event.params.tripId).get();
      const trip = tripSnap.data();
      if (!trip?.userId) return;

      const travelerSnap = await db.collection('users').doc(trip.userId).get();
      const tokens = travelerSnap.data()?.fcmTokens || [];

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

      await sendPush(tokens, 'عرض سعر جديد لرحلتك! 🏷️', `تم تقديم عرض بقيمة ${offer.price} ${offer.currency}.`, { tripId: event.params.tripId });
    } catch (error) {
      console.error('Error in onNewOffer:', error);
    }
  }
);

// 2. Trip Lifecycle Hub (With Neutral Broker Logic)
export const onTripUpdated = onDocumentUpdated(
  'trips/{tripId}',
  async (event) => {
    const before = event.data?.before.data();
    const after = event.data?.after.data();
    if (!before || !after || before.status === after.status) return;

    // ATOMIC RELEASE ON COMPLETION/CANCELLATION
    if (after.status === 'Completed' || after.status === 'Cancelled') {
        const carrierId = after.carrierId;
        if (carrierId) {
            const carrierRef = db.collection('users').doc(carrierId);
            const carrierSnap = await carrierRef.get();
            if (carrierSnap.exists() && carrierSnap.data()?.currentActiveTripId === event.params.tripId) {
                await carrierRef.update({ 
                  currentActiveTripId: null, 
                  updatedAt: admin.firestore.FieldValue.serverTimestamp() 
                });
            }
        }
    }

    // NEUTRAL BROKER NOTIFICATION PULSE
    if (after.status === 'Completed') {
      const isAutoClosed = after.completedBy?.startsWith('SYSTEM_');
      
      // Mandatory Sovereign Notification Payload (Mada 1)
      const notifTitle = isAutoClosed ? '⚖️ سفريات - إشعار إغلاق الرحلة' : 'حمد لله على السلامة! 🬬';
      const notifMessage = isAutoClosed 
        ? 'عزيزي المسافر، بناءً على السجل الزمني، تم إغلاق الرحلة. بصفتنا وسيطاً محايداً، رأيك هو الضامن لجودة المنصة. نرجو توثيق تجربتك وتقييم الناقل بإنصاف.'
        : 'كيف كانت تجربتك مع الناقل؟ قيم الآن.';

      const bookingsSnap = await db.collection('bookings').where('tripId', '==', event.params.tripId).where('status', '==', 'Confirmed').get();
      const batch = db.batch();
      
      bookingsSnap.forEach(doc => {
        const booking = doc.data();
        const notifRef = db.collection('users').doc(booking.userId).collection('notifications').doc();
        batch.set(notifRef, {
          type: 'rating_request',
          title: notifTitle,
          message: notifMessage,
          isRead: false,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
          link: '/history',
          userId: booking.userId,
          relatedId: event.params.tripId
        });
      });
      await batch.commit();
    }
  }
);

// 3. THE ATOMIC HANDOVER (With Capacity Guard & Self-Healing)
export const acceptTransferSovereign = onCall(async (request) => {
  if (request.auth?.token.role !== 'carrier') throw new HttpsError('permission-denied', 'Carrier only.');
  
  const { transferRequestId } = request.data;
  const newCarrierId = request.auth.uid;

  return db.runTransaction(async (t) => {
    const reqRef = db.collection('transferRequests').doc(transferRequestId);
    const reqSnap = await t.get(reqRef);
    if (!reqSnap.exists) throw new HttpsError('not-found', 'Request not found.');
    const reqData = reqSnap.data()!;
    if (reqData.status !== 'pending') throw new HttpsError('failed-precondition', 'ALREADY_PROCESSED');

    const newCarrierRef = db.collection('users').doc(newCarrierId);
    const newCarrierSnap = await t.get(newCarrierRef);
    const newCarrierProfile = newCarrierSnap.data()!;
    
    // ATOMIC CAPACITY GUARD
    const substituteCapacity = newCarrierProfile.vehicleCapacity || 0;
    const transferredPassengers = reqData.tripDetails.passengerCount || 0;
    if (substituteCapacity < transferredPassengers) {
        throw new HttpsError('failed-precondition', 'INSUFFICIENT_CAPACITY');
    }

    const activeTripId = newCarrierProfile.currentActiveTripId;

    // SELF-HEALING GUARD: Check if existing lock is stale
    if (activeTripId) {
        const activeTripSnap = await t.get(db.collection('trips').doc(activeTripId));
        if (activeTripSnap.exists() && isTripStale(activeTripSnap.data())) {
            t.update(db.collection('trips').doc(activeTripId), { 
              status: 'Completed', 
              completedBy: 'SYSTEM_AUTO_RELEASE',
              autoClosed: true 
            });
        } else {
            throw new HttpsError('failed-precondition', 'CARRIER_BUSY_WITH_ANOTHER_TRIP');
        }
    }

    const tripId = reqData.originalTripId;
    const oldCarrierId = reqData.fromCarrierId;
    const tripRef = db.collection('trips').doc(tripId);
    const oldCarrierRef = db.collection('users').doc(oldCarrierId);

    t.update(tripRef, { 
      carrierId: newCarrierId, 
      transferStatus: 'Transferred',
      originalCarrierId: oldCarrierId,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    t.update(oldCarrierRef, { currentActiveTripId: null, updatedAt: admin.firestore.FieldValue.serverTimestamp() });
    t.update(newCarrierRef, { currentActiveTripId: tripId, updatedAt: admin.firestore.FieldValue.serverTimestamp() });
    t.update(reqRef, { status: 'accepted', updatedAt: admin.firestore.FieldValue.serverTimestamp() });

    const bookingsSnap = await db.collection('bookings').where('tripId', '==', tripId).where('status', '==', 'Confirmed').get();
    bookingsSnap.forEach(doc => {
      t.update(doc.ref, { carrierId: newCarrierId, updatedAt: admin.firestore.FieldValue.serverTimestamp() });
    });

    return { success: true };
  });
});

// 4. THE TRAVELER RELEASE PULSE (SC-513)
export const confirmArrivalSovereign = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Login required.');
  const { tripId } = request.data;

  return db.runTransaction(async (t) => {
    const tripRef = db.collection('trips').doc(tripId);
    const tripSnap = await t.get(tripRef);
    if (!tripSnap.exists) throw new HttpsError('not-found', 'Trip not found.');
    const tripData = tripSnap.data()!;

    t.update(tripRef, { 
      status: 'Completed', 
      completedBy: 'traveler',
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    const carrierRef = db.collection('users').doc(tripData.carrierId);
    t.update(carrierRef, { currentActiveTripId: null, updatedAt: admin.firestore.FieldValue.serverTimestamp() });

    return { success: true };
  });
});

// 5. CREATE TRIP (With Mandatory Duration & Self-Healing)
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
    if (!carrierSnap.exists) throw new HttpsError('not-found', 'Profile not found.');
    
    const activeTripId = carrierSnap.data()?.currentActiveTripId;

    // SELF-HEALING GUARD: Automatic Release of stale lock
    if (activeTripId) {
        const activeTripSnap = await t.get(db.collection('trips').doc(activeTripId));
        if (activeTripSnap.exists() && isTripStale(activeTripSnap.data())) {
            t.update(db.collection('trips').doc(activeTripId), { 
              status: 'Completed', 
              completedBy: 'SYSTEM_AUTO_RELEASE',
              autoClosed: true 
            });
        } else {
            throw new HttpsError('failed-precondition', 'ACTIVE_TRIP_EXISTS');
        }
    }

    const tripRef = db.collection('trips').doc();
    const serverTime = admin.firestore.FieldValue.serverTimestamp();
    t.set(tripRef, { 
        ...tripData, 
        carrierId, 
        carrierName: carrierSnap.data()?.firstName || 'Carrier', 
        createdAt: serverTime, 
        updatedAt: serverTime 
    });
    t.update(carrierRef, { currentActiveTripId: tripRef.id });
    
    return { success: true, tripId: tripRef.id };
  });
});

// 6. ADMIN TASK: Batch Release Stale Trips
export const releaseStaleTripsSovereign = onCall(async (request) => {
    if (request.auth?.token.role !== 'admin' && request.auth?.token.role !== 'owner') throw new HttpsError('permission-denied', 'Admin only.');
    
    const tripsSnap = await db.collection('trips')
        .where('status', 'in', ['Planned', 'In-Transit'])
        .get();

    let releasedCount = 0;
    for (const doc of tripsSnap.docs) {
        if (isTripStale(doc.data())) {
            await db.runTransaction(async (t) => {
                t.update(doc.ref, { 
                  status: 'Completed', 
                  completedBy: 'SYSTEM_TIMEOUT',
                  autoClosed: true 
                });
                t.update(db.collection('users').doc(doc.data().carrierId), { currentActiveTripId: null });
            });
            releasedCount++;
        }
    }
    return { releasedCount };
});
