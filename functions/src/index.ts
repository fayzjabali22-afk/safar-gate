import * as admin from "firebase-admin";
import { onDocumentCreated, onDocumentUpdated } from "firebase-functions/v2/firestore";
import { onCall, HttpsError } from "firebase-functions/v2/https";

/**
 * @file functions/src/index.ts
 * @description THE REINFORCED SOVEREIGN BRAIN (PHASE 5 - SC-566-REVISED)
 * 1. Classified Security Freeze (Behavioral vs Financial)
 * 2. The National ID Trap (Anti-Reincarnation)
 * 3. Atomic Treasury & Handover Control
 */

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();
const messaging = admin.messaging();

function isTripStale(tripData: any): boolean {
    if (!tripData.departureDate || !tripData.estimatedDurationHours) return false;
    const departure = new Date(tripData.departureDate).getTime();
    const bufferMs = (Number(tripData.estimatedDurationHours) + 4) * 3600000;
    return Date.now() > (departure + bufferMs);
}

async function sendNeutralNotification(userId: string, tripId: string, title: string, message: string) {
    const notifRef = db.collection('users').doc(userId).collection('notifications').doc();
    await notifRef.set({
        id: notifRef.id,
        type: 'trip_update',
        title: title,
        message: message,
        isRead: false,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        link: '/history',
        userId: userId,
        relatedId: tripId
    });
}

// 1. NEW OFFER SENSOR
export const onNewOffer = onDocumentCreated("trips/{tripId}/offers/{offerId}", async (event) => {
    const offer = event.data?.data();
    if (!offer) return;
    try {
        const tripSnap = await db.collection('trips').doc(event.params.tripId).get();
        const trip = tripSnap.data();
        if (!trip?.userId) return;

        const userSnap = await db.collection('users').doc(trip.userId).get();
        const tokens = userSnap.data()?.fcmTokens || [];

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
            await messaging.sendEachForMulticast({
                tokens,
                notification: { title: 'عرض سعر جديد! 🏷️', body: `تم تقديم عرض بقيمة ${offer.price} ${offer.currency}.` },
                data: { tripId: event.params.tripId, link: '/history' }
            });
        }
    } catch (e) { console.error('[onNewOffer]', e); }
});

// 2. TRIP LIFECYCLE HUB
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

    if (after.status === 'Completed') {
        const bookingsSnap = await db.collection('bookings').where('tripId', '==', event.params.tripId).where('status', '==', 'Confirmed').get();
        const title = '⚖️ سفريات - إشعار إغلاق الرحلة';
        const message = 'عزيزي المسافر، بناءً على السجل الزمني، تم إغلاق الرحلة. بصفتنا وسيطاً محايداً، رأيك هو الضامن لجودة المنصة. نرجو توثيق تجربتك وتقييم الناقل بإنصاف.';
        await Promise.all(bookingsSnap.docs.map(doc => sendNeutralNotification(doc.data().userId, event.params.tripId, title, message)));
    }
});

// 3. ATOMIC HANDOVER
export const acceptTransferSovereign = onCall(async (request) => {
    if (request.auth?.token.role !== 'carrier') throw new HttpsError('permission-denied', 'Carrier only.');
    const { transferRequestId } = request.data;
    const newCarrierId = request.auth.uid;

    return db.runTransaction(async (t) => {
        const reqRef = db.collection('transferRequests').doc(transferRequestId);
        const reqSnap = await t.get(reqRef);
        if (!reqSnap.exists || reqSnap.data()?.status !== 'pending') throw new HttpsError('failed-precondition', 'INVALID_REQUEST');

        const reqData = reqSnap.data()!;
        const newCarrierRef = db.collection('users').doc(newCarrierId);
        const newCarrierSnap = await t.get(newCarrierRef);
        const newProfile = newCarrierSnap.data()!;

        if ((newProfile.vehicleCapacity || 0) < (reqData.tripDetails.passengerCount || 0)) {
            throw new HttpsError('failed-precondition', 'INSUFFICIENT_CAPACITY');
        }

        if (newProfile.currentActiveTripId) {
            const activeTripSnap = await t.get(db.collection('trips').doc(newProfile.currentActiveTripId));
            if (activeTripSnap.exists() && isTripStale(activeTripSnap.data())) {
                t.update(activeTripSnap.ref, { status: 'Completed', autoClosed: true, completedBy: 'SYSTEM_OVERRIDE' });
            } else {
                throw new HttpsError('failed-precondition', 'CARRIER_BUSY');
            }
        }

        const tripId = reqData.originalTripId;
        t.update(db.collection('trips').doc(tripId), { 
            carrierId: newCarrierId, 
            transferStatus: 'Transferred',
            originalCarrierId: reqData.fromCarrierId,
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });

        t.update(db.collection('users').doc(reqData.fromCarrierId), { currentActiveTripId: null });
        t.update(newCarrierRef, { currentActiveTripId: tripId });
        t.update(reqRef, { status: 'accepted' });

        const bookingsSnap = await db.collection('bookings').where('tripId', '==', tripId).get();
        bookingsSnap.forEach(d => t.update(d.ref, { carrierId: newCarrierId }));

        return { success: true };
    });
});

/**
 * 9. SOVEREIGN SECURITY FREEZE (CLASSIFIED DOUBLE-KILL) [SC-566-REVISED]
 */
