/* MG SCRUB — admin panel */
const API = 'https://ecu-scrubs-api.ecu-lms.workers.dev';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

let token = sessionStorage.getItem('mg_admin_token') || '';
let orders = [];
let filter = 'all';

const BADGE = {
  pending: { cls: 'badge--pending', label: 'جاري المراجعة' },
  paid: { cls: 'badge--paid', label: 'تم التأكد من الدفع' },
  unpaid: { cls: 'badge--unpaid', label: 'لم يتم استلام النقود' },
};
const badgeOf = (o) => BADGE[o && o.status] || BADGE.pending;

const EDIT_LABEL = {
  year: 'الفرقة', size: 'المقاس', sleeves: 'الأكمام', labcoat: 'نوع الطلب',
  method: 'طريقة الدفع', transfer: 'رقم التحويل', phone: 'الهاتف', image: 'صورة التحويل',
};
const editVal = (field, v) => {
  if (field === 'image') return 'صورة جديدة';
  if (field === 'year') return { 1: 'الفرقة الأولى', 2: 'الفرقة الثانية' }[v] || '—';
  if (field === 'sleeves') return v === 'with' ? 'بأكمام' : 'بدون أكمام';
  if (field === 'labcoat') return v === true || v === 'true' ? 'سكرب + بالطو' : 'سكرب فقط';
  if (field === 'method') return v === 'wallet' ? 'محفظة إلكترونية' : v === 'instapay' ? 'إنستاباي' : '—';
  return v == null || v === '' ? '—' : String(v);
};

let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('is-on'), 2600);
}

const fmt = (iso) => {
  if (!iso) return '—';
  try { return new Date(iso).toLocaleString('ar-EG-u-nu-latn', { timeZone: 'Africa/Cairo', dateStyle: 'medium', timeStyle: 'short' }); }
  catch { return iso; }
};

async function api(path, opts = {}) {
  const res = await fetch(API + path, {
    ...opts,
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token, ...(opts.headers || {}) },
  });
  if (res.status === 401) { logout(true); throw new Error('unauthorized'); }
  return res.json();
}

/* ---------- auth ---------- */
function showAuth() {
  $('#authView').hidden = false;
  $('#dashView').hidden = true;
}
function showDash() {
  $('#authView').hidden = true;
  $('#dashView').hidden = false;
}
function logout(silent) {
  token = '';
  sessionStorage.removeItem('mg_admin_token');
  showAuth();
  if (!silent) toast('تم تسجيل الخروج');
}

