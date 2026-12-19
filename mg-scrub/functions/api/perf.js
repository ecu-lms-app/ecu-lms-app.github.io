export async function onRequestPost(context) {
  let body = '';
  try { body = (await context.request.text()).slice(0, 1200); } catch (e) {}
  if (body) {
    try {
      await fetch('https://mgscrub-perf.ecu-lms.workers.dev/beacon', {
        method: 'POST', body, headers: { 'content-type': 'text/plain' }
      });
    } catch (e) {}
  }
  return new Response(null, { status: 204 });
}
