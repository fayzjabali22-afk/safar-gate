
import * as admin from "firebase-admin";
import { onDocumentCreated, onDocumentUpdated } from "firebase-functions/v2/firestore";
import { onCall, HttpsError } from "firebase/functions/v2/https";
import { onSchedule } from "firebase-functions/v2/scheduler";

/**
 * @file functions/src/index.ts
 * @description THE REINFORCED SOVEREIGN BRAIN (STERILIZED - V12.0.0)
 * [V12.0.0]: Integrated SCR-888 - Enhanced Atomic Cancellation & Soft-Purge logs.
 * Protocol 30: Token-Based Authority Enforcement.
 */

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();

// --- 🚀 FIELD OPERATIONS ---

/**
 * [SCR-888] ATOMIC CANCELLATION REACTOR
 * Executes an all-or-nothing cancellation of a trip and its bookings.
 * Eradicates "Silent Purge" by ensuring every withdrawal leaves a forensic footprint.
 */
export const cancelBookingSovereign = onCall(async (request) => {
    if (!request.auth) throw new HttpsError('unauthenticated', 'AUTH_REQUIRED');
    
    const { bookingId, tripId, reason, cancelledBy } = request.data;
    const callerId = request.auth.uid;
    const callerEmail = request.auth.token.email || 'N/A';

    return db.runTransaction(async (transaction) => {
        // Path A: Single Booking Cancellation (Traveler or Carrier cancelling one seat)
        if (bookingId) {
            const bookingRef = db.collection('bookings').doc(bookingId);
            const bookingSnap = await transaction.get(bookingRef);
            if (!bookingSnap.exists) throw new Error("BOOKING_NOT_FOUND");
            
            const bData = bookingSnap.data()!;
            const tripRef = db.collection('trips').doc(bData.tripId);
            
            transaction.update(bookingRef, { 
                status: 'Cancelled', 
                cancelReason: reason || 'إلغاء نظامي',
                cancelledBy: cancelledBy || 'system',
                updatedAt: admin.firestore.FieldValue.serverTimestamp() 
            });

            // Return seats to the pool if trip is still planned
            if (bData.status === 'Confirmed' || bData.status === 'Pending-Payment') {
                transaction.update(tripRef, { 
                    availableSeats: admin.firestore.FieldValue.increment(bData.seats),
                    updatedAt: admin.firestore.FieldValue.serverTimestamp()
                });
            }

            // Create Audit Log
            const logRef = db.collection('admin_logs').doc();
            transaction.set(logRef, {
                action: 'BOOKING_CANCELLED',
                targetUserId: bData.userId,
                reason: reason || 'إلغاء حجز',
                adminId: callerId,
                adminEmail: callerEmail,
                timestamp: admin.firestore.FieldValue.serverTimestamp(),
                snapshot: { bookingId, tripId: bData.tripId }
            });

            return { success: true, type: 'BOOKING' };
        }

        // Path B: Trip Level Erasure (Soft Purge / Withdrawal)
        if (tripId) {
            const tripRef = db.collection('trips').doc(tripId);
            const tripSnap = await transaction.get(tripRef);
            if (!tripSnap.exists) throw new Error("TRIP_NOT_FOUND");

            const tData = tripSnap.data()!;

            // [SSOT]: Logical Cancellation instead of physical delete
            transaction.update(tripRef, { 
                status: 'Cancelled', 
                cancelReason: reason || 'سحب الطلب من السوق',
                updatedAt: admin.firestore.FieldValue.serverTimestamp() 
            });

            // Invalidate currentActiveTripId for carrier to free them up
            if (tData.carrierId) {
                const carrierRef = db.collection('users').doc(tData.carrierId);
                transaction.update(carrierRef, { currentActiveTripId: null });
            }

            // [SCR-888]: Ensure all associated bookings are also cancelled atomically
            const bookingsSnap = await db.collection('bookings').where('tripId', '==', tripId).get();
            bookingsSnap.docs.forEach(bDoc => {
                transaction.update(bDoc.ref, { 
                    status: 'Cancelled', 
                    cancelReason: 'إلغاء الرحلة الأم',
                    updatedAt: admin.firestore.FieldValue.serverTimestamp() 
                });
            });

            // Create Audit Log
            const logRef = db.collection('admin_logs').doc();
            transaction.set(logRef, {
                action: 'TRIP_CANCELLED',
                targetUserId: tData.carrierId || tData.userId,
                reason: reason || 'سحب/إلغاء رحلة',
                adminId: callerId,
                adminEmail: callerEmail,
                timestamp: admin.firestore.FieldValue.serverTimestamp(),
                snapshot: { tripId }
            });

            return { success: true, type: 'TRIP' };
        }

        throw new Error("MISSING_TARGET_ID");
    });
});

