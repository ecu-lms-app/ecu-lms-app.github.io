/* lightweight frame-time probe for the order page: one summary per visit, <1KB */
(function () {
  var ENDPOINT = 'https://mgscrub-perf.ecu-lms.workers.dev/beacon';
  if (!window.requestAnimationFrame || !window.performance) return;
  var t0 = performance.now(), frames = [], ltMax = 0, ltN = 0, slow = [], sent = false;
  var last = t0;
  function tick(t) { var d = t - last; last = t; if (d > 0 && d < 400) frames.push(d); requestAnimationFrame(tick); }
  requestAnimationFrame(tick);
  try {
    new PerformanceObserver(function (l) {
      l.getEntries().forEach(function (e) { ltN++; if (e.duration > ltMax) ltMax = e.duration; });
    }).observe({ entryTypes: ['longtask'] });
  } catch (e) {}
  try {
    new PerformanceObserver(function (l) {
      l.getEntries().forEach(function (e) {
        if (e.duration > 300) slow.push(String(e.name).replace(/^https?:\/\/[^/]+/, '').split('?')[0].slice(0, 34) + '|' + Math.round(e.duration));
      });
    }).observe({ entryTypes: ['resource'] });
  } catch (e) {}
  function stat() {
    if (!frames.length) return [0, 0, 0, 0];
    var s = frames.slice().sort(function (a, b) { return a - b; });
    var sum = 0; for (var i = 0; i < frames.length; i++) sum += frames[i];
    var over = 0; for (var j = 0; j < frames.length; j++) if (frames[j] > 33) over++;
    return [Math.round(sum / frames.length), Math.round(s[Math.floor(s.length * 0.95)] || 0), Math.round(s[s.length - 1]), over];
  }
  function send(reason) {
    if (sent) return; sent = true;
    var f = stat(), c = navigator.connection || {};
    var p = {
      r: reason, sec: Math.round((performance.now() - t0) / 1000), n: frames.length,
      avg: f[0], p95: f[1], worst: f[2], over33: f[3],
      lt: Math.round(ltMax), ltn: ltN, slow: slow.slice(0, 4),
      vw: window.innerWidth, dpr: Math.round((window.devicePixelRatio || 1) * 10) / 10,
      cores: navigator.hardwareConcurrency || 0, mem: navigator.deviceMemory || 0,
      rm: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0,
      net: c.effectiveType || '', save: c.saveData ? 1 : 0,
      ua: navigator.userAgent.replace(/^Mozilla\/5\.0 /, '').slice(0, 64),
      dev: (function () { try { return (localStorage.getItem('mgscrub_dev') || '').slice(0, 8); } catch (e) { return ''; } })(),
      ref: (location.pathname || '/').slice(0, 20)
    };
    var body = JSON.stringify(p);
    try {
      if (navigator.sendBeacon) navigator.sendBeacon(ENDPOINT, body);
      else fetch(ENDPOINT, { method: 'POST', body: body, keepalive: true, mode: 'no-cors' });
    } catch (e) {}
  }
  setTimeout(function () { send('t20'); }, 20000);
  window.addEventListener('pagehide', function () { send('exit'); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) send('hide'); });
})();
