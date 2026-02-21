/**
 * @file public/firebase-messaging-sw.js
 * @description BACKGROUND NOTIFICATION WORKER [SC-427]
 * Required for receiving FCM push notifications when the app is in background or closed.
 */

importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-messaging-compat.js');

// Config must match the one in src/firebase/config.ts
firebase.initializeApp({
  apiKey: "AIzaSyDPonZuJ2vcfl4jsrtwkpnb6mJWq0b5DFg",
  authDomain: "studio-9145223887-757dc.firebaseapp.com",
  projectId: "studio-9145223887-757dc",
  storageBucket: "studio-9145223887-757dc.appspot.com",
  messagingSenderId: "154400695338",
  appId: "1:154400695338:web:04e371c9f1946cac490f53"
});

const messaging = firebase.messaging();

// Handle background messages
messaging.onBackgroundMessage((payload) => {
  console.log('[SW] Background Message Received:', payload);
  
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: 'https://i.postimg.cc/13q2m8G2/safar-logo.png',
    badge: 'https://i.postimg.cc/13q2m8G2/safar-logo.png',
    data: payload.data
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
