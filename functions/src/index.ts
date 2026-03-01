
import * as admin from "firebase-admin";
import { onDocumentCreated, onDocumentUpdated } from "firebase-functions/v2/firestore";
import { onCall, HttpsError } from "firebase-functions/v2/https";

/**
 * @file functions/src/index.ts
 * @description THE PURE SOVEREIGN CLOUD BRAIN (STERILIZED - SC-514)
 * Implementing Temporal Buffer Logic and Collaborative Release.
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

// 2. Trip Lifecycle Hub (Completion & Temporal Lock Release)
export const onTripUpdated = onDocumentUpdated(
  'trips/{tripId}',
  async (event) => {
    const before = event.data?.before.data();
    const after = event.data?.after.data();
    if (!before || !after || before.status === after.status) return;

    // RELEASE LOCK ON COMPLETION/CANCELLATION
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

    // Completion Logic: Rating Requests
    if (after.status === 'Completed') {
      const bookingsSnap = await db.collection('bookings').where('tripId', '==', event.params.tripId).where('status', '==', 'Confirmed').get();
      const batch = db.batch();
      bookingsSnap.forEach(doc => {
        const booking = doc.data();
        const notifRef = db.collection('users').doc(booking.userId).collection('notifications').doc();
        batch.set(notifRef, {
          type: 'rating_request',
          title: 'حمد لله على السلامة! 🛬',
          message: 'كيف كانت تجربتك مع الناقل؟ قيم الآن.',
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

// [SC-514] Temporal Fail-safe: Stale Trip Release Logic
// This logic defines how the system handles trips that exceeded (Duration + Buffer)
// In production, this would be triggered by a Cloud Scheduler (Cron).
export const releaseStaleTripsSovereign = onCall(async (request) => {
    if (request.auth?.token.role !== 'owner') throw new HttpsError('permission-denied', 'Admin only.');
    
    const now = admin.firestore.Timestamp.now();
    const staleTrips = await db.collection('trips')
        .where('status', 'in', ['Planned', 'In-Transit'])
        .get();

    const batch = db.batch();
    let count = 0;

    staleTrips.forEach(doc => {
        const trip = doc.data();
        const departureDate = trip.departureDate ? new Date(trip.departureDate) : null;
        const duration = trip.estimatedDurationHours || 0;
        const buffer = trip.systemLockBufferHours || 4;

        if (departureDate) {
            const expiryTime = departureDate.getTime() + ((duration + buffer) * 3600000);
            if (now.toMillis() > expiryTime) {
                batch.update(doc.ref, { 
                    status: 'Completed', 
                    autoReleased: true, 
                    updatedAt: admin.firestore.FieldValue.serverTimestamp() 
                });
                
                if (trip.carrierId) {
                    const carrierRef = db.collection('users').doc(trip.carrierId);
                    batch.update(carrierRef, { currentActiveTripId: null });
                    
                    // Log incident for Reputation Engine
                    const logRef = db.collection('admin_logs').doc();
                    batch.set(logRef, {
                        action: 'AUTO_RELEASE_STALE_TRIP',
                        targetUserId: trip.carrierId,
                        adminId: 'SYSTEM_TEMPORAL_ENGINE',
                        reason: `Trip ${doc.id} expired (Duration: ${duration}h + Buffer: ${buffer}h)`,
                        timestamp: admin.firestore.FieldValue.serverTimestamp()
                    });
                }
                count++;
            }
        }
    });

    if (count > 0) await batch.commit();
    return { releasedCount: count };
});

// 3. Chat Notifications
export const sendChatMessageNotification = onDocumentCreated(
  'chats/{chatId}/messages/{messageId}',
  async (event) => {
    const message = event.data?.data();
    if (!message || message.type === 'system') return;
    try {
      const chatSnap = await db.collection('chats').doc(event.params.chatId).get();
      const chat = chatSnap.data();
      if (!chat?.participants) return;
      const recipients = chat.participants.filter((uid: string) => uid !== message.senderId);
      if (recipients.length === 0) return;
      const usersSnap = await db.collection('users').where(admin.firestore.FieldPath.documentId(), 'in', recipients).get();
      const allTokens: string[] = [];
      usersSnap.forEach(userDoc => {
        const data = userDoc.data();
        if (data.fcmTokens) allTokens.push(...data.fcmTokens);
      });
      await sendPush(allTokens, `💬 ${message.senderName}`, message.content.substring(0, 100), { chatId: event.params.chatId, link: '/chats' });
    } catch (error) {
      console.error('Error in sendChatMessageNotification:', error);
    }
  }
);

// 4. THE ATOMIC HANDOVER ENGINE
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

    const tripId = reqData.originalTripId;
    const oldCarrierId = reqData.fromCarrierId;
    const tripRef = db.collection('trips').doc(tripId);
    
    const newCarrierRef = db.collection('users').doc(newCarrierId);
    const newCarrierSnap = await t.get(newCarrierRef);
    if (newCarrierSnap.data()?.currentActiveTripId) {
        throw new HttpsError('failed-precondition', 'CARRIER_BUSY_WITH_ANOTHER_TRIP');
    }

    const tripSnap = await t.get(tripRef);
    const passengerCount = reqData.tripDetails.passengerCount || 0;
    if ((newCarrierSnap.data()?.vehicleCapacity || 0) < passengerCount) {
        throw new HttpsError('failed-precondition', 'INSUFFICIENT_CAPACITY');
    }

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

    const chatRef = db.collection('chats').doc(tripId);
    t.update(chatRef, { participants: admin.firestore.FieldValue.arrayUnion(newCarrierId) });

    const msgRef = chatRef.collection('messages').doc();
    t.set(msgRef, {
      content: "🔄 تنبيه سيادي: تم نقل مسؤولية الرحلة والركاب إلى كابتن جديد لضمان استمرارية الخدمة.",
      type: 'system',
      senderId: 'system',
      timestamp: admin.firestore.FieldValue.serverTimestamp()
    });

    return { success: true };
  });
});

// 5. THE TRAVELER RELEASE PULSE
export const confirmArrivalSovereign = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Login required.');
  const { tripId } = request.data;
  const userId = request.auth.uid;

  return db.runTransaction(async (t) => {
    const tripRef = db.collection('trips').doc(tripId);
    const tripSnap = await t.get(tripRef);
    if (!tripSnap.exists) throw new HttpsError('not-found', 'Trip not found.');
    const tripData = tripSnap.data()!;

    if (tripData.status !== 'In-Transit' && tripData.status !== 'Planned') {
       throw new HttpsError('failed-precondition', 'TRIP_NOT_ACTIVE');
    }

    const bookingQuery = db.collection('bookings')
      .where('tripId', '==', tripId)
      .where('userId', '==', userId)
      .where('status', '==', 'Confirmed')
      .limit(1);
    
    const bookingSnap = await bookingQuery.get();
    if (bookingSnap.empty) throw new HttpsError('permission-denied', 'No confirmed booking found.');

    t.update(tripRef, { 
      status: 'Completed', 
      actualArrivalTime: admin.firestore.FieldValue.serverTimestamp(),
      completedBy: 'traveler',
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    const allBookingsSnap = await db.collection('bookings').where('tripId', '==', tripId).where('status', '==', 'Confirmed').get();
    allBookingsSnap.forEach(doc => {
      t.update(doc.ref, { status: 'Completed', updatedAt: admin.firestore.FieldValue.serverTimestamp() });
    });

    const carrierRef = db.collection('users').doc(tripData.carrierId);
    t.update(carrierRef, { currentActiveTripId: null, updatedAt: admin.firestore.FieldValue.serverTimestamp() });

    const logRef = db.collection('admin_logs').doc();
    t.set(logRef, {
      action: 'TRAVELER_COMPLETION',
      targetUserId: tripData.carrierId,
      adminId: 'SYSTEM',
      reason: `Trip completed by passenger pulse: ${userId}`,
      timestamp: admin.firestore.FieldValue.serverTimestamp()
    });

    return { success: true };
  });
});

export const createSovereignTrip = onCall(async (request) => {
  if (request.auth?.token.role !== 'carrier') throw new HttpsError('permission-denied', 'Carrier only.');
  const tripData = request.data;
  const carrierId = request.auth.uid;
  return db.runTransaction(async (t) => {
    const carrierRef = db.collection('users').doc(carrierId);
    const carrierSnap = await t.get(carrierRef);
    if (!carrierSnap.exists) throw new HttpsError('not-found', 'Profile not found.');
    
    if (carrierSnap.data()?.currentActiveTripId) {
        throw new HttpsError('failed-precondition', 'ACTIVE_TRIP_EXISTS');
    }

    const tripRef = db.collection('trips').doc();
    const serverTime = admin.firestore.FieldValue.serverTimestamp();
    t.set(tripRef, { ...tripData, carrierId, carrierName: carrierSnap.data()?.firstName || 'Carrier', createdAt: serverTime, updatedAt: serverTime });
    t.update(carrierRef, { currentActiveTripId: tripRef.id });
    return { success: true, tripId: tripRef.id };
  });
});

export const deleteTravelerAccount = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Login required.');
  const uid = request.auth.uid;
  const userRef = db.collection('users').doc(uid);
  await userRef.update({ firstName: 'Deleted User', isDeactivated: true, deletedAt: admin.firestore.FieldValue.serverTimestamp() });
  return { success: true };
});
