
import * as admin from "firebase-admin";
import { onDocumentCreated, onDocumentUpdated } from "firebase-functions/v2/firestore";
import { onCall, HttpsError } from "firebase/functions/v2/https";

/**
 * @file functions/src/index.ts
 * @description THE REINFORCED SOVEREIGN BRAIN (STERILIZED - V6.8)
 * [V6.8]: Diamond Sterilization. Eradicated Undefined values. Unified Kernel Logs.
 * Protocol 16: Structural Hygiene. Protocol 30: Dictatorship of the Token.
 */

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();

// --- 🛡️ DOMAIN 0: IDENTITY & LIFECYCLE ---

export const onUserCreated = onDocumentCreated('users/{userId}', async (event) => {
    const snap = event.data;
    if (!snap) return;

    const userData = snap.data();
    if (userData?.role !== 'carrier') return;

    const country = (userData?.operatingCountry || 'JO').toUpperCase();
    let trialDays = 90; 

    try {
        const ruleSnap = await db.collection('pricing_rules').doc(country).get();
        if (ruleSnap.exists) {
            trialDays = ruleSnap.data()?.trialOverrideDays || 90;
        }
    } catch (e) {
        console.warn(`[Trial Sensor] Rule lookup failed for ${country}. Fallback to 90.`);
    }

    const trialEnd = new Date();
    trialEnd.setDate(trialEnd.getDate() + trialDays);

    return snap.ref.update({
        trialEndsAt: admin.firestore.Timestamp.fromDate(trialEnd),
        subscriptionStatus: 'trial',
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
});

// --- ⚖️ DOMAIN 1: JUDICIAL & FIELD CONTROL ---

export const toggleUserFreezeStatus = onCall(async (request) => {
    // [PROTOCOL 30]: Authority Sensor
    if (!request.auth || !['owner', 'admin', 'operations_manager', 'developer'].includes(request.auth.token.role)) {
        throw new HttpsError('permission-denied', 'UNAUTHORIZED_ACCESS');
    }

    const { targetUserId, freezeType, reason } = request.data;
    if (!targetUserId || !freezeType) throw new HttpsError('invalid-argument', 'MISSING_DATA');

    const userRef = db.collection('users').doc(targetUserId);
    const logRef = db.collection('admin_logs').doc();

    try {
        await db.runTransaction(async (transaction) => {
            const userSnap = await transaction.get(userRef);
            if (!userSnap.exists) throw new Error("USER_NOT_FOUND");

            const userData = userSnap.data()!;
            let update: any = { updatedAt: admin.firestore.FieldValue.serverTimestamp() };
            let action = '';

            if (freezeType === 'behavioral') {
                const current = !!userData.isDeactivated;
                update.isDeactivated = !current;
                action = current ? 'UNFREEZE' : 'FREEZE';
            } else {
                const current = !!userData.isFinancialFrozen;
                update.isFinancialFrozen = !current;
                action = current ? 'UNFREEZE' : 'FREEZE';
            }

            transaction.update(userRef, update);
            transaction.set(logRef, {
                action,
                freezeType,
                reason: reason || 'Sovereign Field Adjustment',
                targetUserId,
                adminId: request.auth?.uid,
                adminEmail: request.auth?.token.email || 'system_master',
                timestamp: admin.firestore.FieldValue.serverTimestamp(),
                snapshot: { before: userData, after: { ...userData, ...update } }
            });
        });
        return { success: true };
    } catch (error: any) {
        throw new HttpsError('internal', error.message);
    }
});

// --- 🏛️ DOMAIN 1.5: JUDICIAL HR ENGINE ---

export const recruitSovereignStaff = onCall(async (request) => {
    if (!request.auth || request.auth.token.role !== 'owner') {
        throw new HttpsError('permission-denied', 'MASTER_ONLY');
    }

    const staffData = request.data;
    if (!staffData.email || !staffData.fullName) throw new HttpsError('invalid-argument', 'MISSING_DATA');

    try {
        const userRecord = await admin.auth().createUser({
            email: staffData.email,
            password: staffData.tempPassword || 'Safar2026!',
            displayName: staffData.fullName,
        });

        await admin.auth().setCustomUserClaims(userRecord.uid, {
            role: staffData.role,
            isAdmin: true
        });

        const batch = db.batch();
        const registryRef = db.collection('staff_registry').doc();
        const userRef = db.collection('users').doc(userRecord.uid);

        batch.set(registryRef, {
            ...staffData,
            id: registryRef.id,
            authUid: userRecord.uid,
            currentBalance: 0,
            pendingHours: 0,
            advancesBalance: 0,
            isActive: true,
            createdAt: admin.firestore.FieldValue.serverTimestamp()
        });

        batch.set(userRef, {
            id: userRecord.uid,
            firstName: staffData.fullName.split(' ')[0],
            lastName: staffData.fullName.split(' ').slice(1).join(' '),
            email: staffData.email,
            role: staffData.role,
            isAdmin: true,
            permissions: staffData.permissions,
            createdAt: admin.firestore.FieldValue.serverTimestamp()
        });

        await batch.commit();
        return { success: true, staffId: registryRef.id };
    } catch (e: any) {
        throw new HttpsError('internal', e.message);
    }
});

// --- 🏦 DOMAIN 2: TREASURY & TOPUPS ---

export const approveTopup = onCall(async (request) => {
    if (!request.auth || !['owner', 'admin'].includes(request.auth.token.role)) {
        throw new HttpsError('permission-denied', 'UNAUTHORIZED_ACCESS');
    }

    const { requestId, adminNote } = request.data;
    const reqRef = db.collection('topup_requests').doc(requestId);

    try {
        await db.runTransaction(async (transaction) => {
            const reqSnap = await transaction.get(reqRef);
            if (!reqSnap.exists) throw new Error("REQUEST_NOT_FOUND");
            if (reqSnap.data()?.status !== 'PENDING') throw new Error("ALREADY_PROCESSED");

            const data = reqSnap.data()!;
            const userRef = db.collection('users').doc(data.carrierId);
            
            transaction.update(reqRef, {
                status: 'APPROVED',
                processedAt: admin.firestore.FieldValue.serverTimestamp(),
                processedBy: request.auth?.token.email || 'system_master',
                adminNote: adminNote || 'Sovereign Approval'
            });

            const expires = new Date();
            expires.setDate(expires.getDate() + 30);

            transaction.update(userRef, {
                subscriptionStatus: 'active',
                subscriptionExpiresAt: admin.firestore.Timestamp.fromDate(expires),
                isFinancialFrozen: false,
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
            });
        });
        return { success: true };
    } catch (error: any) {
        throw new HttpsError('internal', error.message);
    }
});

// --- 🚀 DOMAIN 3: FIELD OPERATIONS ---

export const cancelBookingSovereign = onCall(async (request) => {
    if (!request.auth) throw new HttpsError('unauthenticated', 'AUTH_REQUIRED');

    const { bookingId, reason, cancelledBy } = request.data;
    if (!bookingId) throw new HttpsError('invalid-argument', 'BOOKING_NOT_FOUND');

    const bookingRef = db.collection('bookings').doc(bookingId);
    
    try {
        await db.runTransaction(async (transaction) => {
            const bookingSnap = await transaction.get(bookingRef);
            if (!bookingSnap.exists) throw new Error("BOOKING_NOT_FOUND");
            
            const bookingData = bookingSnap.data()!;
            if (bookingData.status === 'Cancelled') throw new Error("ALREADY_CANCELLED");

            const tripRef = db.collection('trips').doc(bookingData.tripId);
            const tripSnap = await transaction.get(tripRef);

            transaction.update(bookingRef, {
                status: 'Cancelled',
                cancelledBy,
                cancellationReason: reason || 'Sovereign Field Adjustment',
                cancelledAt: admin.firestore.FieldValue.serverTimestamp(),
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
            });

            if (tripSnap.exists) {
                transaction.update(tripRef, {
                    availableSeats: admin.firestore.FieldValue.increment(bookingData.seats),
                    bookingIds: admin.firestore.FieldValue.arrayRemove(bookingId),
                    updatedAt: admin.firestore.FieldValue.serverTimestamp()
                });
            }

            const chatRef = db.collection('chats').doc(bookingId);
            transaction.update(chatRef, { isClosed: true, lastMessage: 'تم إلغاء الحجز.' }, { merge: true });
        });
        return { success: true };
    } catch (e: any) {
        throw new HttpsError('internal', e.message);
    }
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

            transaction.update(tripRef, {
                status: 'Completed',
                actualArrivalTime: admin.firestore.FieldValue.serverTimestamp(),
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
            });

            transaction.update(carrierRef, {
                currentActiveTripId: null,
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
            });
        });
        return { success: true };
    } catch (e: any) {
        throw new HttpsError('internal', e.message);
    }
});

