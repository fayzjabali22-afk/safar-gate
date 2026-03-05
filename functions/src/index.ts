
import * as admin from "firebase-admin";
import { onDocumentCreated, onDocumentUpdated } from "firebase-functions/v2/firestore";
import { onCall, HttpsError } from "firebase-functions/v2/https";

/**
 * @file functions/src/index.ts
 * @description THE REINFORCED SOVEREIGN BRAIN (PHASE 14 - SC-640)
 * [SC-640]: Implementation of Rule-Aware Trial Management.
 */

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();

// --- 🛑 PRIVATE SENSORS (Internal Helpers) ---
async function sendSovereignNotification(userId: string, title: string, message: string, type: string, relatedId?: string) {
    try {
        const notifRef = db.collection('users').doc(userId).collection('notifications').doc();
        await notifRef.set({
            id: notifRef.id,
            type,
            title,
            message,
            isRead: false,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            link: type === 'group_chat_message' ? '/chats' : '/history',
            userId,
            relatedId: relatedId || null
        });
    } catch (e) {
        console.warn(`[Notif Bypass] Delivery failed for user ${userId}`);
    }
}

// --- 🛡️ DOMAIN 0: IDENTITY & LIFECYCLE ---
/**
 * @trigger onUserCreated
 * @description [SC-640] Rule-Aware Time Dictatorship.
 * Dynamically lookups country trial rules to seal the initial period.
 */
