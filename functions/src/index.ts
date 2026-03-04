import * as admin from "firebase-admin";
import { onDocumentCreated, onDocumentUpdated } from "firebase-functions/v2/firestore";
import { onCall, HttpsError } from "firebase-functions/v2/https";

/**
 * @file functions/src/index.ts
 * @description THE REINFORCED SOVEREIGN BRAIN (PHASE 8 - SC-601)
 * Eliminating Internal Execution Failures: Robust error handling & Auth context validation.
 */

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();

// --- HELPER SENSORS ---
async function sendSovereignNotification(userId: string, title: string, message: string, type: string, relatedId?: string) {
    try {
        const notifRef = db.collection('users').doc(userId).collection('notifications').doc();
        await notifRef.set({
            id: notifRef.id,
            type: type,
            title: title,
            message: message,
            isRead: false,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            link: type === 'group_chat_message' ? '/chats' : '/history',
            userId: userId,
            relatedId: relatedId || null
        });
    } catch (e) {
        console.error(`[Notif Failure] User: ${userId}`, e);
    }
}

// 1. TRIP LIFECYCLE HUB
export const onTripUpdated = onDocumentUpdated('trips/{tripId}', async (event) => {
    const before = event.data?.before.data();
    const after = event.data?.after.data();
    if (!before || !after || before.status === after.status) return;

    // Auto-Release Carrier Slot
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

// 2. BOOKING STATUS HUB [SC-583]
export const onBookingUpdated = onDocumentUpdated('bookings/{bookingId}', async (event) => {
    const before = event.data?.before.data();
    const after = event.data?.after.data();
    if (!before || !after || before.status === after.status) return;

    const { userId, carrierId, tripId, status } = after;

    if (status === 'Pending-Payment') {
        await sendSovereignNotification(userId, '✅ تمت الموافقة على طلبك!', 'وافق الناقل على حجزك. يرجى دفع العربون لتأكيد المقعد.', 'booking_confirmed', tripId);
    } else if (status === 'Confirmed') {
        await sendSovereignNotification(carrierId, '💰 تم تأكيد الحجز!', 'قام المسافر بتأكيد حجز مقعده ودفع العربون.', 'booking_confirmed', tripId);
    } else if (status === 'Cancelled') {
        const title = '⚠️ حجز ملغى';
        const msg = after.cancelledBy === 'carrier' ? 'نعتذر، قام الناقل بإلغاء الحجز.' : 'قام المسافر بإلغاء حجز مقعده.';
        const recipient = after.cancelledBy === 'carrier' ? userId : carrierId;
        await sendSovereignNotification(recipient, title, msg, 'trip_update', tripId);
    }
});

// 3. OFFER & MARKET RADAR
export const onOfferCreated = onDocumentCreated('trips/{tripId}/offers/{offerId}', async (event) => {
    const offerData = event.data?.data();
    if (!offerData) return;

    const tripSnap = await db.collection('trips').doc(event.params.tripId).get();
    if (!tripSnap.exists) return;
    
    const tripData = tripSnap.data()!;
    await sendSovereignNotification(tripData.userId, '🏷️ عرض سعر جديد!', 'وصلك عرض سعر جديد لطلب رحلتك. تفقد الخيارات.', 'new_offer', event.params.tripId);
});

// 4. CHAT NERVOUS SYSTEM
export const onChatMessageCreated = onDocumentCreated('chats/{chatId}/messages/{messageId}', async (event) => {
    const msgData = event.data?.data();
    if (!msgData || msgData.senderId === 'SYSTEM') return;

    const chatSnap = await db.collection('chats').doc(event.params.chatId).get();
    if (!chatSnap.exists) return;

    const { participants } = chatSnap.data()!;
    const recipients = (participants as string[]).filter(p => p !== msgData.senderId);

    for (const recipientId of recipients) {
        await sendSovereignNotification(recipientId, '💬 رسالة جديدة', `${msgData.senderName}: ${msgData.content}`, 'group_chat_message', event.params.chatId);
    }
});

// 5. SOVEREIGN CANCELLATION ENGINE
export const cancelBookingSovereign = onCall(async (request) => {
    const { bookingId, reason, cancelledBy } = request.data;
    if (!bookingId || !request.auth) throw new HttpsError('invalid-argument', 'AUTH_REQUIRED');

    return db.runTransaction(async (transaction) => {
        const bookingRef = db.collection('bookings').doc(bookingId);
        const bookingSnap = await transaction.get(bookingRef);
        if (!bookingSnap.exists) throw new HttpsError('not-found', 'BOOKING_NOT_FOUND');
        
        const bookingData = bookingSnap.data()!;
        if (bookingData.status === 'Cancelled') return { success: true };

        const tripRef = db.collection('trips').doc(bookingData.tripId);
        
        transaction.update(bookingRef, {
            status: 'Cancelled',
            cancelledAt: admin.firestore.FieldValue.serverTimestamp(),
            cancelledBy: cancelledBy,
            cancellationReason: reason || 'Sovereign Directive'
        });

        transaction.update(tripRef, {
            availableSeats: admin.firestore.FieldValue.increment(bookingData.seats),
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });

        return { success: true };
    });
});

// 6. EMERGENCY TRANSFER ENGINE
export const acceptTransferSovereign = onCall(async (request) => {
    const { transferRequestId } = request.data;
    if (!transferRequestId || !request.auth) throw new HttpsError('invalid-argument', 'MISSING_DATA');

    return db.runTransaction(async (transaction) => {
        const transferRef = db.collection('transferRequests').doc(transferRequestId);
        const transferSnap = await transaction.get(transferRef);
        if (!transferSnap.exists) throw new HttpsError('not-found', 'REQUEST_NOT_FOUND');
        
        const transferData = transferSnap.data()!;
        if (transferData.status !== 'pending') throw new HttpsError('failed-precondition', 'REQUEST_NOT_PENDING');
        if (transferData.toCarrierId !== request.auth!.uid) throw new HttpsError('permission-denied', 'NOT_TARGET_CARRIER');

        const tripRef = db.collection('trips').doc(transferData.originalTripId);
        const oldCarrierId = transferData.fromCarrierId;
        const newCarrierId = request.auth!.uid;

        transaction.update(tripRef, {
            carrierId: newCarrierId,
            originalCarrierId: oldCarrierId,
            transferStatus: 'Transferred',
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });

        const bookingsSnap = await db.collection('bookings').where('tripId', '==', transferData.originalTripId).get();
        bookingsSnap.forEach(bookingDoc => {
            transaction.update(bookingDoc.ref, { carrierId: newCarrierId, updatedAt: admin.firestore.FieldValue.serverTimestamp() });
        });

        const chatRef = db.collection('chats').doc(transferData.originalTripId);
        transaction.update(chatRef, { participants: admin.firestore.FieldValue.arrayUnion(newCarrierId) });
        transaction.update(transferRef, { status: 'accepted', updatedAt: admin.firestore.FieldValue.serverTimestamp() });

        return { success: true };
    });
});

// 7. ACCOUNT PURGE
export const deleteTravelerAccount = onCall(async (request) => {
    if (!request.auth) throw new HttpsError('unauthenticated', 'AUTH_REQUIRED');
    const uid = request.auth.uid;
    
    const bookingsSnap = await db.collection('bookings').where('userId', '==', uid).where('status', 'in', ['Confirmed', 'Pending-Payment']).get();
    if (!bookingsSnap.empty) throw new HttpsError('failed-precondition', 'ACTIVE_BOOKING_EXISTS');

    await db.collection('users').doc(uid).update({
        isDeactivated: true,
        firstName: '[Deleted]',
        lastName: 'User',
        email: `deleted_${uid}@safar.com`,
        phoneNumber: null,
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    return { success: true };
});

// 8. TREASURY CONTROL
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
        t.update(reqRef, { status: 'APPROVED', processedAt: admin.firestore.FieldValue.serverTimestamp() });
        t.update(db.collection('users').doc(reqData.carrierId), {
            walletBalance: admin.firestore.FieldValue.increment(reqData.amount),
            isFinancialFrozen: false
        });
        return { success: true };
    });
});

