
import * as admin from "firebase-admin";
import { onDocumentCreated, onDocumentUpdated } from "firebase-functions/v2/firestore";
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { onSchedule } from "firebase-functions/v2/scheduler";

/**
 * @file functions/src/index.ts
 * @description THE REINFORCED SOVEREIGN BRAIN (DIAMOND SEALED - SC-806)
 * [SC-700]: Injected Commission Reactor for Affiliate Growth.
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

            // Subscription Activation Logic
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
    await db.collection('topup_requests').doc(requestId).update({
        status: 'REJECTED',
        rejectionReason: reason || 'Invalid Proof',
        processedAt: admin.firestore.FieldValue.serverTimestamp(),
        processedBy: request.auth?.token.email
    });
    return { success: true };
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

export const acceptTransferSovereign = onCall(async (request) => {
    if (!request.auth) throw new HttpsError('unauthenticated', 'AUTH_REQUIRED');
    
    const { transferRequestId } = request.data;
    const transRef = db.collection('transferRequests').doc(transferRequestId);

    try {
        await db.runTransaction(async (transaction) => {
            const tSnap = await transaction.get(transRef);
            if (!tSnap.exists) throw new Error("REQUEST_NOT_FOUND");
            
            const tData = tSnap.data()!;
            if (tData.status !== 'pending') throw new Error("ALREADY_PROCESSED");

            const tripRef = db.collection('trips').doc(tData.originalTripId);
            
            transaction.update(tripRef, {
                carrierId: request.auth?.uid,
                originalCarrierId: tData.fromCarrierId,
                transferStatus: 'Transferred',
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
            });

            transaction.update(transRef, {
                status: 'accepted',
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
            });

            // Update all linked bookings
            const bookingsSnap = await db.collection('bookings')
                .where('tripId', '==', tData.originalTripId)
                .get();
            
            bookingsSnap.docs.forEach(b => {
                transaction.update(b.ref, { 
                    carrierId: request.auth?.uid,
                    updatedAt: admin.firestore.FieldValue.serverTimestamp()
                });
            });
        });
        return { success: true };
    } catch (error: any) {
        throw new HttpsError('internal', error.message);
    }
});

export const confirmArrivalSovereign = onCall(async (request) => {
    const { tripId } = request.data;
    await db.collection('trips').doc(tripId).update({
        status: 'Completed',
        completedBy: 'traveler_confirm',
        actualArrivalTime: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
    return { success: true };
});

export const generateOfficialManifestSovereign = onCall(async (request) => {
    if (!request.auth) throw new HttpsError('unauthenticated', 'AUTH_REQUIRED');
    const { tripId } = request.data;
    if (!tripId) throw new HttpsError('invalid-argument', 'TRIP_ID_REQUIRED');

    const tripSnap = await db.collection('trips').doc(tripId).get();
    if (!tripSnap.exists) throw new HttpsError('not-found', 'TRIP_NOT_FOUND');
    const tripData = tripSnap.data()!;

    const bookingsSnap = await db.collection('bookings').where('tripId', '==', tripId).where('status', '==', 'Confirmed').get();
    const carrierSnap = await db.collection('users').doc(tripData.carrierId).get();
    const carrierData = carrierSnap.data() || {};

    const passengersList: any[] = [];
    bookingsSnap.docs.forEach(doc => {
        const b = doc.data();
        if (b.passengersDetails) {
            passengersList.push(...b.passengersDetails);
        }
    });

    return {
        manifestData: {
            generatedAt: admin.firestore.FieldValue.serverTimestamp(),
            officialHeader: {
                officeName: carrierData.officeName || 'Safar Gate Logistics',
                officePhone: carrierData.officePhone || carrierData.phoneNumber || '--',
                carrierName: `${carrierData.firstName} ${carrierData.lastName}`,
                carrierNationalId: carrierData.nationalId || '--',
                plateNumber: carrierData.plateNumber || tripData.vehiclePlateNumber || '--'
            },
            tripDetails: {
                id: tripId,
                origin: tripData.origin,
                destination: tripData.destination,
                departureDate: tripData.departureDate,
                vehicle: tripData.vehicleType
            },
            passengersList: passengersList
        }
    };
});

// --- 👁️ DOMAIN 4: WAR ROOM & AGGREGATION [SC-804] ---

export const aggregateDailyPulseOnTrip = onDocumentUpdated('trips/{tripId}', async (event) => {
    const before = event.data?.before.data();
    const after = event.data?.after.data();
    if (!before || !after) return;

    const todayDate = new Date().toISOString().split('T')[0];
    const country = (after.originCountryCode || 'JO').toUpperCase();
    const statRef = db.collection('daily_stats').doc(`${country}_${todayDate}`);

    // Trigger: Trip goes 'In-Transit' (The Kinetic Pulse)
    if (after.status === 'In-Transit' && before.status !== 'In-Transit') {
        await statRef.set({
            date: todayDate,
            country: country,
            activeTrips: admin.firestore.FieldValue.increment(1),
            totalTripsToday: admin.firestore.FieldValue.increment(1),
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        }, { merge: true });
    }

    // Trigger: Trip completes or cancels from In-Transit
    if ((after.status === 'Completed' || after.status === 'Cancelled') && before.status === 'In-Transit') {
        await statRef.set({
            activeTrips: admin.firestore.FieldValue.increment(-1),
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        }, { merge: true });
    }
});

export const aggregateDailyPulseOnBooking = onDocumentCreated('bookings/{bookingId}', async (event) => {
    const data = event.data?.data();
    if (!data) return;

    const todayDate = new Date().toISOString().split('T')[0];
    const country = (data.countryCode || 'JO').toUpperCase();
    const statRef = db.collection('daily_stats').doc(`${country}_${todayDate}`);

    // Assuming booking carries a platformFee field for revenue tracking
    const fee = data.platformFee || 0;

    await statRef.set({
        date: todayDate,
        country: country,
        dailyBookings: admin.firestore.FieldValue.increment(1),
        dailyRevenue: admin.firestore.FieldValue.increment(fee),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: true });
});

// --- 💰 DOMAIN 5: COMMISSION REACTOR [SC-700] ---

export const onBookingCompletedReactor = onDocumentUpdated('bookings/{bookingId}', async (event) => {
    const before = event.data?.before.data();
    const after = event.data?.after.data();
    if (!before || !after) return;

    // Pulse: Status transitions to 'Completed'
    if (after.status === 'Completed' && before.status !== 'Completed') {
        console.log(`[Commission Reactor] Processing Booking: ${event.params.bookingId}`);
        
        const travelerId = after.userId;
        const travelerSnap = await db.collection('users').doc(travelerId).get();
        const travelerData = travelerSnap.data();

        if (travelerData?.delegateUid) {
            const delegateId = travelerData.delegateUid;
            const referralCode = travelerData.referredByCode;

            await db.runTransaction(async (transaction) => {
                // 1. Find the Referral Record
                const referralsRef = db.collection('users').doc(delegateId).collection('referrals');
                const referralQuery = await transaction.get(referralsRef.where('referredUserId', '==', travelerId).where('status', '==', 'PENDING').limit(1));

                if (referralQuery.empty) {
                    console.log("[Commission Reactor] No pending referral found or already converted.");
                    return;
                }

                const referralDoc = referralQuery.docs[0];
                const delegateProfileRef = db.collection('users').doc(delegateId).collection('delegateProfile').doc('default');
                const delegateProfileSnap = await transaction.get(delegateProfileRef);
                const delegateData = delegateProfileSnap.data() || { commissionRate: 1.00, currency: 'JOD' };

                // 2. Calculate Reward (Fixed 1.00 JOD for MVP or percentage)
                const reward = delegateData.commissionRate || 1.00;
                const currency = delegateData.currency || 'JOD';

                // 3. Issue Commission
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

                // 4. Update Referral Status
                transaction.update(referralDoc.ref, {
                    status: 'CONVERTED',
                    convertedAt: admin.firestore.FieldValue.serverTimestamp(),
                    earnedCommissionId: commissionRef.id
                });

                // 5. Notify Delegate
                const notifRef = db.collection('users').doc(delegateId).collection('notifications').doc();
                transaction.set(notifRef, {
                    title: 'عمولة جديدة! 💰',
                    message: `مبروك! لقد حصلت على عمولة بقيمة ${reward} ${currency} مقابل إحالة ناجحة.`,
                    type: 'new_offer', // Reusing type for UI icon
                    isRead: false,
                    isSovereign: true,
                    createdAt: admin.firestore.FieldValue.serverTimestamp(),
                    link: '/delegate'
                });
            });
        }
    }
});

// --- 🧹 DOMAIN 6: MAINTENANCE & PURGE ---

export const sovereignMaintenancePulse = onSchedule("0 0 * * *", async () => {
    const now = new Date();
    const purgeThreshold = new Date(now.getTime() - (30 * 24 * 60 * 60 * 1000));
    const archiveThreshold = new Date(now.getTime() - (24 * 60 * 60 * 1000));

    const tripsToArchive = await db.collection('trips')
        .where('status', 'in', ['Completed', 'Cancelled'])
        .where('isChatArchived', '==', false)
        .where('updatedAt', '<', admin.firestore.Timestamp.fromDate(archiveThreshold))
        .limit(100).get();

    for (const tripDoc of tripsToArchive.docs) {
        const tripId = tripDoc.id;
        const messagesSnap = await db.collection('chats').doc(tripId).collection('messages').orderBy('timestamp', 'asc').get();

        if (!messagesSnap.empty) {
            const logLines = messagesSnap.docs.map(m => {
                const d = m.data();
                return `[${d.timestamp?.toDate().toISOString()}] ${d.senderName}: ${d.content}`;
            });
            await tripDoc.ref.update({
                chatLog: logLines.join('\n'),
                isChatArchived: true,
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
            });
            await deleteChatSubcollection(tripId);
        } else {
            await tripDoc.ref.update({ isChatArchived: true });
        }
    }

    const tripsToDelete = await db.collection('trips')
        .where('status', 'in', ['Completed', 'Cancelled'])
        .where('updatedAt', '<', admin.firestore.Timestamp.fromDate(purgeThreshold))
        .limit(500).get();

    if (!tripsToDelete.empty) {
        const batch = db.batch();
        tripsToDelete.docs.forEach(doc => batch.delete(doc.ref));
        await batch.commit();
    }
    return null;
});

async function deleteChatSubcollection(chatId: string) {
    const messagesRef = db.collection('chats').doc(chatId).collection('messages');
    const snapshot = await messagesRef.get();
    if (snapshot.empty) {
        await db.collection('chats').doc(chatId).delete();
        return;
    }
    const batch = db.batch();
    snapshot.docs.forEach(doc => batch.delete(doc.ref));
    batch.delete(db.collection('chats').doc(chatId));
    return batch.commit();
}

// --- 🔒 DOMAIN 7: VAULT SECURITY ---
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

// --- 🏦 DOMAIN 8: LEDGER ---
export const addManualLedgerEntry = onCall(async (request) => {
    if (!request.auth || request.auth.token.role !== 'owner') {
        throw new HttpsError('permission-denied', 'UNAUTHORIZED');
    }
    const { type, category, amount, currency, sourceDetails, constitutionalReason } = request.data;
    const ledgerRef = db.collection('central_ledger').doc();
    const summaryRef = db.collection('finance_summary').doc(currency.toUpperCase());

    await db.runTransaction(async (transaction) => {
        const summaryDoc = await transaction.get(summaryRef);
        let totalIncome = summaryDoc.exists ? summaryDoc.data()!.totalIncome || 0 : 0;
        let totalExpense = summaryDoc.exists ? summaryDoc.data()!.totalExpense || 0 : 0;

        if (category === 'INCOME') totalIncome += Number(amount);
        else totalExpense += Number(amount);

        transaction.set(ledgerRef, {
            type, category, amount: Number(amount), currency, sourceDetails,
            adminId: request.auth?.uid, adminEmail: request.auth?.token.email,
            constitutionalReason, createdAt: admin.firestore.FieldValue.serverTimestamp()
        });
        transaction.set(summaryRef, {
            currency, totalIncome, totalExpense,
            sovereignBalance: totalIncome - totalExpense,
            lastUpdatedAt: admin.firestore.FieldValue.serverTimestamp()
        }, { merge: true });
    });
    return { success: true };
});

// --- 🧬 DOMAIN 9: STAFF ---
export const recruitSovereignStaff = onCall(async (request) => {
    if (!request.auth || request.auth.token.role !== 'owner') throw new HttpsError('permission-denied', 'UNAUTHORIZED');
    const { email, tempPassword, fullName, role, nationalId, phoneNumber, permissions, workType, paymentSystem, baseSalary, hourlyRate } = request.data;
    try {
        const userRecord = await admin.auth().createUser({ email, password: tempPassword, displayName: fullName });
        await admin.auth().setCustomUserClaims(userRecord.uid, { role: role || 'support', isAdmin: true, permissions: permissions || {} });
        const staffRef = db.collection('staff_registry').doc();
        await staffRef.set({
            fullName, email, nationalId, phoneNumber: phoneNumber || '', role: role || 'support',
            workType: workType || 'office', paymentSystem: paymentSystem || 'monthly',
            baseSalary: Number(baseSalary) || 0, hourlyRate: Number(hourlyRate) || 0,
            currency: 'JOD', permissions: permissions || {}, authUid: userRecord.uid,
            isActive: true, createdAt: admin.firestore.FieldValue.serverTimestamp(), updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        await db.collection('users').doc(userRecord.uid).set({
            uid: userRecord.uid, firstName: fullName.split(' ')[0], lastName: fullName.split(' ').slice(1).join(' ') || '',
            email, role: role || 'support', isAdmin: true, staffRegistryId: staffRef.id,
            createdAt: admin.firestore.FieldValue.serverTimestamp(), updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        return { success: true };
    } catch (e: any) { throw new HttpsError('internal', e.message); }
});

export const logStaffTimesheet = onCall(async (request) => {
    const { staffId, date, hours, task } = request.data;
    await db.collection('staff_timesheets').add({
        staffId, date, hours: Number(hours), task, status: 'pending', createdAt: admin.firestore.FieldValue.serverTimestamp()
    });
    return { success: true };
});

export const requestStaffAdvance = onCall(async (request) => {
    const { staffId, staffName, amount, description } = request.data;
    await db.collection('staff_ledger').add({
        staffId, staffName, amount: Number(amount), currency: 'JOD', type: 'advance',
        status: 'pending', description, createdAt: admin.firestore.FieldValue.serverTimestamp()
    });
    return { success: true };
});

export const approveStaffAccrual = onCall(async (request) => {
    if (!request.auth || request.auth.token.role !== 'owner') throw new HttpsError('permission-denied', 'UNAUTHORIZED');
    const { actionId, type } = request.data;
    const actionRef = db.collection(type === 'timesheet' ? 'staff_timesheets' : 'staff_ledger').doc(actionId);

    await db.runTransaction(async (transaction) => {
        const actionSnap = await transaction.get(actionRef);
        if (!actionSnap.exists) throw new Error("RECORD_NOT_FOUND");
        const aData = actionSnap.data()!;
        const staffRef = db.collection('staff_registry').doc(aData.staffId);
        const sSnap = await transaction.get(staffRef);
        const sData = sSnap.data()!;

        let { currentBalance, pendingHours, advancesBalance } = sData;
        if (type === 'timesheet') {
            pendingHours += aData.hours;
            currentBalance += (aData.hours * (sData.hourlyRate || 0));
            transaction.update(actionRef, { status: 'approved', approvedBy: request.auth?.uid });
        } else {
            advancesBalance += aData.amount;
            currentBalance -= aData.amount;
            transaction.update(actionRef, { status: 'paid', approvedBy: request.auth?.uid, paidAt: admin.firestore.FieldValue.serverTimestamp() });
        }
        transaction.update(staffRef, { currentBalance, pendingHours, advancesBalance, updatedAt: admin.firestore.FieldValue.serverTimestamp() });
    });
    return { success: true };
});

// --- 📡 DOMAIN 10: COMMUNICATIONS & MEDIA [SC-806] ---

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
                target,
                title,
                message,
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
                    title,
                    message,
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
