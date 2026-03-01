
import * as admin from "firebase-admin";
import { onDocumentCreated, onDocumentUpdated } from "firebase-functions/v2/firestore";
import { onCall, HttpsError } from "firebase-functions/v2/https";

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();
const messaging = admin.messaging();

/**
 * @file functions/src/index.ts
 * @description THE SOVEREIGN CLOUD BRAIN (DIAMOND STERILIZED - SC-507)
 */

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

// ---------------------------------------------------------------------
// 1. New Offer Notification
// ---------------------------------------------------------------------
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

// ---------------------------------------------------------------------
// 2. Trip Lifecycle Hub (Completion & Auto-Cleanup)
// ---------------------------------------------------------------------
export const onTripUpdated = onDocumentUpdated(
  'trips/{tripId}',
  async (event) => {
    const before = event.data?.before.data();
    const after = event.data?.after.data();
    if (!before || !after || before.status === after.status) return;

    if (after.status === 'Completed') {
      const bookingsSnap = await db.collection('bookings')
        .where('tripId', '==', event.params.tripId)
        .where('status', '==', 'Confirmed')
        .get();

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

// ---------------------------------------------------------------------
// 3. Chat Notifications (Cross-Linked)
// ---------------------------------------------------------------------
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

// ---------------------------------------------------------------------
// 4. Booking Status Control (SSOT)
// ---------------------------------------------------------------------
export const onBookingStatusChange = onDocumentUpdated(
  'bookings/{bookingId}',
  async (event) => {
    const newData = event.data?.after.data();
    const oldData = event.data?.before.data();
    if (!newData || !oldData || newData.status === oldData.status) return;

    if (newData.status === 'Confirmed' && oldData.status === 'Pending-Payment') {
      const travelerSnap = await db.collection('users').doc(newData.userId).get();
      await sendPush(travelerSnap.data()?.fcmTokens, '🎟️ حجزك مؤكد الآن!', 'تم توثيق دفع العربون بنجاح.', { link: '/history' });
    }
  }
);

// ---------------------------------------------------------------------
// 5. Atomic Trip Locking (THE PRIME DIRECTIVE)
// ---------------------------------------------------------------------
export const acceptBookingSafe = onCall(async (request) => {
  if (request.auth?.token.role !== 'carrier') throw new HttpsError('permission-denied', 'Carrier only.');
  const { bookingId } = request.data;
  const carrierId = request.auth.uid;

  return db.runTransaction(async (t) => {
    const bookingRef = db.collection('bookings').doc(bookingId);
    const carrierRef = db.collection('users').doc(carrierId);
    
    const bookingSnap = await t.get(bookingRef);
    if (!bookingSnap.exists || bookingSnap.data()?.status !== 'Pending-Carrier-Confirmation') {
      throw new HttpsError('failed-precondition', 'Invalid booking state.');
    }

    const activeTrips = await db.collection('trips')
      .where('carrierId', '==', carrierId)
      .where('status', 'in', ['Planned', 'In-Transit'])
      .limit(1).get();

    if (!activeTrips.empty) throw new HttpsError('already-exists', 'CARRIER_BUSY');

    t.update(bookingRef, { status: 'Pending-Payment', updatedAt: admin.firestore.FieldValue.serverTimestamp() });
    t.update(carrierRef, { currentActiveTripId: bookingSnap.data()?.tripId });
    return { success: true };
  });
});

// ---------------------------------------------------------------------
// 6. Sovereign Trip Factory (THE MIRROR PROTOCOL - SC-507)
// ---------------------------------------------------------------------
export const createSovereignTrip = onCall(async (request) => {
  if (request.auth?.token.role !== 'carrier') throw new HttpsError('permission-denied', 'Carrier only.');
  
  const tripData = request.data;
  const carrierId = request.auth.uid;

  return db.runTransaction(async (t) => {
    const carrierRef = db.collection('users').doc(carrierId);
    const carrierSnap = await t.get(carrierRef);
    
    if (!carrierSnap.exists) throw new HttpsError('not-found', 'Profile not found.');
    const profile = carrierSnap.data();
    const jurisdiction = profile?.jurisdiction || {};

    // 1. Mirroring Validation (The Border Guard - SC-507)
    const isReturn = !!tripData.isReturnTrip;
    const profileOrigin = jurisdiction.origin;
    const profileDest = jurisdiction.destination;

    if (isReturn) {
      if (tripData.originCountry !== profileDest || tripData.destinationCountry !== profileOrigin) {
        throw new HttpsError('failed-precondition', 'UNAUTHORIZED_ROUTE');
      }
    } else {
      if (tripData.originCountry !== profileOrigin || tripData.destinationCountry !== profileDest) {
        throw new HttpsError('failed-precondition', 'UNAUTHORIZED_ROUTE');
      }
    }

    // 2. Atomic Anti-Collision Check
    const activeTrips = await db.collection('trips')
      .where('carrierId', '==', carrierId)
      .where('status', 'in', ['Planned', 'In-Transit'])
      .limit(1).get();

    if (!activeTrips.empty) throw new HttpsError('already-exists', 'CARRIER_BUSY');

    // 3. Sovereign Creation
    const tripRef = db.collection('trips').doc();
    const serverTime = admin.firestore.FieldValue.serverTimestamp();
    
    t.set(tripRef, {
      ...tripData,
      carrierId,
      carrierName: profile?.firstName || 'Carrier',
      createdAt: serverTime,
      updatedAt: serverTime,
    });

    // 4. Update Profile Link
    t.update(carrierRef, { currentActiveTripId: tripRef.id });

    return { success: true, tripId: tripRef.id };
  });
});
