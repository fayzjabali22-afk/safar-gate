
import * as admin from "firebase-admin";
import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { onCall, HttpsError, onRequest } from "firebase/functions/v2/https";

/**
 * @file functions/src/index.ts
 * @description THE REINFORCED SOVEREIGN BRAIN (STERILIZED - V7.5.0)
 * [V7.5.0]: Sovereign Seal Injection (SCR-822). Master Key Activated.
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
        const userRecord = await admin.auth().createUser({
            email,
            password: tempPassword,
            displayName: fullName,
        });

        await admin.auth().setCustomUserClaims(userRecord.uid, { 
            role: role,
            isAdmin: role === 'admin' || role === 'owner' 
        });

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

// --- 🚀 DOMAIN 2: FIELD OPERATIONS & NOTIFICATIONS ---

export const onBookingCreatedNotifyAgent = onDocumentCreated('bookings/{bookingId}', async (event) => {
    const snap = event.data;
    if (!snap) return;
    const booking = snap.data();
    
    const tripId = booking.tripId;
    if (!tripId) return;
    
    const tripSnap = await db.collection('trips').doc(tripId).get();
    if (!tripSnap.exists) return;
    
    const tripData = tripSnap.data();
    const agentId = tripData?.agentId;

    if (!agentId) return;

    const agentUserSnap = await db.collection('users').doc(agentId).get();
    if (!agentUserSnap.exists) return;
    
    const tokens: string[] = agentUserSnap.data()?.fcmTokens || [];
    if (tokens.length === 0) return;

    const payload = {
        notification: {
            title: 'حجز سيادي جديد مكتمل! 💎',
            body: `تم تأكيد حجز المسافر (${booking.passengersDetails?.[0]?.name || 'عميلك'}). تم تحديث رادار أهدافك.`,
        },
        data: {
            isSovereign: 'true',
            type: 'SOVEREIGN',
            link: '/agent'
        }
    };

    try {
        const messaging = admin.messaging();
        const response = await messaging.sendEachForMulticast({
            tokens: tokens,
            notification: payload.notification,
            data: payload.data,
        });

        if (response.failureCount > 0) {
            const failedTokens: string[] = [];
            response.responses.forEach((resp, idx) => {
                if (!resp.success && resp.error) {
                    const code = resp.error.code;
                    if (code === 'messaging/invalid-registration-token' || code === 'messaging/registration-token-not-registered') {
                        failedTokens.push(tokens[idx]);
                    }
                }
            });

            if (failedTokens.length > 0) {
                await agentUserSnap.ref.update({
                    fcmTokens: admin.firestore.FieldValue.arrayRemove(...failedTokens)
                });
            }
        }
    } catch (error) {
        console.error('[SCR-817] Apple Bridge Rupture:', error);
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

            transaction.update(tripRef, {
                status: 'Completed',
                actualArrivalTime: admin.firestore.FieldValue.serverTimestamp(),
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
            });

            transaction.update(carrierRef, {
                currentActiveTripId: null,
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
            });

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
                        agentUpdate.lifetimeEarnings = admin.firestore.FieldValue.increment(agentFee + bonusAmount);
                    }

                    transaction.update(agentRef, agentUpdate);
                }
            }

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

/**
 * @function enforceSovereignSeal
 * @description [SCR-822 V1.0] THE MASTER OVERRIDE ENGINE
 * Injects Custom Claims (MASTER) into the Supreme Commander's account.
 * To activate: deploy and hit the URL once, then re-login.
 */
export const enforceSovereignSeal = onRequest(async (req, res) => {
    const MASTER_EMAIL = 'fayz@safar.com';
    try {
        const userRecord = await admin.auth().getUserByEmail(MASTER_EMAIL);
        
        // Protocol 30: Direct Injection of Administrative Sovereignty
        await admin.auth().setCustomUserClaims(userRecord.uid, {
            role: 'owner',
            isAdmin: true,
            isSovereign: true,
            securityLevel: 'MASTER'
        });

        // Sync Firestore Record for UI consistency
        await db.collection('users').doc(userRecord.uid).set({
            role: 'owner',
            isAdmin: true,
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        }, { merge: true });

        console.log(`[SCR-822] Sovereign Seal perfectly injected into ${MASTER_EMAIL}`);
        res.status(200).send("SUCCESS: الختم السيادي تم حقنه بنجاح. القائد فايز جاهز للعبور. يرجى تسجيل الخروج والدخول مجدداً.");
    } catch (error: any) {
        console.error("[SCR-822] Seal Failure:", error);
        res.status(500).send(`FAILURE: ${error.message}`);
    }
});