$('#loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = $('#loginBtn');
  const err = $('#loginErr');
  err.textContent = '';
  btn.disabled = true;
  btn.textContent = 'جارٍ الدخول…';
  try {
    const res = await fetch(`${API}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: $('#password').value }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      if (data.error === 'locked') err.textContent = `تجاوزت عدد المحاولات المسموح به. يُرجى الانتظار ${Math.ceil((data.retry_after || 60) / 60)} دقيقة.`;
      else if (data.error === 'not_configured') err.textContent = 'لم تُعيَّن كلمة المرور بعد.';
      else err.textContent = 'كلمة المرور غير صحيحة.';
      return;
    }
    token = data.token;
    sessionStorage.setItem('mg_admin_token', token);
    $('#password').value = '';
    showDash();
    load();
  } catch {
    err.textContent = 'تعذّر الاتصال بالخادم.';
  } finally {
    btn.disabled = false;
    btn.textContent = 'دخول';
  }
});

$('#logout').addEventListener('click', () => logout(false));

/* ---------- data ---------- */
async function load() {
  const box = $('#orders');
  box.innerHTML = '<div class="sk"></div><div class="sk"></div><div class="sk"></div>';
  try {
    const data = await api('/api/admin/orders');
    orders = data.orders || [];
    $('#lastSync').textContent = 'آخر تحديث · ' + fmt(new Date().toISOString());
    render();
  } catch {
    box.innerHTML = '<div class="empty">تعذّر تحميل الطلبات</div>';
  }
}

function render() {
  const wait = orders.filter((o) => !o.status || o.status === 'pending').length;
  const paid = orders.filter((o) => o.status === 'paid').length;
  const unpaid = orders.filter((o) => o.status === 'unpaid').length;
  $('#stWait').textContent = wait;
  $('#stPaid').textContent = paid;
  $('#stUnpaid').textContent = unpaid;
  $('#stTotal').textContent = orders.length;

  const list = orders.filter((o) => filter === 'all' || (o.status || 'pending') === filter);
  const box = $('#orders');
  if (!list.length) {
    box.innerHTML = '<div class="empty">لا توجد طلبات في هذا القسم</div>';
    return;
  }
  box.innerHTML = '';
  list.forEach((o, i) => {
    const el = document.createElement('button');
    el.className = 'order';
    el.type = 'button';
    el.innerHTML = `
      <span class="order__main">
        <span class="order__name">${esc(o.name)}</span>
        <span class="order__meta">${esc(o.size)} · ${o.labcoat ? 'سكرب + بالطو' : 'سكرب فقط'} · ${fmt(o.created_at)}${o.updated_at ? ' · عُدّل' : ''}</span>
      </span>
      <span class="order__side">
        <span class="order__no">${esc(o.no)}</span>
        <span class="order__price">${Number(o.price).toLocaleString('en-US')} ج.م</span>
      </span>
      <span class="order__badges"><span class="badge ${badgeOf(o).cls}">${badgeOf(o).label}</span>${o.delivered_at ? '<span class="badge badge--delivered">تم التسليم</span>' : ''}</span>
    `;
    el.addEventListener('click', () => openSheet(o.no));
    box.appendChild(el);
  });
}

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

$$('.filter[data-filter]').forEach((b) => {
  b.addEventListener('click', () => {
    $$('.filter[data-filter]').forEach((x) => x.classList.toggle('is-on', x === b));
    filter = b.dataset.filter;
    render();
  });
});
$('#refresh').addEventListener('click', load);

/* ---------- detail sheet ---------- */
const sheetWrap = $('#sheetWrap');
const sheet = $('#sheet');

function closeSheet() {
  sheetWrap.classList.remove('is-on');
  document.body.style.overflow = '';
}
sheetWrap.addEventListener('click', (e) => { if (e.target === sheetWrap) closeSheet(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });

async function openSheet(no) {
  sheet.innerHTML = '<div class="sheet__bar"></div><div class="sk" style="height:220px"></div>';
  sheetWrap.classList.add('is-on');
  document.body.style.overflow = 'hidden';
  try {
    const data = await api('/api/admin/orders/' + encodeURIComponent(no));
    const o = data.order;
    const paid = o.status === 'paid';
    sheet.innerHTML = `
      <div class="sheet__bar"></div>
      <div class="sheet__head">
        <h2>${esc(o.no)}</h2>
        <button class="sheet__close" id="closeSheet" aria-label="إغلاق">✕</button>
      </div>
      <span class="badge ${badgeOf(o).cls}">${badgeOf(o).label}</span>
      ${o.delivered_at ? '<span class="badge badge--delivered">تم التسليم</span>' : ''}
      <img class="sheet__img" src="${o.image || ''}" alt="إثبات التحويل">
      <div class="kv">
        <div><dt>الطالب</dt><dd>${esc(o.name)}</dd></div>
        <div><dt>الكود الجامعي</dt><dd class="mono">${esc(o.code)}</dd></div>
        <div><dt>الهاتف</dt><dd class="mono" dir="ltr">${esc(o.phone)}</dd></div>
        <div><dt>الفرقة</dt><dd>${esc({1:'الأولى',2:'الثانية'}[o.year] || o.year)}</dd></div>
        <div><dt>المقاس</dt><dd>${esc(o.size)}</dd></div>
        <div><dt>الأكمام</dt><dd>${o.sleeves === 'with' ? 'بأكمام' : 'بدون أكمام'}</dd></div>
        <div><dt>الطلب</dt><dd>${o.labcoat ? 'سكرب + بالطو' : 'سكرب فقط'}</dd></div>
        <div><dt>الإجمالي</dt><dd>${Number(o.price).toLocaleString('en-US')} ج.م</dd></div>
        <div class="wide"><dt>الدفع</dt><dd>${o.method === 'wallet' ? 'محفظة إلكترونية' : 'إنستاباي'} · من <span class="mono" dir="ltr">${esc(o.transfer)}</span></dd></div>
      </div>
      ${(o.edits && o.edits.length) ? `<div class="edits">
        <b>تعديلات الطالب (${o.edits.length})</b>
        ${o.edits.map((e) => `<div class="edits__row">
          <span>${fmt(e.at)}</span>
          <ul>${e.changes.map((c) => `<li><i>${EDIT_LABEL[c.field] || c.field}</i> ${esc(editVal(c.field, c.from))} ← ${esc(editVal(c.field, c.to))}</li>`).join('')}</ul>
        </div>`).join('')}
      </div>` : ''}
      <div class="sheet__actions">
        <button class="btn" id="setPaid"${paid ? ' disabled' : ''}>تأكيد استلام الدفع</button>
        <button class="btn btn--danger" id="setUnpaid"${o.status === 'unpaid' ? ' disabled' : ''}>لم يتم استلام النقود</button>
        ${o.status && o.status !== 'pending' ? '<button class="btn btn--ghost" id="setPending">إرجاع إلى جاري المراجعة</button>' : ''}
        ${o.delivered_at
          ? '<button class="btn btn--ghost" id="toggleDeliver">إلغاء تسجيل التسليم</button>'
          : '<button class="btn btn--ghost" id="toggleDeliver">تم التسليم</button>'}
      </div>
      <p class="sheet__time">${paid ? 'تم التأكيد · ' + fmt(o.paid_at) : 'أُرسل · ' + fmt(o.created_at)}</p>
    `;
    $('#closeSheet').addEventListener('click', closeSheet);
    const setStatus = async (status, okMsg) => {
      document.querySelectorAll('.sheet__actions .btn').forEach((b) => { b.disabled = true; });
      try {
        await api(`/api/admin/orders/${encodeURIComponent(o.no)}/status`, {
          method: 'POST',
          body: JSON.stringify({ status }),
        });
        toast(okMsg);
        closeSheet();
        load();
      } catch {
        toast('تعذّر حفظ التغييرات');
        document.querySelectorAll('.sheet__actions .btn').forEach((b) => { b.disabled = false; });
      }
    };
    const bPaid = $('#setPaid');
    const bUnpaid = $('#setUnpaid');
    const bPending = $('#setPending');
    if (bPaid) bPaid.addEventListener('click', () => setStatus('paid', 'تم التأكد من استلام الدفع'));
    if (bUnpaid) bUnpaid.addEventListener('click', () => setStatus('unpaid', 'سُجّل أن النقود لم تُستلم'));
    if (bPending) bPending.addEventListener('click', () => setStatus('pending', 'أُعيد الطلب إلى جاري المراجعة'));
    const bDeliver = $('#toggleDeliver');
    if (bDeliver) bDeliver.addEventListener('click', async () => {
      const wantDelivered = !o.delivered_at;
      bDeliver.disabled = true;
      bDeliver.textContent = 'جارٍ الحفظ…';
      try {
        const res = await api(`/api/admin/orders/${encodeURIComponent(o.no)}/deliver`, {
          method: 'POST',
          body: JSON.stringify({ delivered: wantDelivered }),
        });
        if (!res.ok) throw new Error('failed');
        toast(wantDelivered ? 'تم تسجيل تسليم الطلب' : 'أُلغي تسجيل التسليم');
        closeSheet();
        load();
      } catch {
        toast('تعذّر حفظ التسليم');
        bDeliver.disabled = false;
        bDeliver.textContent = wantDelivered ? 'تم التسليم' : 'إلغاء تسجيل التسليم';
      }
    });
  } catch {
    sheet.innerHTML = '<div class="sheet__bar"></div><div class="empty">تعذّر تحميل الطلب</div>';
  }
}


/* ---------- boot ---------- */
if (token) { showDash(); load(); } else { showAuth(); }

/* ---------- scan & find ---------- */
const scanView = $('#scanView');
const findView = $('#findView');
const video = $('#scanVideo');
const scanHint = $('#scanHint');
const scanResult = $('#scanResult');
const findResult = $('#findResult');

let stream = null;
let scanTimer = null;
let detector = null;
let scanCanvas = null;
let jsqrPromise = null;
let scanning = false;
let cardTimer = null;

const loadJsQr = () => {
  if (window.jsQR) return Promise.resolve(window.jsQR);
  if (jsqrPromise) return jsqrPromise;
  jsqrPromise = new Promise((resolve, reject) => {
    const el = document.createElement('script');
    el.src = 'assets/jsqr.min.js';
    el.onload = () => resolve(window.jsQR);
    el.onerror = () => reject(new Error('jsqr'));
    document.head.appendChild(el);
  });
  return jsqrPromise;
};

const stopCamera = () => {
  scanning = false;
  clearTimeout(scanTimer);
  scanTimer = null;
  if (stream) {
    stream.getTracks().forEach((t) => t.stop());
    stream = null;
  }
  if (video) video.srcObject = null;
};

const deliverBadge = (o) => (o && o.delivered_at
  ? '<span class="badge badge--delivered">تم التسليم</span>'
  : '<span class="badge badge--undelivered">لم يُسلَّم</span>');

function orderCard(o, host) {
  const paid = o.status === 'paid';
  const delivered = !!o.delivered_at;
  host.hidden = false;
  host.innerHTML = `
    <div class="deliver-card">
      <h3>
        <span>${esc(o.name)}</span>
        <span class="badges">${badgeOf(o).cls ? `<span class="badge ${badgeOf(o).cls}">${badgeOf(o).label}</span>` : ''}${deliverBadge(o)}</span>
      </h3>
      <dl class="rows">
        <div><dt>رقم الطلب</dt><dd class="mono">${esc(o.no)}</dd></div>
        <div><dt>الرقم المرجعي</dt><dd class="mono">${esc(o.ref)}</dd></div>
        <div><dt>الكود الجامعي</dt><dd class="mono">${esc(o.code)}</dd></div>
        <div><dt>الهاتف</dt><dd class="mono"><a href="tel:${esc(o.phone)}" dir="ltr">${esc(o.phone)}</a></dd></div>
        <div><dt>الفرقة</dt><dd>${esc(editVal('year', o.year))}</dd></div>
        <div><dt>المقاس</dt><dd>${esc(o.size)}</dd></div>
        <div><dt>الأكمام</dt><dd>${esc(editVal('sleeves', o.sleeves))}</dd></div>
        <div><dt>نوع الطلب</dt><dd>${esc(editVal('labcoat', o.labcoat))}</dd></div>
        <div><dt>الإجمالي</dt><dd>${Number(o.price).toLocaleString('en-US')} ج.م</dd></div>
        <div><dt>طريقة الدفع</dt><dd>${esc(editVal('method', o.method))}</dd></div>
      </dl>
      ${!paid ? '<p class="warn">هذا الطلب لم يُؤكَّد استلام دفعه بعد. يُرجى التحقق قبل التسليم.</p>' : ''}
      ${delivered ? `<p class="ok">تم تسجيل التسليم في ${fmt(o.delivered_at)}</p>` : ''}
      <div class="actions">
        ${delivered
          ? '<button class="btn btn--ghost" type="button" data-undo>إلغاء تسجيل التسليم</button>'
          : '<button class="btn" type="button" data-deliver>تم التسليم</button>'}
      </div>
    </div>
  `;
  const deliver = host.querySelector('[data-deliver]');
  const undo = host.querySelector('[data-undo]');
  if (deliver) deliver.addEventListener('click', () => markDelivered(o, true, deliver));
  if (undo) undo.addEventListener('click', () => markDelivered(o, false, undo));
}

async function markDelivered(o, delivered, btn) {
  btn.disabled = true;
  btn.textContent = 'جارٍ الحفظ…';
  try {
    const data = await api(`/api/admin/orders/${encodeURIComponent(o.no)}/deliver`, {
      method: 'POST',
      body: JSON.stringify({ delivered }),
    });
    if (!data.ok) throw new Error('failed');
    toast(delivered ? 'تم تسجيل تسليم الطلب' : 'أُلغي تسجيل التسليم');
    o.delivered_at = data.order.delivered_at;
    const host = (scanResult.hidden ? findResult : scanResult);
    orderCard(o, host);
    load();
  } catch {
    toast('تعذّر حفظ التسليم');
    btn.disabled = false;
    btn.textContent = delivered ? 'تم التسليم' : 'إلغاء تسجيل التسليم';
  }
}

async function handleCode(text) {
  if (!text) return;
  stopCamera();
  scanHint.textContent = 'جارٍ التحقق من الرمز…';
  try {
    const data = await api('/api/admin/scan', { method: 'POST', body: JSON.stringify({ url: text }) });
    if (!data.ok) {
      const msg = data.error === 'not_our_code' ? 'هذا الرمز ليس رمز طلب من المتجر'
        : data.error === 'bad_signature' ? 'الرمز غير صالح أو تم التلاعب به'
        : 'لا يوجد طلب مطابق لهذا الرمز';
      scanHint.textContent = msg;
      scanResult.hidden = true;
      return;
    }
    scanHint.textContent = 'تم قراءة الرمز';
    scanView.classList.add('is-result');
    orderCard(data.order, scanResult);
    const again = document.createElement('button');
    again.type = 'button';
    again.className = 'btn btn--ghost';
    again.style.marginTop = '10px';
    again.textContent = 'مسح طلب آخر';
    again.addEventListener('click', () => { scanResult.hidden = true; scanView.classList.remove('is-result'); startCamera(); });
    scanResult.appendChild(again);
  } catch {
    scanHint.textContent = 'تعذّر التحقق، يُرجى المحاولة مرة أخرى';
  }
}

const SCAN_W = 640;

async function scanLoop() {
  if (!scanning) return;
  if (document.hidden) { scanTimer = setTimeout(scanLoop, 400); return; }
  try {
    if (detector) {
      const codes = await detector.detect(video);
      if (codes && codes.length && codes[0].rawValue) return handleCode(codes[0].rawValue);
    } else if (window.jsQR && video.readyState >= 2 && video.videoWidth) {
      const vw = video.videoWidth, vh = video.videoHeight;
      const scale = Math.min(1, SCAN_W / vw);
      const w = Math.round(vw * scale), h = Math.round(vh * scale);
      if (!scanCanvas) scanCanvas = document.createElement('canvas');
      scanCanvas.width = w; scanCanvas.height = h;
      const g = scanCanvas.getContext('2d', { willReadFrequently: true });
      g.drawImage(video, 0, 0, w, h);
      const img = g.getImageData(0, 0, w, h);
      const res = window.jsQR(img.data, w, h, { inversionAttempts: 'dontInvert' });
      if (res && res.data) return handleCode(res.data);
    }
  } catch {}
  scanTimer = setTimeout(scanLoop, detector ? 140 : 170);
}

async function startCamera() {
  scanResult.hidden = true;
  scanView.classList.remove('is-result');
  scanHint.textContent = 'جارٍ تشغيل الكاميرا…';
  const tries = [
    { video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false },
    { video: { facingMode: 'environment' }, audio: false },
    { video: true, audio: false },
  ];
  let got = null;
  for (const c of tries) {
    try { got = await navigator.mediaDevices.getUserMedia(c); break; } catch {}
  }
  if (!got) {
    scanHint.textContent = 'تعذّر تشغيل الكاميرا. يمكنك التقاط صورة للرمز من الزر أدناه.';
    return;
  }
  stream = got;
  video.srcObject = stream;
  video.setAttribute('playsinline', '');
  try { await video.play(); } catch {}
  if ('BarcodeDetector' in window) {
    try { detector = new window.BarcodeDetector({ formats: ['qr_code'] }); }
    catch { try { detector = new window.BarcodeDetector(); } catch { detector = null; } }
  }
  if (!detector) {
    scanHint.textContent = 'جارٍ تجهيز الماسح…';
    try { await loadJsQr(); } catch {}
  }
  scanHint.textContent = 'وجّه الكاميرا نحو رمز الطلب، وسيُفتح تلقائيًا';
  scanning = true;
  scanLoop();
}

function openScan() {
  findView.hidden = true;
  scanView.hidden = false;
  scanResult.hidden = true;
  document.body.style.overflow = 'hidden';
  startCamera();
}

function closeScan() {
  stopCamera();
  scanView.hidden = true;
  scanResult.hidden = true;
  document.body.style.overflow = '';
}

$('#openScan').addEventListener('click', openScan);
$('#closeScan').addEventListener('click', closeScan);

$('#scanPhoto').addEventListener('change', async (e) => {
  const file = e.target.files && e.target.files[0];
  e.target.value = '';
  if (!file) return;
  scanHint.textContent = 'جارٍ قراءة الصورة…';
  try {
    const jsQR = await loadJsQr();
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.src = url;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    URL.revokeObjectURL(url);
    const data = g.getImageData(0, 0, c.width, c.height);
    const res = jsQR(data.data, c.width, c.height);
    if (res && res.data) handleCode(res.data);
    else scanHint.textContent = 'لم يُقرأ رمز في هذه الصورة، جرّب صورة أوضح';
  } catch {
    scanHint.textContent = 'تعذّر قراءة الصورة';
  }
});

/* manual lookup */
function openFind() {
  scanView.hidden = true;
  stopCamera();
  findView.hidden = false;
  document.body.style.overflow = 'hidden';
  findResult.hidden = true;
  setTimeout(() => $('#fCode').focus(), 60);
}
function closeFind() {
  findView.hidden = true;
  findResult.hidden = true;
  document.body.style.overflow = '';
}
$('#openFind').addEventListener('click', openFind);
$('#closeFind').addEventListener('click', closeFind);

$('#findForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = $('#findBtn');
  btn.disabled = true;
  btn.textContent = 'جارٍ البحث…';
  try {
    const data = await api('/api/admin/find', {
      method: 'POST',
      body: JSON.stringify({
        code: $('#fCode').value.trim(),
        ref: $('#fRef').value.trim(),
      }),
    });
    if (!data.ok) {
      findResult.hidden = true;
      toast('لا يوجد طلب مطابق للبيانات المدخلة');
    } else {
      orderCard(data.order, findResult);
    }
  } catch {
    toast('تعذّر البحث، يُرجى المحاولة مرة أخرى');
  } finally {
    btn.disabled = false;
    btn.textContent = 'بحث';
  }
});

