'use server';
import * as admin from 'firebase-admin';
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { onDocumentCreated, onDocumentUpdated } from 'firebase-functions/v2/firestore';


// Initialize Admin SDK
if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();

// ---------------------------------------------------------------------
// 1. New Offer Notification
// ---------------------------------------------------------------------

 export const onNewOffer = onDocumentCreated(
  'trips/{tripId}/offers/{offerId}',
  async (event) => {
    const snap = event.data;
    if (!snap) return;

    const offer = snap.data();
    const { tripId, offerId } = event.params;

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

      // A. Create Internal Notification
      await db
        .collection('users')
        .doc(trip.userId)
        .collection('notifications')
        .add({
          type: 'new_offer',
          title: 'عرض سعر جديد! 🏷️',
          message: `لقد تلقيت عرضاً بقيمة ${offer.price} ${offer.currency} لرحلتك.`,
          isRead: false,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
          link: '/history',
          userId: trip.userId,
          relatedId: offerId,
        });

      // B. Send Push Notification if tokens exist
      if (tokens.length > 0) {
       await admin.messaging().sendEachForMulticast({
          tokens,
          notification: {
            title: 'عرض سعر جديد لرحلتك! 🏷️',
            body: `الكابتن ${carrierName} قدم عرضاً بقيمة ${offer.price} ${offer.currency}.`,
          },
          data: {
            link: '/history',
            tripId,
          },
        });
      }
    } catch (error) {
      console.error('Error in onNewOffer:', error);
    }
  }
);


// [SC-401 UNIFIED-V3] THE SOVEREIGN ATOMIC ENGINE
// Merges: Trip Stats + Carrier Record + Rating Notifications
// --------------------------------------------------------------------------
export const onTripCompleted = onDocumentUpdated("trips/{tripId}", async (event) => {
    const beforeData = event.data?.before.data();
    const afterData = event.data?.after.data();
    if (beforeData?.status === 'COMPLETED' || afterData?.status !== 'COMPLETED') {
        return null; // Protocol 88: Exit immediately
    }

    const carrierId = afterData?.carrierId;
    const tripId = event.params.tripId;
    const batch = db.batch();

    // ANALYTICS
    const globalStatsRef = db.doc('system_stats/global');
    batch.set(globalStatsRef, { totalCompletedTrips: admin.firestore.FieldValue.increment(1) }, { merge: true });

    if (carrierId) {
        const carrierRef = db.doc(`users/${carrierId}`);
        batch.set(carrierRef, { completedTripsCount: admin.firestore.FieldValue.increment(1) }, { merge: true });
    }

    // NOTIFICATIONS
    try {
        const bookingsSnap = await db.collection('bookings').where('tripId', '==', tripId).where('status', 'in', ['Confirmed', 'Pending-Payment']).get();

        if (!bookingsSnap.empty) {
            const fcmPromises: Promise<any>[] = [];
            bookingsSnap.forEach(doc => {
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
                    relatedId: tripId,
                });
                
                const sendFcm = async () => {
                    const userSnap = await db.collection('users').doc(booking.userId).get();
                    const tokens = userSnap.data()?.fcmTokens || [];
                    if (tokens.length > 0) {
                        await admin.messaging().sendEachForMulticast({
                            tokens: tokens,
                            notification: { title: 'حمد لله على السلامة! 🛬', body: 'الرحلة انتهت. رأيك يهمنا، قيم الكابتن الآن.'},
                            data: { link: `/history` }
                        });
                    }
                };
                fcmPromises.push(sendFcm().catch(e => console.warn(`FCM failed for user ${booking.userId}`, e)));
            });
            await Promise.all(fcmPromises);
        }
    } catch (error) {
        console.error(`[SC-290] Notification logic error:`, error);
    }

    try {
        await batch.commit();
    } catch (commitError) {
        console.error(`[SC-290] SOVEREIGN BATCH COMMIT FAILED:`, commitError);
    }
    
    return null;
});


