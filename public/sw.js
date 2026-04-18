
/**
 * @file public/sw.js
 * @description THE REINFORCED HYBRID ENGINE (V2.0 - ARTA-005)
 * Part 1: Firebase Messaging (Background Listener)
 * Part 2: Caching Strategy (Offline Resilience)
 */

importScripts('https://www.gstatic.com/firebasejs/10.7.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.7.0/firebase-messaging-compat.js');

// [SSOT]: Configuration Pulse
const firebaseConfig = {
  projectId: "studio-9145223887-757dc",
  appId: "1:154400695338:web:04e371c9f1946cac490f53",
  messagingSenderId: "154400695338",
  apiKey: "AIzaSyDPonZuJ2vcfl4jsrtwkpnb6mJWq0b5DFg"
};

firebase.initializeApp(firebaseConfig);
const messaging = firebase.messaging();

// [SECTION 1]: Background Messaging Pulse
messaging.onBackgroundMessage((payload) => {
  console.log('[Safar-Gate SW] Background Pulse Received:', payload);
  
  const notificationTitle = payload.notification.title || 'تنبيه سيادي';
  const notificationOptions = {
    body: payload.notification.body,
    icon: '/icons/icon-192x192.png',
    badge: '/icons/icon-192x192.png',
    data: payload.data
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});

// [SECTION 2]: Intelligent Caching (Protocol 88)
const CACHE_NAME = 'safar-gate-vault-v1';
const ASSETS_TO_CACHE = [
  '/',
  '/manifest.json',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
  self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  // [PROTOCOL 88]: Network First for dynamic data, Cache First for assets
  if (event.request.mode === 'navigate' || event.request.url.includes('/api/')) {
    event.respondWith(
      fetch(event.request).catch(() => caches.match('/'))
    );
  } else {
    event.respondWith(
      caches.match(event.request).then((response) => {
        return response || fetch(event.request);
      })
    );
  }
});
