/**
 * @file scripts/promote-user.js
 * @description THE SOVEREIGN PROMOTION TOOL (SC-556)
 * Executes a "Hard Weld" of user roles:
 * 1. Sets Custom Claims (Auth Token) for Middleware access.
 * 2. Updates Firestore Profile for UI visibility.
 * Usage: node scripts/promote-user.js user@example.com owner
 */

require('dotenv').config({ path: '.env.local' });
const admin = require('firebase-admin');

if (!process.env.FIREBASE_SERVICE_ACCOUNT) {
  console.error('❌ FATAL ERROR: FIREBASE_SERVICE_ACCOUNT is missing from .env.local');
  process.exit(1);
}

const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

const db = admin.firestore();
const auth = admin.auth();

const targetEmail = process.argv[2];
const targetRole = process.argv[3] || 'admin'; // Default to admin if role not specified

if (!targetEmail) {
    console.error("❌ Usage: node scripts/promote-user.js <email> [role]");
    process.exit(1);
}

async function promote() {
  try {
    console.log(`🔍 Locating user: ${targetEmail}...`);
    const user = await auth.getUserByEmail(targetEmail);
    
    console.log(`🛡️ Injecting Custom Claims (role: ${targetRole})...`);
    await auth.setCustomUserClaims(user.uid, { 
      role: targetRole, 
      isAdmin: targetRole === 'admin' || targetRole === 'owner' 
    });

    console.log(`🗄️ Updating Firestore Profile...`);
    await db.collection('users').doc(user.uid).set({
      role: targetRole,
      isAdmin: targetRole === 'admin' || targetRole === 'owner',
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: true });

    console.log(`\n🎉 PROMOTION SUCCESSFUL!`);
    console.log(`🆔 User: ${targetEmail}`);
    console.log(`👑 New Rank: ${targetRole.toUpperCase()}`);
    console.log(`⚠️  NOTICE: User must re-login to refresh their token and cookies.`);

  } catch (error) {
    console.error('❌ PROMOTION FAILED:', error.message);
  }
}

promote();
