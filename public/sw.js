/**
 * @file public/sw.js
 * @description THE REINFORCED SOVEREIGN HEARTBEAT (V4.2 - SCR-109)
 * [PROTOCOL 13]: Modular Firebase Compat Injection.
 * [PROTOCOL 88]: Zero-Waste Caching & Background Messaging.
 * [SECURITY]: The following keys are Public Client Keys (P88 Allowed).
 */

importScripts('https://www.gstatic.com/firebasejs/9.1.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.1.1/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyDPonZuJ2vcfl4jsrtwkpnb6mJWq0b5DFg",
  authDomain: "studio-9145223887-757dc.firebaseapp.com",
  projectId: "studio-9145223887-757dc",
  storageBucket: "studio-9145223887-757dc.appspot.com",
  messagingSenderId: "154400695338",
  appId: "1:154400695338:web:04e371c9f1946cac490f53"
});

const messaging = firebase.messaging();

// [BACKGROUND REACTOR]: Handle pulses when the fortress is closed
messaging.onBackgroundMessage((payload) => {
  console.log('[Sovereign Heartbeat] Background Pulse Received:', payload);
  
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: '/icons/icon-192x192.png',
    badge: '/icons/icon-192x192.png',
    data: payload.data
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});

// [CACHING ARTERY]: Standard PWA Resource Preservation
const CACHE_NAME = 'safar-gate-v1';
const ASSETS = [
  '/',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
  '/logo.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS);
    })
  );
  self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  // Selective Caching Policy (P88)
  event.respondWith(
    caches.match(event.request).then((response) => {
      return response || fetch(event.request);
    })
  );
});
