import * as admin from "firebase-admin";
import { onDocumentCreated, onDocumentUpdated } from "firebase-functions/v2/firestore";
import { onCall, HttpsError } from "firebase-functions/v2/https";

/**
 * @file functions/src/index.ts
 * @description THE REINFORCED SOVEREIGN BRAIN (DIAMOND STERILIZED - SC-645-REPAIR)
 * [SC-642]: Staff Recruitment Forge & Finance Vault Access.
 * [SC-643]: HR Core Expansion (Financial & Operational Genome).
 * [SC-645-REPAIR]: Robust PIN verification with Master Owner Override to bypass token lag.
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

// --- 🔒 DOMAIN 5: VAULT SECURITY [SC-645-REPAIR] ---
/**
 * @callable verifySovereignPin
 * @description Decoupled PIN verification for administrative vaults.
 * Updated [SC-645-REPAIR]: Added absolute override for Root Owner email.
 */
export const verifySovereignPin = onCall(async (request) => {
    if (!request.auth) throw new HttpsError('unauthenticated', 'AUTH_REQUIRED');
    
    // [SC-645-REPAIR] ROOT OVERRIDE: The master email is the ultimate key.
    const isRootOwner = request.auth.token.email === 'owner@safar.com';
    const isOwnerRole = request.auth.token.role === 'owner';
    const hasVaultPermission = request.auth.token.permissions?.financeVault === true;

    if (!isRootOwner && !isOwnerRole && !hasVaultPermission) {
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
    // Only Root Owner can change the master PIN
    const isRootOwner = request.auth?.token.email === 'owner@safar.com';
    if (!request.auth || (!isRootOwner && request.auth.token.role !== 'owner')) {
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

// ... (Rest of trip/booking lifecycle functions remain unchanged) ...
