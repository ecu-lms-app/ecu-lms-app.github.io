/* MG SCRUB — the complaint / enquiry form */
const API = 'https://ecu-scrubs-api.ecu-lms.workers.dev';
let kind = 'question';

document.querySelectorAll('#kindSeg button').forEach((b) => {
  b.addEventListener('click', () => {
    kind = b.dataset.kind;
    document.querySelectorAll('#kindSeg button').forEach((x) => x.classList.toggle('on', x === b));
  });
});

document.getElementById('fbForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = document.getElementById('fbSend');
  const err = document.getElementById('fbErr');
  const msg = document.getElementById('fbMsg').value.trim();
  err.hidden = true;
  if (msg.length < 5) {
    err.textContent = 'اكتب رسالتك بتفصيل أكبر شوية';
    err.hidden = false;
    return;
  }
  btn.disabled = true;
  btn.textContent = 'جارٍ الإرسال…';
  try {
    const res = await fetch(API + '/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind,
        name: document.getElementById('fbName').value.trim(),
        phone: document.getElementById('fbPhone').value.trim(),
        order_no: document.getElementById('fbNo').value.trim(),
        message: msg,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      err.textContent = res.status === 429 ? 'بعتها كتير، جرّب بعد شوية' : 'تعذّر الإرسال، جرّب تاني';
      err.hidden = false;
      btn.disabled = false;
      btn.textContent = 'إرسال';
      return;
    }
    document.getElementById('fbForm').hidden = true;
    document.getElementById('fbOk').hidden = false;
  } catch {
    err.textContent = 'تعذّر الاتصال، جرّب تاني';
    err.hidden = false;
    btn.disabled = false;
    btn.textContent = 'إرسال';
  }
});
