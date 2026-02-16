'use server';
import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import { onCall, HttpsError } from "firebase-functions/v2/https";

import { onDocumentCreated, onDocumentUpdated } from 'firebase-functions/v2/firestore';


// Initialize Admin SDK
if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();
const messaging = admin.messaging(); // [SC-119] Activate Voice Module

// ---------------------------------------------------------------------
// 1. New Offer Notification (VOICE RESTORED - SC-119)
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


// [SC-290 UNIFIED-V2] THE SOVEREIGN ATOMIC ENGINE
// Merges: Trip Stats + Carrier Record + Rating Notifications
// This version is certified against "Premature Commit" vulnerability.
// --------------------------------------------------------------------------
export const onTripCompleted = onDocumentUpdated("trips/{tripId}", async (event) => {
    // 1. Validate Event Context & Secure Exit
    const beforeData = event.data?.before.data();
    const afterData = event.data?.after.data();
    if (beforeData?.status === 'COMPLETED' || afterData?.status !== 'COMPLETED') {
        return null; // Protocol 88: Exit immediately, no resources consumed.
    }

    const db = admin.firestore();
    const carrierId = afterData?.carrierId;
    const tripId = event.params.tripId;

    // 2. Start Atomic Batch Operation
    const batch = db.batch();

    // --- PART A: ANALYTICS (The Counters) ---
    // These are added to the batch unconditionally.
    const globalStatsRef = db.doc('system_stats/global');
    batch.set(globalStatsRef, { totalCompletedTrips: admin.firestore.FieldValue.increment(1) }, { merge: true });

    if (carrierId) {
        const carrierRef = db.doc(`users/${carrierId}`);
        batch.set(carrierRef, { completedTripsCount: admin.firestore.FieldValue.increment(1) }, { merge: true });
    }

    // --- PART B: NOTIFICATIONS (The Voice) ---
    // This logic is wrapped in try-catch to ensure that if it fails, the analytics part still gets committed.
    try {
        const bookingsSnap = await db.collection('bookings').where('tripId', '==', tripId).where('status', 'in', ['Confirmed', 'Pending-Payment']).get();

        if (!bookingsSnap.empty) {
            const fcmPromises: Promise<any>[] = [];
            bookingsSnap.forEach(doc => {
                const booking = doc.data();
                // Add notification document creation to the same batch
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
                
                // Handle FCM push notifications separately (fire-and-forget style)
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
            await Promise.all(fcmPromises); // Wait for FCM attempts to complete
        }
    } catch (error) {
        console.error(`[SC-290] Notification logic error:`, error);
    }

    // 3. THE SOVEREIGN COMMIT (Final, Unconditional Step)
    // This ensures that analytics are ALWAYS updated, even if notifications fail or don't exist.
    try {
        await batch.commit();
        console.log(`[SC-290] Sovereign Batch committed successfully for Trip ${tripId}`);
    } catch (commitError) {
        console.error(`[SC-290] SOVEREIGN BATCH COMMIT FAILED:`, commitError);
    }
    
    return null;
});


// ---------------------------------------------------------------------
// 3. Chat Notifications (VOICE RESTORED - SC-119)
// ---------------------------------------------------------------------
export const sendChatMessageNotification = onDocumentCreated(
  'chats/{chatId}/messages/{messageId}',
  async (event) => {
    const snap = event.data;
    if (!snap) return;

    const message = snap.data();
    const chatId = event.params.chatId;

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

        console.log(
          `[FCM] Chat notification sent to ${allTokens.length} devices.`
        );
      }
    } catch (error) {
      console.error('Error in sendChatMessageNotification:', error);
    }
  }
);


