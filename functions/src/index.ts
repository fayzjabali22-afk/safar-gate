
import * as admin from "firebase-admin";
import { onDocumentCreated, onDocumentUpdated } from "firebase-functions/v2/firestore";
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { onSchedule } from "firebase-functions/v2/scheduler";

/**
 * @file functions/src/index.ts
 * @description THE REINFORCED SOVEREIGN BRAIN (DIAMOND SEALED - SC-806 V6.6)
 * [SC-806 V6.6]: Cloud Internal Patch. Eradicated Undefined values in Transactions.
 * Enforced Kernel Logging for forensic accountability.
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
                adminEmail: request.auth?.token.email || null,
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

export const toggleStaffStatusSovereign = onCall(async (request) => {
    if (!request.auth || !['owner', 'admin'].includes(request.auth.token.role)) {
        throw new HttpsError('permission-denied', 'UNAUTHORIZED');
    }

    const { staffId, currentStatus, reason } = request.data;
    const staffRef = db.collection('staff_registry').doc(staffId);

    try {
        await db.runTransaction(async (transaction) => {
            const staffSnap = await transaction.get(staffRef);
            if (!staffSnap.exists) throw new Error("STAFF_NOT_FOUND");
            
            const data = staffSnap.data()!;
            const newStatus = !currentStatus;

            transaction.update(staffRef, { isActive: newStatus, updatedAt: admin.firestore.FieldValue.serverTimestamp() });
            
            if (data.authUid) {
                const userRef = db.collection('users').doc(data.authUid);
                transaction.update(userRef, { isDeactivated: !newStatus });
            }

            const logRef = db.collection('admin_logs').doc();
            transaction.set(logRef, {
                action: newStatus ? 'STAFF_ACTIVATE' : 'STAFF_FREEZE',
                targetUserId: staffId,
                reason: reason || 'Sovereign Management Policy',
                adminId: request.auth?.uid,
                timestamp: admin.firestore.FieldValue.serverTimestamp()
            });
        });
        return { success: true };
    } catch (e: any) {
        throw new HttpsError('internal', e.message);
    }
});

export const logStaffTimesheet = onCall(async (request) => {
    if (!request.auth) throw new HttpsError('unauthenticated', 'AUTH_REQUIRED');
    
    const { staffId, date, hours, task } = request.data;
    if (!staffId || !date || !hours || !task) throw new HttpsError('invalid-argument', 'MISSING_DATA');

    try {
        await db.collection('staff_timesheets').add({
            staffId,
            date,
            hours: Number(hours),
            task,
            status: 'pending',
            createdAt: admin.firestore.FieldValue.serverTimestamp()
        });
        return { success: true };
    } catch (e: any) {
        throw new HttpsError('internal', e.message);
    }
});

export const approveStaffAccrual = onCall(async (request) => {
    if (!request.auth || !['owner', 'admin'].includes(request.auth.token.role)) {
        throw new HttpsError('permission-denied', 'UNAUTHORIZED_ACCESS');
    }

    const { actionId, type, judicialReason } = request.data;
    if (!actionId || !type || !judicialReason) throw new HttpsError('invalid-argument', 'MISSING_DATA');

    try {
        await db.runTransaction(async (transaction) => {
            if (type === 'timesheet') {
                const tsRef = db.collection('staff_timesheets').doc(actionId);
                const tsSnap = await transaction.get(tsRef);
                if (!tsSnap.exists) throw new Error("TIMESHEET_NOT_FOUND");
                if (tsSnap.data()?.status !== 'pending') throw new Error("ALREADY_PROCESSED");

                const tsData = tsSnap.data()!;
                const staffRef = db.collection('staff_registry').doc(tsData.staffId);
                const staffSnap = await transaction.get(staffRef);
                if (!staffSnap.exists) throw new Error("STAFF_NOT_FOUND");

                const staffData = staffSnap.data()!;
                const rate = staffData.hourlyRate || 0;
                const amount = rate * tsData.hours;

                // Update Timesheet
                transaction.update(tsRef, { 
                    status: 'approved', 
                    approvedBy: request.auth?.token.email || 'SYSTEM',
                    updatedAt: admin.firestore.FieldValue.serverTimestamp()
                });

                // Update Staff Balances
                transaction.update(staffRef, {
                    currentBalance: admin.firestore.FieldValue.increment(amount),
                    updatedAt: admin.firestore.FieldValue.serverTimestamp()
                });

                // Staff Ledger Entry
                const staffLedgerRef = db.collection('staff_ledger').doc();
                transaction.set(staffLedgerRef, {
                    id: staffLedgerRef.id,
                    staffId: tsData.staffId,
                    staffName: staffData.fullName,
                    amount,
                    currency: staffData.currency || 'JOD',
                    type: 'salary',
                    status: 'pending',
                    description: `ساعات عمل معتمدة: ${tsData.task}`,
                    approvedBy: request.auth?.token.email || 'SYSTEM',
                    createdAt: admin.firestore.FieldValue.serverTimestamp()
                });

                // Central Ledger Entry (Sovereign Integration)
                const centralLedgerRef = db.collection('central_ledger').doc();
                transaction.set(centralLedgerRef, {
                    type: 'EXPENSE_SALARY',
                    category: 'EXPENSE',
                    amount,
                    currency: staffData.currency || 'JOD',
                    sourceDetails: `راتب كادر: ${staffData.fullName}`,
                    adminId: request.auth?.uid,
                    adminEmail: request.auth?.token.email || null,
                    constitutionalReason: judicialReason,
                    createdAt: admin.firestore.FieldValue.serverTimestamp()
                });
                
                // Update Finance Summary (Aggregator)
                const summaryRef = db.collection('finance_summary').doc(staffData.currency || 'JOD');
                transaction.set(summaryRef, {
                    totalExpense: admin.firestore.FieldValue.increment(amount),
                    sovereignBalance: admin.firestore.FieldValue.increment(-amount),
                    lastUpdatedAt: admin.firestore.FieldValue.serverTimestamp()
                }, { merge: true });
            }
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
                processedBy: request.auth?.token.email || 'SYSTEM',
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

export const rejectTopup = onCall(async (request) => {
    if (!request.auth || !['owner', 'admin'].includes(request.auth.token.role)) {
        throw new HttpsError('permission-denied', 'UNAUTHORIZED_ACCESS');
    }

    const { requestId, reason } = request.data;
    const reqRef = db.collection('topup_requests').doc(requestId);

    await reqRef.update({
        status: 'REJECTED',
        rejectionReason: reason,
        processedAt: admin.firestore.FieldValue.serverTimestamp(),
        processedBy: request.auth?.token.email || 'SYSTEM'
    });

    return { success: true };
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

            // Update Booking
            transaction.update(bookingRef, {
                status: 'Cancelled',
                cancelledBy,
                cancellationReason: reason || 'Sovereign Field Adjustment',
                cancelledAt: admin.firestore.FieldValue.serverTimestamp(),
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
            });

            // Revert Seats in Trip
            if (tripSnap.exists) {
                transaction.update(tripRef, {
                    availableSeats: admin.firestore.FieldValue.increment(bookingData.seats),
                    bookingIds: admin.firestore.FieldValue.arrayRemove(bookingId),
                    updatedAt: admin.firestore.FieldValue.serverTimestamp()
                });
            }

            // Close Chat if exists
            const chatRef = db.collection('chats').doc(bookingId);
            transaction.update(chatRef, { isClosed: true, lastMessage: 'تم إلغاء الحجز وبتر الارتباط.' }, { merge: true });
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

export const acceptTransferSovereign = onCall(async (request) => {
    if (!request.auth) throw new HttpsError('unauthenticated', 'AUTH_REQUIRED');

    const { transferRequestId } = request.data;
    const reqRef = db.collection('transferRequests').doc(transferRequestId);

    try {
        await db.runTransaction(async (transaction) => {
            const reqSnap = await transaction.get(reqRef);
            if (!reqSnap.exists) throw new Error("REQUEST_NOT_FOUND");
            
            const reqData = reqSnap.data()!;
            if (reqData.status !== 'pending') throw new Error("REQUEST_NOT_PENDING");

            const tripRef = db.collection('trips').doc(reqData.originalTripId);
            const newCarrierId = request.auth?.uid;

            transaction.update(reqRef, { status: 'accepted', updatedAt: admin.firestore.FieldValue.serverTimestamp() });
            transaction.update(tripRef, { 
                carrierId: newCarrierId, 
                transferStatus: 'Transferred',
                originalCarrierId: reqData.fromCarrierId,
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
                resolvedBy: request.auth?.token.email || 'SYSTEM'
            });

            transaction.set(logRef, {
                action: 'SYSTEM_REPAIR',
                reason: `إصلاح العطل [${crashData.context || 'Kernel'}]: ${resolveNote}`,
                targetUserId: 'SYSTEM_KERNEL',
                adminId: request.auth?.uid,
                adminEmail: request.auth?.token.email || null,
                timestamp: admin.firestore.FieldValue.serverTimestamp(),
                snapshot: { 
                    crashId, 
                    context: crashData.context || 'UNKNOWN_CONTEXT', 
                    severity: crashData.severity || 'UNKNOWN_SEVERITY' 
                }
            });
        });
        return { success: true };
    } catch (error: any) {
        console.error("[repairSystemRupture] Kernel Error: ", error);
        throw new HttpsError('internal', error.message);
    }
});

// --- 💰 DOMAIN 5: COMMISSION REACTOR ---

export const onBookingCompletedReactor = onDocumentUpdated('bookings/{bookingId}', async (event) => {
    const before = event.data?.before.data();
    const after = event.data?.after.data();
    if (!before || !after) return;

    if (after.status === 'Completed' && before.status !== 'Completed') {
        const travelerId = after.userId;
        const travelerSnap = await db.collection('users').doc(travelerId).get();
        const travelerData = travelerSnap.data();

        if (travelerData?.delegateUid) {
            const delegateId = travelerData.delegateUid;

            await db.runTransaction(async (transaction) => {
                const referralsRef = db.collection('users').doc(delegateId).collection('referrals');
                const referralQuery = await transaction.get(referralsRef.where('referredUserId', '==', travelerId).where('status', '==', 'PENDING').limit(1));

                if (referralQuery.empty) return;

                const referralDoc = referralQuery.docs[0];
                const delegateProfileRef = db.collection('users').doc(delegateId).collection('delegateProfile').doc('default');
                const delegateProfileSnap = await transaction.get(delegateProfileRef);
                const delegateData = delegateProfileSnap.data() || { commissionRate: 1.00, currency: 'JOD' };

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

                transaction.update(referralDoc.ref, {
                    status: 'CONVERTED',
                    convertedAt: admin.firestore.FieldValue.serverTimestamp(),
                    earnedCommissionId: commissionRef.id
                });

                const notifRef = db.collection('users').doc(delegateId).collection('notifications').doc();
                transaction.set(notifRef, {
                    title: 'نصر تقني: عمولة جديدة! 💰',
                    message: `مبروك أيها الشريك! لقد حصلت على عمولة بقيمة ${reward} ${currency}.`,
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
                adminEmail: request.auth?.token.email || null,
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
