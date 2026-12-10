// Service worker: caches the app's files so it opens offline. Bump CACHE_VERSION after changing any file.
const CACHE_VERSION = 'careconnect-v14';
const APP_FILES = [
  './',
  './index.html',
  './manifest.json',
  './css/styles.css',
  './js/storage.js',
  './js/firebase-config.js',
  './js/cloud.js',
  './js/vendor/firebase/firebase-app-compat.js',
  './js/vendor/firebase/firebase-auth-compat.js',
  './js/vendor/firebase/firebase-firestore-compat.js',
  './js/vendor/firebase/firebase-app.js',
  './js/vendor/firebase/firebase-ai.js',
  './js/vendor/firebase/firebase-app-check.js',
  './js/ai-firebase.mjs',
  './js/i18n.js',
  './js/utils.js',
  './js/data.js',
  './js/store.js',
  './js/scheduling.js',
  './js/ai.js',
  './js/auth.js',
  './js/ui.js',
  './js/email-config.js',
  './js/email.js',
  './js/views/landing.js',
  './js/views/shared.js',
  './js/views/parent.js',
  './js/views/therapist.js',
  './js/views/admin.js',
  './js/app.js',
  './assets/img/logo.jpg',
  './assets/img/photos/handprints.jpg',
  './assets/img/photos/tea-party.jpg',
  './assets/img/photos/blocks.jpg',
  './assets/img/photos/team-hands.jpg',
  './assets/img/photos/drawing.jpg',
  './assets/icons/favicon-32.png',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => Promise.all(
      APP_FILES.map((url) => cache.add(url).catch((err) => console.warn('Not cached:', url, err)))
    ))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const sameOrigin = new URL(event.request.url).origin === location.origin;
  if (!sameOrigin) return;
  event.respondWith(
    fetch(sameOrigin ? new Request(event.request, { cache: 'no-cache' }) : event.request)
      .then((response) => {
        const copy = response.clone();
        if (response.ok && new URL(event.request.url).origin === location.origin) {
          caches.open(CACHE_VERSION).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(event.request);
        if (cached) return cached;
        if (event.request.mode === 'navigate') {
          const page = await caches.match('./index.html');
          if (page) return page;
        }
        return Response.error();
      })
  );
});
