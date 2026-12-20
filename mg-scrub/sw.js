/* MG SCRUB service worker — keeps the app shell so the site opens from the home screen,
   always tries the network first so a deploy is never masked by a stale cache. */
const CACHE = 'mg-scrub-v13-2026-12-21';
const CACHE_MAX = 40;
const CACHEABLE = /\.(css|js|svg|png|jpg|jpeg|webp|woff2|webmanifest)$/;
const SHELL = [
  './',
  './order',
  './terms',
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
  if (url.pathname.startsWith('/admin')) return; // the panel is never served from a cache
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

/* ---------- notifications: new orders reach the owner even with the panel closed ---------- */
self.addEventListener('push', (e) => {
  let data = {};
  try { data = e.data ? e.data.json() : {}; } catch { data = { body: (e.data && e.data.text()) || '' }; }
  const title = data.title || 'MG SCRUB';
  /* absolute URLs: Android resolves a relative icon against the worker's own scope, and a
     wrong resolution shows the notification with no logo at all */
  const base = self.registration.scope || 'https://mgscrub-ecu.pages.dev/';
  const opts = {
    body: data.body || 'وصل طلب جديد',
    icon: data.icon || (base + 'assets/icon-512.png'),
    /* the small status-bar icon is masked to a silhouette: it has to be a white glyph on
       transparent, never the coloured logo */
    badge: data.badge || (base + 'assets/badge-96.png?v=2'),
    tag: data.tag || 'mg-order',
    dir: 'rtl',
    lang: 'ar',
    renotify: true,
    data: { url: data.url || './admin/orders' },
  };
  e.waitUntil(self.registration.showNotification(title, opts));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const target = (e.notification.data && e.notification.data.url) || './admin/orders';
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      try {
        if (!new URL(c.url).pathname.startsWith('/admin')) continue;
        /* an open panel may be signed out or on another screen: send it to the order page */
        try { await c.navigate(target); } catch {}
        await c.focus();
        return;
      } catch {}
    }
    await self.clients.openWindow(target);
  })());
});
