import * as admin from "firebase-admin";
import { onDocumentCreated, onDocumentUpdated } from "firebase-functions/v2/firestore";
import { onCall, HttpsError } from "firebase-functions/v2/https";

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();
const messaging = admin.messaging();

// --- [SC-492] STERILIZED NOTIFICATION UTILITY ---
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
    const tripId = event.params.tripId;

    try {
      const tripSnap = await db.collection('trips').doc(tripId).get();
      const trip = tripSnap.data();
      if (!trip || !trip.userId) return;

      const travelerSnap = await db.collection('users').doc(trip.userId).get();
      const tokens = travelerSnap.data()?.fcmTokens || [];

      // Internal Notif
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

      await sendPush(tokens, 'عرض سعر جديد لرحلتك! 🏷️', `تم تقديم عرض بقيمة ${offer.price} ${offer.currency}.`, { tripId });
    } catch (error) {
      console.error('Error in onNewOffer:', error);
    }
  }
);

// ---------------------------------------------------------------------
// 2. Trip Completion (Trigger Rating Cycle)
// ---------------------------------------------------------------------
export const onTripCompleted = onDocumentUpdated(
  'trips/{tripId}',
  async (event) => {
    const before = event.data?.before.data();
    const after = event.data?.after.data();
    if (!before || !after || before.status === 'Completed' || after.status !== 'Completed') return;

    try {
      const bookingsSnap = await db.collection('bookings')
        .where('tripId', '==', event.params.tripId)
        .where('status', '==', 'Confirmed')
        .get();

      const batch = db.batch();
      for (const doc of bookingsSnap.docs) {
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

        const userSnap = await db.collection('users').doc(booking.userId).get();
        const tokens = userSnap.data()?.fcmTokens || [];
        await sendPush(tokens, 'حمد لله على السلامة! 🛬', 'الرحلة انتهت. رأيك يهمنا، قيم الكابتن الآن.', { link: '/history' });
      }
      await batch.commit();
    } catch (error) {
      console.error('Error in onTripCompleted:', error);
    }
  }
);

// ---------------------------------------------------------------------
// 3. Chat Notifications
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
      const batch = db.batch();

      usersSnap.forEach(userDoc => {
        const data = userDoc.data();
        if (data.fcmTokens) allTokens.push(...data.fcmTokens);
        const notifRef = db.collection('users').doc(userDoc.id).collection('notifications').doc();
        batch.set(notifRef, {
          type: 'group_chat_message',
          title: `رسالة من ${message.senderName}`,
          message: message.content.substring(0, 50),
          isRead: false,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
          link: '/chats',
          userId: userDoc.id,
          relatedId: event.params.chatId
        });
      });

      await batch.commit();
      await sendPush(allTokens, `💬 ${message.senderName}`, message.content.substring(0, 100), { chatId: event.params.chatId, link: '/chats' });
    } catch (error) {
      console.error('Error in sendChatMessageNotification:', error);
    }
  }
);

// ---------------------------------------------------------------------
// 4. Reputation Engine
// ---------------------------------------------------------------------
export const onRatingCreated = onDocumentCreated(
  'ratings/{ratingId}',
  async (event) => {
    const rating = event.data?.data();
    if (!rating?.carrierId) return;

    try {
      const carrierRef = db.collection('users').doc(rating.carrierId);
      let score = (rating.details.priceAdherence ? 2.5 : 0) + (rating.details.vehicleMatch ? 1.5 : 0) + (rating.details.serviceStars / 5);
      const finalScore = parseFloat(score.toFixed(2));

      await db.runTransaction(async (t) => {
        const carrierDoc = await t.get(carrierRef);
        if (!carrierDoc.exists) return;
        const stats = carrierDoc.data()?.ratingStats || { average: 0, count: 0 };
        const newCount = stats.count + 1;
        const newAvg = parseFloat(((stats.average * stats.count + finalScore) / newCount).toFixed(2));
        
        let tier = 'BRONZE';
        if (newAvg >= 4.8 && newCount > 50) tier = 'PLATINUM';
        else if (newAvg >= 4.5 && newCount > 20) tier = 'GOLD';
        else if (newAvg >= 4.0 && newCount > 10) tier = 'SILVER';

        t.update(carrierRef, { ratingStats: { average: newAvg, count: newCount, tier } });
        if (rating.bookingId) t.update(db.collection('bookings').doc(rating.bookingId), { status: 'Rated' });
      });
    } catch (error) {
      console.error('Error in onRatingCreated:', error);
    }
  }
);

