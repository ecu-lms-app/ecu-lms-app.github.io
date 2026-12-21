/* MG SCRUB — admin panel */
const API = 'https://ecu-scrubs-api.ecu-lms.workers.dev';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const on = (sel, ev, fn, opts) => { const el = typeof sel === 'string' ? $(sel) : sel; if (el) el.addEventListener(ev, fn, opts); };
const setText = (sel, v) => { const el = $(sel); if (el) el.textContent = v; };
const PAGE_NAME = (document.body && document.body.dataset.page) || 'home';

const TOKEN_KEY = 'mg_admin_token';
const tokenFromHash = () => {
  try {
    const m = (location.hash || '').match(/[#&]t=([^&]+)/);
    return m ? decodeURIComponent(m[1]) : '';
  } catch { return ''; }
};
const readCookie = () => {
  try {
    const m = document.cookie.match(/(?:^|;\s*)mg_t=([^;]+)/);
    return m ? decodeURIComponent(m[1]) : '';
  } catch { return ''; }
};
const readToken = () => {
  const h = tokenFromHash();
  if (h) return h;
  try {
    const v = sessionStorage.getItem(TOKEN_KEY) || '';
    if (v) return v;
  } catch {}
  return readCookie();
};
const saveToken = (v) => {
  /* session-only: the token lives for this tab/app session, never in localStorage,
     so closing the app ends the session instead of keeping it for hours */
  try { localStorage.removeItem(TOKEN_KEY); } catch {}
  try { sessionStorage.setItem(TOKEN_KEY, v); } catch {}
  /* a session cookie (no max-age) keeps reloads working in in-app browsers that
     drop web storage, and still goes away when the browser closes */
  try { document.cookie = 'mg_t=' + encodeURIComponent(v) + '; path=/; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : ''); } catch {}
};
const clearToken = () => {
  try { localStorage.removeItem(TOKEN_KEY); } catch {}
  try { sessionStorage.removeItem(TOKEN_KEY); } catch {}
  try { document.cookie = 'mg_t=; path=/; max-age=0; SameSite=Lax'; } catch {}
};
let token = readToken();
const readCookieVal = (name) => {
  try {
    const m = document.cookie.match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));
    return m ? decodeURIComponent(m[1]) : '';
  } catch { return ''; }
};
const setCookieVal = (name, v, days) => {
  try { document.cookie = name + '=' + encodeURIComponent(v) + '; path=/; max-age=' + (days * 86400) + '; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : ''); } catch {}
};
const DEVICE = (() => {
  try {
    let d = localStorage.getItem('mg_device_label') || readCookieVal('mg_d');
    if (d) { setCookieVal('mg_d', d, 400); return d; }
    if (!d) {
      const ua = navigator.userAgent;
      const br = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
      const os = /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iPhone' : /Mac/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : 'Device';
      d = `${br}/${os}/${Math.random().toString(36).slice(2, 6)}`;
      localStorage.setItem('mg_device_label', d);
      localStorage.setItem('mg_device', d);
      setCookieVal('mg_d', d, 400);
    }
    return d;
  } catch { return 'admin'; }
})();
let orders = [];
let filter = (() => {
  try {
    const t = new URLSearchParams(location.search).get('tab');
    if (t === 'paid' || t === 'pending' || t === 'unpaid' || t === 'delivered' || t === 'undelivered' || t === 'all') return t;
  } catch {}
  return 'pending';
})();

/* the header names the list you are actually in, not just "الطلبات" */
const PAGE_TITLE = { pending: 'طلبات لم يتم تأكيدها', paid: 'طلبات تم تأكيدها' };
function setPageTitle() {
  const el = $('#pageTitle');
  if (el) el.textContent = PAGE_TITLE[filter] || 'الطلبات';
}

const BADGE = {
  pending: { cls: 'badge--pending', label: 'جاري المراجعة' },
  paid: { cls: 'badge--paid', label: 'تم التأكد من الدفع' },
  unpaid: { cls: 'badge--unpaid', label: 'لم يتم استلام النقود' },
};
const badgeOf = (o) => BADGE[o && o.status] || (o && o.status === 'ready' ? { cls: 'badge--paid', label: 'جاهز للاستلام' } : BADGE.pending);

const actorLabel = (by) => {
  if (!by) return '—';
  if (by === 'system') return 'النظام';
  if (by === 'admin') return 'لوحة الإدارة';
  return 'جهاز ' + by;
};
const HIST_LABEL = {
  pending: 'جاري المراجعة',
  paid: 'تم التأكد من الدفع',
  unpaid: 'لم يتم استلام النقود',
  ready: 'جاهز للاستلام',
  delivered: 'تم التسليم',
  undelivered: 'أُلغي تسجيل التسليم',
};
const HIST_ICON = {
  pending: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 8v4.5l3 1.8"/></svg>',
  paid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6.5" width="18" height="11" rx="2"/><circle cx="12" cy="12" r="2.6"/></svg>',
  unpaid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 8v4.6"/><path d="M12 15.8v.2"/></svg>',
  ready: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5l7.5 4.2v8.6L12 20.5 4.5 16.3V7.7z"/><path d="M4.5 7.7L12 12l7.5-4.3"/><path d="M12 12v8.5"/></svg>',
  delivered: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M8.4 12.3l2.6 2.6 4.6-5"/></svg>',
  undelivered: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14.5l-4-4 4-4"/><path d="M5 10.5h8.5a5 5 0 0 1 0 10H10"/></svg>',
};

const EDIT_LABEL = {
  year: 'الفرقة', size: 'المقاس', sleeves: 'الأكمام', labcoat: 'نوع الطلب',
  method: 'طريقة الدفع', transfer: 'رقم التحويل', phone: 'الهاتف', image: 'صورة التحويل',
};
const editVal = (field, v) => {
  if (field === 'image') return 'صورة جديدة';
  if (field === 'year') return { 1: 'الفرقة الأولى', 2: 'الفرقة الثانية' }[v] || '—';
  if (field === 'sleeves') return v === 'with' ? 'بأكمام' : 'بدون أكمام';
  if (field === 'labcoat') return v === true || v === 'true' ? 'سكرب + بالطو' : 'سكرب فقط';
  if (field === 'method') return v === 'wallet' ? 'محفظة إلكترونية' : v === 'instapay' ? 'إنستاباي' : v === 'cash' ? 'نقدي' : '—';
  return v == null || v === '' ? '—' : String(v);
};


const itemsText = (o) => (o && o.items && o.items.length ? o.items : [{ size: o && o.size, sleeves: o && o.sleeves, labcoat: o && o.labcoat }])
  .map((it) => `${it.size} · ${it.sleeves === 'with' ? 'بأكمام' : 'بدون أكمام'} · ${it.labcoat ? 'سكرب + بالطو' : 'سكرب فقط'}`).join('  +  ');

let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('is-on'), 2600);
}

const fmtDay = (iso) => {
  if (!iso) return '';
  try { return new Date(iso).toLocaleDateString('en-GB', { timeZone: 'Africa/Cairo', day: '2-digit', month: '2-digit', year: 'numeric' }); }
  catch { return ''; }
};
const fmtClock = (iso) => {
  if (!iso) return '';
  try { return new Date(iso).toLocaleTimeString('ar-EG-u-nu-latn', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit' }); }
  catch { return ''; }
};
const setSync = (iso) => {
  const el = $('#lastSync');
  if (!el) return;
  const d = fmtDay(iso), t = fmtClock(iso);
  el.innerHTML = d ? `<span>${d}</span><span>${t}</span>` : '';
};

const fmt = (iso) => {
  if (!iso) return '—';
  try { return new Date(iso).toLocaleString('ar-EG-u-nu-latn', { timeZone: 'Africa/Cairo', dateStyle: 'medium', timeStyle: 'short' }); }
  catch { return iso; }
};

async function api(path, opts = {}) {
  const res = await fetch(API + path, {
    ...opts,
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token, 'X-Device': DEVICE, ...(opts.headers || {}) },
  });
  if (res.status === 401) {
    if (!opts.__retried) {
      try {
        const rr = await fetch(API + '/api/admin/refresh', { method: 'POST', headers: { 'X-Device': DEVICE, Authorization: 'Bearer ' + token } });
        if (rr.ok) {
          const d = await rr.json();
          if (d && d.ok && d.token) {
            token = d.token; saveToken(token);
            return api(path, { ...opts, __retried: true });
          }
        }
      } catch {}
    }
    showSessionEnded();
    throw new Error('unauthorized');
  }
  if (res.status === 429) throw new Error('rate_limited');
  // any real request from the panel keeps the session alive for another hour;
  // the background version poll and the automatic refresh do not count
  if (!opts.__noTouch && path !== '/api/admin/orders/version' && path !== '/api/admin/refresh' && path !== '/api/admin/touch') {
    touchSession();
  }
  return res.json();
}

let lastTouch = 0;
async function touchSession() {
  if (Date.now() - lastTouch < 60000) return;   // at most once a minute
  lastTouch = Date.now();
  try {
    const r = await fetch(API + '/api/admin/touch', {
      method: 'POST',
      headers: { 'X-Device': DEVICE, Authorization: 'Bearer ' + token },
    });
    const d = await r.json().catch(() => ({}));
    if (d && d.ok && d.token) { token = d.token; saveToken(token); }
  } catch {}
}

/* ---------- auth ---------- */
function hideBoot() { const b = $('#bootSk'); if (b) b.remove(); }
/* the panel is gated until the server answers: nothing protected is visible before that */
function releaseGate() {
  try { document.documentElement.classList.remove('auth-gate'); } catch {}
  const o = $('#authGate'); if (o) o.remove();
}
/* hide the panel again while the session is re-checked (returning from the background,
   or after another tab signed out) */
function raiseGate(msg) {
  try { document.documentElement.classList.add('auth-gate'); } catch {}
  if (!document.body) return;
  let g = $('#authGate');
  if (!g) {
    g = document.createElement('div');
    g.id = 'authGate';
    g.setAttribute('role', 'status');
    g.setAttribute('aria-live', 'polite');
    document.body.appendChild(g);
  }
  g.textContent = msg || 'جارٍ التحقق من الجلسة…';
}
function tokenExpired(t) {
  const exp = Number(String(t || '').split('.')[0]) || 0;
  return !exp || exp <= Date.now();
}
/* the server could not be asked: never show the panel, ask for a retry instead */
function showCheckFailed() {
  const a = $('#authView'); const d = $('#dashView');
  if (!a && !d) { location.replace('/admin?retry=1'); return; }
  hideBoot();
  releaseGate();
  if (d) d.hidden = true;
  if (a) {
    a.hidden = false;
    const err = $('#loginErr');
    if (err) err.textContent = 'تعذّر التحقق من الجلسة. اتأكد من الاتصال بالإنترنت وحدّث الصفحة.';
  }
}
/* a notification opens /admin/orders while signed out: the sign-in form must hand the page
   back after the password, not drop him on the dashboard */
const NEXT_KEY = 'mg_admin_next';
function safeNext(v) {
  const s = String(v || '');
  if (!s.startsWith('/admin/')) return '';
  if (s.includes('//') || s.includes('\\') || s.includes(':') || s.includes('..')) return '';
  return s;
}
function saveNext(v) {
  const n = safeNext(v);
  if (!n) return;
  try { sessionStorage.setItem(NEXT_KEY, n); } catch {}
}
function takeNext() {
  try {
    const n = sessionStorage.getItem(NEXT_KEY) || '';
    sessionStorage.removeItem(NEXT_KEY);
    return safeNext(n);
  } catch { return ''; }
}
try { const qn = new URLSearchParams(location.search).get('next'); if (qn) saveNext(qn); } catch {}
function showAuth() {
  const a = $('#authView'); const d = $('#dashView');
  hideBoot();
  releaseGate();
  if (a) a.hidden = false;
  if (d) d.hidden = true;
}
function showDash() {
  const a = $('#authView'); const d = $('#dashView');
  hideBoot();
  releaseGate();
  if (a) a.hidden = true;
  if (d) d.hidden = false;
}
/* drop everything the panel has drawn, so nothing protected survives a logout,
   a back button or a session end */
function wipePanelState() {
  try { orders = []; counters = {}; total = 0; offset = 0; } catch {}
  ['#orders', '#deliveredList', '#errorsList', '#auditList', '#scanResult', '#findResult', '#sheet', '#sheetBody'].forEach((sel) => {
    try { const el = $(sel); if (el) el.innerHTML = ''; } catch {}
  });
  try { const sw = $('#sheetWrap'); if (sw) sw.classList.remove('is-on'); } catch {}
  try { if (typeof closeSheet === 'function') closeSheet(); } catch {}
}
/* ask the server to kill this exact token, so logging out is real and not just local */
function revokeToken(t) {
  if (!t) return;
  try {
    fetch(API + '/api/admin/logout', {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t, 'X-Device': DEVICE },
      body: '{}',
    }).catch(() => {});
  } catch {}
}
function logout(silent) {
  const dead = token;
  token = '';
  clearToken();
  try { sessionStorage.removeItem('mg_verified_at'); } catch {}
  wipePanelState();
  revokeToken(dead);
  /* tell any other open tab of the panel to drop its session too */
  try { localStorage.setItem('mg_admin_out', String(Date.now())); } catch {}
  /* sub-pages have no sign-in form of their own: go back to the panel entrance */
  if (!$('#dashView') && !$('#authView')) { location.replace('/admin'); return; }
  showAuth();
  if (!silent) toast('تم تسجيل الخروج');
}

/* no session: go straight to the sign-in form, never a half-empty page */
function showSessionEnded() {
  clearToken();
  try { sessionStorage.removeItem('mg_verified_at'); } catch {}
  token = '';
  /* drop anything the panel had loaded so a back button or a refresh cannot show it */
  wipePanelState();
  releaseGate();
  if (location.pathname === '/admin' || location.pathname === '/admin.html') {
    showAuth();
  } else {
    const here = location.pathname + location.search;
    saveNext(here);
    location.replace('/admin?next=' + encodeURIComponent(here));
  }
}