// ---------------------------------------------------------------------
// 3. Chat Notifications
// ---------------------------------------------------------------------
export const sendChatMessageNotification = onDocumentCreated(
  'chats/{chatId}/messages/{messageId}',
  async (event) => {
    const snap = event.data;
    if (!snap) return;

    const message = snap.data();
    const chatId = event.params.chatId;

    // Filter System Messages to prevent notification spam
    if (message.type === 'system') return;

    try {
      const chatSnap = await db.collection('chats').doc(chatId).get();
      const chat = chatSnap.data();

      if (!chat || !chat.participants) return;

      const recipientUids = chat.participants.filter(
        (uid: string) => uid !== message.senderId
      );

      if (recipientUids.length === 0) return;

      const usersSnap = await db
        .collection('users')
        .where(admin.firestore.FieldPath.documentId(), 'in', recipientUids)
        .get();

      const allTokens: string[] = [];
      const batch = db.batch();

      usersSnap.forEach(doc => {
        const userData = doc.data();

        if (Array.isArray(userData.fcmTokens)) {
          allTokens.push(...userData.fcmTokens);
        }

        const notifRef = db
          .collection('users')
          .doc(doc.id)
          .collection('notifications')
          .doc();

        batch.set(notifRef, {
          type: 'group_chat_message',
          title: `رسالة من ${message.senderName || 'مستخدم'}`,
          message:
            message.content.substring(0, 50) +
            (message.content.length > 50 ? '...' : ''),
          isRead: false,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
          link: '/chats',
          userId: doc.id,
          relatedId: chatId,
        });
      });

      await batch.commit();

      if (allTokens.length > 0) {
        await admin.messaging().sendEachForMulticast({
          tokens: allTokens,
          notification: {
            title: `💬 ${message.senderName || 'رسالة جديدة'}`,
            body: message.content.substring(0, 100),
          },
          data: {
            chatId,
            link: '/chats',
          },
        });
      }
    } catch (error) {
      console.error('Error in sendChatMessageNotification:', error);
    }
  }
);


// ---------------------------------------------------------------------
// 4. The Sovereign Verdict Engine [SC-403 UPGRADED]
// ---------------------------------------------------------------------
export const onRatingCreated = onDocumentCreated(
  'ratings/{ratingId}',
  async (event) => {
    const snap = event.data;
    if (!snap) return;

    const rating = snap.data();
    const { carrierId, bookingId, details, processedAt } = rating;

    // Idempotency Guard
    if (processedAt) {
        console.log(`[SC-403] Rating ${snap.id} already processed.`);
        return;
    }

    if (!carrierId) return;

    try {
      const carrierRef = db.collection('users').doc(carrierId);
      
      // --- [SC-403] Sovereign Trust Shield Math ---
      
      // 1. Deconstruct and Normalize Inputs (0-100 scale)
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

        // 2. Atomic Weighted Average calculation for each indicator
        const priceScore = ((oldStats.priceScore * oldStats.count) + newPriceVal) / newCount;
        const drivingScore = ((oldStats.drivingScore * oldStats.count) + newDrivingVal) / newCount;
        const vehicleScore = ((oldStats.vehicleScore * oldStats.count) + newVehicleVal) / newCount;
        const serviceScore = ((oldStats.serviceScore * oldStats.count) + newServiceVal) / newCount;

        // 3. Trend Recognition Engine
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

        // 4. Apply Sovereign Weights (Final Score out of 100)
        // Weights: Price(35%) + Driving(25%) + Vehicle(20%) + Service(20%)
        const totalScore100 = (priceScore * 0.35) + (drivingScore * 0.25) + (vehicleScore * 0.20) + (serviceScore * 0.20);
        
        // Convert to 0-5 Scale for Legacy Compatibility
        const finalRatingValue = parseFloat(((totalScore100 / 100) * 5).toFixed(2));

        // 5. Tier Promotion Logic
        let newTier = 'BRONZE';
        if (finalRatingValue >= 4.8 && newCount > 50) newTier = 'PLATINUM';
        else if (finalRatingValue >= 4.5 && newCount > 20) newTier = 'GOLD';
        else if (finalRatingValue >= 4.0 && newCount > 10) newTier = 'SILVER';

        // 6. Execute Multi-Document Sovereign Sync (SSOT)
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

        // 7. Finalize and Seal the Verdict
        t.update(snap.ref, {
          finalCalculatedScore: finalRatingValue,
          processedAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        // 8. Close the Booking Review Cycle
        if (bookingId) {
          const bookingRef = db.collection('bookings').doc(bookingId);
          t.update(bookingRef, { status: 'Rated', reviewStatus: 'Completed' });
        }
      });
    } catch (error) {
      console.error('[SC-403] Sovereign Judgment Failed:', error);
    }
  }
);