export const createProxyBooking = onCall(async (request) => {
    if (!request.auth || !['agent', 'owner', 'admin'].includes(request.auth.token.role)) {
        throw new HttpsError('permission-denied', 'UNAUTHORIZED_ACCESS');
    }

    const { 
        passengers, 
        originCountry, 
        originCity, 
        destCountry, 
        destCity, 
        travelDate, 
        totalSeats,
        agentFee, 
        targetCarrierId 
    } = request.data;

    if (!passengers || !passengers.length || !originCity || !destCity) {
        throw new HttpsError('invalid-argument', 'MISSING_DATA_OR_PASSENGERS');
    }

    const agentId = request.auth.uid;
    const tripRef = db.collection('trips').doc();

    let platformFee = 2; 
    let isTrialActive = false;

    try {
        const agentSnap = await db.collection('users').doc(agentId).get();
        if (agentSnap.exists) {
            const agentData = agentSnap.data();
            const trialEndsAt = agentData?.trialEndsAt;
            
            if (trialEndsAt) {
                const endDate = trialEndsAt.toDate ? trialEndsAt.toDate() : new Date(trialEndsAt);
                if (endDate > new Date()) {
                    isTrialActive = true;
                    platformFee = 0; 
                }
            }
        }

        if (!isTrialActive) {
            const countryCode = (originCountry || 'JO').toUpperCase();
            const pricingSnap = await db.collection('pricing_rules').doc(countryCode).get();
            if (pricingSnap.exists && pricingSnap.data()?.agentPlatformFee !== undefined) {
                platformFee = pricingSnap.data()!.agentPlatformFee;
            }
        }
    } catch (error) {
        console.warn("[Pricing Reactor] Rule lookup failed, fallback to safe defaults.");
    }

    try {
        const payload: any = {
            id: tripRef.id,
            passengerName: passengers[0].passengerName || passengers[0].name,
            passengerPhone: passengers[0].passengerPhone || passengers[0].phone,
            passengersDetails: passengers,
            passengers: Number(totalSeats) || passengers.length,
            originCountry: originCountry || null,
            origin: originCity,
            destCountry: destCountry || null,
            destination: destCity,
            departureDate: travelDate || null,
            agentId,
            agentFee: Number(agentFee) || 0,
            platformFee: platformFee, 
            isAgentTrial: isTrialActive,
            status: targetCarrierId ? 'Pending-Carrier-Confirmation' : 'Awaiting-Offers',
            requestType: targetCarrierId ? 'Direct' : 'General',
            targetCarrierId: targetCarrierId || null,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        };

        await tripRef.set(payload);

        return { success: true, magicLink: `https://safar-gate.com/ar/ticket/${tripRef.id}` };
    } catch (e: any) {
        console.error("[createProxyBooking] Reactor Rupture:", e);
        throw new HttpsError('internal', e.message);
    }
});

// --- 🧹 [SCR-858] THE SOVEREIGN SWEEPER ---
export const sweepOrphanedProxyLinks = onSchedule("every 15 minutes", async (event) => {
    const now = new Date();
    const threshold = new Date(now.getTime() - 25 * 60 * 1000); 
    
    try {
        const snapshot = await db.collection('trips')
            .where('agentId', '!=', null)
            .where('status', 'in', ['Awaiting-Offers', 'Pending-Carrier-Confirmation'])
            .where('createdAt', '<', admin.firestore.Timestamp.fromDate(threshold))
            .get();

        if (snapshot.empty) return;

        const batch = db.batch();
        snapshot.docs.forEach(doc => {
            batch.update(doc.ref, { 
                status: 'Cancelled', 
                cancelReason: 'EXPIRED_AGENT_LINK',
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
            });
            
            const data = doc.data();
            if (data.targetCarrierId) {
                const carrierRef = db.collection('users').doc(data.targetCarrierId);
                batch.update(carrierRef, { 
                    currentActiveTripId: null,
                    updatedAt: admin.firestore.FieldValue.serverTimestamp()
                });
            }
        });
        
        await batch.commit();
        console.log(`[Sovereign Sweeper] Eradicated ${snapshot.size} orphaned proxy links.`);
    } catch (error: any) {
        console.error("[Sovereign Sweeper] Sweeper malfunctioned:", error);
    }
});

// --- 🛡️ [SCR-856] AGENT REWARD REACTOR ---
export const onTripStatusChangedSovereign = onDocumentUpdated('trips/{tripId}', async (event) => {
    const before = event.data?.before.data();
    const after = event.data?.after.data();

    if (!before || !after) return;

    if (before.status !== 'Confirmed' && after.status === 'Confirmed' && after.agentId) {
        const staffRef = db.collection('staff_registry').doc(after.agentId);
        try {
            await staffRef.update({
                currentBalance: admin.FieldValue.increment(1),
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
            });
        } catch (error: any) {
            console.error("[Target Shield] Failed to reward agent:", error);
        }
    }
});