export const rejectTopup = onCall(async (request) => {
    if (!request.auth || (request.auth.token.role !== 'owner' && request.auth.token.role !== 'admin')) {
        throw new HttpsError('permission-denied', 'ADMIN_ONLY');
    }
    const { requestId, reason } = request.data;
    await db.collection('topup_requests').doc(requestId).update({
        status: 'REJECTED',
        rejectionReason: reason || 'Invalid proof',
        processedAt: admin.firestore.FieldValue.serverTimestamp()
    });
    return { success: true };
});

// 9. SECURITY FREEZE
export const toggleUserFreezeStatus = onCall(async (request) => {
    if (!request.auth || (request.auth.token.role !== 'owner' && request.auth.token.role !== 'admin')) {
        throw new HttpsError('permission-denied', 'Sovereign Command Only.');
    }
    const { targetUserId, freezeType } = request.data;
    const userRef = db.collection('users').doc(targetUserId);
    const userSnap = await userRef.get();
    if (!userSnap.exists) throw new HttpsError('not-found', 'USER_NOT_FOUND');

    const userData = userSnap.data()!;
    const shouldFreeze = freezeType === 'behavioral' ? !userData.isDeactivated : !userData.isFinancialFrozen;

    const updatePayload: any = { updatedAt: admin.firestore.FieldValue.serverTimestamp() };
    if (freezeType === 'behavioral') updatePayload.isDeactivated = shouldFreeze;
    else updatePayload.isFinancialFrozen = shouldFreeze;

    await userRef.update(updatePayload);
    await admin.auth().setCustomUserClaims(targetUserId, {
        ...(freezeType === 'behavioral' && { isDeactivated: shouldFreeze }),
        ...(freezeType === 'financial' && { isFinancialFrozen: shouldFreeze })
    });

    // Write to Audit Log
    await db.collection('admin_logs').add({
        action: shouldFreeze ? 'FREEZE' : 'UNFREEZE',
        freezeType: freezeType,
        targetUserId: targetUserId,
        adminId: request.auth.uid,
        adminEmail: request.auth.token.email,
        timestamp: admin.firestore.FieldValue.serverTimestamp(),
        reason: request.data.reason || 'Sovereign Directive'
    });

    return { success: true, newState: shouldFreeze };
});

