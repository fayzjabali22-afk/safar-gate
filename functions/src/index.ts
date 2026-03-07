import * as admin from "firebase-admin";
import { onDocumentCreated, onDocumentUpdated } from "firebase-functions/v2/firestore";
import { onCall, HttpsError } from "firebase-functions/v2/https";

/**
 * @file functions/src/index.ts
 * @description THE REINFORCED SOVEREIGN BRAIN (DIAMOND STERILIZED - SC-695)
 * [SC-695]: Injected Staff Recruitment Engine & Financial Onboarding Lock.
 * Protocol 16: Sterilized and restricted.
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

// ============================================================================
// [SC-690] SOVEREIGN LEDGER ENGINE (Zero-Waste Protocol 88)
// ============================================================================
export const addManualLedgerEntry = onCall(async (request) => {
    const auth = request.auth;
    const userEmail = (auth?.token?.email || '').toLowerCase();
    
    // Only Root Owner or authorized Owner can add manual entries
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
            // 1. Read current balance (Zero-Waste Aggregate)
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

            // 3. Document the entry in the Ledger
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

            // 4. Update the summary node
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
// [SC-695] STAFF RECRUITMENT & ONBOARDING LOCK (Protocol 30)
// ============================================================================

/**
 * @callable recruitSovereignStaff
 * @description Creates Auth user and Registry profile in one pulse.
 */
export const recruitSovereignStaff = onCall(async (request) => {
    if (!request.auth || request.auth.token.role !== 'owner') {
        throw new HttpsError('permission-denied', 'Sovereign Command required.');
    }

    const { email, tempPassword, fullName, role, nationalId, phoneNumber, permissions, workType, paymentSystem, baseSalary, hourlyRate } = request.data;

    if (!email || !tempPassword || !fullName || !nationalId) {
        throw new HttpsError('invalid-argument', 'Missing core identity details.');
    }

    try {
        // 1. Create Auth User
        const userRecord = await admin.auth().createUser({
            email,
            password: tempPassword,
            displayName: fullName,
        });

        // 2. Set Custom Claims
        await admin.auth().setCustomUserClaims(userRecord.uid, {
            role: role || 'support',
            isAdmin: true,
            permissions: permissions || {}
        });

        // 3. Create Staff Registry Entry
        const staffRef = db.collection('staff_registry').doc();
        await staffRef.set({
            fullName,
            email,
            nationalId,
            phoneNumber: phoneNumber || '',
            role: role || 'support',
            workType: workType || 'office',
            paymentSystem: paymentSystem || 'monthly',
            baseSalary: Number(baseSalary) || 0,
            hourlyRate: Number(hourlyRate) || 0,
            currency: 'JOD',
            permissions: permissions || {},
            authUid: userRecord.uid,
            isActive: true,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        // 4. Link back to Users collection for global identity
        await db.collection('users').doc(userRecord.uid).set({
            uid: userRecord.uid,
            firstName: fullName.split(' ')[0],
            lastName: fullName.split(' ').slice(1).join(' ') || '',
            email,
            role: role || 'support',
            isAdmin: true,
            staffRegistryId: staffRef.id,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        return { success: true, staffId: staffRef.id };
    } catch (error: any) {
        console.error("[Sovereign Recruit] Failure:", error);
        throw new HttpsError('internal', error.message || 'Recruitment failed.');
    }
});

/**
 * @trigger onStaffRegistryCreated
 * @description Automatically initializes financial counters for new staff.
 */
export const onStaffRegistryCreated = onDocumentCreated('staff_registry/{staffId}', async (event) => {
    const snap = event.data;
    if (!snap) return;

    const data = snap.data();
    const baseSalary = data.baseSalary || 0;

    // Force Financial Zeroes & Starting Balance via Backend Authority
    return snap.ref.update({
        advancesBalance: 0,
        pendingHours: 0,
        currentBalance: baseSalary, // Accrual starts with base monthly salary if applicable
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
});
