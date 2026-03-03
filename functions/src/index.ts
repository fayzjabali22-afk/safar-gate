import * as admin from "firebase-admin";
import { onDocumentCreated, onDocumentUpdated } from "firebase-functions/v2/firestore";
import { onCall, HttpsError } from "firebase-functions/v2/https";

/**
 * @file functions/src/index.ts
 * @description THE DIAMOND SOVEREIGN BRAIN (REINFORCED - SC-566)
 * 
 * 1. Security Guard (Double-Kill logic for Deactivation)
 * 2. Treasury Engine (Approve/Reject Topups)
 * 3. Capacity Guard (Atomic Transfer Verification)
 * 4. Self-Healing Engine (Auto-release of carrier locks after trip duration + 4h)
 * 5. Neutral Broker Protocol (Article 1: Platform neutrality)
 * 6. Intent Engine (One Active Trip Rule Enforcement)
 * 7. Secure Manifest Generator (SC-527)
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

// 4. CREATE TRIP
export const createSovereignTrip = onCall(async (request) => {
    if (request.auth?.token.role !== 'carrier') throw new HttpsError('permission-denied', 'Carrier only.');
    const tripData = request.data;
    const carrierId = request.auth.uid;

    if (!tripData.estimatedDurationHours || Number(tripData.estimatedDurationHours) < 1) {
        throw new HttpsError('invalid-argument', 'DURATION_REQUIRED');
    }

    return db.runTransaction(async (t) => {
        const carrierRef = db.collection('users').doc(carrierId);
        const carrierSnap = await t.get(carrierRef);
        const activeTripId = carrierSnap.data()?.currentActiveTripId;

        if (activeTripId) {
            const activeTripSnap = await t.get(db.collection('trips').doc(activeTripId));
            if (activeTripSnap.exists() && isTripStale(activeTripSnap.data())) {
                t.update(activeTripSnap.ref, { status: 'Completed', autoClosed: true, completedBy: 'SYSTEM_REENTRY' });
            } else {
                throw new HttpsError('failed-precondition', 'ACTIVE_TRIP_EXISTS');
            }
        }

        const tripRef = db.collection('trips').doc();
        t.set(tripRef, { ...tripData, carrierId, createdAt: admin.firestore.FieldValue.serverTimestamp(), updatedAt: admin.firestore.FieldValue.serverTimestamp() });
        t.update(carrierRef, { currentActiveTripId: tripRef.id });
        
        return { success: true, tripId: tripRef.id };
    });
});

// 5. ARRIVAL CONFIRMATION
export const confirmArrivalSovereign = onCall(async (request) => {
    if (!request.auth) throw new HttpsError('unauthenticated', 'AUTH_REQUIRED');
    const { tripId } = request.data;

    return db.runTransaction(async (t) => {
        const tripRef = db.collection('trips').doc(tripId);
        const tripSnap = await t.get(tripRef);
        if (!tripSnap.exists) throw new HttpsError('not-found', 'TRIP_NOT_FOUND');

        t.update(tripRef, { status: 'Completed', completedBy: 'traveler', actualArrivalTime: admin.firestore.FieldValue.serverTimestamp() });
        return { success: true };
    });
});

// 6. SOVEREIGN CANCELLATION
export const cancelBookingSovereign = onCall(async (request) => {
    if (!request.auth) throw new HttpsError('unauthenticated', 'AUTH_REQUIRED');
    const { bookingId, reason, cancelledBy } = request.data;

    return db.runTransaction(async (t) => {
        const bookingRef = db.collection('bookings').doc(bookingId);
        const bookingSnap = await t.get(bookingRef);
        if (!bookingSnap.exists) throw new HttpsError('not-found', 'BOOKING_NOT_FOUND');
        
        const booking = bookingSnap.data()!;
        if (booking.status === 'Cancelled') throw new HttpsError('failed-precondition', 'ALREADY_CANCELLED');

        const tripRef = db.collection('trips').doc(booking.tripId);
        const tripSnap = await t.get(tripRef);
        const trip = tripSnap.data()!;

        const now = admin.firestore.Timestamp.now().toMillis();
        const departure = new Date(trip.departureDate).getTime();
        const hoursLeft = (departure - now) / 3600000;
        const isLate = hoursLeft < 24;
        
        const depositAmount = (booking.totalPrice * (trip.depositPercentage || 0)) / 100;

        const payload = {
            status: 'Cancelled',
            cancelledBy: cancelledBy || 'system',
            cancellationReason: reason || 'إلغاء سيادي',
            cancelledAt: admin.firestore.FieldValue.serverTimestamp(),
            cancellationFee: isLate ? depositAmount : 0,
            refundStatus: isLate ? 'Non-Refundable (Late)' : 'Refundable (Early)',
            cancellationPolicySnapshot: '24h_Standard_Rule',
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        };

        t.update(bookingRef, payload);
        t.update(tripRef, { 
            availableSeats: admin.firestore.FieldValue.increment(booking.seats),
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });

        const chatRef = db.collection('chats').doc(bookingId);
        t.update(chatRef, { isClosed: true });

        const messageRef = chatRef.collection('messages').doc();
        t.set(messageRef, {
            content: `⚠️ تم إلغاء الحجز من قبل ${cancelledBy === 'carrier' ? 'الناقل' : 'المسافر'}. حالة العربون: ${payload.refundStatus === 'Non-Refundable (Late)' ? 'غير مسترد' : 'قابل للاسترداد'}.`,
            senderId: 'system',
            type: 'system',
            timestamp: admin.firestore.FieldValue.serverTimestamp()
        });

        const recipientId = (cancelledBy === 'carrier') ? booking.userId : booking.carrierId;
        await sendNeutralNotification(recipientId, booking.tripId, '⚠️ تنبيه إلغاء حجز', 
            cancelledBy === 'carrier' ? `نعتذر، قام الناقل بإلغاء حجزك. السبب: ${reason}` : `قام المسافر بإلغاء حجز رقم ${bookingId.slice(-6).toUpperCase()}.`);

        return { success: true, refundStatus: payload.refundStatus };
    });
});

/**
 * 7. INTENT ENGINE (SOVEREIGN - SC-520)
 */
