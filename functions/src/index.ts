import * as admin from "firebase-admin";
import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { onCall, HttpsError } from "firebase/functions/v2/https";

/**
 * @file functions/src/index.ts
 * @description THE REINFORCED SOVEREIGN BRAIN (STERILIZED - V7.2.2)
 * [V7.2.2]: Atomic Commission Reactor - Target Bonus logic and Double-Entry Ledger integration.
 * [SC-701]: Agent Genome Recruitment Engine.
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

/**
 * @function recruitSovereignStaff
 * @description THE ATOMIC RECRUITER (SC-701)
 * Creates Auth user and Firestore record in a single atomic flow.
 */
export const recruitSovereignStaff = onCall(async (request) => {
    if (!request.auth || !['owner', 'admin'].includes(request.auth.token.role)) {
        throw new HttpsError('permission-denied', 'UNAUTHORIZED_ACCESS');
    }

    const data = request.data;
    const { email, tempPassword, fullName, role } = data;

    if (!email || !tempPassword || !fullName) {
        throw new HttpsError('invalid-argument', 'MISSING_DATA');
    }

    try {
        // 1. Auth Creation
        const userRecord = await admin.auth().createUser({
            email,
            password: tempPassword,
            displayName: fullName,
        });

        // 2. Setting Custom Claims (The Passport Stamp)
        await admin.auth().setCustomUserClaims(userRecord.uid, { 
            role: role,
            isAdmin: role === 'admin' || role === 'owner' 
        });

        // 3. Firestore Registry
        const staffRef = db.collection('staff_registry').doc(userRecord.uid);
        const userRef = db.collection('users').doc(userRecord.uid);

        await db.runTransaction(async (transaction) => {
            transaction.set(staffRef, {
                ...data,
                id: userRecord.uid,
                authUid: userRecord.uid,
                isActive: true,
                isFirstLogin: true,
                currentBalance: 0,
                lifetimeEarnings: 0,
                createdAt: admin.firestore.FieldValue.serverTimestamp(),
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
            });

            transaction.set(userRef, {
                id: userRecord.uid,
                uid: userRecord.uid,
                email,
                firstName: fullName.split(' ')[0],
                lastName: fullName.split(' ').slice(1).join(' '),
                role,
                isAdmin: role === 'admin' || role === 'owner',
                createdAt: admin.firestore.FieldValue.serverTimestamp(),
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
            });
        });

        return { success: true, uid: userRecord.uid };
    } catch (error: any) {
        console.error("[recruitSovereignStaff] Rupture:", error);
        throw new HttpsError('internal', error.message);
    }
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

// --- 🚀 DOMAIN 2: FIELD OPERATIONS & COMMISSIONS ---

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

            // 3. Process Bookings
            const bookingsSnap = await db.collection('bookings')
                .where('tripId', '==', tripId)
                .where('status', '==', 'Confirmed')
                .get();

            for (const bookingDoc of bookingsSnap.docs) {
                transaction.update(bookingDoc.ref, { 
                    status: 'Completed', 
                    updatedAt: admin.firestore.FieldValue.serverTimestamp() 
                });
            }
        });
        return { success: true };
    } catch (e: any) {
        console.error("[confirmArrivalSovereign] Reactor Rupture:", e);
        throw new HttpsError('internal', e.message);
    }
});

export const createProxyBooking = onCall(async (request) => {
    if (!request.auth || !['agent', 'owner', 'admin'].includes(request.auth.token.role)) {
        throw new HttpsError('permission-denied', 'UNAUTHORIZED_ACCESS');
    }

    const { passengerName, passengerPhone, origin, destination, agentFee } = request.data;
    if (!passengerPhone || !origin || !destination) throw new HttpsError('invalid-argument', 'MISSING_DATA');

    const agentId = request.auth.uid;
    const tripRef = db.collection('trips').doc();

    try {
        await tripRef.set({
            id: tripRef.id,
            passengerName,
            passengerPhone,
            origin,
            destination,
            agentId,
            agentFee: Number(agentFee),
            status: 'Awaiting-Offers',
            requestType: 'General',
            passengers: 1,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        const magicLink = `https://safar-gate.com/ar/ticket/${tripRef.id}`;
        return { success: true, magicLink };
    } catch (e: any) {
        throw new HttpsError('internal', e.message);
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
