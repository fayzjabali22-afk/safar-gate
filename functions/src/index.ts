import * as admin from "firebase-admin";
import { onDocumentCreated, onDocumentUpdated } from "firebase-functions/v2/firestore";
import { onCall, HttpsError } from "firebase-functions/v2/https";

/**
 * @file functions/src/index.ts
 * @description THE REINFORCED SOVEREIGN BRAIN (PHASE 6 - SC-581)
 * 1. Missing Core Functions: Cancellation, Manifest, Arrival, Transfer.
 * 2. Atomic Treasury & Handover Control.
 */

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();
const messaging = admin.messaging();

// --- HELPER SENSORS ---
async function sendSovereignNotification(userId: string, title: string, message: string, type: string, relatedId?: string) {
    const notifRef = db.collection('users').doc(userId).collection('notifications').doc();
    await notifRef.set({
        id: notifRef.id,
        type: type,
        title: title,
        message: message,
        isRead: false,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        link: '/history',
        userId: userId,
        relatedId: relatedId || null
    });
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

// 2. SOVEREIGN CANCELLATION ENGINE [SC-581]
export const cancelBookingSovereign = onCall(async (request) => {
    const { bookingId, reason, cancelledBy } = request.data;
    if (!bookingId || !request.auth) throw new HttpsError('invalid-argument', 'MISSING_DATA');

    return db.runTransaction(async (transaction) => {
        const bookingRef = db.collection('bookings').doc(bookingId);
        const bookingSnap = await transaction.get(bookingRef);
        if (!bookingSnap.exists) throw new HttpsError('not-found', 'BOOKING_NOT_FOUND');
        
        const bookingData = bookingSnap.data()!;
        if (bookingData.status === 'Cancelled') return { success: true, message: 'ALREADY_CANCELLED' };

        const tripRef = db.collection('trips').doc(bookingData.tripId);
        
        // Update Booking
        transaction.update(bookingRef, {
            status: 'Cancelled',
            cancelledAt: admin.firestore.FieldValue.serverTimestamp(),
            cancelledBy: cancelledBy,
            cancellationReason: reason || 'Sovereign Directive'
        });

        // Release Seats
        transaction.update(tripRef, {
            availableSeats: admin.firestore.FieldValue.increment(bookingData.seats),
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });

        // Notify Other Party
        const recipientId = (cancelledBy === 'traveler') ? bookingData.carrierId : bookingData.userId;
        const title = (cancelledBy === 'traveler') ? '⚠️ تم إلغاء حجز' : '❌ نعتذر، تم إلغاء الرحلة';
        const msg = (cancelledBy === 'traveler') ? 'قام المسافر بإلغاء حجز مقعده.' : 'نعتذر منك، قام الناقل بإلغاء الرحلة لظروف طارئة.';
        
        await sendSovereignNotification(recipientId, title, msg, 'trip_update', bookingData.tripId);

        return { success: true };
    });
});

// 3. SECURE MANIFEST GENERATOR [SC-581]
export const generateOfficialManifestSovereign = onCall(async (request) => {
    const { tripId } = request.data;
    if (!tripId || !request.auth) throw new HttpsError('invalid-argument', 'TRIP_ID_REQUIRED');

    const tripSnap = await db.collection('trips').doc(tripId).get();
    if (!tripSnap.exists) throw new HttpsError('not-found', 'TRIP_NOT_FOUND');
    const tripData = tripSnap.data()!;

    // Auth Check: Only Carrier or Admin
    if (request.auth.uid !== tripData.carrierId && request.auth.token.role !== 'admin' && request.auth.token.role !== 'owner') {
        throw new HttpsError('permission-denied', 'UNAUTHORIZED_MANIFEST_ACCESS');
    }

    const bookingsSnap = await db.collection('bookings')
        .where('tripId', '==', tripId)
        .where('status', '==', 'Confirmed')
        .get();

    const passengersList = bookingsSnap.docs.flatMap(doc => doc.data().passengersDetails || []);
    const carrierSnap = await db.collection('users').doc(tripData.carrierId).get();
    const carrierData = carrierSnap.data() || {};

    return {
        manifestData: {
            officialHeader: {
                officeName: carrierData.officeName || 'Safar Gate Independent',
                officePhone: carrierData.officePhone || 'N/A',
                carrierName: `${carrierData.firstName} ${carrierData.lastName}`,
                carrierNationalId: carrierData.nationalId || 'VERIFIED',
                plateNumber: carrierData.plateNumber || tripData.vehiclePlateNumber || 'N/A'
            },
            tripDetails: {
                id: tripId,
                origin: tripData.origin,
                destination: tripData.destination,
                departureDate: tripData.departureDate
            },
            passengersList,
            generatedAt: new Date().toISOString()
        }
    };
});

// 4. CONFIRM ARRIVAL ENGINE [SC-581]
export const confirmArrivalSovereign = onCall(async (request) => {
    const { tripId } = request.data;
    if (!tripId || !request.auth) throw new HttpsError('invalid-argument', 'TRIP_ID_REQUIRED');

    const tripRef = db.collection('trips').doc(tripId);
    const tripSnap = await tripRef.get();
    if (!tripSnap.exists) throw new HttpsError('not-found', 'TRIP_NOT_FOUND');

    await tripRef.update({
        status: 'Completed',
        actualArrivalTime: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    // Notify Carrier
    await sendSovereignNotification(tripSnap.data()!.carrierId, '🏁 وصول وتوثيق!', 'تم توثيق وصول الرحلة بنجاح وتحرير مسارك.', 'trip_update', tripId);

    return { success: true };
});

// 5. SOVEREIGN SECURITY FREEZE
export const toggleUserFreezeStatus = onCall(async (request) => {
    if (!request.auth || (request.auth.token.role !== 'owner' && request.auth.token.role !== 'admin')) {
        throw new HttpsError('permission-denied', 'Sovereign Command Only.');
    }

    const { targetUserId, freezeType, reason } = request.data;
    const userRef = db.collection('users').doc(targetUserId);
    const userSnap = await userRef.get();
    if (!userSnap.exists) throw new HttpsError('not-found', 'USER_NOT_FOUND');

    const userData = userSnap.data()!;
    const shouldFreeze = freezeType === 'behavioral' ? !userData.isDeactivated : !userData.isFinancialFrozen;

    const updatePayload: any = { updatedAt: admin.firestore.FieldValue.serverTimestamp() };
    if (freezeType === 'behavioral') updatePayload.isDeactivated = shouldFreeze;
    else updatePayload.isFinancialFrozen = shouldFreeze;

    await userRef.update(updatePayload);

    // JWT Stamping
    try {
        await admin.auth().setCustomUserClaims(targetUserId, {
            ...(freezeType === 'behavioral' && { isDeactivated: shouldFreeze }),
            ...(freezeType === 'financial' && { isFinancialFrozen: shouldFreeze })
        });
    } catch (e) { console.warn('Auth Sync Failed (Ghost User?)'); }

    return { success: true, newState: shouldFreeze };
});

// 6. TREASURY ENGINE
export const approveTopup = onCall(async (request) => {
    if (!request.auth || (request.auth.token.role !== 'owner' && request.auth.token.role !== 'admin')) {
        throw new HttpsError('permission-denied', 'ADMIN_ONLY');
    }
    const { requestId } = request.data;
    return db.runTransaction(async (t) => {
        const reqRef = db.collection('topup_requests').doc(requestId);
        const reqSnap = await t.get(reqRef);
        const reqData = reqSnap.data()!;
        t.update(reqRef, { status: 'APPROVED', processedAt: admin.firestore.FieldValue.serverTimestamp() });
        t.update(db.collection('users').doc(reqData.carrierId), {
            walletBalance: admin.firestore.FieldValue.increment(reqData.amount),
            isFinancialFrozen: false
        });
        return { success: true };
    });
});