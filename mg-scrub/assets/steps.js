/* MG SCRUB — visual step indicator on the order page: which of the three cards is in view.
   No state, no logic, no network. */
(function () {
  var bar = document.getElementById('steps');
  if (!bar) return;
  var cards = [].slice.call(document.querySelectorAll('#orderForm > .card'));
  if (cards.length < 3) { bar.hidden = true; return; }
  var dots = [].slice.call(bar.querySelectorAll('.steps__dot'));
  var lines = [].slice.call(bar.querySelectorAll('.steps__line'));
  var raf = 0, last = -1;
  function paint() {
    raf = 0;
    var mid = window.innerHeight * 0.42, idx = 0;
    for (var i = 0; i < cards.length; i++) {
      var r = cards[i].getBoundingClientRect();
      if (r.top <= mid) idx = i;
    }
    if (idx === last) return;
    last = idx;
    dots.forEach(function (d, i) {
      d.classList.toggle('is-on', i === idx);
      d.classList.toggle('is-done', i < idx);
    });
    lines.forEach(function (l, i) { l.classList.toggle('is-done', i < idx); });
  }
  function onScroll() { if (!raf) raf = requestAnimationFrame(paint); }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  paint();
})();
