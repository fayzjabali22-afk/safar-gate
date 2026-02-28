import * as admin from "firebase-admin";
import { onDocumentCreated, onDocumentUpdated } from "firebase-functions/v2/firestore";
import { onCall, HttpsError } from "firebase-functions/v2/https";

// Initialize Admin SDK
if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();
const messaging = admin.messaging();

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
      const traveler = travelerSnap.data();
      const tokens = traveler?.fcmTokens || [];

      const carrierSnap = await db.collection('users').doc(offer.carrierId).get();
      const carrier = carrierSnap.data();
      const carrierName = carrier?.firstName || 'ناقل';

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
        const message = {
          notification: {
            title: 'عرض سعر جديد لرحلتك! 🏷️',
            body: `الكابتن ${carrierName} قدم عرضاً بقيمة ${offer.price} ${offer.currency}.`,
          },
          data: {
            link: '/history',
            tripId: tripId,
          },
          tokens: tokens,
        };
        await admin.messaging().sendEachForMulticast(message);
      }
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
    
    if (!before || !after) return;
    
    const tripId = event.params.tripId;

    if (before.status === 'Completed' || after.status !== 'Completed') {
      return;
    }

    try {
      const bookingsSnap = await db.collection('bookings')
        .where('tripId', '==', tripId)
        .where('status', 'in', ['Confirmed', 'Pending-Payment'])
        .get();

      if (bookingsSnap.empty) return;

      const batch = db.batch();

      const notificationsPromises = bookingsSnap.docs.map(async (doc) => {
        const booking = doc.data();
        const notifRef = db.collection('users').doc(booking.userId).collection('notifications').doc();
        
        batch.set(notifRef, {
          type: 'rating_request',
          title: 'حمد لله على السلامة! 🛬',
          message: 'نرجو أن تكون رحلتك مريحة. كيف كانت تجربتك مع الناقل؟',
          isRead: false,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
          link: '/history',
          userId: booking.userId,
          relatedId: tripId
        });
        
        const userSnap = await db.collection('users').doc(booking.userId).get();
        const tokens = userSnap.data()?.fcmTokens || [];
        
        if (tokens.length > 0) {
            return messaging.sendEachForMulticast({
                tokens: tokens,
                notification: {
                    title: 'حمد لله على السلامة! 🛬',
                    body: 'الرحلة انتهت. رأيك يهمنا، قيم الكابتن الآن.',
                },
                data: { link: `/history` }
            });
        }
        return Promise.resolve();
      });
      
      await Promise.all(notificationsPromises);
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
    if (!message) return;
    
    const chatId = event.params.chatId;

    if (message.type === 'system') return;

    try {
      const chatSnap = await db.collection('chats').doc(chatId).get();
      const chat = chatSnap.data();

      if (!chat || !chat.participants) return;

      const recipientUids = chat.participants.filter((uid: string) => uid !== message.senderId);
      if (recipientUids.length === 0) return;

      const usersSnap = await db.collection('users').where(admin.firestore.FieldPath.documentId(), 'in', recipientUids).get();

      const allTokens: string[] = [];
      const batch = db.batch();

      usersSnap.forEach(doc => {
          const userData = doc.data();
          if (userData.fcmTokens && Array.isArray(userData.fcmTokens)) {
              allTokens.push(...userData.fcmTokens);
          }

          const notifRef = db.collection('users').doc(doc.id).collection('notifications').doc();
          batch.set(notifRef, {
            type: 'group_chat_message',
            title: `رسالة من ${message.senderName || 'مستخدم'}`,
            message: message.content.substring(0, 50) + (message.content.length > 50 ? '...' : ''),
            isRead: false,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            link: '/chats',
            userId: doc.id,
            relatedId: chatId
          });
      });

      await batch.commit();

      if (allTokens.length > 0) {
        const pushMessage = {
          notification: {
            title: `💬 ${message.senderName || 'رسالة جديدة'}`,
            body: message.content.substring(0, 100),
          },
          data: {
            chatId: chatId,
            link: '/chats'
          },
          tokens: allTokens,
        };
        await admin.messaging().sendEachForMulticast(pushMessage);
      }
    } catch (error) {
      console.error('Error in sendChatMessageNotification:', error);
    }
  }
);

