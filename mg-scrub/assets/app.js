/* the QR helper is only needed when a code is shown or copied: load it on demand */
let qrLibPromise = null;
function loadQrLib() {
  if (window.MGQr) return Promise.resolve(window.MGQr);
  if (qrLibPromise) return qrLibPromise;
  qrLibPromise = new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'assets/qr.js';
    s.onload = () => res(window.MGQr);
    s.onerror = () => rej(new Error('qr'));
    document.head.appendChild(s);
  });
  return qrLibPromise;
}
/* MG SCRUB — student order page */
const API = 'https://ecu-scrubs-api.ecu-lms.workers.dev';
const STATUS = {
  pending: { label: 'جاري المراجعة', tone: 'pending' },
  paid: { label: 'تم التأكد من الدفع', tone: 'paid' },
  unpaid: { label: 'لم يتم استلام النقود', tone: 'unpaid' },
};
const statusOf = (o) => STATUS[o && o.status] || STATUS.pending;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

let lastQr = null;
let lastOrder = null;

/* ---------- toast ---------- */
let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('is-on'), 2600);
}

/* ---------- segmented controls ---------- */
$$('.seg').forEach((seg) => {
  const inputs = $$('input', seg);
  const thumb = seg.querySelector('.seg__thumb');
  const sync = () => {
    const idx = inputs.findIndex((i) => i.checked);
    seg.dataset.on = idx >= 0 ? '1' : '0';
    if (!thumb || idx < 0) return;
    const label = seg.querySelector('label[for="' + inputs[idx].id + '"]');
    if (!label) return;
    const w = label.offsetWidth;
    const rest = seg.clientWidth - 4 - w; /* where the thumb sits with right: 4px */
    thumb.style.setProperty('--seg-w', w + 'px');
    thumb.style.setProperty('--seg-x', (label.offsetLeft - rest) + 'px');
  };
  inputs.forEach((i) => i.addEventListener('change', sync));
  sync();
  window.addEventListener('resize', sync);
});

/* ---------- payment method: the transfer details appear only after a choice ---------- */
const METHOD_FIELD = {
  instapay: { label: 'الحساب المحوّل منه', ph: 'رقم هاتف أو بريد إلكتروني أو اسم مستخدم', mode: 'text' },
  wallet: { label: 'رقم المحفظة المحوّل منه', ph: '01xxxxxxxxx', mode: 'numeric' },
};
const methodOf = () => { const el = $('input[name="method"]:checked'); return el ? el.value : ''; };
function applyMethod() {
  const m = methodOf();
  const details = $('#payDetails');
  const cash = $('#payCashNote');
  const isTransfer = m === 'wallet' || m === 'instapay';
  if (details) details.hidden = !isTransfer;
  if (cash) cash.hidden = m !== 'cash';
  const input = $('#transfer');
  if (isTransfer && input) {
    const meta = METHOD_FIELD[m];
    const labelText = $('#transferLabelText');
    if (labelText) labelText.textContent = meta.label;
    input.placeholder = meta.ph;
    input.setAttribute('inputmode', meta.mode);
    input.value = input.value.replace(/\s/g, '');
  }
}
$$('input[name="method"]').forEach((i) => i.addEventListener('change', applyMethod));
window.addEventListener('pageshow', applyMethod);
applyMethod();

