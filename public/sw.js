// This file must be in the public directory.
// It acts as the background service worker for Firebase Messaging.

// IMPORTANT: This file is intentionally using the compat libraries for broader browser support
// and to align with common PWA examples for Firebase.
importScripts('https://www.gstatic.com/firebasejs/11.9.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/11.9.1/firebase-messaging-compat.js');

// SOVEREIGN COMMAND: The configuration MUST match the project's configuration.
// Do not use placeholder values.
const firebaseConfig = {
  "projectId": "studio-9145223887-757dc",
  "appId": "1:154400695338:web:04e371c9f1946cac490f53",
  "apiKey": "AIzaSyDPonZuJ2vcfl4jsrtwkpnb6mJWq0b5DFg",
  "authDomain": "studio-9145223887-757dc.firebaseapp.com",
  "storageBucket": "studio-9145223887-757dc.appspot.com",
  "messagingSenderId": "154400695338"
};

firebase.initializeApp(firebaseConfig);

const messaging = firebase.messaging();

// Handler for background messages
messaging.onBackgroundMessage((payload) => {
  console.log('[sw.js] Received background message ', payload);

  // Customize the notification appearance
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: '/icons/icon-192x192.png', // Ensure this icon exists in the public/icons directory
    badge: '/icons/icon-72x72.png',   // Ensure this icon exists
    data: payload.data // This allows passing data to the app when notification is clicked
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