on('#loginForm', 'submit', async (e) => {
  e.preventDefault();
  const btn = $('#loginBtn');
  const err = $('#loginErr');
  err.textContent = '';
  btn.disabled = true;
  btn.setAttribute('aria-busy', 'true');
  btn.textContent = 'جارٍ الدخول…';
  try {
    const res = await fetch(`${API}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Device': DEVICE },
      body: JSON.stringify({ password: $('#password').value }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      if (data.error === 'locked') err.textContent = `تجاوزت عدد المحاولات المسموح به. يُرجى الانتظار ${Math.ceil((data.retry_after || 60) / 60)} دقيقة.`;
      else if (res.status === 429 && !data.retry_after) err.textContent = 'الخدمة مشغولة، جرّب بعد قليل.';
      else if (data.error === 'not_configured') err.textContent = 'لم تُعيَّن كلمة المرور بعد.';
      else err.textContent = 'كلمة المرور غير صحيحة.';
      return;
    }
    token = data.token;
    saveToken(token);
    const goNext = takeNext();
    if (goNext) { location.replace(goNext); return; }
    /* a password just accepted by the server counts as a verified session: the first list the
       admin opens must not show the check splash again */
    try { sessionStorage.setItem('mg_verified_at', String(Date.now())); } catch {}
    try { if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission(); } catch {}
    const pwEl = $('#password'); if (pwEl) pwEl.value = '';
    showDash();
    setPageTitle();
    if ($('#orders')) load(); else if ($('#deliveredList')) loadDelivered(); else if ($('#errorsList')) loadErrors(); else if ($('#auditList')) loadAudit(); else loadCounters();
    try { refreshInboxCounts(); } catch {}
  } catch {
    err.textContent = 'تعذّر الاتصال بالخادم.';
  } finally {
    btn.disabled = false;
    btn.removeAttribute('aria-busy');
    btn.textContent = 'دخول';
  }
});

on('#logout', 'click', () => logout(false));

/* ---------- data ---------- */
const PAGE = 40;
let offset = 0;
let total = 0;
let counters = {};
let lastVer = -1;
let query = '';
/* ---------- bulk selection on the orders list ---------- */
let selMode = false;
const sel = new Set();
function selCountText() { return sel.size ? sel.size + ' محدد' : 'اختر طلبات'; }
/* every order on screen is already selected */
function allSelected() { return orders.length > 0 && orders.every((o) => sel.has(o.no)); }
function paintBulk() {
  const bar = $('#bulkBar');
  if (bar) bar.hidden = !(selMode && sel.size > 0);
  const cnt = $('#bulkCount');
  if (cnt) cnt.innerHTML = sel.size ? `<b>${sel.size}</b> محدد` : 'اختر طلبات';
  const allBtn = $('#bulkAll');
  if (allBtn) allBtn.textContent = allSelected() ? 'إلغاء التحديد' : 'تحديد الكل';
  const modeBtn = $('#selMode');
  if (modeBtn) { modeBtn.setAttribute('aria-pressed', selMode ? 'true' : 'false'); modeBtn.classList.toggle('is-on', selMode); }
}
function setSelMode(v) {
  selMode = !!v;
  if (!selMode) sel.clear();
  paintBulk();
  try { render(); } catch {}
}
let lastPending = null;
let searchTimer = null;
let badgeAt = 0;

let tokenAt = 0;
/* returns 'ok' (session good), 'auth' (server rejected the token), or 'net' (couldn't ask) */
async function refreshToken(force) {
  if (!token) return 'auth';
  if (!force && Date.now() - tokenAt < 10 * 60 * 1000) return 'ok';
  tokenAt = Date.now();
  try {
    const res = await fetch(`${API}/api/admin/refresh`, { method: 'POST', headers: { 'X-Device': DEVICE, Authorization: 'Bearer ' + token } });
    if (res.status === 401 || res.status === 403) return 'auth';
    if (!res.ok) return 'net';
    const d = await res.json().catch(() => null);
    if (!d || d.ok !== true) return 'auth';
    if (d.token) { token = d.token; saveToken(token); }
    return 'ok';
  } catch { return 'net'; }
}
/* leave a trace in the panel when the server rejects a stored session on load */
function reportAuthFail() {
  try {
    const exp = Number(String(token).split('.')[0]) || 0;
    fetch(API + '/api/errors', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true,
      body: JSON.stringify({
        page: location.pathname,
        message: 'session: boot refresh rejected',
        stack: 'device=' + DEVICE + ' tokenExp=' + (exp ? new Date(exp).toISOString() : '?') + ' now=' + new Date().toISOString() + ' ua=' + navigator.userAgent.slice(0, 120),
      }),
    }).catch(() => {});
  } catch {}
}
/* keep the session alive while a page stays open */
setInterval(() => { if (token && !document.hidden) refreshToken(true).then((st) => { if (st === 'auth') showSessionEnded(); }); }, 5 * 60 * 1000);
async function load(reset = true) {
  setPageTitle();
  refreshToken();
  const box = $('#orders');
  if (!box) return;
  if (reset) {
    offset = 0;
    orders = [];
    if (selMode) { sel.clear(); paintBulk(); }
    box.innerHTML = '<div class="sk"></div><div class="sk"></div><div class="sk"></div>';
  }
  try {
    const qs = new URLSearchParams({ limit: String(PAGE), offset: String(offset), status: filter, q: query });
  if (typeof flt !== 'undefined') {
    if (flt.size) qs.set('size', flt.size);
    if (flt.year) qs.set('year', flt.year);
    if (flt.from) qs.set('from', flt.from);
    if (flt.to) qs.set('to', flt.to);
    if (flt.overdue) qs.set('overdue', '1');
  }
    const data = await api('/api/admin/orders?' + qs.toString());
    const got = data.orders || [];
    orders = reset ? got : orders.concat(got);
    offset = orders.length;
    total = Number(data.total || 0);
    counters = data.counters || {};
    if (data.ver != null) lastVer = Number(data.ver) || 0;
    maybeSound(data.orders || []);
    if (typeof refreshInboxCounts === 'function' && Date.now() - badgeAt > 60000) { badgeAt = Date.now(); refreshInboxCounts(); refreshReportsCount(); }
    setSync(new Date().toISOString());
    render();
    const more = $('#more');
    if (more) more.hidden = orders.length >= total;
    notifyIfNew();
    loadStats();
  } catch (err) {
    if (String(err && err.message) === 'unauthorized') return;
    box.innerHTML = '<div class="empty">تعذّر تحميل الطلبات</div>';
  }
}

/* whichever list this page shows, redraw that one */
async function reloadCurrent() {
  try {
    if ($('#orders')) await load(true);
    else if ($('#deliveredList')) await loadDelivered();
    else if ($('#errorsList')) await loadErrors();
    else if ($('#auditList')) await loadAudit();
    else loadCounters();
  } catch {}
}

async function loadStats() {
  try {
    const d = await api('/api/admin/stats');
    const box = $('#summary');
    if (!box) return;
    const pill = (k, v) => `<span class="pill">${esc(k)} · ${v}</span>`;
    const sizes = Object.entries(d.bySize || {}).map(([k, v]) => pill(k, v)).join('');
    const sleeves = pill('بأكمام', d.bySleeves.with || 0) + pill('بدون أكمام', d.bySleeves.without || 0);
    const items = pill('سكرب + بالطو', d.byItem.coat || 0) + pill('سكرب فقط', d.byItem.scrub || 0);
    box.innerHTML = `<div><h3>ملخص المقاسات</h3><div class="row">${sizes || '<span class="pill">—</span>'}</div></div>
      <div><h3>الأكمام</h3><div class="row">${sleeves}</div></div>
      <div><h3>نوع الطلب</h3><div class="row">${items}</div></div>
      <div><h3>المحصّل المؤكد</h3><div class="row"><span class="pill">${Number(d.revenue || 0).toLocaleString('en-US')} ج.م</span></div></div>`;
    box.hidden = false;
  } catch {}
}

function notifyIfNew() {
  const p = counters.pending || 0;
  if (lastPending !== null && p > lastPending) {
    toast('وصل طلب جديد');
    try {
      if ('Notification' in window && Notification.permission === 'granted') new Notification('MG SCRUB', { body: 'وصل طلب جديد' });
    } catch {}
  }
  lastPending = p;
}

function render() {
  setText('#stWait', counters.pending || 0);
  setText('#stPaid', counters.paid || 0);
  setText('#stUnpaid', counters.unpaid || 0);
  setText('#stTotal', counters.all || 0);
  setText('#sectPending', (counters.pending || 0) + ' طلب');
  setText('#sectPaid', (counters.paid || 0) + ' طلب');
  setText('#tabPendingN', counters.pending || 0);
  setText('#tabPaidN', counters.paid || 0);
  $$('.tab[data-tab]').forEach((t) => t.classList.toggle('is-on', t.dataset.tab === filter));
  try { paintFilterDot(); } catch {}

  const box = $('#orders');
  if (!box) return;
  const list = orders;
  if (!list.length) {
    box.innerHTML = `<div class="empty">${query ? 'لا توجد نتائج مطابقة' : 'لا توجد طلبات في هذا القسم'}</div>`;
    return;
  }
  box.innerHTML = '';
  list.forEach((o) => {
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
    if (selMode) {
      el.classList.add('order--sel');
      el.classList.toggle('is-sel', sel.has(o.no));
      el.setAttribute('aria-pressed', sel.has(o.no) ? 'true' : 'false');
      const mark = document.createElement('span');
      mark.className = 'order__check';
      mark.setAttribute('aria-hidden', 'true');
      el.insertBefore(mark, el.firstChild);
    }
    el.addEventListener('click', () => {
      if (selMode) {
        if (sel.has(o.no)) sel.delete(o.no); else sel.add(o.no);
        el.classList.toggle('is-sel', sel.has(o.no));
        el.setAttribute('aria-pressed', sel.has(o.no) ? 'true' : 'false');
        paintBulk();
        return;
      }
      openSheet(o.no);
    });
    box.appendChild(el);
  });
}

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

$$('.filter[data-filter]').forEach((b) => {
  b.addEventListener('click', () => {
    $$('.filter[data-filter]').forEach((x) => x.classList.toggle('is-on', x === b));
    $$('.tab[data-tab]').forEach((t) => t.classList.toggle('is-on', t.dataset.tab === b.dataset.filter));
    filter = b.dataset.filter;
    load(true);
    try { paintFilterDot(); } catch {}
  });
});


/* ---------- bulk actions ---------- */
const csvCell = (v) => {
  let s = String(v == null ? '' : v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;   // keep spreadsheets from running a cell as a formula
  return '"' + s.replace(/"/g, '""') + '"';
};
async function bulkSetStatus(status, okMsg) {
  const nos = [...sel];
  if (!nos.length) return;
  const label = status === 'paid' ? 'تأكيد استلام الدفع' : 'لم يتم استلام النقود';
  if (!confirm(`${label} لـ ${nos.length} طلب؟`)) return;
  const btns = ['#bulkPaid', '#bulkUnpaid', '#bulkCsv', '#bulkAll', '#bulkClose'].map((s) => $(s)).filter(Boolean);
  btns.forEach((b) => { b.disabled = true; });
  setText('#bulkCount', `جارٍ الحفظ… 0/${nos.length}`);
  let done = 0; const failed = [];
  try {
    for (const no of nos) {
      try {
        const r = await api(`/api/admin/orders/${encodeURIComponent(no)}/status`, { method: 'POST', body: JSON.stringify({ status }) });
        if (r && r.ok !== false) done += 1; else failed.push(no);
      } catch { failed.push(no); }
      setText('#bulkCount', `جارٍ الحفظ… ${done + failed.length}/${nos.length}`);
    }
  } finally {
    btns.forEach((b) => { b.disabled = false; });
  }
  sel.clear();
  paintBulk();
  await load(true);
  toast(failed.length ? `${okMsg} · ${done} تم و${failed.length} فشل` : `${okMsg} · ${done} طلب`);
}
/* ---------- Excel export (real .xlsx, RTL, typed cells) ---------- */
const STATUS_AR = { pending: 'جاري المراجعة', paid: 'تم التأكد من الدفع', unpaid: 'لم يتم استلام النقود' };
const METHOD_AR = { cash: 'نقدي عند الاستلام', wallet: 'محفظة إلكترونية', instapay: 'إنستاباي', vodafone: 'فودافون كاش' };
const PLAN_AR = { full: 'المبلغ كامل', half: 'ديبوزيت نصف المبلغ' };
function sheetCols() {
  return [
    { header: 'رقم الطلب', min: 13, max: 16, type: 'text' },
    { header: 'الكود الجامعي', min: 12, max: 15, type: 'text' },
    { header: 'اسم الطالب', min: 12, max: 26, type: 'text' },
    { header: 'الهاتف', min: 12, max: 14, type: 'text' },
    { header: 'الفرقة', min: 7, max: 9, type: 'num' },
    { header: 'المقاس', min: 7, max: 9, type: 'text' },
    { header: 'الأكمام', min: 9, max: 13, type: 'text' },
    { header: 'الطلب', min: 11, max: 18, type: 'text' },
    { header: 'عدد القطع', min: 8, max: 11, type: 'num' },
    { header: 'تفاصيل القطع', min: 22, max: 34, type: 'text' },
    { header: 'الإجمالي (ج.م)', min: 11, max: 15, type: 'num' },
    { header: 'طريقة السداد', min: 12, max: 19, type: 'text' },
    { header: 'المدفوع (ج.م)', min: 11, max: 14, type: 'num' },
    { header: 'المتبقي (ج.م)', min: 11, max: 14, type: 'num' },
    { header: 'طريقة الدفع', min: 12, max: 18, type: 'text' },
    { header: 'رقم المحوّل منه', min: 12, max: 16, type: 'text' },
    { header: 'حالة الدفع', min: 13, max: 18, type: 'text' },
    { header: 'حالة التسليم', min: 11, max: 14, type: 'text' },
    { header: 'تاريخ الطلب', min: 16, max: 18, type: 'datetime' },
    { header: 'تأكيد الدفع', min: 16, max: 18, type: 'datetime' },
    { header: 'التسليم', min: 16, max: 18, type: 'datetime' },
  ];
}
function sheetItemsText(o) {
  const list = Array.isArray(o.items) && o.items.length ? o.items : [{ size: o.size, sleeves: o.sleeves, labcoat: o.labcoat }];
  /* one line per piece, Arabic first so the size sits at the end of the line in RTL */
  return list.map((it) => `${it.labcoat ? 'سكرب + بالطو' : 'سكرب فقط'} · ${it.sleeves === 'with' ? 'بأكمام' : 'بدون أكمام'} · مقاس ${it.size || ''}`).join('\n');
}
function sheetRow(o) {
  const price = Number(o.price) || 0;
  const plan = o.pay_plan === 'half' ? 'half' : 'full';
  const paidNow = o.paid_now != null ? Number(o.paid_now) : (plan === 'half' ? Math.round(price / 2) : price);
  const due = o.due_later != null ? Number(o.due_later) : (plan === 'half' ? price - paidNow : 0);
  const pieces = Array.isArray(o.items) && o.items.length ? o.items.length : 1;
  return [
    o.no || '', o.code || '', o.name || '', o.phone || '', Number(o.year) || '', o.size || '',
    o.sleeves === 'with' ? 'بأكمام' : 'بدون أكمام',
    o.labcoat ? 'سكرب + بالطو' : 'سكرب فقط',
    pieces, sheetItemsText(o),
    price,
    PLAN_AR[plan],
    paidNow, due,
    METHOD_AR[o.method] || '',
    o.transfer || '',
    STATUS_AR[o.status] || o.status || '',
    o.delivered_at ? 'تم التسليم' : 'لم يُسلَّم',
    o.created_at || '', o.paid_at || '', o.delivered_at || '',
  ];
}
function saveSheet(filename, list, sheetName) {
  if (!window.MGX) { toast('تعذّر تجهيز الملف'); return false; }
  window.MGX.download(filename, { name: sheetName || 'الطلبات', cols: sheetCols(), rows: list.map(sheetRow) });
  return true;
}
function todayStamp() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
function bulkCsv() {
  const rows = orders.filter((o) => sel.has(o.no));
  if (!rows.length) return;
  if (saveSheet(`mg-scrub-selected-${todayStamp()}.xlsx`, rows, 'الطلبات المحددة')) toast(`تم تصدير ${rows.length} طلب في ملف Excel`);
}
on('#selMode', 'click', () => setSelMode(!selMode));
on('#bulkClose', 'click', () => setSelMode(false));
on('#bulkAll', 'click', () => {
  if (allSelected()) sel.clear(); else orders.forEach((o) => sel.add(o.no));
  paintBulk();
  render();
});
on('#bulkPaid', 'click', () => bulkSetStatus('paid', 'تم التأكد من استلام الدفع'));
on('#bulkUnpaid', 'click', () => bulkSetStatus('unpaid', 'سُجّل أن النقود لم تُستلم'));
on('#bulkCsv', 'click', bulkCsv);

/* two tabs on the orders page: not confirmed yet / confirmed */
$$('.tab[data-tab]').forEach((t) => {
  t.addEventListener('click', () => {
    $$('.tab[data-tab]').forEach((x) => x.classList.toggle('is-on', x === t));
    $$('.filter[data-filter]').forEach((x) => x.classList.remove('is-on'));
    filter = t.dataset.tab;
    setPageTitle();
    load(true);
  });
});
/* filters: size, year, date range, overdue */
const flt = { size: '', year: '', from: '', to: '', overdue: false };
/* filter dates are typed day/month/year; the API wants ISO dates */
const dmyToIso = (v) => {
  const m = String(v || '').trim().match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/);
  if (!m) return '';
  const d = Number(m[1]); const mo = Number(m[2]); let y = Number(m[3]);
  if (y < 100) y += 2000;
  if (d < 1 || d > 31 || mo < 1 || mo > 12) return '';
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCDate() !== d || dt.getUTCMonth() !== mo - 1) return '';
  return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
};
const applyFilters = () => load(true);
['fSize', 'fYear', 'fFrom', 'fTo'].forEach((id) => {
  const el = $('#' + id);
  if (!el) return;
  el.addEventListener('change', () => {
    flt.size = $('#fSize').value;
    flt.year = $('#fYear').value;
    flt.from = dmyToIso($('#fFrom').value);
    flt.to = dmyToIso($('#fTo').value);
    applyFilters();
  });
});
const ovBtn = $('#fOverdue');
if (ovBtn) ovBtn.addEventListener('click', () => {
  flt.overdue = !flt.overdue;
  ovBtn.classList.toggle('is-on', flt.overdue);
  applyFilters();
});

/* optional sound when a new order arrives */
let lastPendingSound = null;
let audioCtx = null;
function beep() {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = 'sine';
    o.frequency.value = 880;
    g.gain.value = 0.12;
    o.connect(g); g.connect(audioCtx.destination);
    o.start();
    setTimeout(() => { o.stop(); }, 220);
    setTimeout(() => { const o2 = audioCtx.createOscillator(); const g2 = audioCtx.createGain(); o2.type = 'sine'; o2.frequency.value = 1180; g2.gain.value = 0.12; o2.connect(g2); g2.connect(audioCtx.destination); o2.start(); setTimeout(() => o2.stop(), 200); }, 260);
  } catch {}
}
/* ---------- push notifications on this device ---------- */
const b64uToBytes = (s) => {
  const pad = '='.repeat((4 - (s.length % 4)) % 4);
  const raw = atob((s + pad).replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
};
/* Notifications must come from the /admin service worker: Chrome only shows a web notification
   under the installed app's name when the notification's scope sits inside the app's scope. */
const adminPush = (() => {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return null;
  const device = (() => {
    try {
      let v = localStorage.getItem('mg_push_dev');
      if (!v) { v = Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('mg_push_dev', v); }
      return v;
    } catch { return ''; }
  })();
  const find = async () => {
    try {
      const list = await navigator.serviceWorker.getRegistrations();
      return list.find((r) => (r.scope || '').replace(/\/$/, '').endsWith('/admin')) || null;
    } catch { return null; }
  };
  /* a fresh registration is still installing; pushManager.subscribe() needs it active */
  const active = (r) => new Promise((res) => {
    if (!r || r.active) return res(r);
    const w = r.installing || r.waiting;
    if (!w) return res(r);
    const done = () => res(r);
    w.addEventListener('statechange', () => { if (w.state === 'activated') done(); });
    setTimeout(done, 8000);
  });
  const ready = async () => {
    const got = await find();
    if (got) return await active(got);
    try { return await active(await navigator.serviceWorker.register('/admin/sw.js', { scope: '/admin' })); } catch {}
    try { return await active(await navigator.serviceWorker.register('/admin/sw.js')); } catch { return null; }
  };
  const sub = async () => {
    try { const r = await ready(); return r ? await r.pushManager.getSubscription() : null; } catch { return null; }
  };
  const subscribe = async () => {
    try {
      const r = await ready();
      if (!r || !r.active) return null;
      const keyRes = await fetch(API + '/api/push/key').then((x) => x.json()).catch(() => null);
      if (!keyRes || !keyRes.key) return null;
      const made = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uToBytes(keyRes.key) });
      const out = await api('/api/admin/push/subscribe', { method: 'POST', body: JSON.stringify({ scope: '/admin', device, subscription: made.toJSON() }) });
      return out && out.ok ? made : null;
    } catch { return null; }
  };
  /* the old subscription sits on the site-wide worker, whose notifications Chrome labels itself */
  const dropRoot = async () => {
    try {
      const list = await navigator.serviceWorker.getRegistrations();
      const root = list.find((r) => (r.scope || '').replace(/\/$/, '') === location.origin);
      if (!root) return;
      const old = await root.pushManager.getSubscription();
      if (!old) return;
      const endpoint = old.endpoint;
      await old.unsubscribe().catch(() => {});
      try { await api('/api/admin/push/off', { method: 'POST', body: JSON.stringify({ endpoint }) }); } catch {}
    } catch {}
  };
  const migrate = async () => {
    try {
      if (!('Notification' in window)) return;
      /* the app can sit on "default" if it was never asked: ask once, then continue if allowed */
      if (Notification.permission === 'default') { try { await Notification.requestPermission(); } catch {} }
      if (Notification.permission !== 'granted') return;
      let mine = await sub();
      if (!mine) mine = await subscribe();
      if (!mine) return;
      /* the old subscription is only dropped once the server has this exact endpoint: a local
         subscription the API never stored would otherwise leave the device with nothing */
      let sent = '';
      try { sent = localStorage.getItem('mg_push_sent') || ''; } catch {}
      if (sent !== mine.endpoint) {
        const known = await api('/api/admin/push/subscribe', { method: 'POST', body: JSON.stringify({ scope: '/admin', device, subscription: mine.toJSON() }) }).catch(() => null);
        if (!known || !known.ok) return;
        try { localStorage.setItem('mg_push_sent', mine.endpoint); } catch {}
      }
      await dropRoot();
    } catch {}
  };
  return { ready, sub, subscribe, dropRoot, migrate };
})();
/* the back arrow on the list pages points at the dashboard, and Android's back gesture must land
   there too instead of leaving the app when a notification opened the page directly */
try {
  const backLink = document.querySelector('a.phead__back');
  const backHref = backLink ? (backLink.getAttribute('href') || '').split('#')[0] : '';
  if (backHref === '/admin' && location.pathname !== '/admin/edit') {
    history.pushState({ mgPanel: 1 }, '', location.href);
    window.addEventListener('popstate', () => { location.replace('/admin'); });
  }
} catch {}

if (adminPush) {
  adminPush.migrate();
  /* the token can arrive a moment after the script runs, and the app can be resumed later */
  setTimeout(() => adminPush.migrate(), 3000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') adminPush.migrate(); });
}
const pushBtn = $('#pushBtn');
if (pushBtn) {
  const stateEl = $('#pushState');
  const testBtn = $('#pushTest');
  const setState = (txt, on) => {
    if (stateEl) stateEl.textContent = txt;
    pushBtn.classList.toggle('is-on', !!on);
    if (testBtn) testBtn.hidden = !on;
  };
  const reg = async () => (adminPush ? adminPush.ready() : null);
  const current = async () => (adminPush ? adminPush.sub() : null);
  (async () => {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return setState('غير مدعوم', false);
    const sub = await current();
    if (sub) return setState('مفعّل', true);
    setState(Notification.permission === 'denied' ? 'مرفوض' : 'مقفول', false);
  })();
  pushBtn.addEventListener('click', async () => {
    if (pushBtn.getAttribute('aria-busy') === 'true') return;
    pushBtn.setAttribute('aria-busy', 'true');
    try {
      const sub = await current();
      if (sub) {
        const endpoint = sub.endpoint;
        await sub.unsubscribe().catch(() => {});
        try { await api('/api/admin/push/off', { method: 'POST', body: JSON.stringify({ endpoint }) }); } catch {}
        setState('مقفول', false);
        toast('اتقفلت الإشعارات على الجهاز ده');
        return;
      }
      if (!('Notification' in window)) { toast('المتصفح ده مش بيدعم الإشعارات'); return; }
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') { setState(perm === 'denied' ? 'مرفوض' : 'مقفول', false); toast('لازم تسمح بالإشعارات من إعدادات المتصفح'); return; }
      if (!adminPush) { toast('المتصفح ده مش بيدعم الإشعارات'); return; }
      const made = await adminPush.subscribe();
      if (made) { setState('مفعّل', true); toast('الإشعارات اتفعّلت على الجهاز ده'); await adminPush.dropRoot(); }
      else toast('تعذّر تسجيل الجهاز');
    } catch (e) {
      toast('تعذّر تفعيل الإشعارات');
    } finally {
      pushBtn.removeAttribute('aria-busy');
    }
  });
  if (testBtn) testBtn.addEventListener('click', async () => {
    testBtn.disabled = true;
    try {
      const r = await api('/api/admin/push/test', { method: 'POST', body: '{}' });
      if (r && r.ok) toast(`الإشعار اتبعت (${r.sent}/${r.devices} جهاز)`);
      else if (r && r.error === 'no_devices') toast('مفيش أجهزة مسجّلة');
      else toast('الإشعار ما وصلش — جرّب تقفل وتفتح الإشعارات');
    } catch { toast('تعذّر إرسال الإشعار'); }
    finally { testBtn.disabled = false; }
  });
}

/* the build line is the page's own last-modified date, so it never goes stale */
(function () {
  const el = document.getElementById('buildStamp');
  if (!el) return;
  const raw = document.lastModified;
  let txt = '';
  try {
    txt = new Date(raw).toLocaleString('ar-EG-u-nu-latn', { timeZone: 'Africa/Cairo', dateStyle: 'medium', timeStyle: 'short' });
  } catch { txt = raw; }
  el.textContent = txt && txt !== 'Invalid Date' ? 'آخر تحديث للوحة: ' + txt : 'آخر تحديث للوحة: —';
})();

/* rotate the panel password: the current one is verified server-side, the new one is
   hashed there, and every other open session is dropped */
const pwForm = $('#pwForm');
if (pwForm) {
  const pwOpen = $('#pwOpen');
  if (pwOpen) pwOpen.addEventListener('click', () => {
    pwForm.hidden = !pwForm.hidden;
    if (!pwForm.hidden) { const f = $('#pwCur'); if (f) f.focus(); }
  });
  pwForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const cur = ($('#pwCur') || {}).value || '';
    const n1 = ($('#pwNew') || {}).value || '';
    const n2 = ($('#pwNew2') || {}).value || '';
    const btn = $('#pwSave');
    if (n1.length < 10) return toast('كلمة المرور الجديدة لازم 10 أحرف على الأقل');
    if (n1 !== n2) return toast('كلمتا المرور الجديدتان غير متطابقتين');
    btn.disabled = true;
    btn.textContent = 'جارٍ الحفظ…';
    try {
      const res = await fetch(API + '/api/admin/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token, 'X-Device': DEVICE },
        body: JSON.stringify({ current: cur, next: n1 }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d.ok) {
        toast(d.message || (d.error === 'bad_current' ? 'كلمة المرور الحالية غير صحيحة' : 'تعذّر تغيير كلمة المرور'));
        return;
      }
      if (d.token) { token = d.token; saveToken(token); }
      pwForm.reset();
      pwForm.hidden = true;
      toast('تم تغيير كلمة المرور، والجلسات الأخرى اتقفلت');
    } catch {
      toast('تعذّر الاتصال بالخادم');
    } finally {
      btn.disabled = false;
      btn.textContent = 'حفظ كلمة المرور';
    }
  });
}

const soundBtn = $('#soundBtn');
if (soundBtn) {
  const on = () => localStorage.getItem('mg_sound') === '1';
  const SVG_ON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9a6 6 0 0 1 12 0c0 3.6 1.2 5.2 2 6H4c.8-.8 2-2.4 2-6"/><path d="M10 19.5a2.2 2.2 0 0 0 4 0"/></svg>';
  const SVG_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9a6 6 0 0 1 12 0c0 3.6 1.2 5.2 2 6H4c.8-.8 2-2.4 2-6"/><path d="M10 19.5a2.2 2.2 0 0 0 4 0"/><path d="M4 4l16 16"/></svg>';
  const paint = () => {
    const ico = soundBtn.querySelector('[data-sound-ico]');
    if (ico) {
      ico.innerHTML = on() ? SVG_ON : SVG_OFF;
      const st = soundBtn.querySelector('[data-sound-state]');
      if (st) st.textContent = on() ? 'مفعّل' : 'مقفول';
    } else {
      soundBtn.innerHTML = on() ? SVG_ON : SVG_OFF;
      if (!soundBtn.classList.contains('iconbtn')) {
        soundBtn.insertAdjacentHTML('beforeend', `<span style="margin-inline-start:8px">${on() ? 'التنبيه الصوتي مفعّل' : 'التنبيه الصوتي مقفول'}</span>`);
      }
    }
    soundBtn.classList.toggle('is-on', on());
    soundBtn.setAttribute('aria-label', on() ? 'التنبيه الصوتي مفعّل' : 'التنبيه الصوتي مقفول');
    soundBtn.setAttribute('title', on() ? 'التنبيه الصوتي مفعّل' : 'التنبيه الصوتي مقفول');
  };
  paint();
  soundBtn.addEventListener('click', () => {
    localStorage.setItem('mg_sound', on() ? '0' : '1');
    paint();
    if (on()) { beep(); toast('التنبيه الصوتي اتفعّل'); }
  });
}
function maybeSound(list) {
  const pendingNow = (list || []).filter((o) => (o.status || 'pending') === 'pending').length;
  const isTest = (o) => /اختبار/.test(String(o.name || ''));
  const fresh = (list || []).filter((o) => (o.status || 'pending') === 'pending' && !isTest(o)).length;
  if (lastPendingSound !== null && pendingNow > lastPendingSound && localStorage.getItem('mg_sound') === '1' && fresh > 0) {
    beep();
  }
  lastPendingSound = pendingNow;
}

async function refreshCurrent(btn) {
  if (btn) { btn.classList.add('is-busy'); btn.setAttribute('aria-busy', 'true'); }
  try {
    await refreshToken(true);
    if ($('#orders')) await load(true);
    else if ($('#deliveredList')) await loadDelivered();
    else if ($('#errorsList')) await loadErrors();
    else await loadCounters();
    setSync(new Date().toISOString());
    toast('تم التحديث');
  } catch {
    toast('تعذّر التحديث');
  } finally {
    if (btn) { btn.classList.remove('is-busy'); btn.removeAttribute('aria-busy'); }
  }
}
on('#refresh', 'click', (e) => refreshCurrent(e.currentTarget));
on('#more', 'click', () => load(false));
on('#search', 'input', (e) => {
  clearTimeout(searchTimer);
  const v = e.target.value.trim();
  searchTimer = setTimeout(() => { query = v; load(true); }, 400);
});
const runSearch = () => { clearTimeout(searchTimer); query = ($('#search') ? $('#search').value : '').trim(); load(true); };
on('#searchGo', 'click', runSearch);
on('#search', 'keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); runSearch(); } });
function filtersActive() {
  const extra = !!(flt.size || flt.year || flt.from || flt.to || flt.overdue);
  return extra || (filter !== 'pending' && filter !== 'paid');
}
function paintFilterDot() {
  const dot = $('#filterDot');
  if (dot) dot.hidden = !filtersActive();
}
function openFilters() {
  const w = $('#filterWrap');
  if (!w) return;
  w.classList.add('is-on');
  document.body.style.overflow = 'hidden';
  $$('.filter[data-filter]').forEach((x) => x.classList.toggle('is-on', x.dataset.filter === filter));
  paintFilterDot();
}
function closeFilters() {
  const w = $('#filterWrap');
  if (!w) return;
  w.classList.remove('is-on');
  document.body.style.overflow = '';
}
on('#filterBtn', 'click', openFilters);
on('#filterClose', 'click', closeFilters);
on('#filterDone', 'click', () => { closeFilters(); });
on('#filterWrap', 'click', (e) => { if (e.target && e.target.id === 'filterWrap') closeFilters(); });
on('#filterReset', 'click', () => {
  flt.size = ''; flt.year = ''; flt.from = ''; flt.to = ''; flt.overdue = false;
  ['fSize', 'fYear', 'fFrom', 'fTo'].forEach((id) => { const el = $('#' + id); if (el) el.value = ''; });
  const ov = $('#fOverdue'); if (ov) ov.classList.remove('is-on');
  $$('.filter[data-filter]').forEach((x) => x.classList.remove('is-on'));
  filter = 'pending';
  $$('.tab[data-tab]').forEach((t) => t.classList.toggle('is-on', t.dataset.tab === 'pending'));
  setPageTitle();
  load(true);
  paintFilterDot();
});
on('#clearSearch', 'click', () => {
  $('#search').value = '';
  query = '';
  load(true);
});
on('#sheetBtn', 'click', async () => {
  try {
    const data = await api('/api/admin/orders?limit=200&status=all');
    const rows = (data.orders || []).filter((o) => !o.delivered_at);
    if (!rows.length) { toast('لا توجد طلبات غير مسلَّمة'); return; }
    printDeliverySheet(rows);
  } catch {
    toast('تعذّر تجهيز كشف التسليم');
  }
});

on('#reportsBtn', 'click', async () => {
  try {
    const data = await api('/api/admin/reports');
    const reports = data.reports || [];
    sheet.innerHTML = `<div class="sheet__bar"></div>
      <div class="sheet__head"><h2>بلاغات الأكواد</h2><button class="sheet__close" id="closeSheet" aria-label="إغلاق"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" width="16" height="16"><path d="M6 6l12 12"/><path d="M18 6L6 18"/></svg></button></div>
      ${reports.length ? reports.map((r) => `<div class="edits__row" style="margin-bottom:10px">
        <b class="mono" dir="ltr">${esc(r.code)}</b>
        <span>${fmt(r.at)}${r.phone ? ' · <span class="mono" dir="ltr">' + esc(r.phone) + '</span>' : ''}</span>
        ${r.note ? `<p style="margin:4px 0;color:#555">${esc(r.note)}</p>` : ''}
        <div style="display:flex;gap:8px;margin-top:6px">
          <button class="btn btn--ghost btn--sm" type="button" data-find="${esc(r.code)}">ابحث عن الطلب</button>
          <button class="btn btn--ghost btn--sm" type="button" data-dismiss="${esc(r.id)}">حذف البلاغ</button>
        </div>
      </div>`).join('') : '<div class="empty">لا توجد بلاغات</div>'}`;
    sheetWrap.classList.add('is-on');
    document.body.style.overflow = 'hidden';
    $('#closeSheet').addEventListener('click', closeSheet);
    sheet.querySelectorAll('[data-find]').forEach((b) => b.addEventListener('click', () => {
      closeSheet();
      $('#search').value = b.dataset.find;
      query = b.dataset.find;
      load(true);
    }));
    sheet.querySelectorAll('[data-dismiss]').forEach((b) => b.addEventListener('click', async () => {
      b.disabled = true;
      try { await api('/api/admin/reports/' + encodeURIComponent(b.dataset.dismiss), { method: 'DELETE' }); toast('حُذف البلاغ'); $('#reportsBtn').click(); } catch { toast('تعذّر الحذف'); b.disabled = false; }
    }));
  } catch {
    toast('تعذّر تحميل البلاغات');
  }
});

async function refreshReportsCount() {
  try {
    const data = await api('/api/admin/reports');
    const n = (data.reports || []).length;
    const el = $('#reportsCount');
    if (el) el.textContent = n ? `(${n})` : '';
    setText('#sectReports', n ? n + ' بلاغ' : '');
  } catch {}
}

function printDeliverySheet(rows) {
  const sizes = ['S', 'M', 'L', 'XL', '2XL', '3XL'];
  const sorted = rows.slice().sort((a, b) => {
    const d = sizes.indexOf(a.size) - sizes.indexOf(b.size);
    return d !== 0 ? d : String(a.name).localeCompare(String(b.name), 'ar');
  });
  const today = new Date().toLocaleString('ar-EG-u-nu-latn', { timeZone: 'Africa/Cairo', dateStyle: 'long', timeStyle: 'short' });
  const body = sorted.map((o, i) => `<div class="delivrow">
      <div class="delivrow__top"><b>${i + 1}. ${esc(o.name)}</b><span class="badge ${o.status === 'paid' ? 'badge--paid' : 'badge--pending'}">${o.status === 'paid' ? 'مدفوع' : 'قيد المراجعة'}</span></div>
      <div class="delivrow__meta"><span>المقاس ${esc((o.items && o.items.length > 1) ? String(o.items.length) + ' قطع' : o.size)}</span><span>${(o.items && o.items.length > 1) ? '—' : (o.sleeves === 'with' ? 'بأكمام' : 'بدون أكمام')}</span><span>${esc((o.items && o.items.length > 1) ? itemsText(o) : (o.labcoat ? 'سكرب + بالطو' : 'سكرب'))}</span></div>
      <div class="delivrow__meta"><span class="mono">${esc(o.code)}</span><span class="mono">${esc(o.no)}</span><span>${o.delivered_at ? 'تم التسليم' : 'لم يُسلَّم'}</span></div>
    </div>`).join('');
  sheet.innerHTML = `<div class="sheet__bar"></div>
    <div class="sheet__head"><h2>كشف التسليم</h2><button class="sheet__close" id="closeSheet" aria-label="إغلاق"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" width="16" height="16"><path d="M6 6l12 12"/><path d="M18 6L6 18"/></svg></button></div>
    <p class="listnote">${esc(today)} · عدد الطلبات: ${sorted.length} · كل الطلبات غير المسلَّمة مرتبة بالمقاس</p>
    <div class="delivlist">${body}</div>
    <div class="sheet__acts">
      <button class="btn" type="button" id="printSheetBtn">طباعة / حفظ PDF</button>
      <button class="btn btn--ghost" type="button" id="closeSheetBtn">إغلاق</button>
    </div>`;
  sheetWrap.classList.add('is-on');
  document.body.style.overflow = 'hidden';
  $('#closeSheet').addEventListener('click', closeSheet);
  $('#closeSheetBtn').addEventListener('click', closeSheet);
  $('#printSheetBtn').addEventListener('click', () => { try { window.print(); } catch {} });
}

const backupBtn = $('#backupBtn');
if (backupBtn) backupBtn.addEventListener('click', async () => {
  backupBtn.disabled = true;
  try {
    const res = await fetch(`${API}/api/admin/backup?images=1`, { headers: { Authorization: 'Bearer ' + token, 'X-Device': DEVICE } });
    if (!res.ok) throw new Error('failed');
    const blob = await res.blob();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'mg-scrub-backup-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast('تم تنزيل النسخة الاحتياطية');
  } catch {
    toast('تعذّر إنشاء النسخة الاحتياطية');
  } finally {
    backupBtn.disabled = false;
  }
});
on('#exportCsv', 'click', async () => {
  const btn = $('#exportCsv');
  if (btn) btn.disabled = true;
  try {
    const all = [];
    let offset = 0;
    let total = Infinity;
    while (offset < total && all.length < 20000) {
      const d = await api(`/api/admin/orders?limit=100&offset=${offset}&status=all`);
      const got = d.orders || [];
      if (!got.length) break;
      all.push(...got);
      total = Number(d.total || 0);
      offset += got.length;
      if (!total) break;
    }
    if (!all.length) { toast('لا توجد طلبات للتصدير'); return; }
    if (saveSheet(`mg-scrub-orders-${todayStamp()}.xlsx`, all, 'كل الطلبات')) toast(`تم تصدير ${all.length} طلب في ملف Excel`);
  } catch {
    toast('تعذّر تصدير الطلبات');
  } finally {
    if (btn) btn.disabled = false;
  }
});
on('#logoutAll', 'click', async () => {
  try {
    await api('/api/admin/logout-all', { method: 'POST', body: '{}' });
    logout(true);
    toast('تم إنهاء كل الجلسات');
  } catch {
    toast('تعذّر إنهاء الجلسات');
  }
});

/* refresh the list while the panel is open, and tell him when a new order lands */
setInterval(async () => {
  const dash = $('#dashView');
  if (document.hidden || !token || (dash && dash.hidden)) return;
  if (document.activeElement && document.activeElement.id === 'search') return;
  if (!$('#orders')) return;
  // idle panel: keep the tiny version poll running, but do not reload the list
  if (Date.now() - lastActivity > 5 * 60 * 1000) return;
  try {
    // two tiny keys instead of re-reading every order on every tick
    const v = await api('/api/admin/orders/version');
    if (!v || !v.ok) return;
    if (Number(v.ver) === lastVer) {
      if (v.counters) counters = v.counters;
      return;
    }
    lastVer = Number(v.ver);
  } catch (e) {
    return;
  }
  load(true);
}, 45000);

let lastActivity = Date.now();
['click', 'keydown', 'input', 'touchstart', 'scroll'].forEach((ev) => {
  document.addEventListener(ev, () => { lastActivity = Date.now(); }, { passive: true });
});

/* ---------- detail sheet ---------- */
const sheetWrap = $('#sheetWrap');
const sheet = $('#sheet');

function closeSheet() {
  if (sheetWrap) sheetWrap.classList.remove('is-on');
  document.body.style.overflow = '';
}
if (sheetWrap) sheetWrap.addEventListener('click', (e) => { if (e.target === sheetWrap) closeSheet(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });

let sheetSeq = 0;
/* ---------- printable receipt straight from the panel ---------- */
const PRINT_STATUS = { pending: 'جاري المراجعة', paid: 'تم التأكد من الدفع', unpaid: 'لم يتم استلام النقود', ready: 'جاهز للاستلام' };
const PRINT_LOGO = '<svg viewBox="0 0 96 96" width="34" height="34" aria-hidden="true"><rect x="2.6" y="2.6" width="90.8" height="90.8" rx="19" fill="#fff"/><rect x="4.4" y="4.4" width="87.2" height="87.2" rx="17.4" fill="none" stroke="#cc0000" stroke-width="3.6"/><path d="M24 69V27l13 17.5L50 27v42" fill="none" stroke="#cc0000" stroke-width="6.4" stroke-linecap="square"/><path d="M74.3 35.7 A16.0 16.0 0 1 0 80.0 48.0" fill="none" stroke="#cc0000" stroke-width="6.4" stroke-linecap="square"/><path d="M80 48v21" fill="none" stroke="#cc0000" stroke-width="6.4" stroke-linecap="square"/></svg>';
let qrLibPromise = null;
function loadQrLib() {
  if (window.MGQr) return Promise.resolve(window.MGQr);
  if (qrLibPromise) return qrLibPromise;
  qrLibPromise = new Promise((res, rej) => {
    const sc = document.createElement('script');
    sc.src = '/assets/qr.js';
    sc.onload = () => res(window.MGQr);
    sc.onerror = () => rej(new Error('qr'));
    document.head.appendChild(sc);
  });
  return qrLibPromise;
}
/* prints the receipt alone: nothing from the panel, one sheet, A4 or an 80mm roll */
async function printReceipt(o, mode) {
  const thermal = mode === '80';
  let area = document.getElementById('printArea');
  if (!area) {
    area = document.createElement('div');
    area.id = 'printArea';
    document.body.appendChild(area);
  }
  const pieces = (o.items && o.items.length) ? o.items : [{ size: o.size, sleeves: o.sleeves, labcoat: o.labcoat }];
  const settled = o.status === 'paid' || o.status === 'ready';
  const paidNow = settled ? (o.pay_plan === 'half' ? Number(o.paid_now || 0) : Number(o.price || 0)) : 0;
  const later = o.pay_plan === 'half' ? Number(o.due_later || 0) : 0;
  const money = (n) => Number(n || 0).toLocaleString('en-US');
  const st = PRINT_STATUS[o.status] || o.status;
  const paid = o.status === 'paid' || o.status === 'ready';
  const kind = (it) => it.labcoat ? 'سكرب + بالطو' : 'سكرب فقط';
  const sleeves = (it) => it.sleeves === 'with' ? 'بأكمام' : 'بدون أكمام';
  const field = (k, v, cls) => `<div${cls ? ' class="' + cls + '"' : ''}><span>${esc(k)}</span><b>${v}</b></div>`;
  area.innerHTML = `
    <div class="pr${thermal ? ' pr--thermal' : ''}">
      <div class="pr__band">
        <span class="pr__logo">${PRINT_LOGO}</span>
        <span class="pr__brand"><b>MG SCRUB</b><i>الزي التمريضي · كلية التمريض · الجامعة المصرية الصينية</i></span>
        <span class="pr__kind"><b>إيصال طلب</b><i>ORDER RECEIPT</i></span>
      </div>

      <div class="pr__top">
        <div class="pr__no"><small>رقم الطلب</small><b class="mono" dir="ltr">${esc(o.no)}</b></div>
        <span class="pr__chip ${paid ? 'is-paid' : o.status === 'unpaid' ? 'is-unpaid' : 'is-pending'}">${esc(st)}</span>
      </div>

      <div class="pr__cols">
        <section class="pr__card">
          <h3>بيانات الطالب</h3>
          <dl>
            ${field('الاسم', esc(o.name))}
            ${field('الكود الجامعي', `<span class="mono" dir="ltr">${esc(o.code)}</span>`)}
            ${field('الهاتف', `<span class="mono" dir="ltr">${esc(o.phone)}</span>`)}
            ${field('الفرقة', esc({ 1: 'الأولى', 2: 'الثانية' }[o.year] || o.year))}
          </dl>
        </section>
        <div class="pr__qrbox">
          <div class="pr__qrimg"></div>
          <small>امسح الرمز للتحقق من الطلب</small>
        </div>
      </div>

      <section class="pr__block">
        <h3>تفاصيل الطلب</h3>
        <table class="pr__items">
          <thead><tr><th>القطعة</th><th>المقاس</th><th>الأكمام</th><th class="num">الكمية</th></tr></thead>
          <tbody>
            ${pieces.map((it) => `<tr><td>${esc(kind(it))}</td><td>${esc(it.size)}</td><td>${esc(sleeves(it))}</td><td class="num">1</td></tr>`).join('')}
          </tbody>
        </table>
      </section>

      <div class="pr__sum">
        ${o.pay_plan === 'half' ? `<div class="pr__sum-row"><span>المدفوع (ديبوزيت)</span><b>${money(paidNow)} ج.م</b></div>` : ''}
        ${o.pay_plan === 'half' ? `<div class="pr__sum-row is-muted"><span>الباقي عند الاستلام</span><b>${money(later)} ج.م</b></div>` : ''}
        <div class="pr__sum-row pr__sum-row--big"><span>${settled ? 'الإجمالي المدفوع' : 'الإجمالي المطلوب'}</span><b>${money(o.price)} ج.م</b></div>
      </div>

      <div class="pr__meta">
        ${field('طريقة الدفع', o.method === 'cash' ? 'نقدي عند الاستلام' : (o.method === 'wallet' ? 'محفظة إلكترونية' : 'إنستاباي') + (o.transfer ? ` · من <span class="mono" dir="ltr">${esc(o.transfer)}</span>` : ''))}
        ${field('الرقم المرجعي', `<span class="mono" dir="ltr">${esc(o.ref || '—')}</span>`)}
        ${field('تاريخ الإرسال', esc(fmt(o.created_at)))}
        ${o.paid_at ? field('تأكيد الدفع', esc(fmt(o.paid_at))) : ''}
        ${o.delivered_at ? field('التسليم', esc(fmt(o.delivered_at))) : ''}
      </div>

      <div class="pr__foot">
        <div class="pr__verify"><span>للتحقق من الإيصال امسح الرمز أو افتح</span><b class="mono" dir="ltr">${esc(o.verify_url || '')}</b></div>
        <div class="pr__thanks">شكرًا لطلبك · الاستلام من الكلية بعد تأكيد الدفع · mgscrub-ecu.pages.dev</div>
        <div class="pr__stamp">طُبع ${esc(fmt(new Date().toISOString()))}</div>
      </div>
    </div>`;
  /* the QR is drawn locally: the print job must not wait on the network */
  if (o.qr) {
    try {
      const Q = await loadQrLib();
      const cv = Q.canvas(o.qr, thermal ? 640 : 900);
      cv.className = 'pr__qr';
      const box = area.querySelector('.pr__qrimg');
      if (box) box.appendChild(cv);
    } catch {}
  }
  let rule = document.getElementById('prPageRule');
  if (!rule) {
    rule = document.createElement('style');
    rule.id = 'prPageRule';
    document.head.appendChild(rule);
  }
  rule.textContent = thermal ? '@page{size:80mm 240mm;margin:3mm}' : '@page{size:A4;margin:12mm}';
  const done = () => {
    document.body.classList.remove('is-printing-receipt');
    try { window.removeEventListener('afterprint', done); } catch {}
  };
  document.body.classList.add('is-printing-receipt');
  window.addEventListener('afterprint', done);
  setTimeout(done, 60000);
  try { window.print(); } catch { done(); toast('تعذّرت الطباعة على هذا الجهاز'); }
}

/* ---------- order sheet actions ---------- */
const ACT_ICON = {
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  ready: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5l7.5 4.2v8.6L12 20.5 4.5 16.3V7.7z"/><path d="M8.6 11.9l2.5 2.5 4.4-4.4"/></svg>',
  hand: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 12.5l4-4 3 3 3-3 3 3 3-3"/><path d="M3.5 17.5h17"/></svg>',
  alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 8v5"/><path d="M12 16.3v.1"/></svg>',
  undo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 11.5h9a5 5 0 0 1 0 10h-2"/><path d="M9 7l-4.5 4.5L9 16"/></svg>',
  print: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 9V4.5h10V9"/><rect x="4" y="9" width="16" height="7" rx="2"/><path d="M7 14.5h10V20H7z"/></svg>',
  receipt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5h12v17l-3-2-3 2-3-2-3 2z"/><path d="M9 8.5h6M9 12.5h6"/></svg>',
  image: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="M4 6l16 12"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 7h15"/><path d="M9.5 7V4.5h5V7"/><path d="M6.8 7l.9 12.5h8.6L17.2 7"/></svg>',
};
const actRow = (id, icon, label, cls, disabled, hint) =>
  `<button class="act${cls ? ' act--' + cls : ''}" id="${id}" type="button"${disabled ? ' disabled' : ''}>` +
  `<span class="act__ico">${ACT_ICON[icon] || ''}</span>` +
  `<span class="act__t">${label}${hint ? `<small>${hint}</small>` : ''}</span>` +
  '</button>';

async function openSheet(no) {
  if (!sheet || !sheetWrap) return;
  const seq = ++sheetSeq;
  sheet.innerHTML = '<div class="sheet__bar"></div><div class="sk" style="height:220px"></div>';
  sheetWrap.classList.add('is-on');
  document.body.style.overflow = 'hidden';
  try {
    const data = await api('/api/admin/orders/' + encodeURIComponent(no));
    if (seq !== sheetSeq) return;
    const o = data.order;
    o.verify_url = data.verify_url || '';
    o.qr = data.qr || null;
    const paid = o.status === 'paid';
    /* exactly one obvious next step: confirm the money, then hand the scrubs over */
    const goPaid = o.status === 'pending' || o.status === 'unpaid';
    const goDeliver = !o.delivered_at && !goPaid;
    const prev = o.previous_images || [];
    sheet.innerHTML = `
      <div class="sheet__bar"></div>
      <div class="sheet__head">
        <h2>${esc(o.no)}</h2>
        <button class="sheet__close" id="closeSheet" aria-label="إغلاق"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" width="16" height="16"><path d="M6 6l12 12"/><path d="M18 6L6 18"/></svg></button>
      </div>
      <span class="badge ${badgeOf(o).cls}">${badgeOf(o).label}</span>
      ${o.delivered_at ? '<span class="badge badge--delivered">تم التسليم</span>' : ''}
      ${o.delivered_at ? '' : `<div class="delivery" style="margin:12px 0 2px">
        <div><b>تأكيد التسليم</b><small>اكتب كود التسليم الذي يقوله الطالب عند الاستلام</small></div>
        <div class="dcode"><input class="input mono" id="delivCode" dir="ltr" inputmode="numeric" maxlength="6" placeholder="------" aria-label="كود التسليم" aria-describedby="delivCodeLbl" data-dcode><span class="dcode__lbl" id="delivCodeLbl">كود التسليم</span></div>
      </div>`}
      <span class="dcode__err" data-dcode-err role="alert"></span>
      ${o.image ? `<img class="sheet__img" src="${o.image}" alt="إثبات التحويل">` : `<p class="sheet__noimg">${o.method === 'cash' ? 'لا توجد صورة تحويل — الدفع نقدًا عند الطلب' : 'لا توجد صورة تحويل'}</p>`}
      ${prev.length ? `<p class="sheet__time">صور سابقة (${prev.length}):</p><div class="sheet__prev">${prev.map((x) => `<img src="${x.image}" alt="صورة تحويل سابقة">`).join('')}</div>` : ''}
      <div class="kv">
        <div><dt>الطالب</dt><dd>${esc(o.name)}</dd></div>
        <div><dt>الكود الجامعي</dt><dd class="mono">${esc(o.code)}</dd></div>
        <div><dt>الهاتف</dt><dd class="mono" dir="ltr">${esc(o.phone)}</dd></div>
        <div><dt>الفرقة</dt><dd>${esc({1:'الأولى',2:'الثانية'}[o.year] || o.year)}</dd></div>
        <div><dt>المقاس</dt><dd>${esc(o.size)}</dd></div>
        <div><dt>الأكمام</dt><dd>${o.sleeves === 'with' ? 'بأكمام' : 'بدون أكمام'}</dd></div>
        <div><dt>الطلب</dt><dd>${o.labcoat ? 'سكرب + بالطو' : 'سكرب فقط'}</dd></div>
        <div><dt>الإجمالي</dt><dd>${Number(o.price).toLocaleString('en-US')} ج.م</dd></div>
        <div class="wide"><dt>السداد</dt><dd>${o.pay_plan === 'half' ? `ديبوزيت نصف المبلغ · دُفع ${Number(o.paid_now || 0).toLocaleString('en-US')} ج.م · الباقي ${Number(o.due_later || 0).toLocaleString('en-US')} ج.م عند الاستلام` : `المبلغ كامل · ${Number(o.price).toLocaleString('en-US')} ج.م`}</dd></div>
        <div class="wide"><dt>الدفع</dt><dd>${o.method === 'cash' ? 'نقدي · يُدفع عند الطلب' : `${o.method === 'wallet' ? 'محفظة إلكترونية' : 'إنستاباي'} · من <span class="mono" dir="ltr">${esc(o.transfer)}</span>`}</dd></div>
      </div>
      ${(o.edits && o.edits.length) ? `<div class="edits">
        <b>تعديلات الطالب (${o.edits.length})</b>
        ${o.edits.map((e) => `<div class="edits__row">
          <span>${fmt(e.at)}</span>
          <ul>${e.changes.map((c) => c.field === 'image'
            ? '<li><i>صورة التحويل</i> استُبدلت</li>'
            : `<li><i>${EDIT_LABEL[c.field] || c.field}</i> ${esc(editVal(c.field, c.from))} <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;width:14px;height:14px;vertical-align:middle;margin:0 3px"><path d="M19 12H5"/><path d="M11 6l-6 6 6 6"/></svg> ${esc(editVal(c.field, c.to))}</li>`).join('')}</ul>
        </div>`).join('')}
      </div>` : ''}
      <div class="log">
        <b>سجل الطلب</b>
        ${(o.status_history && o.status_history.length)
          ? o.status_history.slice().reverse().map((h) => `<div class="log__row">
              <span class="log__ico">${HIST_ICON[h.status] || '•'}</span>
              <span class="log__what">${esc(HIST_LABEL[h.status] || h.status)}${h.status === 'undelivered' ? ' · الحالة الآن: ' + esc(HIST_LABEL[o.status] || o.status) : ''}</span>
              <span class="log__when">${fmt(h.at)}</span>
              <span class="log__who mono" dir="ltr">${esc(actorLabel(h.by))}</span>
            </div>`).join('')
          : '<div class="log__row"><span class="log__ico">•</span><span class="log__what">لا يوجد سجل مسجَّل لهذا الطلب قبل تفعيل السجل</span></div>'}
      </div>
      <div class="acts">
        <div class="acts__main">
          ${goPaid ? actRow('setPaid', 'check', 'تأكيد استلام الدفع', 'go', false, 'يظهر للطالب إن الدفع تم') : ''}
          ${o.status === 'paid' ? actRow('setReady', 'ready', 'جاهز للاستلام', '', false, 'يبلغ الطالب إن الزي جاهز') : ''}
          ${!o.delivered_at ? actRow('toggleDeliver', 'hand', 'تسجيل التسليم', goDeliver ? 'go' : '', false, 'محتاج كود التسليم من الطالب') : ''}
          ${actRow('setUnpaid', 'alert', 'لم يتم استلام النقود', '', o.status === 'unpaid')}
          ${o.status && o.status !== 'pending' ? actRow('setPending', 'undo', 'إرجاع إلى جاري المراجعة') : ''}
          ${o.delivered_at ? actRow('toggleDeliver', 'undo', 'إلغاء تسجيل التسليم') : ''}
        </div>
        <div class="acts__print">
          ${actRow('printReceipt', 'print', 'طباعة A4')}
          ${actRow('printThermal', 'receipt', 'حراري 80مم')}
        </div>
        <div class="acts__danger">
          <b class="acts__danger-t">خيارات لا رجوع فيها</b>
          ${actRow('purgeImg', 'image', 'حذف صورة التحويل', 'danger', !o.image)}
          ${actRow('deleteOrder', 'trash', 'حذف الطلب', 'danger')}
        </div>
      </div>
      <p class="sheet__time">${paid ? 'تم التأكيد · ' + fmt(o.paid_at) : 'أُرسل · ' + fmt(o.created_at)}</p>
    `;
    $('#closeSheet').addEventListener('click', closeSheet);
    const bPrint = $('#printReceipt');
    if (bPrint) bPrint.addEventListener('click', () => printReceipt(o, 'a4'));
    const bThermal = $('#printThermal');
    if (bThermal) bThermal.addEventListener('click', () => printReceipt(o, '80'));
    let statusBusy = false;
    const setStatus = async (status, okMsg) => {
      if (statusBusy) return;
      statusBusy = true;
      const btns = [...document.querySelectorAll('.acts .act')];
      const wasDisabled = new Map(btns.map((b) => [b, b.disabled]));
      btns.forEach((b) => { b.disabled = true; b.setAttribute('aria-busy', 'true'); });
      try {
        const r = await api(`/api/admin/orders/${encodeURIComponent(o.no)}/status`, { method: 'POST', body: JSON.stringify({ status }) });
        toast(r && r.unchanged ? 'الحالة محدَّثة بالفعل' : okMsg);
        closeSheet();
        load(true);
      } catch {
        toast('تعذّر حفظ التغييرات');
      } finally {
        statusBusy = false;
        btns.forEach((b) => { b.disabled = wasDisabled.get(b) === true; b.removeAttribute('aria-busy'); });
      }
    };
    const bPaid = $('#setPaid');
    const bUnpaid = $('#setUnpaid');
    const bPending = $('#setPending');
    const bReady = $('#setReady');
    if (bReady) bReady.addEventListener('click', () => setStatus('ready', 'أُعلن أن الطلب جاهز للاستلام'));
    if (bPaid) bPaid.addEventListener('click', () => { if (!confirm(`تأكيد استلام الدفع للطلب ${o.no}؟`)) return; setStatus('paid', 'تم التأكد من استلام الدفع'); });
    if (bUnpaid) bUnpaid.addEventListener('click', () => setStatus('unpaid', 'سُجّل أن النقود لم تُستلم'));
    if (bPending) bPending.addEventListener('click', () => setStatus('pending', 'أُعيد الطلب إلى جاري المراجعة'));
    const bDeliver = $('#toggleDeliver');
    if (bDeliver) bDeliver.addEventListener('click', async () => {
      const wantDelivered = !o.delivered_at;
      const codeEl = $('#delivCode');
      const code = codeEl ? codeEl.value.replace(/\D/g, '') : '';
      if (wantDelivered && code.length < 3) {
        dcodeError(sheet, 'اكتب كود التسليم اللي قاله الطالب', codeEl);
        return;
      }
      if (wantDelivered && !confirm(`تسجيل تسليم الطلب ${o.no}؟ هيظهر في «الطلبات التي تم تسليمها».`)) return;
      bDeliver.disabled = true;
      bDeliver.textContent = 'جارٍ الحفظ…';
      try {
        const res = await api(`/api/admin/orders/${encodeURIComponent(o.no)}/deliver`, {
          method: 'POST',
          body: JSON.stringify({ delivered: wantDelivered, code }),
        });
        if (!res.ok) {
          if (res.error === 'not_paid') {
            dcodeError(sheet, 'الطلب لم يُدفع بعد — أكّد استلام الدفع أولًا', codeEl);
            bDeliver.disabled = false;
            bDeliver.textContent = 'تم التسليم';
            return;
          }
          if (res.error === 'bad_code' || res.error === 'code_required') {
            dcodeFails += 1;
            dcodeError(sheet, dcodeFails >= 3
              ? `كود التسليم غير صحيح — جرّبت ${dcodeFails} مرات، اتأكد من الكود مع الطالب`
              : 'كود التسليم غير صحيح — اسأل الطالب تاني', codeEl);
            bDeliver.disabled = false;
            bDeliver.textContent = 'تم التسليم';
            return;
          }
          if (res.error === 'no_code') {
            dcodeError(sheet, 'الطلب مالوش كود تسليم — تواصل مع الدعم', codeEl);
            bDeliver.disabled = false;
            bDeliver.textContent = 'تم التسليم';
            return;
          }
          throw new Error('failed');
        }
        dcodeFails = 0;
        toast(wantDelivered ? 'تم تسجيل تسليم الطلب' : 'أُلغي تسجيل التسليم');
        closeSheet();
        reloadCurrent();
      } catch (e) {
        toast(e && e.message === 'rate_limited' ? 'كود غلط كتير على الطلب ده — مقفول ١٠ دقايق، جرّب بعدها' : 'تعذّر حفظ التسليم');
        bDeliver.disabled = false;
        bDeliver.textContent = wantDelivered ? 'تم التسليم' : 'إلغاء تسجيل التسليم';
      }
    });
    const bPurge = $('#purgeImg');
    if (bPurge) bPurge.addEventListener('click', async () => {
      if (!confirm('حذف صورة التحويل لهذا الطلب نهائيًا؟')) return;
      bPurge.disabled = true;
      try {
        await api(`/api/admin/orders/${encodeURIComponent(o.no)}/purge-image`, { method: 'POST', body: '{}' });
        toast('تم حذف صورة التحويل');
        openSheet(o.no);
        load(true);
      } catch {
        toast('تعذّر حذف الصورة');
        bPurge.disabled = false;
      }
    });
    const bDelete = $('#deleteOrder');
    if (bDelete) bDelete.addEventListener('click', async () => {
      if (!confirm(`حذف الطلب ${o.no} نهائيًا؟ سيُحرَّر الكود الجامعي ${o.code}.`)) return;
      bDelete.disabled = true;
      try {
        await api(`/api/admin/orders/${encodeURIComponent(o.no)}`, { method: 'DELETE' });
        toast('تم حذف الطلب وتحرير الكود');
        closeSheet();
        load(true);
      } catch {
        toast('تعذّر حذف الطلب');
        bDelete.disabled = false;
      }
    });
  } catch {
    if (seq !== sheetSeq) return;
    sheet.innerHTML = '<div class="sheet__bar"></div><div class="empty">تعذّر تحميل الطلب</div>';
  }
}

/* ---------- store errors page ---------- */
async function loadErrors() {
  const box = $('#errorsList');
  if (!box) return;
  box.innerHTML = '<div class="sk" style="height:80px"></div><div class="sk" style="height:80px"></div>';
  try {
    const data = await api('/api/admin/errors');
    const items = data.items || [];
    setText('#errorsPageCount', items.length ? items.length + ' خطأ مسجّل' : 'لا توجد أخطاء مسجّلة');
    const ec = $('#errorsCount'); if (ec) { const plain = ec.classList.contains('setrow__badge'); ec.textContent = items.length ? (plain ? String(items.length) : '(' + items.length + ')') : ''; }
    if (!items.length) { box.innerHTML = '<div class="empty">لا توجد أخطاء مسجّلة</div>'; return; }
    box.innerHTML = '';
    items.forEach((it) => {
      const el = document.createElement('div');
      el.className = 'edits__row';
      el.style.marginBottom = '10px';
      el.innerHTML = `<b class="mono" dir="ltr">${esc(it.message || '')}</b>
        <span dir="ltr" style="display:block">${fmtDay(it.at)} ${fmtClock(it.at)} · ${esc(it.path || '')}${it.method ? ' · ' + esc(it.method) : ''}${it.where ? ' · ' + esc(it.where) : ''}</span>
        ${it.detail ? `<p style="margin:4px 0;color:#666;font-size:12px;white-space:pre-wrap;direction:ltr;text-align:left">${esc(String(it.detail).slice(0, 300))}</p>` : ''}
        <button class="btn btn--ghost btn--sm" type="button" style="width:auto;margin-top:6px">حذف</button>`;
      el.querySelector('button').addEventListener('click', async (ev) => {
        const b = ev.currentTarget; b.disabled = true;
        try { await api('/api/admin/errors/' + encodeURIComponent(it.id), { method: 'DELETE' }); toast('حُذف'); loadErrors(); refreshInboxCounts(); }
        catch { toast('تعذّر الحذف'); b.disabled = false; }
      });
      box.appendChild(el);
    });
  } catch { box.innerHTML = '<div class="empty">تعذّر تحميل الأخطاء</div>'; }
}

/* ---------- delivered orders list (newest order number on top) ---------- */
const noNum = (no) => { const m = String(no || '').match(/(\d+)\s*$/); return m ? Number(m[1]) : 0; };
async function loadDelivered() {
  const box = $('#deliveredList');
  if (!box) return;
  box.innerHTML = '<div class="sk"></div><div class="sk"></div><div class="sk"></div>';
  try {
    const d = await api('/api/admin/orders?status=delivered&all=1');
    const list = (d.orders || []).slice().sort((a, b) => noNum(b.no) - noNum(a.no));
    const n = list.length || Number(d.total || 0);
    setText('#delivCount', n ? `${n} طلب تم تسليمه` : '');
    setText('#sectDelivered', n ? n + ' طلب' : '');
    if (!list.length) { box.innerHTML = '<div class="empty">لا توجد طلبات سُلّمت بعد</div>'; return; }
    box.innerHTML = '';
    list.forEach((o) => {
      const el = document.createElement('button');
      el.className = 'order';
      el.type = 'button';
      el.innerHTML = `
        <span class="order__main">
          <span class="order__name">${esc(o.name)}</span>
          <span class="order__meta">${esc(o.size)} · ${o.labcoat ? 'سكرب + بالطو' : 'سكرب فقط'} · سُلّم ${fmtDay(o.delivered_at)}</span>
        </span>
        <span class="order__side">
          <span class="order__no">${esc(o.no)}</span>
          <span class="order__price">${Number(o.price).toLocaleString('en-US')} ج.م</span>
        </span>
        <span class="order__badges"><span class="badge badge--delivered">تم التسليم</span></span>
      `;
      el.addEventListener('click', () => openSheet(o.no));
      box.appendChild(el);
    });
  } catch (err) {
    if (String(err && err.message) === 'unauthorized') return;
    box.innerHTML = '<div class="empty">تعذّر تحميل القائمة</div>';
  }
}

/* ---------- boot ---------- */
async function loadCounters() {
  try {
    const data = await api('/api/admin/orders?limit=1&offset=0&status=all&q=');
    counters = data.counters || {};
    setText('#stWait', counters.pending || 0);
    setText('#stPaid', counters.paid || 0);
    setText('#stUnpaid', counters.unpaid || 0);
    setText('#stTotal', counters.all || 0);
    setText('#sectPending', (counters.pending || 0) + ' طلب');
    setText('#tabPendingN', counters.pending || 0);
    setText('#tabPaidN', counters.paid || 0);
    $$('.tab[data-tab]').forEach((t) => t.classList.toggle('is-on', t.dataset.tab === filter));
    setText('#sectUnpaid', counters.unpaid ? counters.unpaid + ' طلب' : '');
    setText('#sectPaid', (counters.paid || 0) + ' طلب');
    setText('#sectDelivered', counters.delivered ? counters.delivered + ' طلب' : '');
    setSync(new Date().toISOString());
  } catch {}
}

if (tokenFromHash()) {
  token = tokenFromHash();
  saveToken(token);
  /* the session token rides in the URL hash between panel pages for in-app browsers:
     read it once, then take it out of the address bar so it is not left in history, a
     screenshot or a copied link */
  try { history.replaceState(null, '', location.pathname + location.search); } catch {}
}
/* the panel locks itself after a long time in the background: no session is left
   sitting open in an app the admin forgot about */
let hiddenAt = 0;
const IDLE_LOCK_MS = 15 * 60 * 1000;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); return; }
  if (!hiddenAt) return;
  const away = Date.now() - hiddenAt;
  hiddenAt = 0;
  if (away < IDLE_LOCK_MS || !token) return;
  const t = token;
  try { sessionStorage.setItem('mg_locked', '1'); } catch {}
  clearToken();
  token = '';
  try {
    fetch(API + '/api/admin/logout', { method: 'POST', headers: { Authorization: 'Bearer ' + t, 'X-Device': DEVICE }, keepalive: true });
  } catch {}
  location.replace('/admin');
});
/* tell him why the sign-in form came back, once */
try {
  const locked = (() => { try { return sessionStorage.getItem('mg_locked') === '1'; } catch { return false; } })();
  if (locked) {
    try { sessionStorage.removeItem('mg_locked'); } catch {}
    const e = $('#loginErr');
    if (e) e.textContent = 'قفلت الجلسة بعد فترة في الخلفية. سجّل الدخول تاني.';
  }
} catch {}
/* keep the splash up until the session is checked, so the panel never appears and then bounces to sign-in */
function startSession(st) {
  if (st === 'auth') { reportAuthFail(); showSessionEnded(); return; }
  /* the next panel page may skip the splash: this session was just confirmed by the server */
  if (st === 'ok') { try { sessionStorage.setItem('mg_verified_at', String(Date.now())); } catch {} }
  /* a network problem is not a session: never render the panel on a guess */
  if (st !== 'ok') { showCheckFailed(); return; }
  showDash();
  setPageTitle();
  if ($('#orders')) load(); else if ($('#deliveredList')) loadDelivered(); else if ($('#errorsList')) loadErrors(); else if ($('#auditList')) loadAudit(); else loadCounters();
  refreshInboxCounts();
}
function checkSession() {
  /* an already-expired token never gets a chance to draw anything */
  if (!token || tokenExpired(token)) { showSessionEnded(); return Promise.resolve('auth'); }
  let done = false;
  const slow = setTimeout(() => { if (!done) showCheckFailed(); }, 9000);
  return refreshToken(true).then((st) => {
    done = true; clearTimeout(slow);
    startSession(st);
    return st;
  }).catch(() => { done = true; clearTimeout(slow); showCheckFailed(); return 'net'; });
}
if (token) {
  checkSession();
} else if (PAGE_NAME !== 'home') {
  showSessionEnded();
} else {
  showAuth();
}
/* coming back from the background (or from the browser's back-forward cache) re-checks
   the session before anything protected is shown again */
window.addEventListener('pageshow', (e) => {
  if (!e.persisted) return;
  checkSession();
});

/* back from the background after a while (phone app switch, screen off): the session may have
   ended server-side, so the panel is hidden again and re-checked before anything shows */
let hiddenSince = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenSince = Date.now(); return; }
  const away = hiddenSince ? Date.now() - hiddenSince : 0;
  hiddenSince = 0;
  if (away < 60000) return;
  checkSession();
});

/* signing out in one tab signs out the others: no tab keeps a live panel */
window.addEventListener('storage', (e) => {
  if (!e || e.key !== 'mg_admin_out') return;
  if (!token && !readToken()) { showSessionEnded(); return; }
  try { toast('تم تسجيل الخروج'); } catch {}
  showSessionEnded();
});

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
    el.src = '/assets/jsqr.min.js';
    el.onload = () => resolve(window.jsQR);
    el.onerror = () => reject(new Error('jsqr'));
    document.head.appendChild(el);
  });
  return jsqrPromise;
};

const stopCamera = () => {
  scanning = false;
  clearTimeout(scanTimer);
  try { clearInterval(refocusTimer); } catch {}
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
        <div><dt>الكود الجامعي</dt><dd class="mono">${esc(o.code)}</dd></div>
        <div><dt>الهاتف</dt><dd class="mono"><a href="tel:${esc(o.phone)}" dir="ltr">${esc(o.phone)}</a></dd></div>
        <div><dt>المقاس</dt><dd>${esc(o.size)} · ${esc(editVal('sleeves', o.sleeves))}</dd></div>
        <div><dt>نوع الطلب</dt><dd>${esc(editVal('labcoat', o.labcoat))}</dd></div>
        <div><dt>الإجمالي</dt><dd>${Number(o.price).toLocaleString('en-US')} ج.م</dd></div>
        <div data-opt><dt>الرقم المرجعي</dt><dd class="mono">${esc(o.ref)}</dd></div>
        <div data-opt><dt>الفرقة</dt><dd>${esc(editVal('year', o.year))}</dd></div>
        <div data-opt><dt>طريقة الدفع</dt><dd>${esc(editVal('method', o.method))}</dd></div>
      </dl>
      ${!paid ? '<p class="warn">هذا الطلب لم يُؤكَّد استلام دفعه بعد. يُرجى التحقق قبل التسليم.</p>' : ''}
      ${delivered ? `<p class="ok">تم تسجيل التسليم في ${fmt(o.delivered_at)}</p>` : ''}
      <div class="actions">
        ${delivered
          ? '<button class="btn btn--ghost" type="button" data-undo>إلغاء تسجيل التسليم</button>'
          : '<div class="dcode"><input class="input mono" type="text" inputmode="numeric" maxlength="6" dir="ltr" placeholder="------" aria-label="كود التسليم" aria-describedby="dcodeLbl" data-dcode><span class="dcode__lbl" id="dcodeLbl">كود التسليم</span></div><button class="btn" type="button" data-deliver>تم التسليم</button>'}
        <span class="dcode__err" data-dcode-err role="alert"></span>
      </div>
    </div>
  `;
  const deliver = host.querySelector('[data-deliver]');
  const undo = host.querySelector('[data-undo]');
  if (deliver) deliver.addEventListener('click', () => {
    const inp = host.querySelector('[data-dcode]');
    const code = inp ? inp.value.replace(/\D/g, '') : '';
    if (code.length < 3) { dcodeError(host, 'اكتب كود التسليم اللي قاله الطالب', inp); return; }
    markDelivered(o, true, deliver, code, host);
  });
  if (undo) undo.addEventListener('click', () => markDelivered(o, false, undo, host));
}

/* one clear message under the delivery-code field, kept in sync with the red toast */
function dcodeError(host, msg, input) {
  const box = host && host.querySelector ? host.querySelector('[data-dcode-err]') : null;
  if (box) box.textContent = msg || '';
  if (input) {
    input.classList.toggle('is-bad', !!msg);
    if (msg) {
      try { input.focus(); input.select(); } catch {}
    }
  }
  if (msg) toast(msg);
}
let dcodeFails = 0;

async function markDelivered(o, delivered, btn, code, host) {
  btn.disabled = true;
  btn.textContent = 'جارٍ الحفظ…';
  const scope = host || btn.closest('.deliver-card, .sheet, .actions') || document;
  const inp = scope.querySelector ? scope.querySelector('[data-dcode]') : null;
  if (delivered) dcodeError(scope, '', inp);
  try {
    const data = await api(`/api/admin/orders/${encodeURIComponent(o.no)}/deliver`, {
      method: 'POST',
      body: JSON.stringify({ delivered, code: code || '' }),
    });
    if (!data.ok) {
      if (data.error === 'not_paid') {
        dcodeError(scope, 'الطلب لم يُدفع بعد — أكّد استلام الدفع أولًا', inp);
        btn.disabled = false;
        btn.textContent = 'تم التسليم';
        return;
      }
      if (data.error === 'bad_code' || data.error === 'code_required') {
        dcodeFails += 1;
        dcodeError(scope, dcodeFails >= 3
          ? `كود التسليم غير صحيح — جرّبت ${dcodeFails} مرات، اتأكد من الكود مع الطالب`
          : 'كود التسليم غير صحيح — اسأل الطالب تاني', inp);
        btn.disabled = false;
        btn.textContent = 'تم التسليم';
        return;
      }
      if (data.error === 'no_code') {
        dcodeError(scope, 'الطلب مالوش كود تسليم — تواصل مع الدعم', inp);
        btn.disabled = false;
        btn.textContent = 'تم التسليم';
        return;
      }
      throw new Error('failed');
    }
    dcodeFails = 0;
    toast(delivered ? 'تم تسجيل تسليم الطلب' : 'أُلغي تسجيل التسليم');
    o.delivered_at = data.order.delivered_at;
    /* redraw the card the admin is actually looking at: the caller's host, never a guess */
    const target = host || scope;
    if (target && typeof target.innerHTML === 'string') orderCard(o, target);
    if (btn && btn.isConnected) {
      btn.disabled = false;
      btn.textContent = delivered ? 'إلغاء تسجيل التسليم' : 'تم التسليم';
    }
    load();
  } catch (e) {
    toast(e && e.message === 'rate_limited' ? 'كود غلط كتير على الطلب ده — مقفول ١٠ دقايق، جرّب بعدها' : 'تعذّر حفظ التسليم');
    btn.disabled = false;
    btn.textContent = delivered ? 'تم التسليم' : 'إلغاء تسجيل التسليم';
  }
}

/* the fixed "scan another" action: it shows after every scan, correct code or not */
function scanAgainBar() {
  let bar = document.getElementById('scanAgainBar');
  if (!bar) {
    bar = document.createElement('div');
    bar.className = 'scanagain';
    bar.id = 'scanAgainBar';
    bar.hidden = true;
    bar.innerHTML = '<button class="btn scanagain__btn" type="button" id="scanAgain">'
      + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
      + '<path d="M4 8.5V5.5A1.5 1.5 0 0 1 5.5 4H8.5"/><path d="M15.5 4h3A1.5 1.5 0 0 1 20 5.5v3"/>'
      + '<path d="M20 15.5v3a1.5 1.5 0 0 1-1.5 1.5h-3"/><path d="M8.5 20h-3A1.5 1.5 0 0 1 4 18.5v-3"/>'
      + '<path d="M4.5 12h15"/></svg><span>مسح طلب آخر</span></button>';
    scanView.appendChild(bar);
    bar.querySelector('button').addEventListener('click', () => {
      scanResult.hidden = true;
      scanResult.innerHTML = '';
      bar.hidden = true;
      scanView.classList.remove('has-again');
      scanView.classList.remove('is-result');
      startCamera();
    });
  }
  scanView.classList.add('has-again');
  return bar;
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
      /* a clean error screen: the camera stage steps aside, the message and the action stay */
      scanResult.innerHTML = '<p class="scan__fail">' + msg + '</p>';
      scanResult.hidden = false;
      scanView.classList.add('is-result');
      scanAgainBar().hidden = false;
      return;
    }
    scanHint.textContent = 'تم قراءة الرمز';
    scanView.classList.add('is-result');
    orderCard(data.order, scanResult);
    scanAgainBar().hidden = false;
  } catch {
    scanHint.textContent = 'تعذّر التحقق، يُرجى المحاولة مرة أخرى';
    scanAgainBar().hidden = false;
  }
}

const SCAN_W = 1280;   // decode at the camera's own resolution, never below what a QR needs at arm's length

function decodeCanvas(src, sx, sy, sw, sh, outW) {
  if (!scanCanvas) scanCanvas = document.createElement('canvas');
  const scale = Math.min(1, outW / sw);
  const w = Math.max(1, Math.round(sw * scale)), h = Math.max(1, Math.round(sh * scale));
  scanCanvas.width = w; scanCanvas.height = h;
  const g = scanCanvas.getContext('2d', { willReadFrequently: true });
  g.drawImage(src, sx, sy, sw, sh, 0, 0, w, h);
  const img = g.getImageData(0, 0, w, h);
  return window.jsQR(img.data, w, h, { inversionAttempts: 'dontInvert' });
}

async function scanLoop() {
  if (!scanning) return;
  if (document.hidden) { scanTimer = setTimeout(scanLoop, 400); return; }
  try {
    if (detector) {
      const codes = await detector.detect(video);
      if (codes && codes.length && codes[0].rawValue) return handleCode(codes[0].rawValue);
    } else if (window.jsQR && video.readyState >= 2 && video.videoWidth) {
      const vw = video.videoWidth, vh = video.videoHeight;
      /* the QR is held inside the frame marks, so look at the middle of the picture first:
         same pixels, no wasted work on the background, and no downscaling of the code itself */
      const side = Math.round(Math.min(vw, vh) * 0.62);
      let res = decodeCanvas(video, Math.round((vw - side) / 2), Math.round((vh - side) / 2), side, side, SCAN_W);
      if (!res || !res.data) res = decodeCanvas(video, 0, 0, vw, vh, SCAN_W);
      if (res && res.data) return handleCode(res.data);
    }
  } catch {}
  scanTimer = setTimeout(scanLoop, detector ? 120 : 110);
}

/* the phone camera opens in its default (low) mode: ask it for the largest frame it has,
   lock focus/exposure to continuous so nothing needs tapping, and keep re-focusing when the
   hardware only offers single-shot focus */
let refocusTimer = null;
async function tuneCamera(s) {
  const track = s && s.getVideoTracks ? s.getVideoTracks()[0] : null;
  if (!track || !track.applyConstraints) return;
  let caps = {};
  try { caps = track.getCapabilities ? track.getCapabilities() : {}; } catch {}
  const capW = (caps.width && caps.width.max) || 0;
  const capH = (caps.height && caps.height.max) || 0;
  const want = { width: { ideal: Math.min(capW || 1920, 1920) }, height: { ideal: Math.min(capH || 1080, 1080) } };
  const adv = [];
  const modes = (caps.focusMode || []);
  if (modes.includes('continuous')) adv.push({ focusMode: 'continuous' });
  else if (modes.includes('single-shot')) adv.push({ focusMode: 'single-shot' });
  if ((caps.exposureMode || []).includes('continuous')) adv.push({ exposureMode: 'continuous' });
  if ((caps.whiteBalanceMode || []).includes('continuous')) adv.push({ whiteBalanceMode: 'continuous' });
  if (caps.zoom && Number(caps.zoom.min) < 1) adv.push({ zoom: 1 });
  try { await track.applyConstraints({ ...want, ...(adv.length ? { advanced: adv } : {}) }); } catch {}
  /* hardware that only has single-shot focus: nudge it every 1.5s so the code stays sharp */
  clearInterval(refocusTimer);
  if (!modes.includes('continuous') && modes.includes('single-shot')) {
    refocusTimer = setInterval(() => {
      if (!scanning) return;
      try { track.applyConstraints({ advanced: [{ focusMode: 'single-shot' }] }); } catch {}
    }, 1500);
  }
}

async function startCamera() {
  scanResult.hidden = true;
  const bar = document.getElementById('scanAgainBar');
  if (bar) bar.hidden = true;
  scanView.classList.remove('has-again');
  scanView.classList.remove('is-result');
  scanHint.textContent = 'جارٍ تشغيل الكاميرا…';
  const env = { facingMode: { ideal: 'environment' } };
  const tries = [
    { video: { ...env, width: { ideal: 2560 }, height: { ideal: 1440 }, advanced: [{ focusMode: 'continuous' }] }, audio: false },
    { video: { ...env, width: { ideal: 1920 }, height: { ideal: 1080 }, advanced: [{ focusMode: 'continuous' }] }, audio: false },
    { video: { ...env, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false },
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
  await tuneCamera(stream);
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
  const bar = document.getElementById('scanAgainBar');
  if (bar) bar.hidden = true;
  scanView.classList.remove('has-again');
  document.body.style.overflow = '';
}

on('#openScan', 'click', openScan);
on('#closeScan', 'click', closeScan);

on('#scanPhoto', 'change', async (e) => {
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
on('#openFind', 'click', openFind);
on('#closeFind', 'click', closeFind);

on('#findForm', 'submit', async (e) => {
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


/* ---------- last seven days: views, lookups, orders ---------- */

/* ---------- sign out after a period with no activity ---------- */
(() => {
  const IDLE_MS = 20 * 60 * 1000;
  let timer = null;
  const reset = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (readToken()) {
        try { toast('تم تسجيل الخروج لعدم النشاط'); } catch {}
        logout(true);
      }
    }, IDLE_MS);
  };
  ['click', 'keydown', 'touchstart', 'scroll'].forEach((ev) => document.addEventListener(ev, reset, { passive: true }));
  reset();
})();


/* ---------- student messages and store errors ---------- */
const KIND_LABEL = { complaint: 'شكوى', question: 'استفسار' };

async function openInbox(kind) {
  const isErr = kind === 'errors';
  const title = isErr ? 'أخطاء المتجر' : 'رسائل الطلاب';
  sheet.innerHTML = '<div class="sheet__bar"></div><div class="sk" style="height:200px"></div>';
  sheetWrap.classList.add('is-on');
  document.body.style.overflow = 'hidden';
  try {
    const data = await api('/api/admin/' + kind);
    const items = data.items || [];
    sheet.innerHTML = `<div class="sheet__bar"></div>
      <div class="sheet__head"><h2>${title}</h2><button class="sheet__close" id="closeSheet" aria-label="إغلاق"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" width="16" height="16"><path d="M6 6l12 12"/><path d="M18 6L6 18"/></svg></button></div>
      ${items.length ? items.map((it) => isErr
        ? `<div class="edits__row" style="margin-bottom:10px">
             <b class="mono" dir="ltr">${esc(it.message || '')}</b>
             <span>${fmt(it.at)} · ${esc(it.where || '')} · ${esc(it.path || '')} ${it.method ? '· ' + esc(it.method) : ''}</span>
             ${it.detail ? `<p style="margin:4px 0;color:#666;font-size:12px;white-space:pre-wrap;direction:ltr;text-align:left">${esc(String(it.detail).slice(0, 300))}</p>` : ''}
             <button class="btn btn--ghost btn--sm" type="button" data-del="${esc(it.id)}">حذف</button>
           </div>`
        : `<div class="edits__row" style="margin-bottom:10px">
             <b>${esc(KIND_LABEL[it.kind] || 'رسالة')}${it.name ? ' · ' + esc(it.name) : ''}</b>
             <span>${fmt(it.at)}${it.phone ? ' · <span class="mono" dir="ltr">' + esc(it.phone) + '</span>' : ''}${it.order_no ? ' · رقم الطلب <span class="mono" dir="ltr">' + esc(it.order_no) + '</span>' : ''}</span>
             <p style="margin:6px 0;line-height:1.8">${esc(it.message)}</p>
             ${it.image_count ? `<button class="btn btn--ghost btn--sm" type="button" data-imgs="${esc(it.id)}">الصور (${it.image_count})</button><div class="fb-thumbs" data-thumbs="${esc(it.id)}"></div>` : ''}
             <button class="btn btn--ghost btn--sm" type="button" data-del="${esc(it.id)}">حذف</button>
           </div>`).join('') : '<div class="empty">لا يوجد شيء هنا</div>'}`;
    document.body.style.overflow = 'hidden';
    $('#closeSheet').addEventListener('click', closeSheet);
    sheet.querySelectorAll('[data-imgs]').forEach((b) => b.addEventListener('click', async () => {
      const id = b.dataset.imgs;
      const box = sheet.querySelector(`[data-thumbs="${id}"]`);
      if (!box || box.dataset.loaded) return;
      b.disabled = true;
      try {
        const r = await api('/api/admin/feedback/' + encodeURIComponent(id) + '/images');
        const safe = (u) => { const v = String(u || ''); return /^data:image\//i.test(v) || /^https:\/\/ecu-scrubs-api\.ecu-lms\.workers\.dev\//.test(v) ? v : ''; };
        box.innerHTML = (r.images || []).map(safe).filter(Boolean).map((src, i) => `<a href="${src}" target="_blank" rel="noopener"><img src="${src}" alt="صورة ${i + 1}"></a>`).join('');
        box.dataset.loaded = '1';
        b.hidden = true;
      } catch { toast('تعذّر تحميل الصور'); b.disabled = false; }
    }));
    sheet.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => {
      b.disabled = true;
      try {
        await api('/api/admin/' + kind + '/' + encodeURIComponent(b.dataset.del), { method: 'DELETE' });
        toast('حُذف');
        openInbox(kind);
        refreshInboxCounts();
      } catch { toast('تعذّر الحذف'); b.disabled = false; }
    }));
  } catch {
    toast('تعذّر التحميل');
    closeSheet();
  }
}

async function refreshInboxCounts() {
  if (!readToken()) return;
  try {
    const [f, e] = await Promise.all([api('/api/admin/feedback'), api('/api/admin/errors')]);
    const fc = $('#feedbackCount'); const ec = $('#errorsCount');
    if (fc) fc.textContent = (f.items || []).length ? '(' + f.items.length + ')' : '';
    if (ec) { const n0 = (e.items || []).length; const plain = ec.classList.contains('setrow__badge'); ec.textContent = n0 ? (plain ? String(n0) : '(' + n0 + ')') : ''; }
    const n = (f.items || []).length;
    setText('#sectMsgs', n ? n + ' جديد' : '');
  } catch {}
}

/* ---------- admin action log ---------- */
const AUDIT_LABEL = {
  login: 'دخول', login_failed: 'محاولة دخول فاشلة', login_locked: 'قفل مؤقت بعد محاولات فاشلة', logout: 'خروج', logout_all: 'خروج من كل الأجهزة',
  status: 'تغيير حالة', deliver: 'تسجيل تسليم', undeliver: 'إلغاء تسليم',
  delete_order: 'حذف طلب', purge_image: 'حذف صورة تحويل', export_csv: 'تصدير ملف الطلبات',
  wipe: 'محو المتجر', backup: 'نسخة احتياطية', restore: 'استعادة نسخة'
};
async function openAudit() {
  sheet.innerHTML = '<div class="sheet__bar"></div><div class="sk" style="height:200px"></div>';
  sheetWrap.classList.add('is-on');
  document.body.style.overflow = 'hidden';
  try {
    const data = await api('/api/admin/audit?limit=150');
    const items = data.entries || [];
    sheet.innerHTML = `<div class="sheet__bar"></div>
      <div class="sheet__head"><h2>سجل الإجراءات</h2><button class="sheet__close" id="closeSheet" aria-label="إغلاق"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" width="16" height="16"><path d="M6 6l12 12"/><path d="M18 6L6 18"/></svg></button></div>
      ${items.length ? items.map((it) => `<div class="edits__row" style="margin-bottom:8px">
          <b>${esc(AUDIT_LABEL[it.action] || it.action)}${it.no ? ' · <span class="mono" dir="ltr">' + esc(it.no) + '</span>' : ''}</b>
          <span>${fmt(it.at)} · ${esc(it.by || '')}${it.ip ? ' · <span class="mono" dir="ltr">' + esc(it.ip) + '</span>' : ''}${it.minutes ? ' · ' + it.minutes + ' د' : ''}${it.status ? ' · ' + esc(it.status) : ''}${it.count != null ? ' · ' + it.count : ''}${it.deleted != null ? ' · ' + it.deleted : ''}</span>
        </div>`).join('') : '<div class="empty">لا يوجد سجل بعد</div>'}`;
    $('#closeSheet').addEventListener('click', closeSheet);
  } catch {
    toast('تعذّر تحميل السجل');
    closeSheet();
  }
}
/* ---------- the audit screen (/admin/audit) ---------- */
const AUDIT_GROUP = {
  status: 'pay', deliver: 'deliver', undeliver: 'deliver',
  edit_order: 'edit', delete_order: 'delete', purge_image: 'delete',
  backup: 'backup', restore: 'backup', wipe: 'backup', export_csv: 'backup', logout_all: 'backup',
  login: 'login', login_failed: 'login', login_locked: 'login', logout: 'login', logout_all: 'login',
};
const AUDIT_ICON = {
  pay: '<path d="M4 7h16v10H4z"/><path d="M8 12h8"/>',
  deliver: '<path d="M4.5 12.5l4.5 4.5L19.5 6.5"/>',
  edit: '<path d="M4 20h4l10-10-4-4L4 16z"/><path d="M14 6l4 4"/>',
  delete: '<path d="M5 7h14"/><path d="M9 7V5h6v2"/><path d="M7 7l1 13h8l1-13"/>',
  backup: '<path d="M12 4v10"/><path d="M8 10l4 4 4-4"/><path d="M5 19h14"/>',
  login: '<path d="M14 4h4v16h-4"/><path d="M10 8l4 4-4 4"/><path d="M14 12H4"/>',
  all: '<circle cx="12" cy="12" r="8"/>',
};
const AUDIT_STATUS_AR = { pending: 'جاري المراجعة', paid: 'تم التأكد من الدفع', unpaid: 'لم يتم استلام النقود', ready: 'جاهز للاستلام', delivered: 'تم التسليم' };
const auditState = { f: 'all', q: '', rows: [], total: 0 };
async function loadAudit() {
  const box = $('#auditList');
  if (!box) return;
  box.innerHTML = '<div class="sk" style="height:64px"></div><div class="sk" style="height:64px"></div><div class="sk" style="height:64px"></div>';
  try {
    const d = await api('/api/admin/audit?limit=300');
    auditState.rows = d.entries || [];
    auditState.total = Number(d.total || 0);
    paintAudit();
  } catch {
    box.innerHTML = '<div class="empty">تعذّر تحميل السجل</div>';
  }
}
function paintAudit() {
  const box = $('#auditList');
  if (!box) return;
  const q = auditState.q.trim().toLowerCase();
  const rows = auditState.rows.filter((it) => {
    if (auditState.f !== 'all' && (AUDIT_GROUP[it.action] || 'all') !== auditState.f) return false;
    if (!q) return true;
    return [it.no, it.by, it.action, it.status].filter(Boolean).join(' ').toLowerCase().includes(q);
  });
  const shown = auditState.rows.length;
  setText('#auditCount', !rows.length ? 'لا توجد إجراءات مطابقة'
    : (rows.length === shown ? `${shown} إجراء محفوظ · الأحدث الأول` : `${rows.length} من ${shown} إجراء`));
  if (!rows.length) { box.innerHTML = '<div class="empty">لا يوجد سجل مطابق</div>'; return; }
  box.innerHTML = rows.map((it) => {
    const grp = AUDIT_GROUP[it.action] || 'all';
    const extra = [
      it.status ? `الحالة: ${esc(AUDIT_STATUS_AR[it.status] || it.status)}` : '',
      it.count != null ? `${it.count} عنصر` : '',
      it.deleted != null ? `${it.deleted} محذوف` : '',
      it.changed != null ? `${it.changed} تغيير` : '',
    ].filter(Boolean).join(' · ');
    const diff = Array.isArray(it.diff) && it.diff.length
      ? `<ul class="audit__diff">${it.diff.slice(0, 6).map((d) => `<li><i>${esc(EDIT_LABEL[d.field] || d.field)}</i> ${esc(editVal(d.field, d.from))} ← ${esc(editVal(d.field, d.to))}</li>`).join('')}</ul>`
      : '';
    return `<div class="audit__row">
      <span class="audit__ico audit__ico--${grp}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${AUDIT_ICON[grp] || AUDIT_ICON.all}</svg></span>
      <span class="audit__body">
        <b>${esc(AUDIT_LABEL[it.action] || it.action)}${it.no ? ' · <span class="mono" dir="ltr">' + esc(it.no) + '</span>' : ''}</b>
        <i>${esc(fmt(it.at))} · <span class="mono" dir="ltr">${esc(actorLabel(it.by))}</span>${it.ip ? ' · <span class="mono" dir="ltr">' + esc(it.ip) + '</span>' : ''}${it.minutes ? ' · ' + it.minutes + ' د' : ''}</i>
        ${extra ? `<span class="audit__extra">${extra}</span>` : ''}
        ${diff}
      </span>
    </div>`;
  }).join('');
}
$$('#auditFilters [data-f]').forEach((b) => {
  b.addEventListener('click', () => {
    $$('#auditFilters [data-f]').forEach((x) => { const on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-selected', on ? 'true' : 'false'); });
    auditState.f = b.dataset.f;
    paintAudit();
  });
});
on('#auditSearch', 'input', (e) => { auditState.q = e.target.value || ''; paintAudit(); });

const auditBtn = $('#auditBtn');
if (auditBtn && auditBtn.tagName === 'BUTTON') auditBtn.addEventListener('click', openAudit);

const fbBtn = $('#feedbackBtn');
if (fbBtn) fbBtn.addEventListener('click', () => openInbox('feedback'));
refreshInboxCounts();
setInterval(refreshInboxCounts, 120000);

/* ---------- restore from a backup file ---------- */
let restoreFile = null;
async function openRestore(file) {
  let parsed;
  try {
    parsed = JSON.parse(await file.text());
  } catch {
    toast('الملف غير صالح — لازم يكون ملف نسخة احتياطية JSON');
    return;
  }
  const orders = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.orders) ? parsed.orders : []);
  if (!orders.length) { toast('الملف لا يحتوي على طلبات'); return; }
  const valid = orders.filter((o) => o && /^SC-\d{4}-\d{4,5}$/i.test(String(o.no || '')) && o.ref && o.code);
  const invalid = orders.length - valid.length;
  if (!valid.length) { toast('لا توجد طلبات صالحة في الملف'); return; }

  let existing = new Set();
  try {
    const d = await api('/api/admin/orders?limit=200&status=all');
    existing = new Set((d.orders || []).map((o) => String(o.no).toUpperCase()));
  } catch {}
  const overwrite = valid.filter((o) => existing.has(String(o.no).toUpperCase())).map((o) => String(o.no).toUpperCase());
  const fresh = valid.length - overwrite.length;
  restoreFile = { orders: valid, images: parsed.images || null };

  sheet.innerHTML = `
    <div class="sheet__bar"></div>
    <div class="sheet__head">
      <h2>استعادة من ملف</h2>
      <button class="sheet__close" id="closeSheet" aria-label="إغلاق"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" width="16" height="16"><path d="M6 6l12 12"/><path d="M18 6L6 18"/></svg></button>
    </div>
    <div class="kv">
      <div><dt>ملف</dt><dd class="mono" dir="ltr">${esc(file.name || 'backup.json')}</dd></div>
      <div><dt>طلبات في الملف</dt><dd>${valid.length}${invalid ? ` (و${invalid} سطر غير صالح هيُتجاهل)` : ''}</dd></div>
      <div><dt>هتُضاف جديدة</dt><dd>${fresh}</dd></div>
      <div><dt>موجودة بالفعل</dt><dd>${overwrite.length}</dd></div>
      <div><dt>صور تحويل</dt><dd>${parsed.images ? Object.keys(parsed.images).length : 0}</dd></div>
    </div>
    ${overwrite.length ? `<p class="sheet__time" style="color:#8a6d00;background:#fff8e1;border-radius:10px;padding:10px 12px">تحذير: ${overwrite.length} طلب موجود بالفعل (${overwrite.slice(0, 6).join(' · ')}${overwrite.length > 6 ? ' …' : ''}). لو شغّلت الاستبدال هترجع لحالتها القديمة اللي في الملف.</p>` : ''}
    <label class="field" style="display:flex;gap:10px;align-items:center;margin-top:6px">
      <input type="checkbox" id="rsReplace" ${overwrite.length ? '' : 'disabled'}>
      <span>استبدال الطلبات الموجودة (بدون كده هتتخطى)</span>
    </label>
    <div class="field" style="margin-top:12px">
      <label for="rsConfirm">اكتب RESTORE للتأكيد</label>
      <input class="input mono" id="rsConfirm" dir="ltr" autocomplete="off" autocapitalize="characters" placeholder="RESTORE">
    </div>
    <div class="sheet__actions">
      <button class="btn" id="rsGo" disabled>تنفيذ الاستعادة</button>
      <button class="btn btn--ghost" id="rsCancel">إلغاء</button>
    </div>
  `;
  sheetWrap.classList.add('is-on');
  document.body.style.overflow = 'hidden';
  $('#closeSheet').addEventListener('click', closeSheet);
  $('#rsCancel').addEventListener('click', closeSheet);
  const input = $('#rsConfirm');
  const go = $('#rsGo');
  input.addEventListener('input', () => { go.disabled = input.value.trim().toUpperCase() !== 'RESTORE'; });
  go.addEventListener('click', async () => {
    if (input.value.trim().toUpperCase() !== 'RESTORE') return;
    const replace = !!($('#rsReplace') && $('#rsReplace').checked);
    go.disabled = true;
    go.setAttribute('aria-busy', 'true');
    try {
      const r = await api('/api/admin/restore', {
        method: 'POST',
        body: JSON.stringify({ confirm: 'RESTORE', orders: restoreFile.orders, images: restoreFile.images, replace }),
      });
      const reset = Number(r.deliveryReset || 0);
      toast(`تم · إضافة ${r.added || 0} · استبدال ${r.replaced || 0} · تخطي ${r.skipped || 0}${reset ? ` · أُلغي ${reset} تسليم مستورد (محتاج كود التسليم)` : ''}`);
      closeSheet();
      if ($('#orders')) load(true);
    } catch {
      toast('تعذّرت الاستعادة');
    } finally {
      go.disabled = false;
      go.removeAttribute('aria-busy');
    }
  });
}

on('#restoreBtn', 'click', () => { const f = $('#restoreFile'); if (f) f.click(); });
on('#restoreFile', 'change', (e) => {
  const f = e.target.files && e.target.files[0];
  if (f) openRestore(f);
  e.target.value = '';
});

/* ---------- scanner page: quick search by phone / order no / code / ref ---------- */
const S_FIELDS = {
  phone: { ph: 'اكتب رقم الهاتف', mode: 'tel' },
  no: { ph: 'SC-2026-0001', mode: 'text' },
  code: { ph: 'الكود الجامعي', mode: 'numeric' },
  ref: { ph: 'الرقم المرجعي', mode: 'text' },
};
let sField = 'phone';
async function runQuickSearch() {
  const input = $('#sInput');
  const host = $('#sResult');
  if (!input || !host) return;
  const v = input.value.trim();
  if (!v) { input.focus(); return; }
  host.hidden = false;
  host.innerHTML = '<div class="sk" style="height:96px"></div>';
  try {
    const d = await api('/api/admin/orders?q=' + encodeURIComponent(v) + '&limit=50&status=all');
    const norm = (x) => String(x == null ? '' : x).trim().toLowerCase();
    const hit = (d.orders || []).find((o) => norm(o[sField]) === norm(v));
    if (!hit) {
      host.innerHTML = '<div class="empty">لا يوجد طلب</div>';
      return;
    }
    orderCard(hit, host);
  } catch {
    host.innerHTML = '<div class="empty">تعذّر البحث</div>';
  }
}
$$('.tab[data-s]').forEach((t) => {
  t.addEventListener('click', () => {
    $$('.tab[data-s]').forEach((x) => x.classList.toggle('is-on', x === t));
    sField = t.dataset.s;
    const input = $('#sInput');
    if (input) {
      input.placeholder = S_FIELDS[sField] ? S_FIELDS[sField].ph : '';
      input.setAttribute('inputmode', S_FIELDS[sField] && S_FIELDS[sField].mode === 'numeric' ? 'numeric' : 'text');
      input.value = '';
      input.focus();
    }
    const host = $('#sResult'); if (host) { host.hidden = true; host.innerHTML = ''; }
  });
});
on('#sGo', 'click', runQuickSearch);
on('#sInput', 'keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); runQuickSearch(); } });

/* ---------- order editing (search by phone / student code / ref / order no) ---------- */
(function () {
  const input = $('#editSearch');
  if (!input) return;
  const box = $('#editResults');
  const note = $('#editNote');
  const FIELD_LABEL = {
    name: 'الاسم', phone: 'الهاتف', code: 'الكود الجامعي', year: 'الفرقة', size: 'المقاس',
    sleeves: 'الأكمام', labcoat: 'نوع الطلب', method: 'طريقة الدفع', pay_plan: 'خطة الدفع',
    price: 'السعر', status: 'الحالة', delivery_code: 'كود التسليم', notes: 'ملاحظات', transfer: 'رقم التحويل',
    items: 'القطع',
  };
  const PIECE_PRICE = { scrub: 1000, coat: 1300 };
  const piecesText = (list) => (list || []).map((it) => `${it.size} · ${it.sleeves === 'with' ? 'بأكمام' : 'بدون أكمام'} · ${it.labcoat ? 'سكرب + بالطو' : 'سكرب فقط'}`).join('  +  ');
  const piecesTotal = (list) => (list || []).reduce((sum, it) => sum + (it.labcoat ? PIECE_PRICE.coat : PIECE_PRICE.scrub), 0);
  const STATUS_LABEL = { pending: 'جاري المراجعة', paid: 'تم التأكد من الدفع', unpaid: 'لم يتم استلام النقود', ready: 'جاهز للاستلام', delivered: 'تم التسليم' };
  const SIZE_LIST = ['S', 'M', 'L', 'XL', '2XL', '3XL'];
  let rows = [];
  let timer = null;

  const statusBadge = (s) => `<span class="badge ${s === 'paid' ? 'badge--paid' : s === 'unpaid' ? 'badge--unpaid' : 'badge--pending'}">${esc(STATUS_LABEL[s] || s)}</span>`;

  function render() {
    if (!rows.length) { box.innerHTML = '<div class="empty">لا توجد طلبات مطابقة</div>'; return; }
    box.innerHTML = rows.map((o) => `<button class="order" type="button" data-no="${esc(o.no)}">
        <span class="order__main">
          <span class="order__name">${esc(o.name)}</span>
          <span class="order__meta">${esc(o.size)} · ${esc(o.code)} · ${esc(o.phone)}</span>
        </span>
        <span class="order__side"><span class="order__no">${esc(o.no)}</span><span class="order__price">${Number(o.price).toLocaleString('en-US')} ج.م</span></span>
        <span class="order__badges">${statusBadge(o.status)}</span>
      </button>`).join('');
    box.querySelectorAll('[data-no]').forEach((b) => b.addEventListener('click', () => openEdit(b.dataset.no)));
  }

  async function search() {
    const q = input.value.trim();
    if (!q) { rows = []; box.innerHTML = ''; note.textContent = 'اكتب رقم الهاتف أو كود الطالب أو الرقم المرجعي أو رقم الطلب.'; return; }
    note.textContent = 'جارٍ البحث…';
    try {
      const d = await api('/api/admin/orders?limit=30&status=all&q=' + encodeURIComponent(q));
      rows = d.orders || [];
      note.textContent = rows.length ? `${rows.length} نتيجة` : 'لا توجد نتائج مطابقة';
      render();
    } catch { note.textContent = 'تعذّر البحث'; }
  }
  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(search, 350); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(timer); search(); } });
  const goBtn = $('#editGo');
  if (goBtn) goBtn.addEventListener('click', () => { clearTimeout(timer); search(); });

  function field(label, inner) { return `<div class="field" style="margin-top:12px"><label>${label}</label>${inner}</div>`; }
  function select(id, opts, cur) {
    return `<select class="input" id="${id}">${opts.map(([v, t]) => `<option value="${esc(v)}"${String(cur) === String(v) ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  }

  async function openEdit(no) {
    sheet.innerHTML = '<div class="sheet__bar"></div><div class="sk" style="height:260px"></div>';
    sheetWrap.classList.add('is-on');
    document.body.style.overflow = 'hidden';
    let o;
    try { const d = await api('/api/admin/orders/' + encodeURIComponent(no)); o = d.order; }
    catch { toast('تعذّر تحميل الطلب'); closeSheet(); return; }
    let items = (o.items && o.items.length ? o.items : [{ size: o.size, sleeves: o.sleeves, labcoat: !!o.labcoat }])
      .map((it) => ({ size: it.size || 'M', sleeves: it.sleeves === 'with' ? 'with' : 'without', labcoat: !!it.labcoat }));
    const items0 = JSON.parse(JSON.stringify(items));
    const cur = {
      name: o.name || '', phone: o.phone || '', code: o.code || '', year: o.year || 1,
      size: o.size || 'M', sleeves: o.sleeves || 'without', labcoat: !!o.labcoat,
      method: o.method || 'cash', pay_plan: o.pay_plan || 'full', price: o.price || 0,
      status: o.status || 'pending', notes: o.notes || '',
    };
    sheet.innerHTML = `<div class="sheet__bar"></div>
      <div class="sheet__head"><h2>تعديل ${esc(o.no)}</h2><button class="sheet__close" id="closeSheet" aria-label="إغلاق"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" width="16" height="16"><path d="M6 6l12 12"/><path d="M18 6L6 18"/></svg></button></div>
      ${field('الاسم', `<input class="input" id="efName" value="${esc(cur.name)}" maxlength="60">`)}
      ${field('الهاتف', `<input class="input mono" id="efPhone" dir="ltr" inputmode="tel" value="${esc(cur.phone)}">`)}
      ${field('الكود الجامعي', `<input class="input mono" id="efCode" dir="ltr" inputmode="numeric" value="${esc(cur.code)}">`)}
      ${field('الفرقة', select('efYear', [[1, 'الأولى'], [2, 'الثانية'], [3, 'الثالثة'], [4, 'الرابعة']], cur.year))}
      ${field('المقاس', select('efSize', SIZE_LIST.map((s) => [s, s]), cur.size))}
      ${field('الأكمام', select('efSleeves', [['with', 'بأكمام'], ['without', 'بدون أكمام']], cur.sleeves))}
      ${field('نوع الطلب', select('efLabcoat', [['0', 'سكرب فقط'], ['1', 'سكرب + بالطو']], cur.labcoat ? '1' : '0'))}
      ${field('طريقة الدفع', select('efMethod', [['cash', 'نقدًا'], ['wallet', 'محفظة إلكترونية'], ['instapay', 'إنستاباي'], ['vodafone', 'فودافون كاش']], cur.method))}
      ${field('خطة الدفع', select('efPlan', [['full', 'المبلغ كامل'], ['half', 'نصف المبلغ']], cur.pay_plan))}
      <div class="field" style="margin-top:14px"><label>قطع الطلب</label>
        <div id="efItems"></div>
        <button class="btn btn--ghost" type="button" id="efAddItem" style="margin-top:10px;width:100%">+ أضف قطعة (سكرب أو سكرب + بالطو)</button>
      </div>
      ${field('السعر (ج.م)', `<input class="input mono" id="efPrice" dir="ltr" inputmode="numeric" value="${esc(cur.price)}">`)}
      <p class="hint" id="efPriceHint" hidden style="margin-top:6px;color:#8a8a8a;font-size:12px">السعر بيتحدد تلقائيًا من القطع.</p>
      ${field('الحالة', select('efStatus', Object.entries(STATUS_LABEL).filter(([k]) => k !== 'delivered'), cur.status))}
      ${field('ملاحظات', `<textarea class="input" id="efNotes" rows="3" maxlength="500">${esc(cur.notes)}</textarea>`)}
      <p class="auth__err" id="efErr" role="alert"></p>
      <div class="sheet__acts">
        <button class="btn" type="button" id="efSave">حفظ التعديلات</button>
        <button class="btn btn--ghost" type="button" id="efCancel">إلغاء</button>
      </div>`;
    document.body.style.overflow = 'hidden';
    $('#closeSheet').addEventListener('click', closeSheet);
    $('#efCancel').addEventListener('click', closeSheet);

    const itemsBox = $('#efItems');
    const priceInput = $('#efPrice');
    const priceHint = $('#efPriceHint');
    const itemsChanged = () => JSON.stringify(items) !== JSON.stringify(items0);
    function syncPrice() {
      if (itemsChanged()) {
        priceInput.value = piecesTotal(items);
        priceInput.readOnly = true;
        priceHint.hidden = false;
      } else {
        priceInput.readOnly = false;
        priceHint.hidden = true;
      }
    }
    function renderItems() {
      itemsBox.innerHTML = items.map((it, i) => `<div class="itemrow" data-i="${i}">
          <span class="itemrow__n">${i + 1}</span>
          <select class="input itemrow__type" data-k="labcoat">
            <option value="0"${!it.labcoat ? ' selected' : ''}>سكرب فقط</option>
            <option value="1"${it.labcoat ? ' selected' : ''}>سكرب + بالطو</option>
          </select>
          <select class="input itemrow__size" data-k="size">${SIZE_LIST.map((x) => `<option value="${x}"${it.size === x ? ' selected' : ''}>${x}</option>`).join('')}</select>
          <select class="input itemrow__slv" data-k="sleeves">
            <option value="with"${it.sleeves === 'with' ? ' selected' : ''}>بأكمام</option>
            <option value="without"${it.sleeves === 'without' ? ' selected' : ''}>بدون أكمام</option>
          </select>
          <button class="btn btn--ghost itemrow__del" type="button" data-del="${i}" ${items.length < 2 ? 'disabled' : ''} aria-label="حذف القطعة">حذف</button>
        </div>`).join('') + `<div class="itemrow__sum">الإجمالي: ${piecesTotal(items).toLocaleString('en-US')} ج.م</div>`;
      syncPrice();
    }
    itemsBox.addEventListener('change', (e) => {
      const row = e.target.closest('[data-i]');
      if (!row) return;
      const i = Number(row.dataset.i);
      const k = e.target.dataset.k;
      if (!items[i] || !k) return;
      if (k === 'labcoat') items[i].labcoat = e.target.value === '1';
      else if (k === 'size') items[i].size = e.target.value;
      else if (k === 'sleeves') items[i].sleeves = e.target.value;
      renderItems();
    });
    itemsBox.addEventListener('click', (e) => {
      const del = e.target.closest('[data-del]');
      if (!del || items.length < 2) return;
      items.splice(Number(del.dataset.del), 1);
      renderItems();
    });
    const addBtn = $('#efAddItem');
    if (addBtn) addBtn.addEventListener('click', () => {
      if (items.length >= 8) { toast('الحد الأقصى 8 قطع للطلب'); return; }
      items.push({ size: items[0] ? items[0].size : cur.size, sleeves: items[0] ? items[0].sleeves : cur.sleeves, labcoat: false });
      renderItems();
    });
    renderItems();

    const val = (id) => ($('#' + id) ? $('#' + id).value : '');
    const err = $('#efErr');
    const save = $('#efSave');
    save.addEventListener('click', async () => {
      err.textContent = '';
      const next = {
        name: val('efName').trim(), phone: val('efPhone').replace(/\D/g, ''), code: val('efCode').replace(/\D/g, ''),
        year: Number(val('efYear')), size: val('efSize'), sleeves: val('efSleeves'),
        labcoat: val('efLabcoat') === '1', method: val('efMethod'), pay_plan: val('efPlan'),
        price: Number(val('efPrice')), status: val('efStatus'),
        notes: val('efNotes').trim(),
      };
      if (next.name.length < 3) { err.textContent = 'الاسم لازم 3 حروف على الأقل.'; return; }
      if (!/^0?1\d{8,11}$/.test(next.phone)) { err.textContent = 'رقم الهاتف غير صحيح (أرقام فقط، يبدأ بـ 01).'; return; }
      if (!/^\d{6,12}$/.test(next.code)) { err.textContent = 'الكود الجامعي لازم أرقام فقط (6 إلى 12 رقم).'; return; }
      if (!isFinite(next.price) || next.price < 0 || next.price > 100000) { err.textContent = 'السعر لازم رقم بين 0 و100000.'; return; }
      const changes = {};
      Object.keys(next).forEach((k) => { if (String(next[k]) !== String(cur[k])) changes[k] = next[k]; });
      if (JSON.stringify(items) !== JSON.stringify(items0)) {
        changes.items = items.map((it) => ({ size: it.size, sleeves: it.sleeves, labcoat: !!it.labcoat }));
        delete changes.price; // the server recomputes the total from the pieces
        if (String(piecesTotal(items)) !== String(cur.price)) changes.price = piecesTotal(items);
      }
      const n = Object.keys(changes).length;
      if (!n) { toast('لا توجد أي تغييرات'); return; }
      const list = Object.keys(changes).map((k) => `• ${FIELD_LABEL[k]}: من «${k === 'items' ? piecesText(items0) : String(cur[k])}» إلى «${k === 'items' ? piecesText(changes.items) : String(changes[k])}»`).join('\n');
      if (!confirm(`تأكيد تعديل ${n} حقل في الطلب ${o.no}؟\n\n${list}`)) return;
      save.disabled = true;
      save.setAttribute('aria-busy', 'true');
      try {
        const res = await api('/api/admin/orders/' + encodeURIComponent(o.no) + '/edit', { method: 'POST', body: JSON.stringify({ changes }) });
        if (!res || res.ok === false) {
          err.textContent = res && res.error === 'code_used' ? 'الكود الجامعي مستخدم في طلب تاني.'
            : res && res.error === 'bad_items' ? 'قطع الطلب غير صحيحة — راجع المقاس والأكمام.'
            : 'تعذّر الحفظ — راجع القيم وحاول تاني.';
          return;
        }
        toast(`تم حفظ ${res.changed || n} تعديل`);
        closeSheet();
        search();
      } catch { err.textContent = 'تعذّر الاتصال بالخادم.'; }
      finally { save.disabled = false; save.removeAttribute('aria-busy'); }
    });
  }
})();
