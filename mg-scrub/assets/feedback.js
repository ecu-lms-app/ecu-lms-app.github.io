/* MG SCRUB — the complaint / enquiry form */
const API = 'https://ecu-scrubs-api.ecu-lms.workers.dev';
let kind = 'question';

/* ---------- Turnstile (only when the server publishes a site key) ---------- */
let tsWidget = null;
const loadScript = (src) => new Promise((res, rej) => {
  const el = document.createElement('script');
  el.src = src;
  el.onload = res;
  el.onerror = rej;
  document.head.appendChild(el);
});
const tsReady = (async () => {
  try {
    const cfg = await (await fetch(API + '/')).json();
    if (!cfg || !cfg.turnstile_site_key) return;
    await loadScript('https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit');
    const box = document.getElementById('fbTurnstile');
    if (!box || !window.turnstile) return;
    box.hidden = false;
    tsWidget = window.turnstile.render(box, {
      sitekey: cfg.turnstile_site_key,
      language: 'ar',
      theme: 'light',
      appearance: 'interaction-only',
    });
  } catch {}
})();

document.querySelectorAll('#kindSeg button').forEach((b) => {
  b.addEventListener('click', () => {
    kind = b.dataset.kind;
    document.querySelectorAll('#kindSeg button').forEach((x) => x.classList.toggle('on', x === b));
  });
});

/* ---------- optional photos, up to five, compressed on the phone ---------- */
const MAX_SHOTS = 5;
const shots = [];
const shotsWrap = document.getElementById('fbShots');
const addTile = document.getElementById('fbAddShot');
const filesInput = document.getElementById('fbFiles');

async function compressShot(file) {
  const bitmap = await createImageBitmap(file);
  const maxSide = 1200;
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  let q = 0.85;
  let out = canvas.toDataURL('image/jpeg', q);
  while (out.length > 300000 && q > 0.4) { q -= 0.1; out = canvas.toDataURL('image/jpeg', q); }
  return out;
}

function renderShots() {
  shotsWrap.querySelectorAll('.fb-shot').forEach((n) => n.remove());
  shots.forEach((src, i) => {
    const box = document.createElement('div');
    box.className = 'fb-shot';
    box.innerHTML = `<img alt="صورة ${i + 1}" src="${src}"><button type="button" class="fb-shot__x" aria-label="إزالة الصورة"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12"/><path d="M18 6L6 18"/></svg></button>`;
    box.querySelector('button').addEventListener('click', () => { shots.splice(i, 1); renderShots(); });
    shotsWrap.insertBefore(box, addTile);
  });
  addTile.hidden = shots.length >= MAX_SHOTS;
}

addTile.addEventListener('click', () => filesInput.click());
filesInput.addEventListener('change', async () => {
  const room = MAX_SHOTS - shots.length;
  const files = [...filesInput.files].filter((f) => f.type.startsWith('image/')).slice(0, room);
  for (const f of files) {
    try { shots.push(await compressShot(f)); } catch {}
  }
  filesInput.value = '';
  renderShots();
});

const FIELDS = {
  fbName: (v) => (v.length < 3 ? 'اكتب الاسم بالكامل' : (v.length > 70 ? 'الاسم طويل جدًا' : '')),
  fbPhone: (v) => (/^01\d{9}$/.test(v) ? '' : 'رقم الموبايل يجب أن يبدأ بـ 01 ويتكوّن من 11 رقمًا'),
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
  btn.setAttribute('aria-busy', 'true');
  btn.textContent = 'جارٍ الإرسال…';
  try {
    const res = await fetch(API + '/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind,
        name: readField('fbName'),
        phone: readField('fbPhone').replace(/[\s-]/g, ''),
        order_no: readField('fbOrder').toUpperCase(),
        message: readField('fbMsg'),
        images: shots,
        turnstile: (tsWidget !== null && window.turnstile) ? (window.turnstile.getResponse(tsWidget) || '') : '',
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      if (data.error === 'turnstile_failed' && window.turnstile && tsWidget !== null) window.turnstile.reset(tsWidget);
      err.textContent = res.status === 429
        ? 'بعتها كتير، جرّب بعد شوية'
        : data.error === 'turnstile_failed'
          ? 'تعذّر التحقق من المتصفح، اعمل تحديث للصفحة وجرّب تاني'
          : 'تعذّر الإرسال، جرّب تاني';
      err.hidden = false;
      btn.disabled = false;
      btn.removeAttribute('aria-busy');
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
