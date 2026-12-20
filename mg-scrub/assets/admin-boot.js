/* admin panel never runs from a stale copy: drop any service worker and cached assets,
   and let /admin?reset=1 force a clean reload once */
(function () {
  /* hide the panel until the server confirms the session: nothing protected is drawn from
     local state, and a slow or failed check can never reveal it */
  /* moving between panel pages is not a cold open: if this session was verified moments ago
     the page paints its own (still empty) shell and admin.js checks the session in the
     background, so no data is ever drawn from a session the server has not confirmed */
  var fresh = false;
  try {
    var at = Number(sessionStorage.getItem('mg_verified_at') || 0);
    var tok = localStorage.getItem('mg_admin_token') || sessionStorage.getItem('mg_admin_token') || '';
    try { if (!tok) { var cm = document.cookie.match(/(?:^|;\s*)mg_t=([^;]+)/); tok = cm ? decodeURIComponent(cm[1]) : ''; } } catch (e2) {}
    if (!tok) { var hm = (location.hash || '').match(/[#&]t=([^&]+)/); tok = hm ? decodeURIComponent(hm[1]) : ''; }
    fresh = !!tok && at > 0 && (Date.now() - at) < 120000;
  } catch (e) {}
  /* only the gate is skipped: the stale-cache cleanup below always runs */
  if (!fresh) try {
    document.documentElement.classList.add('auth-gate');
    var gate = document.createElement('div');
    gate.id = 'authGate';
    gate.setAttribute('role', 'status');
    gate.setAttribute('aria-live', 'polite');
    gate.textContent = 'جارٍ التحقق من الجلسة…';
    document.addEventListener('DOMContentLoaded', function () {
      if (document.documentElement.classList.contains('auth-gate') && document.body) document.body.appendChild(gate);
    });
    /* if the panel script never answers, show the sign-in form rather than a blank page */
    setTimeout(function () {
      if (!document.documentElement.classList.contains('auth-gate')) return;
      var a = document.getElementById('authView');
      var d = document.getElementById('dashView');
      if (a && d) { a.hidden = false; d.hidden = true; }
      else if (location.pathname.indexOf('/admin') === 0) { location.replace('/admin'); return; }
      document.documentElement.classList.remove('auth-gate');
      var g = document.getElementById('authGate'); if (g) g.remove();
    }, 12000);
  } catch (e) {}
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