export const onUserCreated = onDocumentCreated('users/{userId}', async (event) => {
    const snap = event.data;
    if (!snap) return;
    const userData = snap.data();
    if (userData?.role !== 'carrier' && userData?.role !== 'agent') return;
    
    const country = (userData?.operatingCountry || 'JO').toUpperCase();
    let trialDays = 90; 
    try {
        const ruleSnap = await db.collection('pricing_rules').doc(country).get();
        if (ruleSnap.exists) trialDays = ruleSnap.data()?.trialOverrideDays || 90;
    } catch (e) { console.warn(`[Trial Sensor] Rule lookup failed for ${country}.`); }
    
    const trialEnd = new Date();
    trialEnd.setDate(trialEnd.getDate() + trialDays);
    
    return snap.ref.update({
        trialEndsAt: admin.firestore.Timestamp.fromDate(trialEnd),
        subscriptionStatus: 'trial',
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
});

export const recruitSovereignStaff = onCall(async (request) => {
    if (!request.auth || !['owner', 'admin'].includes(request.auth.token.role)) {
        throw new HttpsError('permission-denied', 'UNAUTHORIZED_ACCESS');
    }
    const data = request.data;
    const { email, tempPassword, fullName, role } = data;
    if (!email || !tempPassword || !fullName) throw new HttpsError('invalid-argument', 'MISSING_DATA');
    try {
        const userRecord = await admin.auth().createUser({ email, password: tempPassword, displayName: fullName });
        await admin.auth().setCustomUserClaims(userRecord.uid, { role: role, isAdmin: role === 'admin' || role === 'owner' });
        const staffRef = db.collection('staff_registry').doc(userRecord.uid);
        const userRef = db.collection('users').doc(userRecord.uid);
        await db.runTransaction(async (transaction) => {
            transaction.set(staffRef, { ...data, id: userRecord.uid, authUid: userRecord.uid, isActive: true, isFirstLogin: true, currentBalance: 0, lifetimeEarnings: 0, createdAt: admin.firestore.FieldValue.serverTimestamp(), updatedAt: admin.firestore.FieldValue.serverTimestamp() });
            transaction.set(userRef, { id: userRecord.uid, uid: userRecord.uid, email, firstName: fullName.split(' ')[0], lastName: fullName.split(' ').slice(1).join(' '), role, isAdmin: role === 'admin' || role === 'owner', createdAt: admin.firestore.FieldValue.serverTimestamp(), updatedAt: admin.firestore.FieldValue.serverTimestamp() });
        });
        return { success: true, uid: userRecord.uid };
    } catch (error: any) { throw new HttpsError('internal', error.message); }
});

export const confirmArrivalSovereign = onCall(async (request) => {
    if (!request.auth) throw new HttpsError('unauthenticated', 'AUTH_REQUIRED');
    const { tripId } = request.data;
    const tripRef = db.collection('trips').doc(tripId);
    try {
        await db.runTransaction(async (transaction) => {
            const tripSnap = await transaction.get(tripRef);
            if (!tripSnap.exists) throw new Error("TRIP_NOT_FOUND");
            const tripData = tripSnap.data()!;
            const carrierRef = db.collection('users').doc(tripData.carrierId);
            transaction.update(tripRef, { status: 'Completed', actualArrivalTime: admin.firestore.FieldValue.serverTimestamp(), updatedAt: admin.firestore.FieldValue.serverTimestamp() });
            transaction.update(carrierRef, { currentActiveTripId: null, updatedAt: admin.firestore.FieldValue.serverTimestamp() });
            const bookingsSnap = await db.collection('bookings').where('tripId', '==', tripId).where('status', '==', 'Confirmed').get();
            for (const bookingDoc of bookingsSnap.docs) { transaction.update(bookingDoc.ref, { status: 'Completed', updatedAt: admin.firestore.FieldValue.serverTimestamp() }); }
        });
        return { success: true };
    } catch (e: any) { throw new HttpsError('internal', e.message); }
});

export const verifySovereignPin = onCall(async (request) => {
    if (!request.auth) throw new HttpsError('unauthenticated', 'AUTH_REQUIRED');
    const { pin } = request.data;
    const isMatch = pin === '9000';
    await db.collection('admin_logs').add({ action: isMatch ? 'VAULT_ACCESS_GRANTED' : 'VAULT_ACCESS_DENIED', adminId: request.auth.uid, timestamp: admin.firestore.FieldValue.serverTimestamp(), targetUserId: 'SYSTEM_VAULT' });
    return { success: isMatch };
});
