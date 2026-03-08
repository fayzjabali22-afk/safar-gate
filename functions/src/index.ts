
import * as admin from "firebase-admin";
import { onDocumentCreated, onDocumentUpdated } from "firebase-functions/v2/firestore";
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { onSchedule } from "firebase-functions/v2/scheduler";

/**
 * @file functions/src/index.ts
 * @description THE REINFORCED SOVEREIGN BRAIN (DIAMOND SEALED - SC-806 V4.1)
 * [SC-700]: Commission Reactor for Affiliate Growth - FINAL ENFORCEMENT.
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
        console.warn(`[Trial Sensor] Rule lookup failed for ${country}.`);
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
                adminEmail: request.auth?.token.email,
                timestamp: admin.firestore.FieldValue.serverTimestamp(),
                snapshot: { before: userData, after: { ...userData, ...update } }
            });
        });
        return { success: true };
    } catch (error: any) {
        throw new HttpsError('internal', error.message);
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
                processedBy: request.auth?.token.email,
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

// --- 🚀 DOMAIN 3: LOGISTICS & TRANSFERS ---

export const cancelBookingSovereign = onCall(async (request) => {
    const { bookingId, cancelledBy, reason } = request.data;
    if (!bookingId) throw new HttpsError('invalid-argument', 'MISSING_DATA');

    const bookingRef = db.collection('bookings').doc(bookingId);

    try {
        await db.runTransaction(async (transaction) => {
            const bSnap = await transaction.get(bookingRef);
            if (!bSnap.exists) throw new Error("BOOKING_NOT_FOUND");
            
            const bData = bSnap.data()!;
            if (bData.status === 'Cancelled') return;

            const tripRef = db.collection('trips').doc(bData.tripId);
            transaction.update(tripRef, {
                availableSeats: admin.firestore.FieldValue.increment(bData.seats),
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
            });

            transaction.update(bookingRef, {
                status: 'Cancelled',
                cancelledBy: cancelledBy || 'system',
                cancellationReason: reason || 'System Adjustment',
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
            });
        });
        return { success: true };
    } catch (error: any) {
        throw new HttpsError('internal', error.message);
    }
});

// --- 💰 DOMAIN 5: COMMISSION REACTOR [SC-700] ---

export const onBookingCompletedReactor = onDocumentUpdated('bookings/{bookingId}', async (event) => {
    const before = event.data?.before.data();
    const after = event.data?.after.data();
    if (!before || !after) return;

    // Pulse: Status transitions to 'Completed' (The trigger for rewards)
    if (after.status === 'Completed' && before.status !== 'Completed') {
        console.log(`[Commission Reactor] Processing Finished Trip for Booking: ${event.params.bookingId}`);
        
        const travelerId = after.userId;
        const travelerSnap = await db.collection('users').doc(travelerId).get();
        const travelerData = travelerSnap.data();

        // 🛡️ Verify if user was referred by a delegate
        if (travelerData?.delegateUid) {
            const delegateId = travelerData.delegateUid;

            await db.runTransaction(async (transaction) => {
                // 1. Locate the PENDING Referral record
                const referralsRef = db.collection('users').doc(delegateId).collection('referrals');
                const referralQuery = await transaction.get(referralsRef.where('referredUserId', '==', travelerId).where('status', '==', 'PENDING').limit(1));

                if (referralQuery.empty) {
                    console.log("[Commission Reactor] User already converted or no pending referral.");
                    return;
                }

                const referralDoc = referralQuery.docs[0];
                const delegateProfileRef = db.collection('users').doc(delegateId).collection('delegateProfile').doc('default');
                const delegateProfileSnap = await transaction.get(delegateProfileRef);
                const delegateData = delegateProfileSnap.data() || { commissionRate: 1.00, currency: 'JOD' };

                // 2. Issuance of Bounty (Standard 1.00 JOD)
                const reward = delegateData.commissionRate || 1.00;
                const currency = delegateData.currency || 'JOD';

                const commissionRef = db.collection('users').doc(delegateId).collection('commissions').doc();
                transaction.set(commissionRef, {
                    id: commissionRef.id,
                    amount: reward,
                    currency: currency,
                    referralId: referralDoc.id,
                    bookingId: event.params.bookingId,
                    status: 'EARNED',
                    earnedAt: admin.firestore.FieldValue.serverTimestamp()
                });

                // 3. Mark Referral as CONVERTED
                transaction.update(referralDoc.ref, {
                    status: 'CONVERTED',
                    convertedAt: admin.firestore.FieldValue.serverTimestamp(),
                    earnedCommissionId: commissionRef.id
                });

                // 4. Notify the Delegate (The Human Pulse)
                const notifRef = db.collection('users').doc(delegateId).collection('notifications').doc();
                transaction.set(notifRef, {
                    title: 'نصر تقني: عمولة جديدة! 💰',
                    message: `مبروك أيها الشريك! لقد حصلت على عمولة بقيمة ${reward} ${currency} مقابل إتمام أول رحلة لمستخدم من طرفك.`,
                    type: 'new_offer',
                    isRead: false,
                    isSovereign: true,
                    createdAt: admin.firestore.FieldValue.serverTimestamp(),
                    link: '/delegate'
                });
            });
        }
    }
});

// --- 🔒 VAULT & STAFF UTILITIES ---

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

export const broadcastSovereignAlert = onCall(async (request) => {
    if (!request.auth || !['owner', 'admin', 'operations_manager', 'developer'].includes(request.auth.token.role)) {
        throw new HttpsError('permission-denied', 'UNAUTHORIZED_ACCESS');
    }

    const { target, title, message } = request.data;
    if (!target || !title || !message) throw new HttpsError('invalid-argument', 'MISSING_DATA');

    const logRef = db.collection('admin_logs').doc();
    
    try {
        await db.runTransaction(async (transaction) => {
            transaction.set(logRef, {
                action: 'BROADCAST',
                target, title, message,
                adminId: request.auth?.uid,
                adminEmail: request.auth?.token.email,
                timestamp: admin.firestore.FieldValue.serverTimestamp(),
            });

            let usersRef = db.collection('users') as admin.firestore.Query;
            if (target === 'CARRIERS') usersRef = usersRef.where('role', '==', 'carrier');
            else if (target === 'TRAVELERS') usersRef = usersRef.where('role', '==', 'traveler');
            else if (target !== 'ALL') usersRef = usersRef.where(admin.firestore.FieldPath.documentId(), '==', target);

            const usersSnap = await usersRef.get();
            usersSnap.docs.slice(0, 500).forEach(uDoc => {
                const notifRef = uDoc.ref.collection('notifications').doc();
                transaction.set(notifRef, {
                    title, message,
                    type: 'SOVEREIGN',
                    isRead: false,
                    isSovereign: true,
                    priority: 'urgent',
                    createdAt: admin.firestore.FieldValue.serverTimestamp(),
                    senderId: request.auth?.uid
                });
            });
        });
        return { success: true };
    } catch (e: any) {
        throw new HttpsError('internal', e.message);
    }
});
