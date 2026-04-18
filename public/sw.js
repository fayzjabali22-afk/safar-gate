/**
 * @file public/sw.js
 * @description THE SOVEREIGN HEARTBEAT (V4.5 - HYBRID ENGINE)
 * [PROTOCOL 13]: Unified Messaging & Caching Artery.
 */

importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-messaging-compat.js');

const firebaseConfig = {
  projectId: "studio-9145223887-757dc",
  appId: "1:154400695338:web:04e371c9f1946cac490f53",
  apiKey: "AIzaSyDPonZuJ2vcfl4jsrtwkpnb6mJWq0b5DFg",
  messagingSenderId: "154400695338"
};

firebase.initializeApp(firebaseConfig);
const messaging = firebase.messaging();

// [SECTION 1]: ساعي البريد السيادي (Background Messaging)
messaging.onBackgroundMessage((payload) => {
  console.log('[Sovereign Pulse] Background message received:', payload);
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: '/icons/icon-192x192.png',
    badge: '/icons/icon-192x192.png',
    data: payload.data
  };
  return self.registration.showNotification(notificationTitle, notificationOptions);
});

// [SECTION 2]: الذاكرة المخبئية (Caching)
const CACHE_NAME = 'safar-gate-v4.5';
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
  // [PROTOCOL 88]: Network-First for dynamic routes, Cache-First for assets
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).catch(() => caches.match('/'))
    );
    return;
  }
  
  event.respondWith(
    caches.match(event.request).then((response) => {
      return response || fetch(event.request);
    })
  );
});