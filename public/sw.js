// This file is intentionally left blank.
// The `next-pwa` library will automatically generate the service worker file
// during the build process. You can add custom service worker logic here if needed.

self.addEventListener('install', (event) => {
  console.log('Service Worker installing.');
});

self.addEventListener('activate', (event) => {
  console.log('Service Worker activating.');
});

self.addEventListener('fetch', (event) => {
  // Basic network-first caching strategy
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});