export const onBookingStatusChange = onDocumentUpdated(
  'bookings/{bookingId}',
  async (event) => {
    const change = event.data;
    if (!change) return;

    const newData = change.after.data();
    const oldData = change.before.data();
    const bookingId = event.params.bookingId;

    if (!newData || !oldData) return;
    if (newData.status === oldData.status) return;

    if (newData.status === 'Pending-Carrier-Confirmation' && oldData.status !== 'Pending-Carrier-Confirmation') {
      const carrierId = newData.carrierId;
      if (carrierId) {
        const carrierSnap = await db.collection('users').doc(carrierId).get();
        const tokens = carrierSnap.data()?.fcmTokens || [];

        if (tokens.length > 0) {
          await admin.messaging().sendEachForMulticast({
            tokens,
            notification: {
              title: 'طلب حجز جديد! 🎟️',
              body: `لديك طلب حجز جديد بـ ${newData.seats} مقاعد. تفقد صندوق المهام.`,
            },
            data: {
              type: 'BOOKING_REQUEST',
              bookingId,
              url: '/carrier/bookings',
            },
          });
        }
      }
    }

    if (newData.status === 'Pending-Payment' && oldData.status === 'Pending-Carrier-Confirmation') {
      const userSnap = await db.collection('users').doc(newData.userId).get();
      const tokens = userSnap.data()?.fcmTokens || [];

      if (tokens.length > 0) {
        await admin.messaging().sendEachForMulticast({
          tokens,
          notification: {
            title: 'تمت الموافقة على حجزك! ✅',
            body: 'وافق الناقل على طلبك. يرجى إتمام دفع العربون لتثبيت المقعد.',
          },
          data: {
            type: 'BOOKING_APPROVED',
            bookingId,
            url: '/history',
          },
        });
      }
    }
  }
);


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


export const runFinancialAudit = onCall(async (request) => {
    if (request.auth?.token.role !== 'owner' && request.auth?.token.role !== 'admin') {
         throw new HttpsError('permission-denied', 'Financial Audit is Restricted.');
    }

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
        throw new HttpsError('internal', error.message);
    }
});

export const acceptBookingSafe = onCall(async (request) => {
    if (request.auth?.token.role !== 'carrier') {
         throw new HttpsError('permission-denied', 'Carrier access only.');
    }

    const { bookingId } = request.data;
    const carrierId = request.auth.uid;
    const carrierRef = db.collection('users').doc(carrierId);
    const bookingRef = db.collection('bookings').doc(bookingId);

    try {
        await db.runTransaction(async (t) => {
            const carrierDoc = await t.get(carrierRef);
            const bookingDoc = await t.get(bookingRef);

            if (!bookingDoc.exists) throw new HttpsError('not-found', 'Booking not found.');
            if (bookingDoc.data()?.status !== 'Pending-Carrier-Confirmation') {
                throw new HttpsError('failed-precondition', 'Booking is not pending.');
            }

            const userData = carrierDoc.data();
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

            t.update(bookingRef, { status: 'Pending-Payment', updatedAt: admin.firestore.FieldValue.serverTimestamp() });
        });

        return { success: true, message: "Booking accepted successfully." };

    } catch (error: any) {
        throw new HttpsError(error.code || 'internal', error.message); 
    }
});

export const rejectTopup = onCall(async (request) => {
    if (request.auth?.token.role !== 'owner' && request.auth?.token.role !== 'admin') {
         throw new HttpsError('permission-denied', 'Financial Authority Restricted.');
    }

    const { requestId, reason } = request.data;
    if (!requestId) throw new HttpsError('invalid-argument', 'Request ID is required.');

    const requestRef = db.collection('topup_requests').doc(requestId);
    let requestData: any;

    try {
        await db.runTransaction(async (t) => {
            const requestDoc = await t.get(requestRef);
            if (!requestDoc.exists) throw new HttpsError('not-found', 'Request not found.');
            
            requestData = requestDoc.data();
            if (requestData?.status !== 'PENDING') throw new HttpsError('failed-precondition', 'Request is not pending.');

            t.update(requestRef, {
                status: 'REJECTED',
                processedAt: admin.firestore.FieldValue.serverTimestamp(),
                processedBy: request.auth?.uid,
                rejectionReason: reason || 'Rejected by admin.'
            });
        });

        if (requestData?.carrierId) {
            try {
                const userDoc = await db.collection('users').doc(requestData.carrierId).get();
                const tokens = userDoc.data()?.fcmTokens;

                if (tokens && Array.isArray(tokens) && tokens.length > 0) {
                     await admin.messaging().sendEachForMulticast({
                        tokens,
                        notification: {
                            title: '❌ تم رفض طلب الشحن',
                            body: `عذراً، تم رفض طلب شحن الرصيد. السبب: ${reason || 'يرجى مراجعة الإدارة'}.`,
                        },
                        data: {
                            type: 'TOPUP_REJECTED',
                            requestId: requestId,
                            url: '/carrier'
                        }
                    });
                }
            } catch (msgError) {
                console.error('[SC-218] Failed to send rejection notification:', msgError);
            }
        }

        return { success: true, message: "Request rejected." };

    } catch (error: any) {
        throw new HttpsError(error.code || 'internal', error.message); 
    }
});