// ---------------------------------------------------------------------
// 4. The Verdict Engine
// ---------------------------------------------------------------------
export const onRatingCreated = onDocumentCreated(
  'ratings/{ratingId}',
  async (event) => {
    const rating = event.data?.data();
    if (!rating) return;
    
    const carrierId = rating.carrierId;
    const bookingId = rating.bookingId;
    const details = rating.details || {};

    if (!carrierId) return;

    try {
      const db = admin.firestore();
      const carrierRef = db.collection('users').doc(carrierId);

      let calculatedScore = 0;
      if (details.priceAdherence === true) calculatedScore += 2.5;
      if (details.vehicleMatch === true) calculatedScore += 1.5;
      const starScore = (details.serviceStars || 0) / 5;
      calculatedScore += starScore;

      const finalRatingValue = parseFloat(calculatedScore.toFixed(2));

      await db.runTransaction(async (t) => {
        const carrierDoc = await t.get(carrierRef);
        if (!carrierDoc.exists) return;

        const carrierData = carrierDoc.data();
        const currentStats = carrierData?.ratingStats || { average: 0, count: 0 };

        const newCount = currentStats.count + 1;
        const oldTotal = currentStats.average * currentStats.count;
        const newAverage = (oldTotal + finalRatingValue) / newCount;

        let newTier = 'BRONZE';
        if (newAverage >= 4.8 && newCount > 50) newTier = 'PLATINUM';
        else if (newAverage >= 4.5 && newCount > 20) newTier = 'GOLD';
        else if (newAverage >= 4.0 && newCount > 10) newTier = 'SILVER';

        t.update(carrierRef, {
          ratingStats: {
            average: parseFloat(newAverage.toFixed(2)),
            count: newCount,
            tier: newTier
          }
        });

        t.update(event.data!.ref, { 
            finalCalculatedScore: finalRatingValue,
            processedAt: admin.firestore.FieldValue.serverTimestamp()
        });

        if (bookingId) {
            const bookingRef = db.collection('bookings').doc(bookingId);
            t.update(bookingRef, { status: 'Rated' });
        }
      });
    } catch (error) {
      console.error('Error in onRatingCreated:', error);
    }
  }
);

