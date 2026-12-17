/* MG SCRUB service worker — keeps the app shell so the site opens from the home screen,
   always tries the network first so a deploy is never masked by a stale cache. */
const CACHE = 'mg-scrub-v2-2026-12-17';
const SHELL = [
  './',
  './order.html',
  './terms.html',
  './assets/base.css',
  './assets/app.css',
  './assets/app.js',
  './assets/order.js',
  './assets/qr.js',
  './assets/motion.js',
  './assets/logo.svg',
  './assets/logo-mark.svg',
  './assets/icon-192.png',
  './assets/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL).catch(() => {})).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // the API and Turnstile always go straight to the network
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match('./')))
  );
});
