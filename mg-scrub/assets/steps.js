/* MG SCRUB — the step strip under the header: which of the three cards you are in.
   IntersectionObserver only: no scroll listener, no layout reads per frame. */
(function () {
  var bar = document.getElementById('steps');
  if (!bar) return;
  var cards = [].slice.call(document.querySelectorAll('#orderForm > .card'));
  if (cards.length < 3) { bar.hidden = true; return; }
  var dots = [].slice.call(bar.querySelectorAll('.steps__dot'));
  var lines = [].slice.call(bar.querySelectorAll('.steps__line'));
  var active = -1;

  function paint(idx) {
    if (idx === active) return;
    active = idx;
    dots.forEach(function (d, i) {
      d.classList.toggle('is-on', i === idx);
      d.classList.toggle('is-done', i < idx);
    });
    lines.forEach(function (l, i) { l.classList.toggle('is-done', i < idx); });
  }

  paint(0);
  if (!('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      var i = cards.indexOf(en.target);
      if (i >= 0) paint(i);
    });
  }, { rootMargin: '-42% 0px -52% 0px', threshold: 0 });
  cards.forEach(function (c) { io.observe(c); });
})();
