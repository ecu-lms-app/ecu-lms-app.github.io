/* MG SCRUB — report page errors so they reach the panel and Amjad */
(function () {
  var API = 'https://ecu-scrubs-api.ecu-lms.workers.dev';
  function send(message, stack) {
    try {
      fetch(API + '/api/errors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        body: JSON.stringify({
          page: location.pathname,
          message: String(message).slice(0, 200),
          stack: String(stack || '').slice(0, 800)
        })
      }).catch(function () {});
    } catch (e) {}
  }
  window.addEventListener('error', function (e) { send(e.message, e.error && e.error.stack); });
  window.addEventListener('unhandledrejection', function (e) {
    send('unhandled: ' + (e.reason && e.reason.message ? e.reason.message : e.reason), e.reason && e.reason.stack);
  });
})();
