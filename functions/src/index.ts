import * as admin from "firebase-admin";
import { onDocumentCreated, onDocumentUpdated } from "firebase-functions/v2/firestore";
import { onCall, HttpsError } from "firebase-functions/v2/https";

/**
 * @file functions/src/index.ts
 * @description THE PURE SOVEREIGN CLOUD BRAIN (DIAMOND STERILIZED - SC-509)
 * مصدر الحقيقة الوحيد (SSOT) لكافة العمليات السحابية، مضافاً إليها منطق التدقيق الزمني.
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

// 2. Trip Lifecycle Hub (Completion & Time Audit - SC-509 Enhanced)
export const onTripUpdated = onDocumentUpdated(
  'trips/{tripId}',
  async (event) => {
    const before = event.data?.before.data();
    const after = event.data?.after.data();
    if (!before || !after || before.status === after.status) return;

    if (after.status === 'Completed') {
      // Logic for Time Audit: Calculate "Extra Hours"
      const departure = after.departureDate ? new Date(after.departureDate) : null;
      const arrival = after.actualArrivalTime ? after.actualArrivalTime.toDate() : new Date();
      const estimated = after.estimatedDurationHours || 3;

      if (departure) {
          const actualDurationHours = (arrival.getTime() - departure.getTime()) / (1000 * 60 * 60);
          const delayHours = Math.max(0, actualDurationHours - estimated);
          
          // Log extra hours if they exceed a buffer (e.g., 1 hour)
          if (delayHours > 1) {
              await db.collection('trips').doc(event.params.tripId).update({
                  delayHours: parseFloat(delayHours.toFixed(2)),
                  isDelayed: true
              });
          }
      }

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

// 4. Rating & Verdict Engine (Audit SC-509 Impact)
export const onRatingCreated = onDocumentCreated(
  'ratings/{ratingId}',
  async (event) => {
    const rating = event.data?.data();
    if (!rating || !rating.carrierId) return;

    try {
      const carrierRef = db.collection('users').doc(rating.carrierId);
      const tripSnap = await db.collection('trips').doc(rating.tripId).get();
      const tripData = tripSnap.data();

      await db.runTransaction(async (t) => {
        const carrierSnap = await t.get(carrierRef);
        if (!carrierSnap.exists) return;

        const details = rating.details || {};
        let score = (details.priceAdherence ? 2.5 : 0) + (details.vehicleMatch ? 1.5 : 0) + (details.serviceStars / 5);
        
        // SC-509: Impact of delay on score
        if (tripData?.delayHours && tripData.delayHours > 2) {
            score = Math.max(0, score - (tripData.delayHours * 0.1));
        }

        const finalScore = parseFloat(score.toFixed(2));
        const stats = carrierSnap.data()?.ratingStats || { average: 0, count: 0 };
        const newCount = stats.count + 1;
        const newAvg = parseFloat(((stats.average * stats.count + finalScore) / newCount).toFixed(2));

        let tier = 'BRONZE';
        if (newAvg >= 4.8 && newCount > 50) tier = 'PLATINUM';
        else if (newAvg >= 4.5 && newCount > 20) tier = 'GOLD';
        else if (newAvg >= 4.0 && newCount > 10) tier = 'SILVER';

        t.update(carrierRef, { ratingStats: { average: newAvg, count: newCount, tier } });
      });
    } catch (error) {
      console.error('Verdict Engine Error:', error);
    }
  }
);

// 5. Booking Status Control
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

// 6. Sovereign Trip Factory (THE MIRROR PROTOCOL - SC-507)
export const createSovereignTrip = onCall(async (request) => {
  if (request.auth?.token.role !== 'carrier') throw new HttpsError('permission-denied', 'Carrier only.');
  const tripData = request.data;
  const carrierId = request.auth.uid;

  return db.runTransaction(async (t) => {
    const carrierRef = db.collection('users').doc(carrierId);
    const carrierSnap = await t.get(carrierRef);
    if (!carrierSnap.exists) throw new HttpsError('not-found', 'Profile not found.');
    
    const jurisdiction = carrierSnap.data()?.jurisdiction || {};
    const isReturn = !!tripData.isReturnTrip;

    const validRoute = isReturn 
      ? (tripData.originCountry === jurisdiction.destination && tripData.destinationCountry === jurisdiction.origin)
      : (tripData.originCountry === jurisdiction.origin && tripData.destinationCountry === jurisdiction.destination);

    if (!validRoute) throw new HttpsError('failed-precondition', 'UNAUTHORIZED_ROUTE');

    const activeTrips = await db.collection('trips').where('carrierId', '==', carrierId).where('status', 'in', ['Planned', 'In-Transit']).limit(1).get();
    if (!activeTrips.empty) throw new HttpsError('already-exists', 'CARRIER_BUSY');

    const tripRef = db.collection('trips').doc();
    const serverTime = admin.firestore.FieldValue.serverTimestamp();
    
    t.set(tripRef, { ...tripData, carrierId, carrierName: carrierSnap.data()?.firstName || 'Carrier', createdAt: serverTime, updatedAt: serverTime });
    t.update(carrierRef, { currentActiveTripId: tripRef.id });

    return { success: true, tripId: tripRef.id };
  });
});

// 7. Sovereign Admin & Account Lifecycle
export const deleteTravelerAccount = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Login required.');
  const uid = request.auth.uid;
  const userRef = db.collection('users').doc(uid);
  const snap = await userRef.get();
  if (snap.data()?.role !== 'traveler') throw new HttpsError('permission-denied', 'Travelers only.');

  await userRef.update({
    firstName: 'Deleted User', lastName: 'Anonymized',
    isDeactivated: true, deletedAt: admin.firestore.FieldValue.serverTimestamp()
  });
  return { success: true };
});
