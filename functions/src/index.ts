
import * as admin from "firebase-admin";
import { onDocumentCreated, onDocumentUpdated } from "firebase-functions/v2/firestore";
import { onCall, HttpsError } from "firebase-functions/v2/https";

/**
 * @file functions/src/index.ts
 * @description THE REINFORCED SOVEREIGN BRAIN (DIAMOND STERILIZED - SC-643)
 * [SC-642]: Staff Recruitment Forge & Finance Vault Access.
 * [SC-643]: HR Core Expansion (Financial & Operational Genome).
 * [SC-645-FIX]: Robust PIN verification with Root Owner Fallback.
 */

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();

// --- 🛑 PRIVATE SENSORS (Internal Helpers) ---
async function sendSovereignNotification(userId: string, title: string, message: string, type: string, relatedId?: string) {
    try {
        const notifRef = db.collection('users').doc(userId).collection('notifications').doc();
        await notifRef.set({
            id: notifRef.id,
            type,
            title,
            message,
            isRead: false,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            link: type === 'group_chat_message' ? '/chats' : '/history',
            userId,
            relatedId: relatedId || null
        });
    } catch (e) {
        console.warn(`[Notif Bypass] Delivery failed for user ${userId}`);
    }
}

// --- 🛡️ DOMAIN 0: IDENTITY & LIFECYCLE ---
export const onUserCreated = onDocumentCreated('users/{userId}', async (event) => {
    const snap = event.data;
    if (!snap) return;

    const userData = snap.data();
    const country = (userData?.operatingCountry || 'JO').toUpperCase();
    
    let trialDays = 90; // Global Default

    try {
        const ruleSnap = await db.collection('pricing_rules').doc(country).get();
        if (ruleSnap.exists) {
            trialDays = ruleSnap.data()?.trialOverrideDays || 90;
        }
    } catch (e) {
        console.warn(`[Trial Sensor] Rule lookup failed for ${country}, using fallback.`);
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
 * @callable recruitSovereignStaff
 * @description THE C2 FORGE [SC-643]: Atomic staff recruitment with Financial Genome.
 */
export const recruitSovereignStaff = onCall(async (request) => {
    if (!request.auth || request.auth.token.role !== 'owner') {
        throw new HttpsError('permission-denied', 'OWNER_ONLY');
    }

    const { 
        fullName, nationalId, email, permissions, role, tempPassword, phoneNumber,
        workType, paymentSystem, baseSalary, hourlyRate, currency 
    } = request.data;

    try {
        // 1. Create Auth Identity
        const userRecord = await admin.auth().createUser({
            email,
            password: tempPassword,
            displayName: fullName,
            phoneNumber: phoneNumber || undefined
        });

        // 2. Inject Custom Claims (Custom Passport)
        await admin.auth().setCustomUserClaims(userRecord.uid, {
            role: role,
            isAdmin: true,
            permissions: permissions
        });

        // 3. Dual Registry Atomic Pulse
        const batch = db.batch();
        const registryRef = db.collection('staff_registry').doc();
        const userRef = db.collection('users').doc(userRecord.uid);

        batch.set(registryRef, {
            fullName,
            nationalId,
            email,
            phoneNumber: phoneNumber || '',
            permissions,
            role,
            // [SC-643]: Operational & Financial Injection
            workType: workType || 'office',
            paymentSystem: paymentSystem || 'monthly',
            baseSalary: baseSalary || 0,
            hourlyRate: hourlyRate || 0,
            currency: currency || 'JOD',
            startDate: admin.firestore.FieldValue.serverTimestamp(),
            
            authUid: userRecord.uid,
            isActive: true,
            createdBy: request.auth.token.email || 'Owner',
            createdAt: admin.firestore.FieldValue.serverTimestamp()
        });

        batch.set(userRef, {
            uid: userRecord.uid,
            firstName: fullName.split(' ')[0],
            lastName: fullName.split(' ').slice(1).join(' ') || '',
            email,
            phoneNumber: phoneNumber || '',
            role,
            isAdmin: true,
            isActive: true,
            permissions,
            staffRegistryId: registryRef.id,
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        }, { merge: true });

        await batch.commit();

        return { success: true, uid: userRecord.uid };
    } catch (error: any) {
        console.error("[C2 Forge] Recruitment Rupture:", error);
        throw new HttpsError('internal', error.message || 'RECRUITMENT_FAILED');
    }
});

// --- 🛣️ DOMAIN 1: LOGISTICS & TRIP LIFECYCLE ---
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
});

// --- 🎟️ DOMAIN 2: BOOKING & COMMUNICATIONS ---
export const onBookingUpdated = onDocumentUpdated('bookings/{bookingId}', async (event) => {
    const before = event.data?.before.data();
    const after = event.data?.after.data();
    if (!before || !after || before.status === after.status) return;

    const { userId, carrierId, tripId, status } = after;

    if (status === 'Pending-Payment') {
        await sendSovereignNotification(userId, '✅ تمت الموافقة!', 'وافق الناقل على حجزك. يرجى دفع العربون.', 'booking_confirmed', tripId);
    } else if (status === 'Confirmed') {
        await sendSovereignNotification(carrierId, '💰 تم التأكيد!', 'قام المسافر بدفع العربون وتأكيد المقعد.', 'booking_confirmed', tripId);
    } else if (status === 'Cancelled') {
        const title = '⚠️ حجز ملغى';
        const msg = after.cancelledBy === 'carrier' ? 'نعتذر، قام الناقل بإلغاء الحجز.' : 'قام المسافر بإلغاء حجز مقعده.';
        const recipient = after.cancelledBy === 'carrier' ? userId : carrierId;
        await sendSovereignNotification(recipient, title, msg, 'trip_update', tripId);
    }
});

export const onChatMessageCreated = onDocumentCreated('chats/{chatId}/messages/{messageId}', async (event) => {
    const msgData = event.data?.data();
    if (!msgData || msgData.senderId === 'SYSTEM') return;

    const chatSnap = await db.collection('chats').doc(event.params.chatId).get();
    if (!chatSnap.exists) return;

    const recipients = (chatSnap.data()!.participants as string[]).filter(p => p !== msgData.senderId);
    for (const recipientId of recipients) {
        await sendSovereignNotification(recipientId, '💬 رسالة جديدة', `${msgData.senderName}: ${msgData.content}`, 'group_chat_message', event.params.chatId);
    }
});

// --- ⚖️ DOMAIN 3: SOVEREIGN ENFORCEMENT (CALLABLES) ---
export const cancelBookingSovereign = onCall(async (request) => {
    const { bookingId, reason, cancelledBy } = request.data;
    if (!bookingId || !request.auth) throw new HttpsError('invalid-argument', 'AUTH_REQUIRED');

    return db.runTransaction(async (t) => {
        const bookingRef = db.collection('bookings').doc(bookingId);
        const bookingSnap = await t.get(bookingRef);
        if (!bookingSnap.exists) throw new HttpsError('not-found', 'BOOKING_NOT_FOUND');
        
        const bookingData = bookingSnap.data()!;
        if (bookingData.status === 'Cancelled') return { success: true };

        t.update(bookingRef, {
            status: 'Cancelled',
            cancelledAt: admin.firestore.FieldValue.serverTimestamp(),
            cancelledBy,
            cancellationReason: reason || 'Sovereign Directive'
        });

        t.update(db.collection('trips').doc(bookingData.tripId), {
            availableSeats: admin.firestore.FieldValue.increment(bookingData.seats),
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });

        return { success: true };
    });
});

export const toggleUserFreezeStatus = onCall(async (request) => {
    if (!request.auth || (request.auth.token.role !== 'owner' && request.auth.token.role !== 'admin')) {
        throw new HttpsError('permission-denied', 'ADMIN_ONLY');
    }
    const { targetUserId, freezeType, reason } = request.data;
    const userRef = db.collection('users').doc(targetUserId);
    const userSnap = await userRef.get();
    if (!userSnap.exists) throw new HttpsError('not-found', 'USER_NOT_FOUND');

    const userData = userSnap.data()!;
    const isBehavioral = freezeType === 'behavioral';
    const shouldFreeze = isBehavioral ? !userData.isDeactivated : !userData.isFinancialFrozen;

    const updatePayload: any = { updatedAt: admin.firestore.FieldValue.serverTimestamp() };
    if (isBehavioral) updatePayload.isDeactivated = shouldFreeze;
    else updatePayload.isFinancialFrozen = shouldFreeze;

    await db.runTransaction(async (t) => {
        t.update(userRef, updatePayload);
        
        const logRef = db.collection('admin_logs').doc();
        t.set(logRef, {
            action: shouldFreeze ? 'FREEZE' : 'UNFREEZE',
            freezeType,
            targetUserId,
            adminId: request.auth!.uid,
            adminEmail: request.auth!.token.email || 'Admin',
            timestamp: admin.firestore.FieldValue.serverTimestamp(),
            reason: reason || 'Sovereign Directive',
            snapshot: {
                userEmail: userData.email || 'N/A',
                oldState: { isDeactivated: !!userData.isDeactivated, isFinancialFrozen: !!userData.isFinancialFrozen },
                newState: updatePayload
            }
        });
    });

    await admin.auth().setCustomUserClaims(targetUserId, {
        ...(isBehavioral && { isDeactivated: shouldFreeze }),
        ...(!isBehavioral && { isFinancialFrozen: shouldFreeze })
    });

    return { success: true, newState: shouldFreeze };
});

// --- 🏦 DOMAIN 4: TREASURY & MANIFEST ---
export const approveTopup = onCall(async (request) => {
    if (!request.auth || (request.auth.token.role !== 'owner' && !request.auth.token.permissions?.financeVault)) {
        throw new HttpsError('permission-denied', 'VAULT_ACCESS_DENIED');
    }
    const { requestId } = request.data;
    
    return db.runTransaction(async (t) => {
        const reqRef = db.collection('topup_requests').doc(requestId);
        const reqSnap = await t.get(reqRef);
        if (!reqSnap.exists) throw new HttpsError('not-found', 'REQUEST_NOT_FOUND');
        
        const reqData = reqSnap.data()!;
        const userRef = db.collection('users').doc(reqData.carrierId);
        const userSnap = await t.get(userRef);
        if (!userSnap.exists) throw new HttpsError('not-found', 'CARRIER_NOT_FOUND');

        const userData = userSnap.data()!;
        const oldBalance = userData.walletBalance || 0;
        const newBalance = oldBalance + reqData.amount;

        t.update(reqRef, { 
            status: 'APPROVED', 
            processedAt: admin.firestore.FieldValue.serverTimestamp(),
            processedBy: request.auth!.uid 
        });

        t.update(userRef, {
            walletBalance: newBalance,
            isFinancialFrozen: false,
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });

        const transRef = userRef.collection('wallet_transactions').doc();
        t.set(transRef, {
            id: transRef.id,
            userId: reqData.carrierId,
            amount: reqData.amount,
            currency: reqData.currency || 'JOD',
            type: 'TOPUP',
            status: 'COMPLETED',
            description: `شحن رصيد معتمد - طلب رقم: ${requestId}`,
            relatedId: requestId,
            balanceBefore: oldBalance,
            balanceAfter: newBalance,
            createdAt: admin.firestore.FieldValue.serverTimestamp()
        });
        
        return { success: true };
    });
});

export const generateOfficialManifestSovereign = onCall(async (request) => {
    const { tripId } = request.data;
    if (!tripId || !request.auth) throw new HttpsError('invalid-argument', 'TRIP_ID_REQUIRED');

    const tripSnap = await db.collection('trips').doc(tripId).get();
    if (!tripSnap.exists) throw new HttpsError('not-found', 'TRIP_NOT_FOUND');
    
    const bookingsSnap = await db.collection('bookings').where('tripId', '==', tripId).where('status', '==', 'Confirmed').get();
    const carrierSnap = await db.collection('users').doc(tripSnap.data()!.carrierId).get();

    return {
        manifestData: {
            officialHeader: {
                officeName: carrierSnap.data()?.officeName || 'Independent',
                carrierName: `${carrierSnap.data()?.firstName} ${carrierSnap.data()?.lastName}`,
                plateNumber: carrierSnap.data()?.plateNumber || 'N/A'
            },
            tripDetails: { id: tripId, ...tripSnap.data() },
            passengersList: bookingsSnap.docs.flatMap(doc => doc.data().passengersDetails || []),
            generatedAt: new Date().toISOString()
        }
    };
});

// --- 🔒 DOMAIN 5: VAULT SECURITY [SC-641] ---
/**
 * @callable verifySovereignPin
 * @description Decoupled PIN verification for administrative vaults.
 * Updated [SC-645-FIX]: Added safety fallback for Root Owner email to bypass token lag.
 */
export const verifySovereignPin = onCall(async (request) => {
    if (!request.auth) throw new HttpsError('unauthenticated', 'AUTH_REQUIRED');
    
    // [SC-645-FIX] ROOT OVERRIDE: Allow the master email to always verify, 
    // even if Custom Claims haven't synced to the local token yet.
    const isRootEmail = request.auth.token.email === 'owner@safar.com';
    const isOwnerRole = request.auth.token.role === 'owner';
    const hasVaultPermission = request.auth.token.permissions?.financeVault === true;

    if (!isRootEmail && !isOwnerRole && !hasVaultPermission) {
        throw new HttpsError('permission-denied', 'VAULT_ACCESS_DENIED');
    }

    const { pin } = request.data;
    const vaultSnap = await db.collection('system_config').doc('sovereign_vault').get();
    const correctPin = vaultSnap.exists ? vaultSnap.data()?.pin : '2026';

    const isMatch = pin === correctPin;

    // Log the audit trial
    const logRef = db.collection('admin_logs').doc();
    await logRef.set({
        action: isMatch ? 'VAULT_ACCESS_GRANTED' : 'VAULT_ACCESS_DENIED',
        adminId: request.auth.uid,
        adminEmail: request.auth.token.email || 'Admin',
        timestamp: admin.firestore.FieldValue.serverTimestamp(),
        reason: isMatch ? 'Successful PIN verification' : `Failed PIN attempt: ${pin}`,
        targetUserId: 'SYSTEM_VAULT'
    });

    return { success: isMatch };
});

export const updateSovereignPin = onCall(async (request) => {
    if (!request.auth || (request.auth.token.role !== 'owner' && request.auth.token.email !== 'owner@safar.com')) {
        throw new HttpsError('permission-denied', 'OWNER_ONLY');
    }
    const { newPin } = request.data;
    if (!newPin || newPin.length < 4) throw new HttpsError('invalid-argument', 'INVALID_PIN_LENGTH');

    await db.collection('system_config').doc('sovereign_vault').set({
        pin: newPin,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedBy: request.auth.uid
    }, { merge: true });

    return { success: true };
});
