import * as admin from "firebase-admin";
import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { onCall, HttpsError } from "firebase-functions/v2/https";

/**
 * @file functions/src/index.ts
 * @description THE REINFORCED SOVEREIGN BRAIN (DIAMOND STERILIZED - SC-695 Phase 2)
 * [SC-695]: Injected Staff Accrual Artery (Timesheets, Advances & Atomic Balancing).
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
export const verifySovereignPin = onCall(async (request) => {
    if (!request.auth) throw new HttpsError('unauthenticated', 'AUTH_REQUIRED');
    
    const userEmail = (request.auth.token.email || '').toLowerCase();
    const isRootOwner = userEmail === 'fayz@safar.com';
    const isOwnerRole = request.auth.token.role === 'owner';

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

// --- 🏦 DOMAIN 6: SOVEREIGN LEDGER [SC-690] ---
export const addManualLedgerEntry = onCall(async (request) => {
    const auth = request.auth;
    const userEmail = (auth?.token?.email || '').toLowerCase();
    
    if (!auth || (userEmail !== 'fayz@safar.com' && auth.token.role !== 'owner')) {
        throw new HttpsError('permission-denied', 'Sovereign Command required.');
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
            const summaryDoc = await transaction.get(summaryRef);
            
            let totalIncome = 0;
            let totalExpense = 0;

            if (summaryDoc.exists()) {
                const data = summaryDoc.data()!;
                totalIncome = data.totalIncome || 0;
                totalExpense = data.totalExpense || 0;
            }

            if (category === 'INCOME') {
                totalIncome += parsedAmount;
            } else if (category === 'EXPENSE') {
                totalExpense += parsedAmount;
            }
            const sovereignBalance = totalIncome - totalExpense;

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

// --- 🧬 DOMAIN 7: STAFF ERP & PAYROLL [SC-695] ---

export const recruitSovereignStaff = onCall(async (request) => {
    if (!request.auth || request.auth.token.role !== 'owner') {
        throw new HttpsError('permission-denied', 'Sovereign Command required.');
    }

    const { email, tempPassword, fullName, role, nationalId, phoneNumber, permissions, workType, paymentSystem, baseSalary, hourlyRate } = request.data;

    if (!email || !tempPassword || !fullName || !nationalId) {
        throw new HttpsError('invalid-argument', 'Missing core identity details.');
    }

    try {
        const userRecord = await admin.auth().createUser({
            email,
            password: tempPassword,
            displayName: fullName,
        });

        await admin.auth().setCustomUserClaims(userRecord.uid, {
            role: role || 'support',
            isAdmin: true,
            permissions: permissions || {}
        });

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

export const onStaffRegistryCreated = onDocumentCreated('staff_registry/{staffId}', async (event) => {
    const snap = event.data;
    if (!snap) return;

    const data = snap.data();
    const baseSalary = data.baseSalary || 0;

    return snap.ref.update({
        advancesBalance: 0,
        pendingHours: 0,
        currentBalance: baseSalary,
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
});

/**
 * @callable logStaffTimesheet
 * @description Admin logs hours for a staff member.
 */
export const logStaffTimesheet = onCall(async (request) => {
    if (!request.auth || !['owner', 'admin', 'operations_manager'].includes(request.auth.token.role)) {
        throw new HttpsError('permission-denied', 'Unauthorized personnel.');
    }

    const { staffId, date, hours, task } = request.data;
    if (!staffId || !hours || !date) throw new HttpsError('invalid-argument', 'Incomplete data.');

    const tsRef = db.collection('staff_timesheets').doc();
    await tsRef.set({
        staffId,
        date,
        hours: Number(hours),
        task: task || '',
        status: 'pending',
        createdAt: admin.firestore.FieldValue.serverTimestamp()
    });

    return { success: true, id: tsRef.id };
});

/**
 * @callable requestStaffAdvance
 * @description Admin logs a financial advance for a staff member.
 */
export const requestStaffAdvance = onCall(async (request) => {
    if (!request.auth || request.auth.token.role !== 'owner') {
        throw new HttpsError('permission-denied', 'Only the Owner can authorize advances.');
    }

    const { staffId, staffName, amount, description } = request.data;
    if (!staffId || !amount) throw new HttpsError('invalid-argument', 'Incomplete data.');

    const ledgerRef = db.collection('staff_ledger').doc();
    await ledgerRef.set({
        staffId,
        staffName,
        amount: Number(amount),
        currency: 'JOD',
        type: 'advance',
        status: 'pending',
        description: description || 'طلب سلفة مالية',
        createdAt: admin.firestore.FieldValue.serverTimestamp()
    });

    return { success: true, id: ledgerRef.id };
});

/**
 * @callable approveStaffAccrual
 * @description ATOMIC ARTERY: Approves a timesheet or advance and updates the registry balance.
 */
export const approveStaffAccrual = onCall(async (request) => {
    if (!request.auth || request.auth.token.role !== 'owner') {
        throw new HttpsError('permission-denied', 'Sovereign Command required.');
    }

    const { actionId, type } = request.data; // type: 'timesheet' | 'advance'
    if (!actionId || !type) throw new HttpsError('invalid-argument', 'Missing action context.');

    const actionRef = db.collection(type === 'timesheet' ? 'staff_timesheets' : 'staff_ledger').doc(actionId);

    try {
        await db.runTransaction(async (transaction) => {
            const actionSnap = await transaction.get(actionRef);
            if (!actionSnap.exists()) throw new Error("Action record not found.");
            
            const actionData = actionSnap.data()!;
            if (actionData.status !== 'pending') throw new Error("Action already processed.");

            const staffRef = db.collection('staff_registry').doc(actionData.staffId);
            const staffSnap = await transaction.get(staffRef);
            if (!staffSnap.exists()) throw new Error("Staff registry not found.");

            const staffData = staffSnap.data()!;
            let { currentBalance, pendingHours, advancesBalance } = staffData;
            const hourlyRate = staffData.hourlyRate || 0;

            if (type === 'timesheet') {
                const hours = actionData.hours || 0;
                pendingHours += hours;
                currentBalance += (hours * hourlyRate);
                transaction.update(actionRef, { status: 'approved', approvedBy: request.auth.uid });
            } else if (type === 'advance') {
                const amount = actionData.amount || 0;
                advancesBalance += amount;
                currentBalance -= amount;
                transaction.update(actionRef, { status: 'paid', approvedBy: request.auth.uid, paidAt: admin.firestore.FieldValue.serverTimestamp() });
            }

            transaction.update(staffRef, {
                currentBalance,
                pendingHours,
                advancesBalance,
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
            });
        });

        return { success: true };
    } catch (error: any) {
        console.error("[Staff Accrual] Transaction Rupture:", error);
        throw new HttpsError('internal', error.message || 'Accrual enforcement failed.');
    }
});