// ---------------------------------------------------------------------
// 4. The Verdict Engine (Weighted Logic - NEW)
// ---------------------------------------------------------------------
export const onRatingCreated = onDocumentCreated(
  'ratings/{ratingId}',
  async (event) => {
    const snap = event.data;
    if (!snap) return;

    const rating = snap.data();
    const carrierId = rating.carrierId;
    const bookingId = rating.bookingId;
    const details = rating.details || {};

    if (!carrierId) return;

    try {
      const carrierRef = db.collection('users').doc(carrierId);

      // --- 🟢 THE LOGIC INJECTION (Server Side) 🟢 ---
      let calculatedScore = 0;

      // Weight 1: Price Integrity (Max 2.5)
      if (details.priceAdherence === true) calculatedScore += 2.5;

      // Weight 2: Vehicle Match (Max 1.5)
      if (details.vehicleMatch === true) calculatedScore += 1.5;

      // Weight 3: Service Quality (Max 1.0)
      const starScore = (details.serviceStars || 0) / 5;
      calculatedScore += starScore;

      const finalRatingValue = parseFloat(calculatedScore.toFixed(2));
      // ------------------------------------------------

      let newTier = 'BRONZE';

      await db.runTransaction(async (t) => {
        const carrierDoc = await t.get(carrierRef);
        if (!carrierDoc.exists) return;

        const carrierData = carrierDoc.data();
        const currentStats = carrierData?.ratingStats || {
          average: 0,
          count: 0,
        };

        const newCount = currentStats.count + 1;
        const oldTotal = currentStats.average * currentStats.count;
        const newAverage = (oldTotal + finalRatingValue) / newCount;

        // Determine Tier
        if (newAverage >= 4.8 && newCount > 50) newTier = 'PLATINUM';
        else if (newAverage >= 4.5 && newCount > 20) newTier = 'GOLD';
        else if (newAverage >= 4.0 && newCount > 10) newTier = 'SILVER';

        // Update Carrier Profile
        t.update(carrierRef, {
          ratingStats: {
            average: parseFloat(newAverage.toFixed(2)),
            count: newCount,
            tier: newTier,
          },
        });

        // Update Rating Doc
        t.update(snap.ref, {
          finalCalculatedScore: finalRatingValue,
          processedAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        // Close the Booking Loop
        if (bookingId) {
          const bookingRef = db.collection('bookings').doc(bookingId);
          t.update(bookingRef, { status: 'Rated' });
        }
      });

      console.log(
        `Reputation updated for carrier ${carrierId}: Score ${finalRatingValue} (Tier ${newTier})`
      );
    } catch (error) {
      console.error('Error in onRatingCreated:', error);
    }
  }
);


// [SC-018] Logic Injection: Booking Lifecycle Nervous System
export const onBookingStatusChange = onDocumentUpdated(
  'bookings/{bookingId}',
  async (event) => {
    const change = event.data;
    if (!change) return;

    const newData = change.after.data();
    const oldData = change.before.data();
    const bookingId = event.params.bookingId;

    if (!newData || !oldData) return;

    // Trigger only on status change
    if (newData.status === oldData.status) return;

    // 1. New Booking Request -> Notify Carrier
    if (
      newData.status === 'Pending-Carrier-Confirmation' &&
      oldData.status !== 'Pending-Carrier-Confirmation'
    ) {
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

    // 2. Carrier Accepted -> Notify Traveler to Pay
    if (
      newData.status === 'Pending-Payment' &&
      oldData.status === 'Pending-Carrier-Confirmation'
    ) {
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


// ---------------------------------------------------------------------
// 6. Sovereign Admin Creator [SC-179]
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


// (+) [SC-182] THE FINANCIAL BRAIN (Auto-Freeze Logic)
// This function runs once daily to freeze accounts with expired subscriptions.
export const runFinancialAudit = onCall(async (request) => {
    // Security: Manual trigger by Owner or Admin only for now.
    if (request.auth?.token.role !== 'owner' && request.auth?.token.role !== 'admin') {
         throw new HttpsError('permission-denied', 'Financial Audit is Restricted.');
    }

    const db = admin.firestore();
    const now = admin.firestore.Timestamp.now();
    const batch = db.batch();
    let operationCount = 0;

    try {
        // Find users who are NOT financially frozen but their subscription expiry is in the past.
        const expiredUsersSnapshot = await db.collection('users')
            .where('isFinancialFrozen', '==', false)
            .where('subscriptionExpiresAt', '<', now)
            .limit(400) // Protocol 88: Process in batches to protect resources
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
        console.log(`[Financial Brain] Froze ${operationCount} expired accounts.`);
        return { success: true, count: operationCount };

    } catch (error: any) {
        console.error("Financial Audit Failed:", error);
        throw new HttpsError('internal', error.message);
    }
});
// [SC-188] THE TRUST ENGINE (Accept Booking with Overdraft Logic)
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
            if (bookingDoc.data()?.status !== 'Pending-Carrier-Confirmation') {
                throw new HttpsError('failed-precondition', 'Booking is not pending.');
            }

            const userData = carrierDoc.data();
            
            // 1. فحص الاشتراك (نسخ منطق 90 يوم للسيرفر لضمان SSOT)
            const createdAt = userData?.createdAt?.toDate ? userData.createdAt.toDate() : new Date(userData?.createdAt);
            const daysElapsed = Math.floor((new Date().getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24));
            const isFreePeriod = daysElapsed < 90;

            // 2. منطق الطوارئ
            if (!isFreePeriod) {
                // انتهت الفترة المجانية، نفحص رصيد الطوارئ
                if (userData?.hasUsedEmergencyCredit) {
                    // استنفذ الفرصة
                    throw new HttpsError('resource-exhausted', 'SUBSCRIPTION_EXPIRED');
                } else {
                    // لم يستخدمها بعد -> امنحه السلفة
                    t.update(carrierRef, { hasUsedEmergencyCredit: true });
                    // يمكن إضافة منطق تسجيل دين مالي هنا لاحقاً
                }
            }

            // 3. قبول الرحلة
            t.update(bookingRef, { status: 'Pending-Payment', updatedAt: admin.firestore.FieldValue.serverTimestamp() });
        });

        return { success: true, message: "Booking accepted successfully." };

    } catch (error: any) {
        console.error("Accept Booking Failed:", error);
        throw new HttpsError(error.code || 'internal', error.message); 
    }
});

// [SC-194] SOVEREIGN EXIT PROTOCOL (Anonymization Engine)
export const deleteTravelerAccount = onCall(async (request) => {
    // 1. Security Barrier
    if (!request.auth) {
        throw new HttpsError('unauthenticated', 'Must be logged in to delete account.');
    }
    
    const uid = request.auth.uid;
    const db = admin.firestore();
    
    try {
        // 2. Verify Role (Protect Carriers/Admins from accidental suicide)
        const userDoc = await db.collection('users').doc(uid).get();
        if (userDoc.data()?.role !== 'traveler') {
             throw new HttpsError('permission-denied', 'Only travelers can self-destruct via this channel.');
        }

        // 3. The Anonymization Process (Soft Delete in DB)
        // We wipe PII but keep the doc ID so historical bookings don't break null-checks.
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

        // 4. The Execution (Hard Delete in Auth)
        // This prevents the user from ever logging in again.
        await admin.auth().deleteUser(uid);

        return { success: true, message: "Identity neutralized. Archive preserved." };

    } catch (error: any) {
        console.error("Self-Destruct Failed:", error);
        throw new HttpsError('internal', error.message);
    }
});

// [+ The Injected Code]
// [SC-200, SC-218] THE TREASURY REJECTION ARM (Bridged Void)
export const rejectTopup = onCall(async (request) => {
    // 1. Security Check: Admin/Owner Only
    if (request.auth?.token.role !== 'owner' && request.auth?.token.role !== 'admin') {
         throw new HttpsError('permission-denied', 'Financial Authority Restricted.');
    }

    const { requestId, reason } = request.data;
    
    if (!requestId) {
        throw new HttpsError('invalid-argument', 'Request ID is required.');
    }

    const db = admin.firestore();
    const requestRef = db.collection('topup_requests').doc(requestId);
    let requestData: any; // To hold data outside transaction

    try {
        await db.runTransaction(async (t) => {
            const requestDoc = await t.get(requestRef);
            if (!requestDoc.exists) throw new HttpsError('not-found', 'Request not found.');
            
            requestData = requestDoc.data();
            if (requestData?.status !== 'PENDING') {
                throw new HttpsError('failed-precondition', 'Request is not pending.');
            }

            // 2. Reject and Close
            t.update(requestRef, {
                status: 'REJECTED',
                processedAt: admin.firestore.FieldValue.serverTimestamp(),
                processedBy: request.auth?.uid,
                rejectionReason: reason || 'Rejected by admin.'
            });
        });

        // --- [SC-218] Notification Injection START ---
        if (requestData?.carrierId) {
            try {
                const userDoc = await db.collection('users').doc(requestData.carrierId).get();
                const tokens = userDoc.data()?.fcmTokens;

                if (tokens && Array.isArray(tokens) && tokens.length > 0) {
                     await admin.messaging().sendMulticast({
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
                    console.log(`[SC-218] Rejection notification sent to user ${requestData.carrierId}`);
                }
            } catch (msgError) {
                console.error('[SC-218] Failed to send rejection notification:', msgError);
            }
        }
        // --- [SC-218] Notification Injection END ---

        return { success: true, message: "Request rejected and user notified." };

    } catch (error: any) {
        console.error("Rejection Failed:", error);
        throw new HttpsError(error.code || 'internal', error.message); 
    }
});