// 10. MANIFEST GENERATOR
export const generateOfficialManifestSovereign = onCall(async (request) => {
    const { tripId } = request.data;
    if (!tripId || !request.auth) throw new HttpsError('invalid-argument', 'TRIP_ID_REQUIRED');

    const tripSnap = await db.collection('trips').doc(tripId).get();
    if (!tripSnap.exists) throw new HttpsError('not-found', 'TRIP_NOT_FOUND');
    const tripData = tripSnap.data()!;

    const bookingsSnap = await db.collection('bookings').where('tripId', '==', tripId).where('status', '==', 'Confirmed').get();
    const passengersList = bookingsSnap.docs.flatMap(doc => doc.data().passengersDetails || []);
    const carrierSnap = await db.collection('users').doc(tripData.carrierId).get();
    const carrierData = carrierSnap.data() || {};

    return {
        manifestData: {
            officialHeader: {
                officeName: carrierData.officeName || 'Independent',
                carrierName: `${carrierData.firstName} ${carrierData.lastName}`,
                carrierNationalId: carrierData.nationalId || 'VERIFIED',
                plateNumber: carrierData.plateNumber || 'N/A'
            },
            tripDetails: { id: tripId, origin: tripData.origin, destination: tripData.destination, departureDate: tripData.departureDate },
            passengersList,
            generatedAt: new Date().toISOString()
        }
    };
});
