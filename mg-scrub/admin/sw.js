/* MG SCRUB ADMIN service worker.
   Its scope is /admin, and that is the whole point: Chrome only hands a web notification to an
   installed app when the notification's service-worker scope sits inside the app's scope. So the
   panel's notifications come from here and show up as MG SCRUB ADMIN, with its own icon, channel
   and launcher dot. It caches nothing, so the panel always loads fresh. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (e) => {
  let data = {};
  try { data = e.data ? e.data.json() : {}; } catch { data = { body: (e.data && e.data.text()) || '' }; }
  const opts = {
    body: data.body || 'وصل طلب جديد',
    icon: data.icon || 'https://mgscrub-ecu.pages.dev/assets/icon-512.png',
    badge: data.badge || 'https://mgscrub-ecu.pages.dev/assets/badge-96.png?v=2',
    tag: data.tag || 'mg-order',
    dir: 'rtl',
    lang: 'ar',
    renotify: true,
    data: { url: data.url || '/admin/orders?tab=pending' },
  };
  e.waitUntil(self.registration.showNotification(data.title || 'MG SCRUB', opts));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const target = (e.notification.data && e.notification.data.url) || '/admin/orders?tab=pending';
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