/* ---------- price ---------- */
const PRICES = { scrub: 1000, coat: 1300 };
function collectItems() {
  const items = [];
  const base = $('input[name="labcoat"]:checked');
  const size = $('input[name="size"]:checked');
  const sleeves = $('input[name="sleeves"]:checked');
  if (base && size && sleeves) items.push({ size: size.value, sleeves: sleeves.value, labcoat: base.value === 'true' });
  $$('[data-item]').forEach((row) => {
    const sz = row.querySelector('input[type=radio][name^="size-"]:checked');
    const sl = row.querySelector('input[type=radio][name^="sleeves-"]:checked');
    const lc = row.querySelector('input[type=radio][name^="labcoat-"]:checked');
    if (sz && sl && lc) items.push({ size: sz.value, sleeves: sl.value, labcoat: lc.value === 'true' });
  });
  return items;
}
function currentPrice() {
  const items = collectItems();
  if (!items.length) return null;
  return items.reduce((sum, it) => sum + (it.labcoat ? PRICES.coat : PRICES.scrub), 0);
}
/* payment plan: full amount now, or half now and half at pickup */
const planOf = () => { const el = $('input[name="pay_plan"]:checked'); return el ? el.value : ''; };
const planSplit = () => {
  const total = currentPrice();
  if (total === null) return null;
  const now = planOf() === 'half' ? Math.round(total / 2) : total;
  return { total, now, later: total - now };
};
function applyPlan() {
  const split = planSplit();
  const fmt = (n) => n.toLocaleString('en-US');
  $$('[data-plan-amt="full"]').forEach((el) => { el.innerHTML = split ? `${fmt(split.total)} <small>ج.م</small>` : '— <small>ج.م</small>'; });
  $$('[data-plan-amt="half"]').forEach((el) => { el.innerHTML = split ? `${fmt(Math.round(split.total / 2))} <small>ج.م الآن</small>` : '— <small>ج.م الآن</small>'; });
  $$('[data-plan-rest]').forEach((el) => { el.textContent = split ? fmt(split.total - Math.round(split.total / 2)) : '—'; });
  const sum = $('#planSum');
  if (sum) {
    const plan = planOf();
    if (!split || !plan) { sum.hidden = true; }
    else if (plan === 'half') { sum.hidden = false; sum.innerHTML = `تدفع الآن <b>${fmt(split.now)} ج.م</b> · والباقي <b>${fmt(split.later)} ج.م</b> عند الاستلام`; }
    else { sum.hidden = false; sum.innerHTML = `تدفع <b>${fmt(split.total)} ج.م</b> كاملة الآن`; }
  }
  const cnow = $('#checkoutNow');
  if (cnow) {
    if (split && planOf() === 'half' && split.later > 0) { cnow.hidden = false; cnow.innerHTML = `يتبقى عليك <b>${fmt(split.later)}</b> ج.م تُدفع عند الاستلام`; }
    else { cnow.hidden = true; cnow.innerHTML = ''; }
  }
}
$$('input[name="pay_plan"]').forEach((i) => i.addEventListener('change', () => renderPrice()));
function renderSummary() {
  const box = $('#picksum');
  if (!box) return;
  const size = (document.querySelector('input[name="size"]:checked') || {}).value || '';
  const sleeves = (document.querySelector('input[name="sleeves"]:checked') || {}).value || '';
  const coat = (document.querySelector('input[name="labcoat"]:checked') || {}).value === 'true';
  const rows = document.querySelectorAll('.itemcard').length;
  const count = rows + 1;
  const p = currentPrice();
  if (!size) { box.hidden = true; return; }
  box.hidden = false;
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  set('psSize', count > 1 ? 'متعددة' : size);
  set('psSleeves', sleeves === 'with' ? 'بأكمام' : 'بدون أكمام');
  set('psType', count > 1 ? 'مختلفة' : (coat ? 'سكرب + بالطو' : 'سكرب فقط'));
  set('psCount', String(count));
  set('psTotal', p === null ? '—' : `${p.toLocaleString('en-US')} ج.م`);
}

function renderPrice() {
  const p = currentPrice();
  $('#total').innerHTML = p === null ? '— <small>ج.م</small>' : `${p.toLocaleString('en-US')} <small>ج.م</small>`;
  applyPlan();
  renderSummary();
}
$$('input[name="labcoat"]').forEach((i) => i.addEventListener('change', renderPrice));
$$('input[name="size"]').forEach((i) => i.addEventListener('change', renderSummary));
$$('input[name="sleeves"]').forEach((i) => i.addEventListener('change', renderSummary));
renderPrice();

/* ---------- copy pay number ---------- */
const copyText = async (text) => {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {}
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand && document.execCommand('copy');
    ta.remove();
    return !!ok;
  } catch {
    return false;
  }
};
/* one handler for every copy button:
   data-copy-text holds the literal text to copy,
   data-copy holds the id of the element whose text to copy. */
