/* admin panel never runs from a stale copy: drop any service worker and cached assets,
   and let /admin?reset=1 force a clean reload once */
(function () {
  /* hide the panel until the server confirms the session: nothing protected is drawn from
     local state, and a slow or failed check can never reveal it */
  /* no check splash at all: a panel page with a token paints its empty shell and admin.js
     verifies the session in the background. A failed check sends the admin to sign-in. */
  try {
    var hard = /[?&]reset=1/.test(location.search);
    if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {
      navigator.serviceWorker.getRegistrations().then(function (rs) {
        rs.forEach(function (r) {
          /* the panel must never run from a stale cache, but a registration that carries the
             device's push subscription has to stay: dropping it would silently kill notifications */
          r.pushManager && r.pushManager.getSubscription
            ? r.pushManager.getSubscription().then(function (sub) { if (!sub) r.unregister(); }).catch(function () { r.unregister(); })
            : r.unregister();
        });
      }).catch(function () {});
    }
    if (window.caches && caches.keys) {
      caches.keys().then(function (ks) { ks.forEach(function (k) { caches.delete(k); }); }).catch(function () {});
    }
    if (hard) {
      try { localStorage.setItem('mg_build', '2026-12-19 23:00'); } catch (e) {}
      var u = location.pathname + location.hash;
      if (!window.__resetDone) { window.__resetDone = 1; setTimeout(function () { location.replace(u); }, 250); }
    }
  } catch (e) {}
})();