// ---------------------------------------------------------------------
// 5. Booking Lifecycle
// ---------------------------------------------------------------------
export const onBookingStatusChange = onDocumentUpdated(
  'bookings/{bookingId}',
  async (event) => {
    const newData = event.data?.after.data();
    const oldData = event.data?.before.data();
    if (!newData || !oldData || newData.status === oldData.status) return;

    const bookingId = event.params.bookingId;

    // A: New Request
    if (newData.status === 'Pending-Carrier-Confirmation') {
      const carrierSnap = await db.collection('users').doc(newData.carrierId).get();
      await sendPush(carrierSnap.data()?.fcmTokens, 'طلب حجز جديد! 🎟️', `لديك طلب بـ ${newData.seats} مقاعد.`, { link: '/carrier/bookings' });
    }

    // B: Approved
    if (newData.status === 'Pending-Payment') {
      const userSnap = await db.collection('users').doc(newData.userId).get();
      await sendPush(userSnap.data()?.fcmTokens, 'تمت الموافقة! ✅', 'يرجى دفع العربون لتأكيد المقعد.', { link: '/history' });
    }

    // C: Final Confirmed (Financial Handshake)
    if (newData.status === 'Confirmed' && oldData.status === 'Pending-Payment') {
      const carrierSnap = await db.collection('users').doc(newData.carrierId).get();
      const travelerSnap = await db.collection('users').doc(newData.userId).get();

      await sendPush(carrierSnap.data()?.fcmTokens, '💰 تم استلام العربون', 'تم تأكيد الحجز نهائياً.', { link: '/carrier/trips' });
      await sendPush(travelerSnap.data()?.fcmTokens, '🎟️ حجزك مؤكد الآن!', 'تم توثيق دفع العربون بنجاح.', { link: '/history' });

      // Join Chat Logic
      const chatRef = db.collection('chats').doc(newData.tripId);
      await db.runTransaction(async (t) => {
        const chatDoc = await t.get(chatRef);
        if (!chatDoc.exists) {
          t.set(chatRef, {
            id: newData.tripId,
            participants: [newData.carrierId, newData.userId],
            isGroupChat: true,
            lastMessage: 'بدأت المحادثة',
            lastMessageTimestamp: admin.firestore.FieldValue.serverTimestamp()
          });
        } else {
          t.update(chatRef, { participants: admin.firestore.FieldValue.arrayUnion(newData.userId) });
        }
      });
    }
  }
);

// ---------------------------------------------------------------------
// 6. Admin Control & Utilities
// ---------------------------------------------------------------------
export const acceptBookingSafe = onCall(async (request) => {
  if (request.auth?.token.role !== 'carrier') throw new HttpsError('permission-denied', 'Carrier only.');
  const { bookingId } = request.data;
  const carrierId = request.auth.uid;

  return db.runTransaction(async (t) => {
    const bookingRef = db.collection('bookings').doc(bookingId);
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
    t.update(db.collection('users').doc(carrierId), { currentActiveTripId: bookingSnap.data()?.tripId });
    return { success: true };
  });
});

export const deleteTravelerAccount = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Login required.');
  const uid = request.auth.uid;
  const userRef = db.collection('users').doc(uid);
  const snap = await userRef.get();
  if (snap.data()?.role !== 'traveler') throw new HttpsError('permission-denied', 'Travelers only.');

  await userRef.update({
    firstName: 'Deleted', lastName: 'User', email: `del_${uid}@void.com`,
    phoneNumber: admin.firestore.FieldValue.delete(), isDeactivated: true
  });
  await admin.auth().deleteUser(uid);
  return { success: true };
});