const copyValueOf = (btn) => {
  if (btn.dataset.copyText != null) return btn.dataset.copyText.trim();
  const el = btn.dataset.copy ? document.getElementById(btn.dataset.copy) : null;
  return el ? el.textContent.trim() : '';
};
$$('[data-copy], [data-copy-text]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const v = copyValueOf(btn);
    if (!v || v === '—') return;
    try { await loadQrLib(); } catch {}
    if (!window.MGQr || !window.MGQr.copyText) {
      const ok = await copyText(v);
      toast(ok ? 'تم نسخ الرقم' : 'يُرجى نسخ الرقم يدويًا: ' + v);
      return;
    }
    const msg = btn.dataset.copyText != null
      ? 'تم نسخ الرقم'
      : btn.dataset.copy === 'oNo' ? 'تم نسخ رقم الطلب' : 'تم نسخ الرقم المرجعي';
    toast(await window.MGQr.copyText(v, msg));
  });
});

/* ---------- image pick + compress ---------- */
const upload = $('#upload');
const fileInput = $('#image');
let imageData = '';

async function compress(file) {
  const bitmap = await createImageBitmap(file);
  const maxSide = 1000;
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  let quality = 0.72;
  let out = canvas.toDataURL('image/jpeg', quality);
  while (out.length > 140000 && quality > 0.36) {
    quality -= 0.08;
    out = canvas.toDataURL('image/jpeg', quality);
  }
  let side = maxSide;
  while (out.length > 140000 && side > 420) {
    side = Math.round(side * 0.8);
    const scale2 = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.round(bitmap.width * scale2);
    canvas.height = Math.round(bitmap.height * scale2);
    const g2 = canvas.getContext('2d');
    g2.clearRect(0, 0, canvas.width, canvas.height);
    g2.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    out = canvas.toDataURL('image/jpeg', 0.6);
  }
  return out;
}

fileInput.addEventListener('change', async () => {
  const file = fileInput.files && fileInput.files[0];
  if (!file) return;
  if (!file.type.startsWith('image/')) return toast('يُرجى اختيار ملف صورة صالح (JPG أو PNG)');
  if (file.size > 15 * 1024 * 1024) return toast('حجم الصورة كبير جدًا، الحد الأقصى 15 ميجابايت');
  try {
    imageData = await compress(file);
    $('#preview').src = imageData;
    upload.classList.add('has-file');
    setError('image', '');
  } catch {
    toast(/heic|heif/i.test(file.type + file.name)
      ? 'صيغة HEIC غير مدعومة هنا، حوّل الصورة لـ JPG أو اختارها من الكاميرا مباشرة'
      : 'تعذّرت قراءة الصورة، يُرجى اختيار صورة JPG أو PNG أخرى');
  }
});

$('#clearImage').addEventListener('click', () => {
  imageData = '';
  fileInput.value = '';
  upload.classList.remove('has-file');
});

/* ---------- validation ---------- */
function setError(field, msg) {
  const wrap = $(`[data-field="${field}"]`);
  if (!wrap) return;
  wrap.classList.toggle('is-error', !!msg);
  const err = $('[data-err]', wrap);
  if (err) err.textContent = msg || '';
  const ctl = wrap.querySelector('input, select, textarea');
  if (ctl) {
    if (msg) ctl.setAttribute('aria-invalid', 'true');
    else ctl.removeAttribute('aria-invalid');
  }
}