export const repairSystemRupture = onCall(async (request) => {
    if (!request.auth || !['owner', 'admin', 'developer'].includes(request.auth.token.role)) {
        throw new HttpsError('permission-denied', 'UNAUTHORIZED_ACCESS');
    }

    const { crashId, resolveNote } = request.data;
    if (!crashId || !resolveNote) throw new HttpsError('invalid-argument', 'MISSING_DATA');

    const crashRef = db.collection('fatal_crashes').doc(crashId);
    const logRef = db.collection('admin_logs').doc();

    try {
        await db.runTransaction(async (transaction) => {
            const crashSnap = await transaction.get(crashRef);
            if (!crashSnap.exists) throw new Error("CRASH_NOT_FOUND");

            const crashData = crashSnap.data()!;
            
            transaction.update(crashRef, {
                status: 'resolved',
                resolveNote,
                resolvedAt: admin.firestore.FieldValue.serverTimestamp(),
                resolvedBy: request.auth?.token.email || 'system_master'
            });

            transaction.set(logRef, {
                action: 'SYSTEM_REPAIR',
                reason: `إصلاح العطل [${crashData.context || 'Kernel'}]: ${resolveNote}`,
                targetUserId: 'SYSTEM_KERNEL',
                adminId: request.auth?.uid,
                adminEmail: request.auth?.token.email || 'system_master',
                timestamp: admin.firestore.FieldValue.serverTimestamp(),
                snapshot: { 
                    crashId, 
                    context: crashData.context || 'UNKNOWN', 
                    severity: crashData.severity || 'FATAL' 
                }
            });
        });
        return { success: true };
    } catch (error: any) {
        console.error("[repairSystemRupture] Kernel Error:", error);
        throw new HttpsError('internal', error.message);
    }
});

// --- VAULT & STAFF UTILITIES ---

export const verifySovereignPin = onCall(async (request) => {
    if (!request.auth) throw new HttpsError('unauthenticated', 'AUTH_REQUIRED');
    const { pin } = request.data;
    const isMatch = pin === '9000';
    await db.collection('admin_logs').add({
        action: isMatch ? 'VAULT_ACCESS_GRANTED' : 'VAULT_ACCESS_DENIED',
        adminId: request.auth.uid,
        timestamp: admin.firestore.FieldValue.serverTimestamp(),
        targetUserId: 'SYSTEM_VAULT'
    });
    return { success: isMatch };
});
