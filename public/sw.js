// Safaryat Service Worker - Offline Ticket Logic
const CACHE_NAME = 'safar-gate-offline-v1';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      // Pre-cache essential assets, but not data routes
      return cache.addAll([
        '/',
        '/favicon.ico',
        '/icons/icon-192x192.png',
        '/manifest.json'
      ]);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  // Clean up old caches
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  return self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Use a "Network First, falling back to Cache" strategy for navigation and data.
  // This is crucial for booking and trip data to ensure it's up-to-date.
  if (request.mode === 'navigate' || url.pathname.includes('/history') || url.pathname.includes('/bookings')) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const responseToCache = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(request, responseToCache);
          });
          return response;
        })
        .catch(() => {
          // If the network fails, serve the cached version.
          return caches.match(request).then((cachedResponse) => {
            return cachedResponse || caches.match('/'); // Fallback to home if specific page not cached
          });
        })
    );
    return;
  }

  // Use a "Cache First, falling back to Network" strategy for static assets (images, fonts, etc.)
  // This is good for performance.
  if (request.destination === 'image' || request.destination === 'font' || request.destination === 'style' || request.destination === 'script') {
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        return cachedResponse || fetch(request).then((networkResponse) => {
          const responseToCache = networkResponse.clone();
           caches.open(CACHE_NAME).then((cache) => {
            cache.put(request, responseToCache);
          });
          return networkResponse;
        });
      })
    );
    return;
  }
});