function validate() {
  const v = (id) => ($(id) ? $(id).value.trim() : '');
  let ok = true;
  const fail = (f, m) => { setError(f, m); ok = false; };

  const nm = v('#name').trim().replace(/\s+/g, ' ');
  const NAME_RE = /^[\u0621-\u064AA-Za-z][\u0621-\u064AA-Za-z '\-]{2,69}$/;
  if (nm.length < 3) fail('name', 'يُرجى كتابة الاسم بالكامل');
  else if (!NAME_RE.test(nm)) fail('name', 'الاسم بالحروف العربية أو الإنجليزية فقط، بدون أرقام أو رموز');
  else setError('name', '');

  if (!/^01\d{9}$/.test(v('#phone').replace(/[\s-]/g, ''))) fail('phone', 'رقم الهاتف يجب أن يبدأ بـ 01 ويتكوّن من 11 رقمًا');
  else setError('phone', '');

  if (!/^(129250|129260)\d{3}$/.test(v('#code'))) fail('code', 'يُرجى إدخال الكود الجامعي الصحيح');
  else setError('code', '');

  if (!$('input[name="year"]:checked')) fail('year', 'اختيار الفرقة الدراسية');
  else setError('year', '');

  if (!$('input[name="size"]:checked')) fail('size', 'يُرجى اختيار المقاس');
  else setError('size', '');

  const plan = planOf();
  if (!plan) fail('payplan', 'اختر طريقة السداد');
  else setError('payplan', '');

  const method = methodOf();
  if (!method) fail('method', 'اختر وسيلة الدفع');
  else setError('method', '');

  const transfer = v('#transfer').replace(/\s/g, '');
  if (method === 'cash') setError('transfer', '');
  else if (method === 'wallet' && !/^01\d{9}$/.test(transfer)) fail('transfer', 'رقم المحفظة يجب أن يبدأ بـ 01 ويتكوّن من 11 رقمًا');
  else if (method === 'instapay' && !/^[A-Za-z0-9@._+-]{4,45}$/.test(transfer)) fail('transfer', 'يُرجى إدخال رقم هاتف أو بريد إلكتروني أو اسم مستخدم صحيح');
  else setError('transfer', '');

  if (method === 'cash') setError('image', '');
  else if (!imageData) fail('image', 'يُرجى إرفاق صورة إثبات التحويل');
  else setError('image', '');

  return ok;
}

/* ---------- report a code that is already taken ---------- */
$('#reportCode').addEventListener('click', async () => {
  const btn = $('#reportCode');
  const code = $('#code').value.trim().replace(/[\s-]/g, '');
  const phone = $('#phone').value.trim().replace(/[\s-]/g, '');
  btn.disabled = true;
  try {
    const res = await fetch(`${API}/api/orders/report`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, phone, note: '' }),
    });
    const data = await res.json();
    if (data.ok) {
      toast('تم إبلاغ الإدارة، وسنتواصل معك');
      btn.hidden = true;
    } else {
      toast('تعذّر إرسال البلاغ، يُرجى التواصل مع خدمة العملاء');
    }
  } catch {
    toast('تعذّر الاتصال، يُرجى المحاولة مرة أخرى');
  }
  btn.disabled = false;
});
$('#code').addEventListener('input', () => { $('#reportCode').hidden = true; });

/* ---------- Turnstile (only when the server publishes a site key) ---------- */
let tsWidget = null;
const loadScript = (src) => new Promise((res, rej) => {
  const el = document.createElement('script');
  el.src = src;
  el.onload = res;
  el.onerror = rej;
  document.head.appendChild(el);
});
let tsSiteKey = null;
let tsPromise = null;
/* nothing loads until the student opens the review sheet: keeps the first second clean */
function tsReady() {
  if (!tsPromise) {
    tsPromise = (async () => {
      try {
        const cfg = await (await fetch(API + '/')).json();
        if (!cfg || !cfg.turnstile_site_key) return;
        tsSiteKey = cfg.turnstile_site_key;
        await loadScript('https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit');
      } catch {}
    })();
  }
  return tsPromise;
}

/* the widget lives inside the review sheet, so it is rendered when that sheet opens:
   a widget rendered into a hidden container never issues a token. It stays invisible
   unless a challenge really needs the student; the server verifies the token. */
async function ensureTurnstile() {
  if (tsWidget !== null) return;
  try { await tsReady(); } catch {}
  if (!tsSiteKey || !window.turnstile) return;
  const box = $('#turnstile');
  if (!box || tsWidget !== null) return;
  box.hidden = false;
  try {
    tsWidget = window.turnstile.render(box, {
      sitekey: tsSiteKey,
      language: 'ar',
      theme: 'light',
      appearance: 'interaction-only',
    });
  } catch {}
}

