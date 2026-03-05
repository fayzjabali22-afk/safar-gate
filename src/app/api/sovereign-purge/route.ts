import { NextResponse } from 'next/server';
import * as admin from 'firebase-admin';

/**
 * @file src/app/api/sovereign-purge/route.ts
 * @description THE SOVEREIGN DETONATOR (TEMPORARY TOOL - SC-666)
 * [SC-666]: Mass purge of test accounts (Auth + Firestore).
 * Excludes the Master Commander (fayz@safar.com).
 */

const serviceAccountVar = process.env.FIREBASE_SERVICE_ACCOUNT;

if (!admin.apps.length) {
    try {
        if (serviceAccountVar) {
            admin.initializeApp({
                credential: admin.credential.cert(JSON.parse(serviceAccountVar))
            });
        } else {
            admin.initializeApp();
        }
    } catch (e) {
        console.error("[Sovereign Purge] Admin Initialization Failure:", e);
    }
}

const auth = admin.auth();
const db = admin.firestore();

const SOVEREIGN_COMMANDER_EMAIL = 'fayz@safar.com';

export async function GET() {
    try {
        let deletedCount = 0;
        let nextPageToken;

        console.log("[Sovereign Purge] Initiating mass sterilization...");

        do {
            const listUsersResult = await auth.listUsers(1000, nextPageToken);
            
            const targetsToPurge = listUsersResult.users.filter(
                (user) => user.email?.toLowerCase() !== SOVEREIGN_COMMANDER_EMAIL.toLowerCase()
            );

            const purgePromises = targetsToPurge.map(async (user) => {
                const uid = user.uid;
                
                // Erase digital artifacts
                await db.collection('users').doc(uid).delete().catch(() => {});
                await db.collection('staff_registry').doc(uid).delete().catch(() => {});
                
                // Final execution
                await auth.deleteUser(uid);
                deletedCount++;
            });

            await Promise.all(purgePromises);
            nextPageToken = listUsersResult.pageToken;
        } while (nextPageToken);

        return NextResponse.json({ 
            status: 'SUCCESS', 
            message: `[بروتوكول التطهير الماسي]: تم إعدام ومسح ${deletedCount} حساب تجريبي بنجاح مطلق. القلعة الآن مُعقمة بالكامل.` 
        });

    } catch (error: any) {
        console.error("[Sovereign Purge] Failure:", error);
        return NextResponse.json({ status: 'ERROR', message: error.message }, { status: 500 });
    }
}
