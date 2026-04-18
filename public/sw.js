
/**
 * @file public/sw.js
 * @description THE REINFORCED SOVEREIGN HEARTBEAT (V2.0 - SCR-109)
 * Protocol 88: Hybrid Messaging & Caching Engine.
 * Handles background notifications for "Safar-Gate" system.
 */

importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-messaging-compat.js');

// [SSOT]: Configuration Pulse
firebase.initializeApp({
  "projectId": "studio-9145223887-757dc",
  "appId": "1:154400695338:web:04e371c9f1946cac490f53",
  "apiKey": "AIzaSyDPonZuJ2vcfl4jsrtwkpnb6mJWq0b5DFg",
  "messagingSenderId": "154400695338"
});

const messaging = firebase.messaging();

// [P20]: Background Pulse Receiver
messaging.onBackgroundMessage((payload) => {
  console.log('[Safar-Gate SW] Background pulse received:', payload);
  
  const notificationTitle = payload.notification.title || 'سفريات — بلاغ جديد';
  const notificationOptions = {
    body: payload.notification.body,
    icon: '/icons/icon-192x192.png', // local asset enforcement
    badge: '/icons/icon-192x192.png',
    data: payload.data
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});

// [P88]: Resource Guard (Basic Caching)
const CACHE_NAME = 'safar-gate-v36-cache';
const ASSETS = [
  '/',
  '/manifest.json',
  '/icons/icon-192x192.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
});

self.addEventListener('fetch', (event) => {
  // Silent fetch proxy to satisfy PWA requirements
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});
