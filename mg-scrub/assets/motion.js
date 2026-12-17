/* MG SCRUB — motion layer: entrance reveals + tactile feedback.
   Compositor-only properties (opacity/transform). Off for reduced-motion users,
   and the page renders normally if this file never loads. */
(function () {
  var root = document.documentElement;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  root.classList.add('motion-on');

  var sel = '.card, .tool, .stat, .success, .qr, .review__total, .contact, .dash__head, .filters';
  var els = [].slice.call(document.querySelectorAll(sel));
  els.forEach(function (el, i) {
    el.classList.add('rv');
    el.style.setProperty('--rv-i', String(Math.min(i, 5)));
  });

  if (!('IntersectionObserver' in window)) {
    els.forEach(function (el) { el.classList.add('rv-in'); });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) {
        en.target.classList.add('rv-in');
        io.unobserve(en.target);
      }
    });
  }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
  els.forEach(function (el) { io.observe(el); });
  /* safety: if the observer never fires (animations off, odd viewport), show everything */
  setTimeout(function () { els.forEach(function (el) { el.classList.add('rv-in'); }); }, 1200);
})();