export const onUserCreated = onDocumentCreated('users/{userId}', async (event) => {
    const snap = event.data;
    if (!snap) return;

    const userData = snap.data();
    // Default country fallback if not set at registration
    const country = (userData?.operatingCountry || 'JO').toUpperCase();
    
    let trialDays = 90; // Global Default

    try {
        const ruleSnap = await db.collection('pricing_rules').doc(country).get();
        if (ruleSnap.exists) {
            // [SC-640]: SSOT Lookup for dynamic duration
            trialDays = ruleSnap.data()?.trialOverrideDays || 90;
        }
    } catch (e) {
        console.warn(`[Trial Sensor] Rule lookup failed for ${country}, using fallback.`);
    }

    const trialEnd = new Date();
    trialEnd.setDate(trialEnd.getDate() + trialDays);

    return snap.ref.update({
        trialEndsAt: admin.firestore.Timestamp.fromDate(trialEnd),
        subscriptionStatus: 'trial',
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
});

// --- 🛣️ DOMAIN 1: LOGISTICS & TRIP LIFECYCLE ---
export const onTripUpdated = onDocumentUpdated('trips/{tripId}', async (event) => {
    const before = event.data?.before.data();
    const after = event.data?.after.data();
    if (!before || !after || before.status === after.status) return;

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
});

// --- 🎟️ DOMAIN 2: BOOKING & COMMUNICATIONS ---
export const onBookingUpdated = onDocumentUpdated('bookings/{bookingId}', async (event) => {
    const before = event.data?.before.data();
    const after = event.data?.after.data();
    if (!before || !after || before.status === after.status) return;

    const { userId, carrierId, tripId, status } = after;

    if (status === 'Pending-Payment') {
        await sendSovereignNotification(userId, '✅ تمت الموافقة!', 'وافق الناقل على حجزك. يرجى دفع العربون.', 'booking_confirmed', tripId);
    } else if (status === 'Confirmed') {
        await sendSovereignNotification(carrierId, '💰 تم التأكيد!', 'قام المسافر بدفع العربون وتأكيد المقعد.', 'booking_confirmed', tripId);
    } else if (status === 'Cancelled') {
        const title = '⚠️ حجز ملغى';
        const msg = after.cancelledBy === 'carrier' ? 'نعتذر، قام الناقل بإلغاء الحجز.' : 'قام المسافر بإلغاء حجز مقعده.';
        const recipient = after.cancelledBy === 'carrier' ? userId : carrierId;
        await sendSovereignNotification(recipient, title, msg, 'trip_update', tripId);
    }
});

export const onOfferCreated = onDocumentCreated('trips/{tripId}/offers/{offerId}', async (event) => {
    const tripSnap = await db.collection('trips').doc(event.params.tripId).get();
    if (!tripSnap.exists) return;
    const tripData = tripSnap.data()!;
    await sendSovereignNotification(tripData.userId, '🏷️ عرض سعر جديد!', 'وصلك عرض جديد لطلب رحلتك.', 'new_offer', event.params.tripId);
});

export const onChatMessageCreated = onDocumentCreated('chats/{chatId}/messages/{messageId}', async (event) => {
    const msgData = event.data?.data();
    if (!msgData || msgData.senderId === 'SYSTEM') return;

    const chatSnap = await db.collection('chats').doc(event.params.chatId).get();
    if (!chatSnap.exists) return;

    const recipients = (chatSnap.data()!.participants as string[]).filter(p => p !== msgData.senderId);
    for (const recipientId of recipients) {
        await sendSovereignNotification(recipientId, '💬 رسالة جديدة', `${msgData.senderName}: ${msgData.content}`, 'group_chat_message', event.params.chatId);
    }
});

export const onRatingCreated = onDocumentCreated('ratings/{ratingId}', async (event) => {
    const data = event.data?.data();
    if (!data) return;

    const carrierId = data.carrierId;
    const ratingValue = data.details?.serviceStars || 0;

    return db.runTransaction(async (t) => {
        const carrierRef = db.collection('users').doc(carrierId);
        const carrierSnap = await t.get(carrierRef);
        if (!carrierSnap.exists()) return;

        const stats = carrierSnap.data()?.ratingStats || { average: 0, count: 0, tier: 'BRONZE' };
        const newCount = stats.count + 1;
        const newAverage = ((stats.average * stats.count) + ratingValue) / newCount;

        let newTier = 'BRONZE';
        if (newAverage >= 4.8 && newCount >= 50) newTier = 'PLATINUM';
        else if (newAverage >= 4.5 && newCount >= 20) newTier = 'GOLD';
        else if (newAverage >= 4.0 && newCount >= 5) newTier = 'SILVER';

        t.update(carrierRef, {
            ratingStats: {
                average: newAverage,
                count: newCount,
                tier: newTier
            },
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });
    });
});

// --- ⚖️ DOMAIN 3: SOVEREIGN ENFORCEMENT (CALLABLES) ---
export const cancelBookingSovereign = onCall(async (request) => {
    const { bookingId, reason, cancelledBy } = request.data;
    if (!bookingId || !request.auth) throw new HttpsError('invalid-argument', 'AUTH_REQUIRED');

    return db.runTransaction(async (t) => {
        const bookingRef = db.collection('bookings').doc(bookingId);
        const bookingSnap = await t.get(bookingRef);
        if (!bookingSnap.exists) throw new HttpsError('not-found', 'BOOKING_NOT_FOUND');
        
        const bookingData = bookingSnap.data()!;
        if (bookingData.status === 'Cancelled') return { success: true };

        t.update(bookingRef, {
            status: 'Cancelled',
            cancelledAt: admin.firestore.FieldValue.serverTimestamp(),
            cancelledBy,
            cancellationReason: reason || 'Sovereign Directive'
        });

        t.update(db.collection('trips').doc(bookingData.tripId), {
            availableSeats: admin.firestore.FieldValue.increment(bookingData.seats),
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });

        return { success: true };
    });
});

export const confirmArrivalSovereign = onCall(async (request) => {
    const { tripId } = request.data;
    if (!tripId || !request.auth) throw new HttpsError('invalid-argument', 'TRIP_ID_REQUIRED');

    return db.runTransaction(async (t) => {
        const tripRef = db.collection('trips').doc(tripId);
        const tripSnap = await t.get(tripRef);
        if (!tripSnap.exists) throw new HttpsError('not-found', 'TRIP_NOT_FOUND');

        t.update(tripRef, { 
            status: 'Completed', 
            actualArrivalTime: admin.firestore.FieldValue.serverTimestamp(),
            updatedAt: admin.firestore.FieldValue.serverTimestamp() 
        });

        const bookingsSnap = await db.collection('bookings').where('tripId', '==', tripId).where('status', '==', 'Confirmed').get();
        bookingsSnap.docs.forEach(doc => {
            t.update(doc.ref, { status: 'Completed', updatedAt: admin.firestore.FieldValue.serverTimestamp() });
        });

        return { success: true };
    });
});

export const toggleUserFreezeStatus = onCall(async (request) => {
    if (!request.auth || (request.auth.token.role !== 'owner' && request.auth.token.role !== 'admin')) {
        throw new HttpsError('permission-denied', 'ADMIN_ONLY');
    }
    const { targetUserId, freezeType, reason } = request.data;
    const userRef = db.collection('users').doc(targetUserId);
    const userSnap = await userRef.get();
    if (!userSnap.exists) throw new HttpsError('not-found', 'USER_NOT_FOUND');

    const userData = userSnap.data()!;
    const isBehavioral = freezeType === 'behavioral';
    const shouldFreeze = isBehavioral ? !userData.isDeactivated : !userData.isFinancialFrozen;

    const updatePayload: any = { updatedAt: admin.firestore.FieldValue.serverTimestamp() };
    if (isBehavioral) updatePayload.isDeactivated = shouldFreeze;
    else updatePayload.isFinancialFrozen = shouldFreeze;

    await db.runTransaction(async (t) => {
        t.update(userRef, updatePayload);
        
        const logRef = db.collection('admin_logs').doc();
        t.set(logRef, {
            action: shouldFreeze ? 'FREEZE' : 'UNFREEZE',
            freezeType,
            targetUserId,
            adminId: request.auth!.uid,
            adminEmail: request.auth!.token.email || 'Admin',
            timestamp: admin.firestore.FieldValue.serverTimestamp(),
            reason: reason || 'Sovereign Directive',
            snapshot: {
                userEmail: userData.email || 'N/A',
                oldState: { isDeactivated: !!userData.isDeactivated, isFinancialFrozen: !!userData.isFinancialFrozen },
                newState: updatePayload
            }
        });
    });

    await admin.auth().setCustomUserClaims(targetUserId, {
        ...(isBehavioral && { isDeactivated: shouldFreeze }),
        ...(!isBehavioral && { isFinancialFrozen: shouldFreeze })
    });

    return { success: true, newState: shouldFreeze };
});

export const deleteTravelerAccount = onCall(async (request) => {
    if (!request.auth) throw new HttpsError('unauthenticated', 'AUTH_REQUIRED');
    const uid = request.auth.uid;

    const activeBookings = await db.collection('bookings')
        .where('userId', '==', uid)
        .where('status', 'in', ['Confirmed', 'Pending-Payment', 'Pending-Carrier-Confirmation'])
        .limit(1)
        .get();

    if (!activeBookings.empty) {
        throw new HttpsError('failed-precondition', 'ACTIVE_BOOKING_EXISTS');
    }

    await db.collection('users').doc(uid).delete();
    await admin.auth().deleteUser(uid);

    return { success: true };
});

// --- 🏦 DOMAIN 4: TREASURY & MANIFEST ---
export const approveTopup = onCall(async (request) => {
    if (!request.auth || (request.auth.token.role !== 'owner' && request.auth.token.role !== 'admin')) {
        throw new HttpsError('permission-denied', 'ADMIN_ONLY');
    }
    const { requestId } = request.data;
    
    return db.runTransaction(async (t) => {
        const reqRef = db.collection('topup_requests').doc(requestId);
        const reqSnap = await t.get(reqRef);
        if (!reqSnap.exists) throw new HttpsError('not-found', 'REQUEST_NOT_FOUND');
        
        const reqData = reqSnap.data()!;
        const userRef = db.collection('users').doc(reqData.carrierId);
        const userSnap = await t.get(userRef);
        if (!userSnap.exists) throw new HttpsError('not-found', 'CARRIER_NOT_FOUND');

        const userData = userSnap.data()!;
        const oldBalance = userData.walletBalance || 0;
        const newBalance = oldBalance + reqData.amount;

        t.update(reqRef, { 
            status: 'APPROVED', 
            processedAt: admin.firestore.FieldValue.serverTimestamp(),
            processedBy: request.auth!.uid 
        });

        t.update(userRef, {
            walletBalance: newBalance,
            isFinancialFrozen: false,
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });

        const transRef = userRef.collection('wallet_transactions').doc();
        t.set(transRef, {
            id: transRef.id,
            userId: reqData.carrierId,
            amount: reqData.amount,
            currency: reqData.currency || 'JOD',
            type: 'TOPUP',
            status: 'COMPLETED',
            description: `شحن رصيد معتمد - طلب رقم: ${requestId}`,
            relatedId: requestId,
            balanceBefore: oldBalance,
            balanceAfter: newBalance,
            createdAt: admin.firestore.FieldValue.serverTimestamp()
        });
        
        const logRef = db.collection('admin_logs').doc();
        t.set(logRef, {
            action: 'HR_ACTION',
            reason: `اعتماد شحن مالي: ${reqData.amount} د.أ للناقل ${reqData.carrierName}`,
            targetUserId: reqData.carrierId,
            adminId: request.auth!.uid,
            adminEmail: request.auth!.token.email || 'Admin',
            timestamp: admin.firestore.FieldValue.serverTimestamp(),
            snapshot: {
                requestId,
                amount: reqData.amount,
                balanceBefore: oldBalance,
                balanceAfter: newBalance
            }
        });

        return { success: true };
    });
});

export const rejectTopup = onCall(async (request) => {
    if (!request.auth || (request.auth.token.role !== 'owner' && request.auth.token.role !== 'admin')) {
        throw new HttpsError('permission-denied', 'ADMIN_ONLY');
    }
    const { requestId, reason } = request.data;
    const reqRef = db.collection('topup_requests').doc(requestId);
    await reqRef.update({ 
        status: 'REJECTED', 
        rejectionReason: reason || 'Invalid Proof',
        processedAt: admin.firestore.FieldValue.serverTimestamp(),
        processedBy: request.auth.uid
    });
    return { success: true };
});

export const generateOfficialManifestSovereign = onCall(async (request) => {
    const { tripId } = request.data;
    if (!tripId || !request.auth) throw new HttpsError('invalid-argument', 'TRIP_ID_REQUIRED');

    const tripSnap = await db.collection('trips').doc(tripId).get();
    if (!tripSnap.exists) throw new HttpsError('not-found', 'TRIP_NOT_FOUND');
    
    const bookingsSnap = await db.collection('bookings').where('tripId', '==', tripId).where('status', '==', 'Confirmed').get();
    const carrierSnap = await db.collection('users').doc(tripSnap.data()!.carrierId).get();

    return {
        manifestData: {
            officialHeader: {
                officeName: carrierSnap.data()?.officeName || 'Independent',
                carrierName: `${carrierSnap.data()?.firstName} ${carrierSnap.data()?.lastName}`,
                plateNumber: carrierSnap.data()?.plateNumber || 'N/A'
            },
            tripDetails: { id: tripId, ...tripSnap.data() },
            passengersList: bookingsSnap.docs.flatMap(doc => doc.data().passengersDetails || []),
            generatedAt: new Date().toISOString()
        }
    };
});

export const acceptTransferSovereign = onCall(async (request) => {
    const { transferRequestId } = request.data;
    if (!transferRequestId || !request.auth) throw new HttpsError('invalid-argument', 'REQUEST_ID_REQUIRED');

    return db.runTransaction(async (t) => {
        const transferRef = db.collection('transferRequests').doc(transferRequestId);
        const transferSnap = await t.get(transferRef);
        if (!transferSnap.exists) throw new HttpsError('not-found', 'TRANSFER_NOT_FOUND');
        
        const transferData = transferSnap.data()!;
        if (transferData.status !== 'pending') throw new HttpsError('failed-precondition', 'REQUEST_NOT_PENDING');
        if (transferData.toCarrierId !== request.auth.uid) throw new HttpsError('permission-denied', 'NOT_TARGET_CARRIER');

        const tripRef = db.collection('trips').doc(transferData.originalTripId);
        
        t.update(tripRef, { 
            carrierId: transferData.toCarrierId,
            transferStatus: 'Transferred',
            originalCarrierId: transferData.fromCarrierId,
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });

        const bookingsSnap = await db.collection('bookings').where('tripId', '==', transferData.originalTripId).get();
        bookingsSnap.docs.forEach(doc => {
            t.update(doc.ref, { carrierId: transferData.toCarrierId, updatedAt: admin.firestore.FieldValue.serverTimestamp() });
        });

        t.update(transferRef, { status: 'accepted', updatedAt: admin.firestore.FieldValue.serverTimestamp() });

        return { success: true };
    });
});
