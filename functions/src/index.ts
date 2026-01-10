import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

admin.initializeApp();
const db = admin.firestore();
const messaging = admin.messaging();

// 1. مرسل إشعارات الدردشة (Chat Notifier)
// يستمع لأي رسالة جديدة تُكتب في قاعدة البيانات
export const sendChatMessageNotification = functions.region("us-central1").firestore
  .document("chats/{chatId}/messages/{messageId}")
  .onCreate(async (snapshot, context) => {
    const message = snapshot.data();
    const chatId = context.params.chatId;

    if (!message) {
      console.log("No message data found.");
      return null;
    }

    // الحصول على بيانات المحادثة لمعرفة من هو الطرف الآخر
    const chatDoc = await db.collection("chats").doc(chatId).get();
    if (!chatDoc.exists) {
        console.log(`Chat document ${chatId} not found.`);
        return null;
    }
    const participants = chatDoc.data()?.participants || [];
    const senderId = message.senderId;

    // تحديد المستقبل (الطرف الذي لم يرسل الرسالة)
    const recipientId = participants.find((uid: string) => uid !== senderId);

    if (!recipientId) {
        console.log(`No recipient found in chat ${chatId}.`);
        return null;
    }

    // استدعاء رموز جهاز المستقبل (Tokens) التي حفظناها في الأمر 12
    const userDoc = await db.collection("users").doc(recipientId).get();
    if (!userDoc.exists) {
        console.log(`User document ${recipientId} not found.`);
        return null;
    }
    const fcmTokens = userDoc.data()?.fcmTokens || [];

    if (fcmTokens.length === 0) {
        console.log(`No FCM tokens for user ${recipientId}.`);
        return null;
    }

    // تجهيز الرسالة
    const payload = {
      notification: {
        title: `رسالة جديدة من ${message.senderName || "مستخدم"}`,
        body: message.content || "أرسل لك رسالة",
      },
      data: {
        type: "chat",
        chatId: chatId,
        link: `/chats`,
      },
    };

    // الإرسال المتعدد لكل أجهزة المستخدم
    console.log(`Sending notification to user ${recipientId} with tokens:`, fcmTokens);
    return messaging.sendToDevice(fcmTokens, payload);
  });


// 2. مرسل الإشعارات المالية والحجوزات (Booking & Payment Notifier)
// يستمع لأي تغيير في حالة الحجز
export const onBookingStatusChange = functions.region("us-central1").firestore
  .document("bookings/{bookingId}")
  .onUpdate(async (change, context) => {
    const newData = change.after.data();
    const oldData = change.before.data();
    const bookingId = context.params.bookingId;

    // نتحقق: هل تغيرت الحالة؟
    if (newData.status === oldData.status) return null;

    let notificationTitle = "تحديث بخصوص حجزك";
    let notificationBody = "";
    let recipientId = "";
    let link = `/history`;

    // سيناريو 1: الناقل وافق (إشعار للمسافر)
    if (newData.status === "Pending-Payment" && oldData.status === "Pending-Carrier-Confirmation") {
      notificationBody = "وافق الناقل على طلبك! اضغط هنا لدفع العربون وتأكيد الحجز نهائياً.";
      recipientId = newData.userId;
    }

    // سيناريو 2: المسافر دفع العربون (إشعار للناقل)
    else if (newData.status === "Confirmed" && oldData.status === "Pending-Payment") {
      notificationBody = `تم دفع العربون للحجز رقم ${bookingId}. الحجز مؤكد الآن.`;
      recipientId = newData.carrierId;
      link = '/carrier/bookings';
    }
    
    // سيناريو 3: أحد الطرفين ألغى الحجز
    else if (newData.status === "Cancelled" && oldData.status !== "Cancelled") {
        if (newData.cancelledBy === 'carrier') {
            notificationTitle = "إلغاء الحجز من الناقل";
            notificationBody = "نعتذر، لقد قام الناقل بإلغاء الحجز بشكل اضطراري.";
            recipientId = newData.userId;
        } else if (newData.cancelledBy === 'traveler') {
            notificationTitle = "إلغاء حجز من مسافر";
            notificationBody = `قام المسافر بإلغاء حجزه. تم إعادة المقاعد للسوق.`;
            recipientId = newData.carrierId;
            link = '/carrier/bookings';
        }
    }


    if (!notificationBody || !recipientId) return null;

    // جلب التوكن والإرسال
    const userDoc = await db.collection("users").doc(recipientId).get();
     if (!userDoc.exists) {
        console.log(`User document ${recipientId} not found for booking notification.`);
        return null;
    }
    const fcmTokens = userDoc.data()?.fcmTokens || [];

    if (fcmTokens.length === 0) {
        console.log(`No FCM tokens for user ${recipientId}.`);
        return null;
    }

    const payload = {
      notification: {
        title: notificationTitle,
        body: notificationBody,
      },
      data: {
        type: "booking_update",
        bookingId: bookingId,
        link: link
      },
    };
    
    console.log(`Sending booking update notification to user ${recipientId}`);
    return messaging.sendToDevice(fcmTokens, payload);
  });
