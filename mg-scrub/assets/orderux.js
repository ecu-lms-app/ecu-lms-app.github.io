/* MG SCRUB — track page extras: the skeleton while a lookup runs, and the
   "current" marker on the status timeline. Both purely visual. */
(function () {
  /* 1) skeleton while the lookup is in flight */
  var form = document.getElementById('lookupForm');
  var skel = document.getElementById('lookSkel');
  var res = document.getElementById('result');
  var retry = document.getElementById('retryRow');
  var timer = 0;
  function hideSkel() { if (skel) skel.hidden = true; if (timer) { clearTimeout(timer); timer = 0; } }
  function watch(el) {
    if (!el || !('MutationObserver' in window)) return;
    new MutationObserver(function () { if (!el.hidden) hideSkel(); })
      .observe(el, { attributes: true, attributeFilter: ['hidden'] });
  }
  if (form && skel) {
    form.addEventListener('submit', function () {
      skel.hidden = false;
      if (timer) clearTimeout(timer);
      timer = setTimeout(hideSkel, 12000);
    });
    watch(res); watch(retry);
  }

  /* 2) the newest completed step is "current": a soft halo, older ones get a check */
  var tl = document.querySelector('.timeline');
  if (!tl) return;
  var busy = false, mo = null;
  function mark() {
    if (busy) return;
    busy = true;
    if (mo) mo.disconnect();
    var done = [].slice.call(tl.querySelectorAll('.tl--done'));
    [].slice.call(tl.querySelectorAll('.tl--current')).forEach(function (e) { e.classList.remove('tl--current'); });
    if (done.length) done[done.length - 1].classList.add('tl--current');
    if (mo) mo.observe(tl, { subtree: true, attributes: true, attributeFilter: ['class'] });
    busy = false;
  }
  if ('MutationObserver' in window) mo = new MutationObserver(mark);
  mark();
})();