/* ---------- form token and device id (spam protection, invisible to the student) ---------- */
const DEV_KEY = 'mgscrub_dev';
const deviceId = (() => {
  try {
    let v = localStorage.getItem(DEV_KEY);
    if (!v || v.length < 12) {
      v = window.crypto && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2);
      localStorage.setItem(DEV_KEY, v);
    }
    return v;
  } catch {
    return '';
  }
})();
let formToken = null;
let formTokenTs = 0;
const fetchFormToken = async () => {
  const r = await fetch(API + '/api/form-token', { cache: 'no-store' });
  const d = await r.json();
  if (!d || !d.ok || !d.token) throw new Error('token');
  formToken = d.token;
  formTokenTs = Number(String(d.token).split('.')[0]) || Date.now();
  return formToken;
};
const ensureFormToken = async () => {
  if (!formToken || Date.now() - formTokenTs > 20 * 60 * 1000) await fetchFormToken();
  const age = Date.now() - formTokenTs;
  if (age < 4300) await new Promise((r) => setTimeout(r, 4300 - age));
  return formToken;
};
/* the form token is requested on demand (review sheet / submit), not on page load */
setInterval(() => {
  if (formToken && Date.now() - formTokenTs > 10 * 60 * 1000) fetchFormToken().catch(() => {});
}, 5 * 60 * 1000);

/* ---------- submit ---------- */
const form = $('#orderForm');

const buildPayload = () => ({
  name: $('#name').value.trim(),
  phone: $('#phone').value.trim(),
  code: $('#code').value.trim(),
  year: $('input[name="year"]:checked').value,
  size: $('input[name="size"]:checked').value,
  sleeves: $('input[name="sleeves"]:checked').value,
  labcoat: $('input[name="labcoat"]:checked').value === 'true',
  items: collectItems(),
  pay_plan: planOf(),
  method: methodOf(),
  transfer: methodOf() === 'cash' ? '' : $('#transfer').value.trim(),
  image: methodOf() === 'cash' ? '' : imageData,
});

/* ---------- review sheet ---------- */
const review = $('#review');
let reviewOpen = false;

const fillReview = () => {
  const p = buildPayload();
  const year = p.year === '1' ? 'الفرقة الأولى' : 'الفرقة الثانية';
  $('#rvName').textContent = p.name;
  $('#rvPhone').textContent = p.phone;
  $('#rvCode').textContent = p.code;
  $('#rvYear').textContent = year;
  $('#rvSize').textContent = p.size;
  $('#rvSleeves').textContent = p.sleeves === 'with' ? 'بأكمام' : 'بدون أكمام';
  const itemText = (it) => `${it.size} · ${it.sleeves === 'with' ? 'بأكمام' : 'بدون أكمام'} · ${it.labcoat ? 'سكرب + بالطو' : 'سكرب فقط'}`;
  $('#rvItems').textContent = (p.items && p.items.length ? p.items : [{ size: p.size, sleeves: p.sleeves, labcoat: p.labcoat }]).map(itemText).join('  +  ');
  const methodLabels = { instapay: 'إنستاباي', wallet: 'محفظة إلكترونية', cash: 'نقدي (يُدفع عند الطلب)' };
  const methodKeys = { instapay: 'الحساب المحوّل منه', wallet: 'رقم المحفظة المحوّل منه', cash: 'الدفع' };
  const split = planSplit();
  const fmtN = (n) => `${Number(n).toLocaleString('en-US')} ج.م`;
  $('#rvPlan').textContent = p.pay_plan === 'half' ? 'ديبوزيت نصف المبلغ' : p.pay_plan === 'full' ? 'المبلغ كامل' : '—';
  $('#rvNow').textContent = split ? fmtN(split.now) : '—';
  const laterRow = $('#rvLaterRow');
  if (laterRow) laterRow.hidden = p.pay_plan !== 'half';
  $('#rvLater').textContent = split ? fmtN(split.later) : '—';
  $('#rvMethod').textContent = methodLabels[p.method] || '—';
  const rvK = $('#rvTransferK');
  if (rvK) rvK.textContent = methodKeys[p.method] || 'الحساب المحوّل منه';
  $('#rvTransfer').textContent = p.method === 'cash' ? 'يُدفع نقدًا عند الطلب' : (p.transfer || '—');
  const proofGroup = $('#rvProofGroup');
  if (proofGroup) proofGroup.hidden = p.method === 'cash' || !p.image;
  $('#rvTotal').textContent = currentPrice().toLocaleString('en-US') + ' ج.م';
  $('#rvTotalTop').textContent = $('#rvTotal').textContent;
  const img = $('#rvImg');
  if (p.image) { img.src = p.image; img.hidden = false; }
  else { img.hidden = true; }
};