export const publishIntentSovereign = onCall(async (request) => {
    if (!request.auth) throw new HttpsError('unauthenticated', 'AUTH_REQUIRED');
    if (request.auth.token.role !== 'traveler') throw new HttpsError('permission-denied', 'TRAVELER_ONLY');
    
    const intentData = request.data;
    const userId = request.auth.uid;

    return db.runTransaction(async (t) => {
        const bookingsQuery = db.collection('bookings')
            .where('userId', '==', userId)
            .where('status', 'in', ['Confirmed', 'Pending-Payment', 'Pending-Carrier-Confirmation']);
        
        const requestsQuery = db.collection('trips')
            .where('userId', '==', userId)
            .where('status', '==', 'Awaiting-Offers');

        const [bookingsSnap, requestsSnap] = await Promise.all([t.get(bookingsQuery), t.get(requestsQuery)]);

        if (!bookingsSnap.empty || !requestsSnap.empty) {
            throw new HttpsError('already-exists', 'ACTIVE_ENGAGEMENT_EXISTS');
        }

        const intentRef = db.collection('trips').doc();
        t.set(intentRef, {
            ...intentData,
            id: intentRef.id,
            userId,
            status: 'Awaiting-Offers',
            requestType: 'General',
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        return { success: true, intentId: intentRef.id };
    });
});

/**
 * 8. SOVEREIGN MANIFEST GENERATOR (SC-527)
 */
export const generateOfficialManifestSovereign = onCall(async (request) => {
    if (!request.auth) throw new HttpsError('unauthenticated', 'AUTH_REQUIRED');
    if (request.auth.token.role !== 'carrier') throw new HttpsError('permission-denied', 'CARRIER_ONLY');

    const { tripId } = request.data;
    if (!tripId) throw new HttpsError('invalid-argument', 'TRIP_ID_REQUIRED');

    try {
        const carrierId = request.auth.uid;

        const [tripSnap, carrierSnap] = await Promise.all([
            db.collection('trips').doc(tripId).get(),
            db.collection('users').doc(carrierId).get()
        ]);

        if (!tripSnap.exists) throw new HttpsError('not-found', 'TRIP_NOT_FOUND');
        const trip = tripSnap.data()!;
        
        if (trip.carrierId !== carrierId) throw new HttpsError('permission-denied', 'UNAUTHORIZED_MANIFEST_ACCESS');

        const carrier = carrierSnap.data()!;

        const bookingsSnap = await db.collection('bookings')
            .where('tripId', '==', tripId)
            .where('status', 'in', ['Confirmed', 'Completed'])
            .get();

        let flattenedPassengers: any[] = [];
        bookingsSnap.forEach(doc => {
            const booking = doc.data();
            if (booking.passengersDetails && Array.isArray(booking.passengersDetails)) {
                booking.passengersDetails.forEach((pax: any) => {
                    flattenedPassengers.push({
                        name: pax.name,
                        nationality: pax.nationality,
                        documentNumber: pax.documentNumber, 
                        type: pax.type,
                        bookingId: doc.id
                    });
                });
            }
        });

        return {
            success: true,
            manifestData: {
                tripDetails: {
                    id: trip.id,
                    origin: trip.origin,
                    destination: trip.destination,
                    departureDate: trip.departureDate,
                },
                officialHeader: {
                    officeName: carrier.officeName || 'مكتب نقل غير محدد',
                    officePhone: carrier.officePhone || carrier.phoneNumber || 'غير متوفر',
                    carrierName: `${carrier.firstName} ${carrier.lastName}`,
                    carrierNationalId: carrier.nationalId || 'غير مسجل',
                    plateNumber: trip.vehiclePlateNumber || carrier.plateNumber || 'غير محدد',
                    sidePanelNumber: carrier.sidePanelNumber || 'غير محدد',
                    vehicleType: trip.vehicleType || carrier.vehicleType || 'غير محدد'
                },
                passengersList: flattenedPassengers,
                generatedAt: admin.firestore.Timestamp.now().toDate().toISOString()
            }
        };

    } catch (error: any) {
        console.error('[ManifestGeneratorError]', error);
        if (error instanceof HttpsError) throw error;
        throw new HttpsError('internal', 'MANIFEST_GENERATION_FAILED');
    }
});

/**
 * 9. SOVEREIGN SECURITY FREEZE (DOUBLE-KILL) [SC-566]
 */
export const toggleUserFreezeStatus = onCall(async (request) => {
    if (!request.auth || (request.auth.token.role !== 'owner' && request.auth.token.role !== 'admin')) {
        throw new HttpsError('permission-denied', 'Only Owners/Admins can execute security freezes.');
    }

    const { targetUserId, freezeType, reason } = request.data;
    if (!targetUserId || !freezeType) throw new HttpsError('invalid-argument', 'MISSING_PARAMS');

    const adminId = request.auth.uid;
    const adminEmail = request.auth.token.email;

    try {
        const userRef = db.collection('users').doc(targetUserId);
        const userSnap = await userRef.get();
        if (!userSnap.exists) throw new HttpsError('not-found', 'USER_NOT_FOUND');

        const userData = userSnap.data()!;
        const isCurrentlyFrozen = freezeType === 'financial' ? !!userData.isFinancialFrozen : !!userData.isDeactivated;
        const newState = !isCurrentlyFrozen;

        const field = freezeType === 'financial' ? 'isFinancialFrozen' : 'isDeactivated';
        
        // 1. Update Firestore Profile
        await userRef.update({ 
            [field]: newState, 
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });

        // 2. THE DOUBLE KILL: Stamp the JWT Token for immediate Middleware Ejection
        if (freezeType === 'security') {
            const userRecord = await admin.auth().getUser(targetUserId);
            await admin.auth().setCustomUserClaims(targetUserId, { 
                ...userRecord.customClaims,
                isDeactivated: newState 
            });
        }

        // 3. Document the Sovereignty in Audit Logs
        await db.collection('admin_logs').add({
            action: newState ? 'FREEZE' : 'UNFREEZE',
            freezeType,
            targetUserId,
            adminId,
            adminEmail,
            reason: reason || 'Security override',
            timestamp: admin.firestore.FieldValue.serverTimestamp(),
            snapshot: { userEmail: userData.email }
        });

        return { success: true, newState };
    } catch (error: any) {
        console.error('[toggleUserFreezeStatus] Error:', error);
        if (error instanceof HttpsError) throw error;
        throw new HttpsError('internal', 'SECURITY_COMMAND_FAILED');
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
