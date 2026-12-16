/* MG SCRUB — the complaint / enquiry form */
const API = 'https://ecu-scrubs-api.ecu-lms.workers.dev';
let kind = 'question';

document.querySelectorAll('#kindSeg button').forEach((b) => {
  b.addEventListener('click', () => {
    kind = b.dataset.kind;
    document.querySelectorAll('#kindSeg button').forEach((x) => x.classList.toggle('on', x === b));
  });
});

const FIELDS = {
  fbName: (v) => (v.length < 3 ? 'اكتب الاسم بالكامل' : (v.length > 70 ? 'الاسم طويل جدًا' : '')),
  fbPhone: (v) => (/^01\d{9}$/.test(v) ? '' : 'رقم الموبايل يجب أن يبدأ بـ 01 ويتكوّن من 11 رقمًا'),
  fbNo: (v) => (/^SC-\d{4}-\d{4,5}$/i.test(v) ? '' : 'رقم الطلب بالصيغة SC-2026-0001'),
  fbMsg: (v) => (v.length < 5 ? 'اكتب رسالتك بتفصيل أكبر شوية' : ''),
};

const fieldBox = (id) => document.querySelector(`.field[data-field="${id}"]`);
const showErr = (id, msg) => {
  const box = fieldBox(id);
  if (!box) return;
  box.classList.toggle('is-error', !!msg);
  const e = box.querySelector('[data-err]');
  if (e) e.textContent = msg || '';
};

const readField = (id) => (document.getElementById(id).value || '').trim().replace(/\s+/g, ' ');

const validateAll = () => {
  let firstBad = null;
  Object.keys(FIELDS).forEach((id) => {
    const msg = FIELDS[id](readField(id));
    showErr(id, msg);
    if (msg && !firstBad) firstBad = id;
  });
  return firstBad;
};

Object.keys(FIELDS).forEach((id) => {
  const el = document.getElementById(id);
  if (!el) return;
  el.addEventListener('blur', () => showErr(id, FIELDS[id](readField(id))));
  el.addEventListener('input', () => { if (fieldBox(id).classList.contains('is-error')) showErr(id, FIELDS[id](readField(id))); });
});

document.getElementById('fbForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = document.getElementById('fbSend');
  const err = document.getElementById('fbErr');
  err.hidden = true;
  const firstBad = validateAll();
  if (firstBad) {
    const el = document.getElementById(firstBad);
    if (el) el.focus();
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
        name: readField('fbName'),
        phone: readField('fbPhone').replace(/[\s-]/g, ''),
        order_no: readField('fbNo').toUpperCase(),
        message: readField('fbMsg'),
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