const openReview = () => {
  fillReview();
  review.hidden = false;
  if (typeof ensureTurnstile === 'function') ensureTurnstile();
  document.body.style.overflow = 'hidden';
  requestAnimationFrame(() => review.classList.add('is-open'));
  reviewOpen = true;
  const send = $('#rvSend');
  send.disabled = false;
  send.textContent = 'تأكيد وإرسال';
  const sheetEl = document.querySelector('.review__sheet');
  const bodyEl = document.querySelector('.review__body');
  /* the sheet keeps its scroll position between opens, and the verification widget
     can scroll itself into view a moment after it appears: hold the sheet at the top
     for the first moment so the total and the student's data are always in view,
     and let go the instant the student touches the sheet. */
  if (bodyEl) {
    bodyEl.scrollTop = 0;
    let guardUntil = Date.now() + 1600;
    const release = () => { guardUntil = 0; };
    ['pointerdown', 'touchstart', 'wheel'].forEach((ev) => document.addEventListener(ev, release, { once: true, passive: true }));
    const pin = () => { if (Date.now() < guardUntil && bodyEl.scrollTop !== 0) bodyEl.scrollTop = 0; };
    bodyEl.addEventListener('scroll', pin, { passive: true });
    setTimeout(() => { guardUntil = 0; bodyEl.removeEventListener('scroll', pin); }, 1700);
  }
  if (sheetEl) { try { sheetEl.focus({ preventScroll: true }); } catch { sheetEl.focus(); } }
};

/* keep keyboard focus inside the dialog while it is open */
document.addEventListener('keydown', (e) => {
  if (!reviewOpen || e.key !== 'Tab') return;
  const sheetEl = document.querySelector('.review__sheet');
  if (!sheetEl) return;
  const f = [...sheetEl.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')]
    .filter((el) => !el.disabled && el.offsetParent !== null);
  if (!f.length) return;
  const first = f[0];
  const last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
});

const closeReview = () => {
  if (!reviewOpen) return;
  review.classList.remove('is-open');
  reviewOpen = false;
  document.body.style.overflow = '';
  setTimeout(() => { review.hidden = true; }, 260);
  const btn = $('#submitBtn');
  if (btn) btn.focus();
};

review.addEventListener('click', (e) => {
  if (e.target.closest('[data-close]')) closeReview();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && reviewOpen) closeReview();
});

form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!validate()) {
    const first = $('.is-error');
    if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }
  openReview();
});