// ---------------------------------------------------------------------
// 5. Booking Lifecycle Nervous System (ENHANCED - SC-488)
// ---------------------------------------------------------------------
export const onBookingStatusChange = onDocumentUpdated(
  'bookings/{bookingId}',
  async (event) => {
    const newData = event.data?.after.data();
    const oldData = event.data?.before.data();
    
    if (!newData || !oldData) return;
    
    const bookingId = event.params.bookingId;

    if (newData.status === oldData.status) return;

    const db = admin.firestore();
    const messaging = admin.messaging();
    
    // CASE A: New Booking Request -> Notify Carrier
    if (newData.status === 'Pending-Carrier-Confirmation' && oldData.status !== 'Pending-Carrier-Confirmation') {
        const carrierId = newData.carrierId;
        if (carrierId) {
            const carrierSnap = await db.collection('users').doc(carrierId).get();
            const tokens = carrierSnap.data()?.fcmTokens || [];
            if (tokens.length > 0) {
                await messaging.sendEachForMulticast({
                    tokens: tokens,
                    notification: {
                        title: 'طلب حجز جديد! 🎟️',
                        body: `لديك طلب حجز جديد بـ ${newData.seats} مقاعد. تفقد صندوق المهام.`
                    },
                    data: {
                        type: 'BOOKING_REQUEST',
                        bookingId: bookingId,
                        url: '/carrier/bookings'
                    }
                });
            }
        }
    }

    // CASE B: Carrier Accepted -> Notify Traveler to Pay
    if (newData.status === 'Pending-Payment' && oldData.status === 'Pending-Carrier-Confirmation') {
        const userSnap = await db.collection('users').doc(newData.userId).get();
        const tokens = userSnap.data()?.fcmTokens || [];
        if (tokens.length > 0) {
             await messaging.sendEachForMulticast({
                tokens: tokens,
                notification: {
                    title: 'تمت الموافقة على حجزك! ✅',
                    body: 'وافق الناقل على طلبك. يرجى إتمام دفع العربون لتثبيت المقعد.'
                },
                data: {
                    type: 'BOOKING_APPROVED',
                    bookingId: bookingId,
                    url: '/history'
                }
            });
        }
    }

    // [SC-488] CASE C: Deposit Confirmed -> The Financial Handshake
    if (newData.status === 'Confirmed' && oldData.status === 'Pending-Payment') {
        const travelerId = newData.userId;
        const carrierId = newData.carrierId;
        const tripId = newData.tripId;

        try {
            // 1. Notify Carrier: Payment Documented
            const carrierSnap = await db.collection('users').doc(carrierId).get();
            const carrierTokens = carrierSnap.data()?.fcmTokens || [];
            
            await db.collection('users').doc(carrierId).collection('notifications').add({
                type: 'booking_confirmed',
                title: '💰 تم توثيق استلام العربون',
                message: `قام المسافر بتوثيق دفع العربون لـ ${newData.seats} مقاعد. تم تأكيد الحجز نهائياً.`,
                isRead: false,
                createdAt: admin.firestore.FieldValue.serverTimestamp(),
                link: '/carrier/trips',
                userId: carrierId,
                relatedId: bookingId
            });

            if (carrierTokens.length > 0) {
                await messaging.sendEachForMulticast({
                    tokens: carrierTokens,
                    notification: {
                        title: '💰 تم توثيق دفع العربون!',
                        body: `تم تأكيد حجز ${newData.seats} مقاعد لرحلتك القادمة.`
                    },
                    data: { url: '/carrier/trips' }
                });
            }

            // 2. Notify Traveler: Final Victory
            const travelerSnap = await db.collection('users').doc(travelerId).get();
            const travelerTokens = travelerSnap.data()?.fcmTokens || [];

            await db.collection('users').doc(travelerId).collection('notifications').add({
                type: 'booking_confirmed',
                title: '🎟️ حجزك مؤكد الآن!',
                message: 'تم توثيق دفع العربون بنجاح. مقعدك محجوز الآن، يمكنك الانضمام للدردشة الجماعية.',
                isRead: false,
                createdAt: admin.firestore.FieldValue.serverTimestamp(),
                link: '/history',
                userId: travelerId,
                relatedId: bookingId
            });

            if (travelerTokens.length > 0) {
                await messaging.sendEachForMulticast({
                    tokens: travelerTokens,
                    notification: {
                        title: '🎟️ مبروك! حجزك مؤكد',
                        body: 'تم توثيق دفع العربون وتأمين مقعدك بنجاح.'
                    },
                    data: { url: '/history' }
                });
            }

            // 3. Auto-Join Group Chat (Restored from previous SC)
            const groupChatRef = db.collection('chats').doc(tripId);
            await db.runTransaction(async (t) => {
                const doc = await t.get(groupChatRef);
                if (!doc.exists) {
                    t.set(groupChatRef, {
                        id: tripId,
                        tripId: tripId,
                        isGroupChat: true,
                        participants: [carrierId, travelerId],
                        createdAt: admin.firestore.FieldValue.serverTimestamp(),
                        lastMessage: 'تم فتح باب الدردشة الجماعية للرحلة',
                        lastMessageTimestamp: admin.firestore.FieldValue.serverTimestamp(),
                        isClosed: false,
                        unreadCounts: { [carrierId]: 1, [travelerId]: 1 }
                    });
                } else {
                    t.update(groupChatRef, {
                        participants: admin.firestore.FieldValue.arrayUnion(travelerId),
                        [`unreadCounts.${travelerId}`]: admin.firestore.FieldValue.increment(1)
                    });
                }
            });
            
            await groupChatRef.collection('messages').add({
                content: '👋 انضم مسافر جديد إلى الرحلة بعد تأكيد العربون',
                senderId: 'system',
                type: 'system',
                timestamp: admin.firestore.FieldValue.serverTimestamp()
            });

        } catch (error) {
            console.error('[SC-488] Notification Handshake Error:', error);
        }
    }
  }
);

