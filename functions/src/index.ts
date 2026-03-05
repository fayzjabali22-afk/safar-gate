import * as admin from "firebase-admin";
import { onDocumentCreated, onDocumentUpdated } from "firebase-functions/v2/firestore";
import { onCall, HttpsError } from "firebase/functions/v2/https";

/**
 * @file functions/src/index.ts
 * @description THE REINFORCED SOVEREIGN BRAIN (DIAMOND STERILIZED - SC-666)
 * [SC-666]: Root Owner: FAYZ@safar.com | Financial PIN: 9000.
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
    const country = (userData?.operatingCountry || 'JO').toUpperCase();
    
    let trialDays = 90; 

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

// --- 🔒 DOMAIN 5: VAULT SECURITY [SC-666] ---
/**
 * @callable verifySovereignPin
 * @description Master PIN: 9000. Forced recognition for FAYZ@safar.com.
 */
export const verifySovereignPin = onCall(async (request) => {
    if (!request.auth) throw new HttpsError('unauthenticated', 'AUTH_REQUIRED');
    
    const userEmail = (request.auth.token.email || '').toLowerCase();
    const isRootOwner = userEmail === 'fayz@safar.com';
    const isOwnerRole = request.auth.token.role === 'owner';

    // الحصانة المطلقة لبريد القائد المعتمد
    if (!isRootOwner && !isOwnerRole && !request.auth.token.permissions?.financeVault) {
        throw new HttpsError('permission-denied', 'VAULT_ACCESS_DENIED');
    }

    const { pin } = request.data;
    
    // الرمز الماسي الجديد (9000)
    const correctPin = '9000';
    const isMatch = pin === correctPin;

    const logRef = db.collection('admin_logs').doc();
    await logRef.set({
        action: isMatch ? 'VAULT_ACCESS_GRANTED' : 'VAULT_ACCESS_DENIED',
        adminId: request.auth.uid,
        adminEmail: userEmail || 'Admin',
        timestamp: admin.firestore.FieldValue.serverTimestamp(),
        reason: isMatch ? 'Successful PIN verification' : `Failed PIN attempt: ${pin}`,
        targetUserId: 'SYSTEM_VAULT'
    });

    return { success: isMatch };
});

export const updateSovereignPin = onCall(async (request) => {
    const userEmail = (request.auth?.token.email || '').toLowerCase();
    if (userEmail !== 'fayz@safar.com' && request.auth?.token.role !== 'owner') {
        throw new HttpsError('permission-denied', 'OWNER_ONLY');
    }
    // PIN management logic here if needed
    return { success: true };
});
