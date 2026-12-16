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
      <span class="badge ${badgeOf(o).cls}">${badgeOf(o).label}</span>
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
      <img class="sheet__img" src="${o.image || ''}" alt="إثبات التحويل">
      <div class="kv">
        <div><dt>الطالب</dt><dd>${esc(o.name)}</dd></div>
        <div><dt>الكود الجامعي</dt><dd class="mono">${esc(o.code)}</dd></div>
        <div><dt>الهاتف</dt><dd class="mono" dir="ltr">${esc(o.phone)}</dd></div>
        <div><dt>الفرقة</dt><dd>${esc({1:'الأولى',2:'الثانية',3:'الثالثة',4:'الرابعة'}[o.year] || o.year)}</dd></div>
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
  } catch {
    sheet.innerHTML = '<div class="sheet__bar"></div><div class="empty">تعذّر تحميل الطلب</div>';
  }
}


/* ---------- boot ---------- */
if (token) { showDash(); load(); } else { showAuth(); }
