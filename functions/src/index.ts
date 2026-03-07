import * as admin from "firebase-admin";
import { onDocumentCreated, onDocumentUpdated } from "firebase-functions/v2/firestore";
import { onCall, HttpsError } from "firebase-functions/v2/https";

/**
 * @file functions/src/index.ts
 * @description THE REINFORCED SOVEREIGN BRAIN (DIAMOND STERILIZED - SC-690)
 * [SC-690]: Injected General Ledger Engine. Atomic balancing via Transactions.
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

// ============================================================================
// [SC-690] SOVEREIGN LEDGER ENGINE (Zero-Waste Protocol 88)
// ============================================================================
export const addManualLedgerEntry = onCall(async (request) => {
    const auth = request.auth;
    const userEmail = (auth?.token?.email || '').toLowerCase();
    
    // Only Root Owner or properly authorized Owner can add manual entries
    if (!auth || (userEmail !== 'fayz@safar.com' && auth.token.role !== 'owner')) {
        throw new HttpsError('permission-denied', 'Sovereign Command required. Access denied.');
    }

    const { type, category, amount, currency, sourceDetails, constitutionalReason } = request.data;

    if (!type || !category || !amount || !currency || !constitutionalReason) {
        throw new HttpsError('invalid-argument', 'Ledger requires complete forensic details.');
    }

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
        throw new HttpsError('invalid-argument', 'Amount must be a positive number.');
    }

    const ledgerRef = db.collection('central_ledger').doc();
    const summaryRef = db.collection('finance_summary').doc(currency.toUpperCase());

    try {
        await db.runTransaction(async (transaction) => {
            // 1. Read current balance for the target currency (Zero-Waste Aggregate)
            const summaryDoc = await transaction.get(summaryRef);
            
            let totalIncome = 0;
            let totalExpense = 0;

            if (summaryDoc.exists()) {
                const data = summaryDoc.data()!;
                totalIncome = data.totalIncome || 0;
                totalExpense = data.totalExpense || 0;
            }

            // 2. Atomic calculation
            if (category === 'INCOME') {
                totalIncome += parsedAmount;
            } else if (category === 'EXPENSE') {
                totalExpense += parsedAmount;
            }
            const sovereignBalance = totalIncome - totalExpense;

            // 3. Document the entry in the General Ledger
            transaction.set(ledgerRef, {
                type,
                category,
                amount: parsedAmount,
                currency: currency.toUpperCase(),
                sourceDetails,
                adminId: auth.uid,
                adminEmail: userEmail,
                constitutionalReason,
                createdAt: admin.firestore.FieldValue.serverTimestamp()
            });

            // 4. Update the aggregate summary node
            transaction.set(summaryRef, {
                currency: currency.toUpperCase(),
                totalIncome,
                totalExpense,
                sovereignBalance,
                lastUpdatedAt: admin.firestore.FieldValue.serverTimestamp()
            }, { merge: true });
        });

        return { success: true, entryId: ledgerRef.id };
    } catch (error) {
        console.error("[Sovereign Ledger] Transaction Rupture:", error);
        throw new HttpsError('internal', 'Ledger enforcement failed.');
    }
});
// ============================================================================