// ---------------------------------------------------------------------
// 6. Sovereign Admin Creator
// ---------------------------------------------------------------------
export const createSovereignAdmin = onCall(async (request) => {
  if (request.auth?.token.role !== 'owner') {
    throw new HttpsError('permission-denied', 'Access Restricted to Supreme Commander.');
  }

  const { email, password, firstName, lastName, permissions } = request.data;

  try {
    const userRecord = await admin.auth().createUser({
      email,
      password,
      displayName: `${firstName} ${lastName}`,
    });

    await admin.auth().setCustomUserClaims(userRecord.uid, { role: 'admin' });

    await admin.firestore().collection('users').doc(userRecord.uid).set({
      firstName,
      lastName,
      email,
      role: 'admin',
      permissions: permissions || [],
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      createdBy: request.auth.uid
    });

    return { success: true, uid: userRecord.uid };
  } catch (error: any) {
    throw new HttpsError('internal', error.message);
  }
});

// ---------------------------------------------------------------------
// 7. The Financial Brain
// ---------------------------------------------------------------------
export const runFinancialAudit = onCall(async (request) => {
    if (request.auth?.token.role !== 'owner' && request.auth?.token.role !== 'admin') {
         throw new HttpsError('permission-denied', 'Financial Audit is Restricted.');
    }

    const db = admin.firestore();
    const now = admin.firestore.Timestamp.now();
    const batch = db.batch();
    let operationCount = 0;

    try {
        const expiredUsersSnapshot = await db.collection('users')
            .where('isFinancialFrozen', '==', false)
            .where('subscriptionExpiresAt', '<', now)
            .limit(400) 
            .get();

        if (expiredUsersSnapshot.empty) {
            return { success: true, message: "No expired accounts found." };
        }

        expiredUsersSnapshot.docs.forEach((doc) => {
            const userRef = db.collection('users').doc(doc.id);
            batch.update(userRef, {
                isFinancialFrozen: true,
                subscriptionStatus: 'expired',
                lastAuditDate: now
            });
            operationCount++;
        });

        await batch.commit();
        return { success: true, count: operationCount };

    } catch (error: any) {
        console.error("Financial Audit Failed:", error);
        throw new HttpsError('internal', error.message);
    }
});

