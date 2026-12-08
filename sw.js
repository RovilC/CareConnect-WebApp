/* =========================================================
   sw.js: SERVICE WORKER (makes the app work offline)
   ---------------------------------------------------------
   The first visit saves the app's files in the browser cache.
   After that, the app opens even without internet.
   If you change any file, bump CACHE_VERSION so phones
   download the new version.
   ========================================================= */

const CACHE_VERSION = 'careconnect-v5';
const APP_FILES = [
  './',
  './index.html',
  './manifest.json',
  './css/styles.css',
  './js/i18n.js',
  './js/utils.js',
  './js/data.js',
  './js/store.js',
  './js/scheduling.js',
  './js/ai.js',
  './js/auth.js',
  './js/ui.js',
  './js/views/landing.js',
  './js/views/shared.js',
  './js/views/parent.js',
  './js/views/therapist.js',
  './js/views/admin.js',
  './js/app.js',
  './assets/img/logo.jpg',
  './assets/icons/favicon-32.png',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_VERSION).then((cache) => cache.addAll(APP_FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  // Delete caches from older versions.
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  // Network first, cache as backup: you always get the newest version when online.
  const sameOrigin = new URL(event.request.url).origin === location.origin;
  event.respondWith(
    // 'no-cache' asks the server whether a file changed instead of reusing the
    // browser's copy (GitHub Pages lets browsers keep files for 10 minutes).
    fetch(sameOrigin ? new Request(event.request, { cache: 'no-cache' }) : event.request)
      .then((response) => {
        const copy = response.clone();
        if (response.ok && new URL(event.request.url).origin === location.origin) {
          caches.open(CACHE_VERSION).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request).then((cached) => cached || caches.match('./index.html')))
  );
});