export const toggleUserFreezeStatus = onCall(async (request) => {
    if (!request.auth || (request.auth.token.role !== 'owner' && request.auth.token.role !== 'admin')) {
        throw new HttpsError('permission-denied', 'Sovereign Command Only.');
    }

    const { targetUserId, freezeType, reason } = request.data;
    if (!targetUserId || !['behavioral', 'financial'].includes(freezeType)) {
        throw new HttpsError('invalid-argument', 'INVALID_PARAMETERS');
    }

    const adminId = request.auth.uid;
    const adminEmail = request.auth.token.email;

    try {
        const userRef = db.collection('users').doc(targetUserId);
        const userSnap = await userRef.get();
        if (!userSnap.exists) throw new HttpsError('not-found', 'USER_NOT_FOUND');

        const userData = userSnap.data()!;
        const currentFlag = freezeType === 'behavioral' ? !!userData.isDeactivated : !!userData.isFinancialFrozen;
        const shouldFreeze = !currentFlag;

        const freezePayload: any = {
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        };

        if (freezeType === 'behavioral') {
            freezePayload.isDeactivated = shouldFreeze;
            // The National ID Trap: ensnare the ID in the blacklist if behavioral freeze
            if (shouldFreeze && userData.nationalId) {
                freezePayload.blacklistedNationalId = userData.nationalId;
            }
        } else {
            freezePayload.isFinancialFrozen = shouldFreeze;
        }

        // Intra-doc audit trail
        freezePayload.freezeStatus = {
            isFrozen: shouldFreeze,
            type: shouldFreeze ? freezeType : 'none',
            reason: shouldFreeze ? (reason || 'Sovereign Directive') : 'Amnesty Issued',
            frozenAt: shouldFreeze ? admin.firestore.Timestamp.now() : null,
            frozenBy: shouldFreeze ? adminEmail : null
        };

        await userRef.update(freezePayload);

        // JWT STAMPING (The Double Kill)
        const userRecord = await admin.auth().getUser(targetUserId);
        const claims = userRecord.customClaims || {};
        
        await admin.auth().setCustomUserClaims(targetUserId, {
            ...claims,
            ...(freezeType === 'behavioral' && { isDeactivated: shouldFreeze }),
            ...(freezeType === 'financial' && { isFinancialFrozen: shouldFreeze })
        });

        // Sovereign Audit Log
        await db.collection('admin_logs').add({
            action: shouldFreeze ? 'EXECUTE_FREEZE' : 'LIFT_FREEZE',
            freezeType: freezeType.toUpperCase(),
            targetUserId,
            adminId,
            adminEmail,
            reason: reason || 'Protocol Override',
            timestamp: admin.firestore.FieldValue.serverTimestamp(),
            snapshot: { userEmail: userData.email, nationalId: userData.nationalId || 'N/A' }
        });

        return { success: true, newState: shouldFreeze };
    } catch (error: any) {
        console.error('[Sovereign Justice] Error:', error);
        if (error instanceof HttpsError) throw error;
        throw new HttpsError('internal', 'JUSTICE_SYSTEM_FAILURE');
    }
});

/**
 * 10. TREASURY ENGINE (APPROVE TOPUP)
 */
export const approveTopup = onCall(async (request) => {
    if (!request.auth || (request.auth.token.role !== 'owner' && request.auth.token.role !== 'admin')) {
        throw new HttpsError('permission-denied', 'ADMIN_ONLY');
    }

    const { requestId } = request.data;
    if (!requestId) throw new HttpsError('invalid-argument', 'REQUEST_ID_REQUIRED');

    return db.runTransaction(async (t) => {
        const reqRef = db.collection('topup_requests').doc(requestId);
        const reqSnap = await t.get(reqRef);
        if (!reqSnap.exists || reqSnap.data()?.status !== 'PENDING') {
            throw new HttpsError('failed-precondition', 'INVALID_REQUEST');
        }

        const reqData = reqSnap.data()!;
        const userRef = db.collection('users').doc(reqData.carrierId);
        
        t.update(reqRef, { 
            status: 'APPROVED', 
            processedAt: admin.firestore.FieldValue.serverTimestamp(),
            processedBy: request.auth.uid 
        });

        t.update(userRef, {
            walletBalance: admin.firestore.FieldValue.increment(reqData.amount),
            isFinancialFrozen: false,
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });

        return { success: true };
    });
});

/**
 * 11. TREASURY ENGINE (REJECT TOPUP)
 */
export const rejectTopup = onCall(async (request) => {
    if (!request.auth || (request.auth.token.role !== 'owner' && request.auth.token.role !== 'admin')) {
        throw new HttpsError('permission-denied', 'ADMIN_ONLY');
    }
    const { requestId, reason } = request.data;
    if (!requestId) throw new HttpsError('invalid-argument', 'REQUEST_ID_REQUIRED');

    const reqRef = db.collection('topup_requests').doc(requestId);
    
    await reqRef.update({
        status: 'REJECTED',
        rejectionReason: reason || 'صورة الإيصال غير واضحة',
        processedAt: admin.firestore.FieldValue.serverTimestamp(),
        processedBy: request.auth.uid
    });
    
    return { success: true };
});