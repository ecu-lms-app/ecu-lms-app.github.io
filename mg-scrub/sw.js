/* MG SCRUB service worker — keeps the app shell so the site opens from the home screen,
   always tries the network first so a deploy is never masked by a stale cache. */
const CACHE = 'mg-scrub-v4-2026-12-17';
const CACHE_MAX = 40;
const CACHEABLE = /\.(css|js|svg|png|jpg|jpeg|webp|woff2|webmanifest)$/;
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

/* keep the cache bounded: drop the oldest entries once it passes CACHE_MAX */
const prune = (cache) => cache.keys().then((keys) => {
  if (keys.length <= CACHE_MAX) return null;
  return Promise.all(keys.slice(0, keys.length - CACHE_MAX).map((k) => cache.delete(k)));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // the API and Turnstile always go straight to the network
  // only plain same-origin static files are cached: no query strings (cache-busters would pile up) and no HTML
  if (url.search || !CACHEABLE.test(url.pathname)) {
    e.respondWith(
      fetch(req).catch(() => caches.match(req).then((hit) => hit || caches.match('./') || Response.error()))
    );
    return;
  }
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy).then(() => prune(c))).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match('./')))
  );
});
