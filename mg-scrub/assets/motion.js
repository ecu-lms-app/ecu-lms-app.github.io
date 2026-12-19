/* MG SCRUB — motion layer: entrance reveals, page exits, tactile feedback.
   Compositor-only properties (opacity/transform), never layout. Off for reduced-motion
   users, and every page still renders and navigates if this file never loads. */
(function () {
  var root = document.documentElement;
  var reduce = false;
  try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  /* reduced motion keeps the fade (no movement) so the page still feels alive */
  root.classList.add(reduce ? 'motion-soft' : 'motion-on');

  /* ---- entrance reveals ---- */
  var sel = '.card, .tool, .stat, .success, .qr, .review__total, .contact, .dash__head, .filters, .fbcard, .endcta';
  var els = [].slice.call(document.querySelectorAll(sel));
  els.forEach(function (el, i) {
    el.classList.add('rv');
    el.style.setProperty('--rv-i', String(Math.min(i, 5)));
  });
  if (!('IntersectionObserver' in window)) {
    els.forEach(function (el) { el.classList.add('rv-in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('rv-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    els.forEach(function (el) { io.observe(el); });
    /* safety: if the observer never fires (animations off, odd viewport), show everything */
    setTimeout(function () { els.forEach(function (el) { el.classList.add('rv-in'); }); }, 1200);
  }

  /* ---- page exit: a same-origin link fades this page out before the next one paints ---- */
  var leaving = false;
  var clearOut = function () {
    leaving = false;
    root.classList.remove('page-out');
  };
  document.addEventListener('click', function (e) {
    if (leaving || e.defaultPrevented || e.button !== 0) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || a.target || a.hasAttribute('download') || a.hasAttribute('data-no-out')) return;
    var href = a.getAttribute('href') || '';
    if (!href || href.charAt(0) === '#' || /^(mailto:|tel:|javascript:|blob:|data:)/i.test(href)) return;
    var url;
    try { url = new URL(a.href, location.href); } catch (err) { return; }
    if (url.origin !== location.origin) return;
    if (url.pathname === location.pathname && url.search === location.search) return;
    leaving = true;
    e.preventDefault();
    root.classList.add('page-out');
    /* the page must never stay blank: if the navigation does not happen (blocked,
       slow, or the connection drops) the content comes back on its own */
    setTimeout(clearOut, 700);
    window.addEventListener('pageshow', clearOut, { once: true });
    window.addEventListener('popstate', clearOut, { once: true });
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) clearOut();
    }, { once: true });
    setTimeout(function () { location.assign(a.href); }, 150);
  }, true);

  window.addEventListener('pageshow', function () {
    leaving = false;
    root.classList.remove('page-out');
  });
})();
