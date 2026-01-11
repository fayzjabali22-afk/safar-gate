const admin = require('firebase-admin');
const serviceAccount = require('../serviceAccountKey.json');

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

const targetEmail = process.argv[2];

async function setAdminClaims() {
  try {
    const user = await admin.auth().getUserByEmail(targetEmail);
    
    // هذا هو الأمر الذي يضع الختم على الهوية
    await admin.auth().setCustomUserClaims(user.uid, { 
      role: 'owner', 
      isAdmin: true 
    });

    console.log(`✅ تم تثبيت "الختم الملكي" (Custom Claims) بنجاح!`);
    console.log(`🆔 الحساب: ${targetEmail}`);
    console.log(`⚠️  هام جداً: يجب عليك تسجيل الخروج والدخول مرة أخرى لتفعيل الختم.`);

  } catch (error) {
    console.error('❌ حدث خطأ:', error.message);
  }
}

setAdminClaims();
