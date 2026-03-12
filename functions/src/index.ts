
import * as admin from "firebase-admin";
import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { onCall, HttpsError } from "firebase/functions/v2/https";

/**
 * @file functions/src/index.ts
 * @description THE REINFORCED SOVEREIGN BRAIN (STERILIZED - V8.5.0)
 * [V8.5.0]: Integrated SCR-852 - Sovereign Commercial Logic & Platform Fee Reactor.
 */

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();

// --- 🚀 FIELD OPERATIONS ---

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

    // [SCR-852] Sovereign Pricing Logic: Trial Sensor & Platform Fee Reactor
    let platformFee = 2; // Default platform fee
    let isTrialActive = false;

    try {
        // 1. Trial Sensor: Check if agent is within the grace period
        const agentSnap = await db.collection('users').doc(agentId).get();
        if (agentSnap.exists) {
            const agentData = agentSnap.data();
            const trialEndsAt = agentData?.trialEndsAt;
            
            if (trialEndsAt) {
                const endDate = trialEndsAt.toDate ? trialEndsAt.toDate() : new Date(trialEndsAt);
                if (endDate > new Date()) {
                    isTrialActive = true;
                    platformFee = 0; // Full waiver for supported agents
                }
            }
        }

        // 2. Pricing Artery: Fetch specific country rules if trial is over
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
            platformFee: platformFee, // [SCR-852]
            isAgentTrial: isTrialActive, // [SCR-852]
            status: targetCarrierId ? 'Pending-Carrier-Confirmation' : 'Awaiting-Offers',
            requestType: targetCarrierId ? 'Direct' : 'General',
            targetCarrierId: targetCarrierId || null,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        };

        await tripRef.set(payload);

        const magicLink = `https://safar-gate.com/ar/ticket/${tripRef.id}`;
        return { success: true, magicLink };
    } catch (e: any) {
        console.error("[createProxyBooking] Reactor Rupture:", e);
        throw new HttpsError('internal', e.message);
    }
});

// --- 🛡️ OTHER SOVEREIGN FUNCTIONS ---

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