async function submitOrder() {
  const btn = $('#rvSend');
  btn.disabled = true;
  btn.setAttribute('aria-busy', 'true');
  btn.classList.add('is-loading');
  btn.textContent = 'جارٍ الإرسال…';
  const payload = buildPayload();
  const hpEl = $('#hp');
  payload.website = hpEl ? hpEl.value : '';
  // the widget is loaded lazily, so make sure it is ready (and has a token) before sending
  try {
    await ensureTurnstile();
    for (let i = 0; i < 20 && tsWidget !== null && window.turnstile && !window.turnstile.getResponse(tsWidget); i++) {
      await new Promise((r) => setTimeout(r, 150));
    }
  } catch {}
  if (tsWidget !== null && window.turnstile) payload.turnstile = window.turnstile.getResponse(tsWidget);
  try {
    payload.form_token = await ensureFormToken();
  } catch {
    btn.disabled = false;
    btn.removeAttribute('aria-busy');
    btn.classList.remove('is-loading');
    btn.textContent = 'تأكيد وإرسال';
    toast('تعذّر الاتصال، يُرجى المحاولة مرة أخرى');
    return;
  }

  try {
    const res = await fetch(`${API}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Device-Id': deviceId },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      btn.disabled = false;
      btn.removeAttribute('aria-busy');
      btn.textContent = 'تأكيد وإرسال';
      if (data.errors) {
        closeReview();
        Object.entries(data.errors).forEach(([k, m]) => setError(k, m));
        toast('يُرجى مراجعة الحقول المطلوبة');
      } else if (data.error === 'code_used_today') {
        closeReview();
        const existing = (data.existing && data.existing.no) || '';
        const msg = (data.errors && data.errors.code) || ('هذا الكود الجامعي مسجَّل اليوم في الطلب ' + existing);
        setError('code', msg);
        toast('الكود مسجَّل اليوم بالفعل');
        const box = document.querySelector('[data-field="code"]');
        if (box) {
          let link = document.getElementById('openExisting');
          if (!link) {
            link = document.createElement('a');
            link.id = 'openExisting';
            link.className = 'btn btn--ghost btn--sm';
            link.style.marginTop = '8px';
            link.textContent = 'افتح طلبي الحالي';
            box.appendChild(link);
          }
          link.href = 'order?find=1&phone=' + encodeURIComponent($('#phone').value.trim()) + '&code=' + encodeURIComponent($('#code').value.trim());
          link.hidden = false;
          box.scrollIntoView({ block: 'center' });
        }
      } else if (data.error === 'code_used') {
        closeReview();
        setError('code', 'هذا الكود الجامعي مسجَّل بطلب سابق، ولا يُسمح بأكثر من طلب واحد لكل كود');
        toast('هذا الكود الجامعي مسجَّل بطلب سابق');
        const rb = $('#reportCode');
        if (rb) rb.hidden = false;
        document.querySelector('[data-field="code"]').scrollIntoView({ block: 'center' });
      } else if (data.error === 'turnstile_failed') {
        toast('تعذّر التحقق من المتصفح، يُرجى إعادة المحاولة');
        if (window.turnstile && tsWidget !== null) window.turnstile.reset(tsWidget);
      } else if (data.error === 'service_busy') {
        toast(data.message || 'الخدمة مشغولة، جرّب بعد قليل');
      } else if (data.error === 'rate_limited') {
        const retry = data.retry_after || data.retryAfter;
        toast(res.status === 429 && !retry
          ? 'الخدمة مشغولة، جرّب بعد قليل'
          : 'تجاوزت عدد المحاولات المسموح به، يُرجى المحاولة لاحقًا');
      } else if (data.error === 'form_expired' || data.error === 'too_fast' || data.error === 'rejected') {
        fetchFormToken().catch(() => {});
        toast(data.message || 'انتهت صلاحية الصفحة، اعمل تحديث للصفحة وجرّب تاني.');
      } else {
        toast('تعذّر إرسال الطلب، يُرجى المحاولة مرة أخرى');
      }
      return;
    }

    $('#oNo').textContent = data.order.no;
    $('#oRef').textContent = data.order.ref;
    lastQr = data.qr;
    lastOrder = data.order;
    const box = $('#qrBox');
    try { await loadQrLib(); } catch {}
    const cv = window.MGQr.canvas(data.qr, 720);
    cv.className = 'qr__canvas';
    cv.setAttribute('aria-label', 'رمز التحقق');
    box.innerHTML = '';
    box.appendChild(cv);
    try {
      localStorage.setItem('mgscrub_track', JSON.stringify({ code: payload.code, no: data.order.no, ref: data.order.ref, at: Date.now() }));
    } catch {}

    closeReview();
    form.hidden = true;
    document.body.classList.add('is-done');
    const s = $('#success');
    s.hidden = false;
    window.scrollTo({ top: 0, behavior: 'auto' });
  } catch {
    toast('تعذّر الاتصال بالشبكة، يُرجى التحقق من الاتصال');
    btn.disabled = false;
    btn.removeAttribute('aria-busy');
    btn.classList.remove('is-loading');
    btn.textContent = 'تأكيد وإرسال';
  }
}

$('#rvSend').addEventListener('click', submitOrder);

/* clear a field error as soon as it is edited */
$$('.input').forEach((el) => {
  el.addEventListener('input', () => {
    const wrap = el.closest('[data-field]');
    if (wrap && wrap.classList.contains('is-error')) setError(wrap.dataset.field, '');
  });
});


/* ---------- save the QR and the card ---------- */
$('#saveQr').addEventListener('click', async () => {
  if (!lastQr || !lastOrder) return toast('يُرجى إرسال الطلب أولًا');
  const st = statusOf(lastOrder);
  toast('جارٍ تجهيز الصور…');
  try { await loadQrLib(); } catch {}
  await window.MGQr.save(lastQr, lastOrder, st.label, st.tone, toast);
});

/* ---------- share the store ---------- */
const shareBtn = $('#shareStore');
if (shareBtn) {
  const SHARE_URL = location.origin + '/';
  const SHARE_TEXT = 'سكراب التمريض من MG SCRUB — المقاسات من S لـ 3XL والاستلام من الكلية. اطلب من هنا: ' + SHARE_URL;
  shareBtn.addEventListener('click', async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: 'MG SCRUB', text: SHARE_TEXT, url: SHARE_URL });
        return;
      }
    } catch {}
    try {
      await navigator.clipboard.writeText(SHARE_TEXT);
      toast('تم نسخ رابط المتجر، ابعته لأصحابك');
    } catch {
      toast('انسخ الرابط من شريط العنوان وابعته لأصحابك');
    }
  });
}


/* ---------- aggregate counters: page opens and order completions, no cookies, no identifiers ---------- */
try {
  fetch(API + '/api/metrics', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ event: 'view' }), keepalive: true }).catch(() => {});
} catch {}

/* ---------- install as an app ---------- */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
}

/* ---------- more than one item ---------- */
let extraSeq = 1;
const chip = (name, value, label, checked) =>
  `<label class="chip"><input type="radio" name="${name}" value="${value}"${checked ? ' checked' : ''}><span>${label}</span></label>`;

function addItemRow() {
  const n = ++extraSeq;
  const row = document.createElement('div');
  row.dataset.item = String(n);
  row.className = 'itemcard';
  row.innerHTML = `
    <div class="itemcard__head">
      <b>قطعة ${n}</b>
      <button class="btn btn--ghost btn--sm" type="button" data-remove="${n}">حذف القطعة</button>
    </div>
    <div class="field">
      <label>المقاس</label>
      <div class="chips" role="radiogroup" aria-label="المقاس">${['S','M','L','XL','2XL','3XL'].map((v) => chip(`size-${n}`, v, v, v === 'L')).join('')}</div>
    </div>
    <div class="field">
      <label>الأكمام</label>
      <div class="chips chips--two" role="radiogroup" aria-label="الأكمام">${chip(`sleeves-${n}`, 'with', 'بأكمام', false)}${chip(`sleeves-${n}`, 'without', 'بدون أكمام', true)}</div>
    </div>
    <div class="field">
      <label>الطلب</label>
      <div class="chips chips--two" role="radiogroup" aria-label="نوع القطعة">${chip(`labcoat-${n}`, 'true', 'سكرب + بالطو · 1,300', true)}${chip(`labcoat-${n}`, 'false', 'سكرب فقط · 1,000', false)}</div>
    </div>`;
  $('#extraItems').appendChild(row);
  row.querySelectorAll('input').forEach((i) => i.addEventListener('change', renderPrice));
  row.querySelector('[data-remove]').addEventListener('click', () => { row.remove(); renderPrice(); });
  renderPrice();
}

const addBtn = $('#addItem');
if (addBtn) {
  addBtn.addEventListener('click', () => {
    if ($$('[data-item]').length >= 4) return toast('الحد الأقصى 5 قطع في الطلب الواحد');
    addItemRow();
  });
}

