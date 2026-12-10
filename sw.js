/* =========================================================
   sw.js: SERVICE WORKER (makes the app work offline)
   ---------------------------------------------------------
   The first visit saves the app's files in the browser cache.
   After that, the app opens even without internet.
   If you change any file, bump CACHE_VERSION so phones
   download the new version.
   ========================================================= */

const CACHE_VERSION = 'careconnect-v9';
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
  // Save each file on its own: if one file fails to download, the others are still saved
  // (cache.addAll would throw everything away because of one missing file).
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => Promise.all(
      APP_FILES.map((url) => cache.add(url).catch((err) => console.warn('Not cached:', url, err)))
    ))
  );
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
  // Only this site's own files. Firebase (logins, live data) and photos go straight to the network.
  const sameOrigin = new URL(event.request.url).origin === location.origin;
  if (!sameOrigin) return;
  // Network first, cache as backup: you always get the newest version when online.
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
      .catch(async () => {
        const cached = await caches.match(event.request);
        if (cached) return cached;
        // Offline and not saved: for a page, show the app (it has its own offline banner).
        // For anything else (script, image...), say it failed instead of sending the page's HTML.
        if (event.request.mode === 'navigate') {
          const page = await caches.match('./index.html');
          if (page) return page;
        }
        return Response.error();
      })
  );
});
