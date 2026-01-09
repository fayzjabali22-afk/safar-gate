
// هذا الملف للاستخدام المحلي من قبل مالك النظام فقط
// لتشغيله: node scripts/promote-user.js

const admin = require('firebase-admin');

// ▼▼▼ [إجراء مطلوب منك] ▼▼▼
// 1. اذهب إلى Firebase Console > Project Settings > Service accounts.
// 2. اضغط على "Generate new private key" وقم بتحميل ملف JSON.
// 3. ضع الملف في جذر المشروع وقم بتغيير المسار أدناه ليشير إليه.
// 4. (هام) لا تقم برفع هذا الملف إلى GitHub. أضف اسمه إلى .gitignore.
const serviceAccount = require('../serviceAccountKey.json'); // غيّر المسار إذا لزم الأمر

// ▼▼▼ [المتغير الوحيد للتعديل] ▼▼▼
// ضع هنا البريد الإلكتروني للحساب الذي تريد ترقيته إلى "owner"
const TARGET_EMAIL = "your-email-here@example.com";

// --- لا تعدل أي شيء تحت هذا الخط ---

try {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
  console.log("Firebase Admin SDK مُهيأ بنجاح.");
} catch (error) {
  console.error("❌ فشل تهيئة Firebase Admin SDK. تأكد من صحة مسار ملف serviceAccountKey.json.", error.message);
  process.exit(1);
}


const db = admin.firestore();
const auth = admin.auth();

async function promoteUser() {
  if (!TARGET_EMAIL || TARGET_EMAIL === "your-email-here@example.com") {
    console.error("❌ خطأ: الرجاء تحديد البريد الإلكتروني المستهدف في متغير TARGET_EMAIL داخل السكريبت.");
    return;
  }

  try {
    console.log(`⏳ جار البحث عن المستخدم صاحب البريد: ${TARGET_EMAIL}...`);
    const userRecord = await auth.getUserByEmail(TARGET_EMAIL);
    const userId = userRecord.uid;
    
    console.log(`✅ تم العثور على المستخدم (UID: ${userId}). جارٍ الترقية إلى 'owner'...`);
    
    const userDocRef = db.collection('users').doc(userId);
    
    await userDocRef.update({
      role: 'owner'
    });
    
    console.log(`🚀 نجاح! تم ترقية المستخدم ${TARGET_EMAIL} إلى رتبة 'owner'.`);

  } catch (error) {
    if (error.code === 'auth/user-not-found') {
        console.error(`❌ فشل: لم يتم العثور على مستخدم بالبريد الإلكتروني ${TARGET_EMAIL}.`);
    } else {
        console.error('❌ حدث خطأ غير متوقع أثناء عملية الترقية:', error);
    }
  }
}

promoteUser().then(() => process.exit(0));
