import * as admin from "firebase-admin";
import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { onCall, HttpsError } from "firebase/functions/v2/https";

/**
 * @file functions/src/index.ts
 * @description THE REINFORCED SOVEREIGN BRAIN (STERILIZED - V7.2.2)
 * [V7.2.2]: Atomic Commission Reactor - Target Bonus logic and Double-Entry Ledger integration.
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
                snapshot: { 
                    before: userData, 
                    after: { ...userData, ...update } 
                }
            });
        });
        return { success: true };
    } catch (error: any) {
        console.error("[toggleUserFreezeStatus] Transaction Rupture:", error);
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
            isAdmin: ['admin', 'owner'].includes(staffData.role)
        });

        const batch = db.batch();
        const registryRef = db.collection('staff_registry').doc(userRecord.uid);
        const userRef = db.collection('users').doc(userRecord.uid);

        const financialGenome = {
            baseSalary: Number(staffData.baseSalary || 0),
            hourlyRate: Number(staffData.hourlyRate || 0),
            agentTarget: Number(staffData.agentTarget || 0),
            agentBonus: Number(staffData.agentBonus || 0),
            commissionRate: Number(staffData.commissionRate || 0),
            currency: staffData.currency || 'JOD',
        };

        batch.set(registryRef, {
            ...staffData,
            ...financialGenome,
            id: userRecord.uid,
            authUid: userRecord.uid,
            currentBalance: 0,
            pendingHours: 0,
            advancesBalance: 0,
            lifetimeEarnings: 0,
            isActive: true,
            createdAt: admin.firestore.FieldValue.serverTimestamp()
        });

        batch.set(userRef, {
            id: userRecord.uid,
            firstName: staffData.fullName.split(' ')[0],
            lastName: staffData.fullName.split(' ').slice(1).join(' '),
            email: staffData.email,
            role: staffData.role,
            isAdmin: ['admin', 'owner'].includes(staffData.role),
            permissions: staffData.permissions,
            agentTarget: Number(staffData.agentTarget || 0),
            agentBonus: Number(staffData.agentBonus || 0),
            createdAt: admin.firestore.FieldValue.serverTimestamp()
        });

        await batch.commit();
        return { success: true, staffId: userRecord.uid };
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

// --- 🚀 DOMAIN 3: FIELD OPERATIONS & COMMISSIONS ---

export const createProxyBooking = onCall(async (request) => {
    if (!request.auth || !['agent', 'owner', 'admin'].includes(request.auth.token.role)) {
        throw new HttpsError('permission-denied', 'UNAUTHORIZED_PROXY_ACCESS');
    }

    const { passengerName, passengerPhone, origin, destination, agentFee, notes } = request.data;
    if (!passengerPhone || !origin || !destination) throw new HttpsError('invalid-argument', 'MISSING_DATA');

    const agentId = request.auth.uid;
    let travelerUid = '';

    try {
        // 1. Ghost Profile Strategy
        try {
            const userRecord = await admin.auth().getUserByPhoneNumber(passengerPhone);
            travelerUid = userRecord.uid;
        } catch (error: any) {
            if (error.code === 'auth/user-not-found' || error.code === 'auth/phone-number-already-exists') {
                const newUser = await admin.auth().createUser({
                    phoneNumber: passengerPhone,
                    displayName: passengerName,
                });
                travelerUid = newUser.uid;
                await db.collection('users').doc(travelerUid).set({
                    id: travelerUid,
                    role: 'traveler',
                    phoneNumber: passengerPhone,
                    firstName: passengerName.split(' ')[0],
                    lastName: passengerName.split(' ').slice(1).join(' '),
                    fullName: passengerName,
                    createdAt: admin.firestore.FieldValue.serverTimestamp(),
                    isGhost: true,
                });
            } else {
                throw error;
            }
        }

        // 2. Atomic Trip Creation
        const tripRef = db.collection('trips').doc();
        await tripRef.set({
            id: tripRef.id,
            userId: travelerUid,
            origin,
            destination,
            status: 'Awaiting-Offers',
            requestType: 'General',
            passengers: 1,
            passengersDetails: [{ name: passengerName, type: 'adult', documentNumber: 'PROXY_PENDING', nationality: 'N/A' }],
            agentId: agentId,
            agentFee: Number(agentFee || 0),
            notes: notes || 'تم الحجز عبر الوكيل المعتمد',
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        // 3. Return the Smart Link
        const magicLink = `https://safar-gate.web.app/ar/confirm-booking?tripId=${tripRef.id}`;
        return { success: true, tripId: tripRef.id, magicLink };

    } catch (e: any) {
        console.error("[createProxyBooking] Rupture:", e);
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
            const agentId = tripData.agentId;
            const agentFee = Number(tripData.agentFee || 0);

            // 1. Update Trip and Carrier
            transaction.update(tripRef, {
                status: 'Completed',
                actualArrivalTime: admin.firestore.FieldValue.serverTimestamp(),
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
            });

            transaction.update(carrierRef, {
                currentActiveTripId: null,
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
            });

            // 2. Atomic Agent Commission Reactor [REINFORCED - SCR-704]
            if (agentId) {
                const agentRef = db.collection('staff_registry').doc(agentId);
                const agentSnap = await transaction.get(agentRef);
                if (agentSnap.exists) {
                    const agentData = agentSnap.data()!;
                    const currentTrips = (agentData.currentBalance || 0) + 1;
                    const target = agentData.agentTarget || 50;
                    const bonusAmount = agentData.agentBonus || 0;

                    let agentUpdate: any = {
                        currentBalance: currentTrips,
                        lifetimeEarnings: admin.firestore.FieldValue.increment(agentFee),
                        updatedAt: admin.firestore.FieldValue.serverTimestamp()
                    };

                    // Bonus Logic: Trigger payout if target is reached
                    if (currentTrips > 0 && currentTrips % target === 0 && bonusAmount > 0) {
                        const ledgerRef = db.collection('central_ledger').doc();
                        transaction.set(ledgerRef, {
                            type: 'EXPENSE_COMMISSION',
                            category: 'EXPENSE',
                            amount: bonusAmount,
                            currency: tripData.currency || 'JOD',
                            sourceDetails: `مكافأة تحقيق الهدف للوكيل: ${agentData.fullName} (${currentTrips} رحلة)`,
                            adminId: 'SYSTEM_KERNEL',
                            constitutionalReason: 'Automated Agent Target Bonus Payout [SCR-704]',
                            createdAt: admin.firestore.FieldValue.serverTimestamp()
                        });
                        // Add bonus to agent's earned amount
                        agentUpdate.lifetimeEarnings = admin.firestore.FieldValue.increment(agentFee + bonusAmount);
                    }

                    transaction.update(agentRef, agentUpdate);
                    
                    // Log the per-trip commission
                    const tripLedgerRef = db.collection('central_ledger').doc();
                    transaction.set(tripLedgerRef, {
                        type: 'EXPENSE_COMMISSION',
                        category: 'EXPENSE',
                        amount: agentFee,
                        currency: tripData.currency || 'JOD',
                        sourceDetails: `عمولة وكيل: رحلة ${tripId}`,
                        adminId: 'SYSTEM_KERNEL',
                        constitutionalReason: 'Automated Agent Payout on Sovereign Arrival.',
                        createdAt: admin.firestore.FieldValue.serverTimestamp()
                    });
                }
            }

            // 3. Process Bookings and Delegate Commissions
            const bookingsSnap = await db.collection('bookings')
                .where('tripId', '==', tripId)
                .where('status', '==', 'Confirmed')
                .get();

            for (const bookingDoc of bookingsSnap.docs) {
                const bookingData = bookingDoc.data();
                const travelerId = bookingData.userId;
                
                const travelerSnap = await transaction.get(db.collection('users').doc(travelerId));
                if (travelerSnap.exists) {
                    const travelerProfile = travelerSnap.data()!;
                    const delegateUid = travelerProfile.delegateUid;

                    if (delegateUid) {
                        const delegateProfileRef = db.collection('users').doc(delegateUid).collection('delegateProfile').doc('default');
                        const delegateSnap = await transaction.get(delegateProfileRef);

                        if (delegateSnap.exists && delegateSnap.data()?.status === 'ACTIVE') {
                            const dData = delegateSnap.data()!;
                            const rate = dData.commissionRate || 0.5; 
                            const amount = rate * (bookingData.seats || 1);

                            const commRef = db.collection('users').doc(delegateUid).collection('commissions').doc();
                            
                            transaction.set(commRef, {
                                amount,
                                currency: dData.currency || 'JOD',
                                referralId: travelerId,
                                bookingId: bookingDoc.id,
                                status: 'EARNED',
                                earnedAt: admin.firestore.FieldValue.serverTimestamp()
                            });

                            transaction.update(delegateProfileRef, {
                                lifetimeEarnings: admin.firestore.FieldValue.increment(amount),
                                currentBalance: admin.firestore.FieldValue.increment(amount),
                                updatedAt: admin.firestore.FieldValue.serverTimestamp()
                            });

                            const referralsSnap = await db.collection('users').doc(delegateUid).collection('referrals')
                                .where('referredUserId', '==', travelerId)
                                .where('status', '==', 'PENDING')
                                .get();
                            
                            referralsSnap.docs.forEach(refDoc => {
                                transaction.update(refDoc.ref, { status: 'CONVERTED', convertedAt: admin.firestore.FieldValue.serverTimestamp() });
                            });
                        }
                    }
                }
                
                transaction.update(bookingDoc.ref, { status: 'Completed', updatedAt: admin.firestore.FieldValue.serverTimestamp() });
            }
        });
        return { success: true };
    } catch (e: any) {
        throw new HttpsError('internal', e.message);
    }
});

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
            transaction.update(chatRef, { isClosed: true, lastMessage: 'تم إلغاء الحجز.' });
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