// ---------------------------------------------------------------------
// 8. The Trust Engine (ENHANCED [SC-491]: BRAIN SURGERY LOCK)
// ---------------------------------------------------------------------
export const acceptBookingSafe = onCall(async (request) => {
    if (request.auth?.token.role !== 'carrier') {
         throw new HttpsError('permission-denied', 'Carrier access only.');
    }

    const { bookingId } = request.data;
    const carrierId = request.auth.uid;
    const db = admin.firestore();
    const carrierRef = db.collection('users').doc(carrierId);
    const bookingRef = db.collection('bookings').doc(bookingId);

    try {
        await db.runTransaction(async (t) => {
            const carrierDoc = await t.get(carrierRef);
            const bookingDoc = await t.get(bookingRef);

            if (!bookingDoc.exists) throw new HttpsError('not-found', 'Booking not found.');
            const bookingData = bookingDoc.data();
            if (bookingData?.status !== 'Pending-Carrier-Confirmation') {
                throw new HttpsError('failed-precondition', 'Booking is not pending.');
            }

            // [SC-491] 1. Live Active Trip Query (Brain Surgery)
            // Instead of relying on a potentially denormalized field, we query the source of truth.
            const activeTripsQuery = await db.collection('trips')
                .where('carrierId', '==', carrierId)
                .where('status', 'in', ['Planned', 'In-Transit'])
                .limit(1)
                .get();

            if (!activeTripsQuery.empty) {
                // If the carrier has ANY trip that is not Completed or Cancelled, block.
                throw new HttpsError('already-exists', 'CARRIER_BUSY_ACTIVE_TRIP');
            }

            const userData = carrierDoc.data();
            
            // [SC-491] 2. Temporal Conflict Check (Opportunity vs Scheduled)
            const proposedTripSnap = await t.get(db.collection('trips').doc(bookingData.tripId));
            if (!proposedTripSnap.exists) throw new HttpsError('not-found', 'Trip associated with booking not found.');
            const proposedTrip = proposedTripSnap.data();
            const proposedStart = new Date(proposedTrip?.departureDate).getTime();
            const proposedEnd = proposedStart + ((proposedTrip?.estimatedDurationHours || 3) * 3600000);
            const BUFFER_MS = 45 * 60000; 

            // Scan carrier's future scheduled trips for collisions
            const scheduledTripsSnap = await db.collection('trips')
                .where('carrierId', '==', carrierId)
                .where('status', '==', 'Planned')
                .get();

            scheduledTripsSnap.forEach(doc => {
                const trip = doc.data();
                const tripStart = new Date(trip.departureDate).getTime();
                const tripEnd = tripStart + ((trip.estimatedDurationHours || 3) * 3600000);

                if (proposedStart < (tripEnd + BUFFER_MS) && (proposedEnd + BUFFER_MS) > tripStart) {
                    throw new HttpsError('failed-precondition', 'TEMPORAL_CONFLICT_SCHEDULED_TRIP');
                }
            });

            // 3. Subscription Logic
            const createdAt = userData?.createdAt?.toDate ? userData.createdAt.toDate() : new Date(userData?.createdAt);
            const daysElapsed = Math.floor((new Date().getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24));
            const isFreePeriod = daysElapsed < 90;

            if (!isFreePeriod) {
                if (userData?.hasUsedEmergencyCredit) {
                    throw new HttpsError('resource-exhausted', 'SUBSCRIPTION_EXPIRED');
                } else {
                    t.update(carrierRef, { hasUsedEmergencyCredit: true });
                }
            }

            // 4. Final Seal - Update status and link active trip
            t.update(bookingRef, { status: 'Pending-Payment', updatedAt: admin.firestore.FieldValue.serverTimestamp() });
            t.update(carrierRef, { currentActiveTripId: bookingData.tripId });
        });

        return { success: true, message: "Booking accepted successfully." };

    } catch (error: any) {
        console.error("Accept Booking Failed:", error);
        throw new HttpsError(error.code || 'internal', error.message); 
    }
});

// ---------------------------------------------------------------------
// 9. Sovereign Exit Protocol
// ---------------------------------------------------------------------
export const deleteTravelerAccount = onCall(async (request) => {
    if (!request.auth) {
        throw new HttpsError('unauthenticated', 'Must be logged in to delete account.');
    }
    
    const uid = request.auth.uid;
    const db = admin.firestore();
    
    try {
        const userDoc = await db.collection('users').doc(uid).get();
        if (userDoc.data()?.role !== 'traveler') {
             throw new HttpsError('permission-denied', 'Only travelers can self-destruct via this channel.');
        }

        await db.collection('users').doc(uid).update({
            firstName: 'Deleted User',
            lastName: 'Anonymized',
            email: `deleted_${uid}@safargate.void`,
            phoneNumber: admin.firestore.FieldValue.delete(),
            photoURL: null,
            fcmTokens: [],
            isDeactivated: true,
            deletedAt: admin.firestore.FieldValue.serverTimestamp()
        });

        await admin.auth().deleteUser(uid);

        return { success: true, message: "Identity neutralized. Archive preserved." };

    } catch (error: any) {
        console.error("Self-Destruct Failed:", error);
        throw new HttpsError('internal', error.message);
    }
});