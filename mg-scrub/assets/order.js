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
/* MG SCRUB — order tracking */
const API = 'https://ecu-scrubs-api.ecu-lms.workers.dev';
const NO_RE = /^SC-\d{4}-\d{4,5}$/;
const normRef = (v) => String(v || '').trim().toUpperCase().replace(/[\s-]/g, '');
const STATUS = {
  pending: { label: 'جاري المراجعة', tone: 'pending' },
  paid: { label: 'تم التأكد من الدفع', tone: 'paid' },
  ready: { label: 'جاهز للاستلام', tone: 'paid' },
  unpaid: { label: 'لم يتم استلام النقود', tone: 'unpaid' },
};
const statusOf = (o) => STATUS[o && o.status] || STATUS.pending;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const KEY = 'mgscrub_track';
let lastQr = null;
let lastOrder = null;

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
  try {
    return new Date(iso).toLocaleString('ar-EG-u-nu-latn', { timeZone: 'Africa/Cairo', dateStyle: 'long', timeStyle: 'short' });
  } catch { return iso; }
};

const SAVED_DAYS = 30;
const SKEY = 'mgscrub_track_s';
/* what stays on the device is the order number and the reference only. The university code
   lives in sessionStorage, so it is gone when the browser closes: someone else holding the
   phone cannot open a student's order, and the full order is never one tap away tomorrow. */
const readSaved = () => {
  try {
    const s = JSON.parse(sessionStorage.getItem(SKEY) || 'null');
    if (s && s.no && s.ref && s.code) {
      if (s.at && Date.now() - Number(s.at) > SAVED_DAYS * 864e5) { clearSaved(); return null; }
      return s;
    }
  } catch {}
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (v && v.no && v.ref) {
      if (v.at && Date.now() - Number(v.at) > SAVED_DAYS * 864e5) { clearSaved(); return null; }
      return v;
    }
  } catch {}
  return null;
};
/* tell the student up front when the order service is unreachable */
async function checkService() {
  const box = document.getElementById('svcBanner');
  if (!box) return;
  try {
    const c = new AbortController();
    const t = setTimeout(() => c.abort(), 4000);
    const r = await fetch(API + '/api/orders/lookup', {
      method: 'POST', signal: c.signal, cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ probe: true }),
    });
    clearTimeout(t);
    const d = await r.json().catch(() => ({}));
    box.hidden = !(r.status === 429 || d.error === 'rate_limited' || r.status >= 500);
  } catch { box.hidden = false; }
}
try { checkService(); } catch {}

const saveSaved = (v) => {
  const at = v.at || Date.now();
  try { sessionStorage.setItem(SKEY, JSON.stringify({ code: v.code, no: v.no, ref: v.ref, at })); } catch {}
  try { localStorage.setItem(KEY, JSON.stringify({ no: v.no, ref: v.ref, at })); } catch {}
};

const clearSaved = () => {
  try { localStorage.removeItem(KEY); } catch {}
  try { sessionStorage.removeItem(SKEY); } catch {}
};

/* a real per-IP limiter always sends retry_after; a 429 without it means the store
   itself is unavailable (quota/maintenance), which is not the student's attempts */
const BUSY_MSG = 'الخدمة مشغولة، جرّب بعد قليل';
const MANY_MSG = 'تجاوزت عدد المحاولات المسموح به، يُرجى المحاولة لاحقًا';
function limitMsg(res, data) {
  const retry = data && (data.retry_after || data.retryAfter);
  if (res && res.status === 429 && !retry) return BUSY_MSG;
  return MANY_MSG;
}

async function lookup(no, ref, code, quiet) {
  try {
    const res = await fetch(`${API}/api/orders/lookup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ no, ref, code }),
    });
    let data = null;
    try { data = await res.json(); } catch { data = null; }
    if (!res.ok || !data || !data.ok) {
      if (res.status === 404) return 'gone';
      if (!quiet) toast(res.status === 429 ? limitMsg(res, data) : 'لا يوجد طلب مطابق للبيانات المدخلة');
      return 'notfound';
    }
    saveSaved({ code, no, ref, at: Date.now() });
    render(data);
    return 'ok';
  } catch {
    if (!quiet) toast('تعذّر الاتصال، يُرجى المحاولة مرة أخرى');
    return 'offline';
  }
}

const showRetry = (msg) => {
  const row = $('#retryRow');
  if (!row) return;
  $('#retryMsg').textContent = msg || 'تعذّر الاتصال بالخادم. تحقّق من الشبكة ثم أعد المحاولة.';
  row.hidden = false;
};

async function render(data) {
  const o = data.order;
  $('#oNo').textContent = o.no;
  $('#oRef').textContent = o.ref;
  const st = statusOf(o);
  const paid = st.tone === 'paid';
  const pill = $('#pill');
  pill.className = 'status-pill status-pill--' + st.tone;
  $('#pillText').textContent = st.label;
  $('#support').hidden = st.tone !== 'unpaid';
  $('#tlDate').textContent = fmt(o.created_at);
  $('#tl2').classList.toggle('tl--done', paid);
  const delivered = !!o.delivered_at;
  $('#tl3').classList.toggle('tl--done', delivered);
  $('#tl3Date').textContent = delivered ? fmt(o.delivered_at) : 'يُسلَّم الزي من الكلية بعد تأكيد الدفع';
  $('#dDelivery').textContent = delivered ? 'تم التسليم' : 'لم يُسلَّم بعد';
  $('#dItems').textContent = itemsText(o);
  $('#dSize').textContent = (o.items && o.items.length > 1) ? `${o.items.length} قطع` : o.size;
  $('#dSleeves').textContent = o.sleeves === 'with' ? 'بأكمام' : 'بدون أكمام';
  $('#dPrice').textContent = `${Number(o.price).toLocaleString('en-US')} ج.م`;
  const isCash = o.method === 'cash';
  const dm = document.getElementById('dMethod');
  if (dm) dm.textContent = isCash ? 'نقدي · يُدفع عند الطلب' : o.method === 'instapay' ? 'إنستاباي' : o.method === 'wallet' ? 'محفظة إلكترونية' : '—';
  const dPlan = document.getElementById('dPlan');
  if (dPlan) dPlan.textContent = o.pay_plan === 'half' ? 'ديبوزيت نصف المبلغ' : 'المبلغ كامل';
  const dNowRow = document.getElementById('dNowRow');
  const dLaterRow = document.getElementById('dLaterRow');
  const isHalf = o.pay_plan === 'half';
  if (dNowRow) dNowRow.hidden = false;
  if (dLaterRow) dLaterRow.hidden = !isHalf;
  const dNow = document.getElementById('dNow');
  if (dNow) dNow.textContent = `${Number(o.paid_now || o.price).toLocaleString('en-US')} ج.م`;
  const dLater = document.getElementById('dLater');
  if (dLater) dLater.textContent = isHalf ? `${Number(o.due_later || 0).toLocaleString('en-US')} ج.م` : '—';
  const dRow = document.getElementById('dTransferRow');
  if (dRow) dRow.hidden = isCash;
  const dK = document.getElementById('dTransferK');
  if (dK) dK.textContent = o.method === 'instapay' ? 'الحساب المحوّل منه' : 'الرقم المحوّل منه';
  const dt = document.getElementById('dTransfer');
  if (dt) dt.textContent = o.transfer || '—';
  const dc = $('#deliveryCode');
  if (dc) {
    dc.textContent = '—';
    $('#deliveryBox').hidden = true;
    fetch(API + '/api/orders/handover', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ no: o.no, ref: o.ref, code: o.code }),
    }).then((r) => r.json()).then((j) => {
      if (j && j.ok && j.delivery_code) { dc.textContent = j.delivery_code; $('#deliveryBox').hidden = false; }
      else if (j && j.error === 'not_paid') { dc.textContent = 'يظهر بعد تأكيد الدفع'; $('#deliveryBox').hidden = false; }
    }).catch(() => {});
  }
  const wa = $('#waSupport');
  if (wa) wa.href = 'https://wa.me/201212654956?text=' + encodeURIComponent(`استفسار عن الطلب ${o.no}`);
  lastQr = data.qr;
  lastOrder = data.order;
  startWatching(data.order, { no: o.no, ref: o.ref, code: o.code });
  const box = $('#qrBox');
  try { await loadQrLib(); } catch {}
  const cv = window.MGQr.canvas(data.qr, 720);
  cv.className = 'qr__canvas';
  cv.setAttribute('aria-label', 'رمز التحقق');
  box.innerHTML = '';
  box.appendChild(cv);

  $('#result').hidden = false;
  closeSearch();
  setupEdit(o);
}

/* the search lives in its own view, never unfolded inside the page */
const REDUCE_MOTION = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } })();
let svCloseTimer = 0;

function setTab(tab, animate) {
  $$('.searchtab').forEach((b) => {
    const on = b.dataset.tab === tab;
    b.classList.toggle('is-on', on);
    b.setAttribute('aria-selected', on ? 'true' : 'false');
  });
  $$('[data-panel]').forEach((p) => {
    const show = p.dataset.panel === tab;
    p.hidden = !show;
    p.classList.remove('is-in');
    if (show && animate && !REDUCE_MOTION) {
      void p.offsetWidth; /* restart the animation on a repeated switch */
      p.classList.add('is-in');
    }
  });
}
/* the order saved on this device, offered as a card in the search view */
function renderLastOrderCard() {
  const card = document.getElementById('lastOrderCard');
  const wrap = document.getElementById('lastOrderWrap') || card;
  if (!card || !wrap) return;
  const clr0 = document.getElementById('lastOrderClear');
  if (clr0 && !clr0.__wired) {
    clr0.__wired = true;
    clr0.addEventListener('click', (e) => {
      e.stopPropagation();
      clearSaved();
      wrap.hidden = true;
      toast('اتمسح من الجهاز');
    });
  }
  const s = readSaved();
  if (!s || !s.no) { wrap.hidden = true; return; }
  const noEl = document.getElementById('lastOrderNo');
  const stEl = document.getElementById('lastOrderStatus');
  if (noEl) noEl.textContent = s.no;
  if (stEl) stEl.textContent = s.code ? 'افتح' : 'أكمل';
  wrap.hidden = false;
  if (!card.__wired) {
    card.__wired = true;
    card.addEventListener('click', () => {
      const v = readSaved();
      if (!v) return;
      const c = document.getElementById('code'), n = document.getElementById('no'), r = document.getElementById('ref');
      if (n) n.value = v.no || '';
      if (r) r.value = v.ref || '';
      if (v.code) {
        if (c) c.value = v.code;
        const f = document.getElementById('lookupForm');
        if (f) f.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        return;
      }
      /* a new session (or a phone that changed hands): the number is filled in, the student
         types their own university code before anything opens */
      openSearch('lookup');
      if (c) { c.value = ''; c.focus(); }
      toast('اكتب الكود الجامعي عشان نفتح طلبك');
    });
  }
  const clr = document.getElementById('lastOrderClear');
  if (clr && !clr.__wired) {
    clr.__wired = true;
    clr.addEventListener('click', (e) => {
      e.stopPropagation();
      clearSaved();
      wrap.hidden = true;
      toast('اتمسح من الجهاز');
    });
  }
}

function openSearch(tab) {
  try { renderLastOrderCard(); } catch {}
  const v = $('#searchView');
  if (!v) return;
  clearTimeout(svCloseTimer);
  setTab(tab || 'lookup', false);
  const back = $('#searchClose');
  if (back) back.hidden = !lastOrder; /* no way back to a page that has no order */
  v.hidden = false;
  v.classList.remove('is-closing');
  if (!REDUCE_MOTION) {
    v.classList.remove('is-open');
    void v.offsetWidth;
    v.classList.add('is-open');
  }
  document.body.classList.add('is-searching');
  const first = tab === 'find' ? $('#findPhone') : $('#code');
  if (first) setTimeout(() => { try { first.focus({ preventScroll: true }); } catch {} }, REDUCE_MOTION ? 60 : 130);
}
function closeSearch() {
  const v = $('#searchView');
  if (!v) return;
  document.body.classList.remove('is-searching');
  const finish = () => {
    v.hidden = true;
    v.classList.remove('is-open', 'is-closing');
    if (lastOrder) $('#result').hidden = false;
  };
  if (v.hidden || REDUCE_MOTION) { finish(); return; }
  v.classList.add('is-closing');
  v.classList.remove('is-open');
  clearTimeout(svCloseTimer);
  svCloseTimer = setTimeout(finish, 170);
}
$$('.searchtab').forEach((b) => b.addEventListener('click', () => setTab(b.dataset.tab, true)));
$('#searchClose').addEventListener('click', () => { closeSearch(); });

function showForm() {
  $('#result').hidden = true;
  $('#lookupBtn').disabled = false;
  $('#lookupBtn').textContent = 'عرض الطلب';
  openSearch('lookup');
}

$('#lookupForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const code = $('#code').value.trim().replace(/[\s-]/g, '');
  const no = $('#no').value.trim().toUpperCase();
  const ref = normRef($('#ref').value);
  const btn = $('#lookupBtn');
  const setErr = (field, msg) => {
    const f = $(`[data-field="${field}"]`);
    if (!f) return;
    f.classList.add('is-error');
    const e = $('[data-err]', f);
    if (e) e.textContent = msg;
    const ctl = f.querySelector('input');
    if (ctl) ctl.setAttribute('aria-invalid', 'true');
  };
  $$('#lookupForm .field').forEach((f) => {
    f.classList.remove('is-error');
    const e = $('[data-err]', f);
    if (e) e.textContent = '';
    const ctl = f.querySelector('input');
    if (ctl) ctl.removeAttribute('aria-invalid');
  });
  $('#retryRow').hidden = true;

  if (!/^(129250|129260)\d{3}$/.test(code)) return setErr('code', 'يُرجى إدخال الكود الجامعي الصحيح');
  if (!NO_RE.test(no)) return setErr('no', 'رقم الطلب بالصيغة SC-2026-0001');
  if (ref.length < 6) return setErr('ref', 'يُرجى إدخال الرقم المرجعي كاملًا');

  btn.disabled = true;
  btn.setAttribute('aria-busy', 'true');
  btn.textContent = 'جارٍ البحث…';
  const r = await lookup(no, ref, code, false);
  btn.disabled = false;
  btn.removeAttribute('aria-busy');
  btn.textContent = 'عرض الطلب';
  if (r === 'offline') showRetry();
  else if (r === 'gone') setErr('no', 'هذا الطلب لم يعد موجودًا على المتجر');
  else if (r === 'notfound') setErr('no', 'يُرجى التحقق من الكود الجامعي ورقم الطلب والرقم المرجعي');
});

/* retry after a failed connection */
$('#retryBtn').addEventListener('click', async () => {
  const code = $('#code').value.trim().replace(/[\s-]/g, '');
  const no = $('#no').value.trim().toUpperCase();
  const ref = normRef($('#ref').value);
  if (!code || !no || !ref) { showForm(); return; }
  $('#retryRow').hidden = true;
  const r = await lookup(no, ref, code, false);
  if (r === 'offline') showRetry();
  else if (r === 'notfound') showForm();
});

/* «متابعة طلب آخر»: forget the saved order and open the search view */
$('#clearTrack').addEventListener('click', () => {
  clearSaved();
  $('#code').value = '';
  $('#no').value = '';
  $('#ref').value = '';
  $('#result').hidden = true;
  openSearch('lookup');
});

$$('.input').forEach((el) => {
  el.addEventListener('input', () => {
    const wrap = el.closest('[data-field]');
    if (wrap && wrap.classList.contains('is-error')) {
      wrap.classList.remove('is-error');
      $('[data-err]', wrap).textContent = '';
    }
  });
});

/* open on a shared link first, then on the order saved on this device */
const params = new URLSearchParams(location.search);
const saved = readSaved();
const pNo = (params.get('no') || '').trim().toUpperCase();
const pRef = normRef(params.get('ref'));
const pCode = (params.get('code') || '').trim().replace(/[\s-]/g, '');

const cleanUrl = () => {
  try {
    const u = new URL(location.href);
    if (!u.search) return;
    u.searchParams.delete('no');
    u.searchParams.delete('ref');
    u.searchParams.delete('code');
    history.replaceState(null, '', u.pathname + (u.search === '?' ? '' : u.search) + u.hash);
  } catch {}
};

const boot = async () => {
  if (pNo && pRef && pCode) {
    $('#code').value = pCode;
    $('#no').value = pNo;
    $('#ref').value = pRef;
    const r = await lookup(pNo, pRef, pCode, true);
    if (r === 'ok') { cleanUrl(); return; }
    if (r === 'offline') showRetry();
    showForm();
    return;
  }
  if (saved && saved.code) {
    $('#code').value = saved.code;
    $('#no').value = saved.no;
    $('#ref').value = saved.ref;
    const r = await lookup(saved.no, saved.ref, saved.code, true);
    if (r === 'ok') return;
    if (r === 'offline') showRetry();
    showForm();
    return;
  }
  if (saved) {
    /* only the number and the reference are on the device now: never ask the server with a
       missing code, just fill what we know and wait for the student to type it */
    $('#no').value = saved.no || '';
    $('#ref').value = saved.ref || '';
    openSearch('lookup');
    const c = $('#code');
    if (c) { c.value = ''; c.focus(); }
    return;
  }
  openSearch('lookup');
};
boot();

/* copy the codes: data-copy holds an element id, data-copy-text holds literal text */
$$('[data-copy], [data-copy-text]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const el = btn.dataset.copy ? document.getElementById(btn.dataset.copy) : null;
    const v = (btn.dataset.copyText != null ? btn.dataset.copyText : el ? el.textContent : '').trim();
    if (!v || v === '—') return;
    const msg = btn.dataset.copyText != null ? 'تم نسخ الرقم'
      : btn.dataset.copy === 'oNo' ? 'تم نسخ رقم الطلب' : 'تم نسخ الرقم المرجعي';
    try { await loadQrLib(); } catch {}
    toast(await window.MGQr.copyText(v, msg));
  });
});

/* «حفظ إيصال الدفع»: the full receipt as one image and the code on its own */
/* «طباعة / حفظ PDF»: the same receipt laid out for A4 */
const printBtn = $('#printReceipt');
if (printBtn) printBtn.addEventListener('click', () => {
  if (!lastOrder) return toast('لا يوجد طلب لعرضه');
  const q = new URLSearchParams({ no: lastOrder.no, ref: lastOrder.ref, code: lastOrder.code });
  window.open('/receipt.html?' + q.toString(), '_blank', 'noopener');
});

$('#saveReceipt').addEventListener('click', async () => {
  if (!lastQr || !lastOrder) return toast('لا يوجد طلب لعرضه');
  const st = statusOf(lastOrder);
  const codeEl = document.querySelector('#deliveryCode');
  const code = codeEl && codeEl.textContent && codeEl.textContent.trim() !== '—' ? codeEl.textContent.trim() : '';
  toast('جارٍ تجهيز الصور…');
  try { await loadQrLib(); } catch {}
  await window.MGQr.save(lastQr, lastOrder, st.label, st.tone, toast, code);
});

/* ---------- one-hour edit window ---------- */
const val = (name) => {
  const el = document.querySelector(`input[name="${name}"]:checked`);
  return el ? el.value : '';
};
const syncSegs = () => {
  $$('.seg').forEach((seg) => {
    const inputs = $$('input', seg);
    const idx = inputs.findIndex((i) => i.checked);
    seg.dataset.on = idx >= 0 ? '1' : '0';
    const thumb = seg.querySelector('.seg__thumb');
    if (!thumb || idx < 0) return;
    const label = seg.querySelector('label[for="' + inputs[idx].id + '"]');
    if (!label) return;
    const w = label.offsetWidth;
    const rest = seg.clientWidth - 4 - w;
    thumb.style.setProperty('--seg-w', w + 'px');
    thumb.style.setProperty('--seg-x', (label.offsetLeft - rest) + 'px');
  });
};
/* the sender field follows the chosen method; cash needs neither it nor a proof */
function applyEMethod() {
  const m = val('e-method');
  const field = document.getElementById('eTransferField');
  if (field) field.hidden = m === 'cash';
  const lbl = document.getElementById('eTransferLabel');
  if (lbl) lbl.textContent = m === 'instapay' ? 'الحساب المحوّل منه' : 'رقم المحفظة المحوّل منه';
  const inp = document.getElementById('eTransfer');
  if (inp) {
    inp.placeholder = m === 'instapay' ? 'رقم هاتف أو بريد إلكتروني أو اسم مستخدم' : '01xxxxxxxxx';
    inp.setAttribute('inputmode', m === 'instapay' ? 'text' : 'numeric');
  }
}
$$('.seg').forEach((seg) => {
  $$('input', seg).forEach((i) => i.addEventListener('change', () => { syncSegs(); if (seg.dataset.seg === 'e-method') applyEMethod(); }));
});

let editImage = null;
let editTimer = null;
let lastEditable = false;

const PRICES = { scrub: 1000, coat: 1300 };
const updateETotal = () => {
  const v = val('e-labcoat');
  $('#eTotal').textContent = v === '' ? '—' : `${(v === 'true' ? PRICES.coat : PRICES.scrub).toLocaleString('en-US')} ج.م`;
};

const closeEdit = () => {
  $('#editForm').hidden = true;
  $('#editBox').classList.remove('is-open');
  $('#editOpen').hidden = false;
  editImage = null;
  const up = $('#eUpload');
  if (up) {
    up.classList.remove('has-file');
    $('#eImage').value = '';
  }
};

const setupEdit = (o) => {
  const box = $('#editBox');
  clearInterval(editTimer);
  const until = Date.parse(o.edit_until || 0);
  const left = until - Date.now();
  lastEditable = Boolean(o.editable) && left > 0 && o.status === 'pending';
  box.hidden = !lastEditable;
  if (!lastEditable) { closeEdit(); return; }

  const tick = () => {
    const ms = until - Date.now();
    if (ms <= 0) {
      clearInterval(editTimer);
      box.hidden = true;
      closeEdit();
      return;
    }
    const mins = Math.max(1, Math.ceil(ms / 60000));
    $('#editLeft').textContent = `يمكنك تعديل الطلب خلال ساعة من الإرسال · متبقٍ ${mins} دقيقة`;
  };
  tick();
  editTimer = setInterval(tick, 20000);

  $('#editOpen').hidden = false;
  $('#editForm').hidden = true;
  $('#editBox').classList.remove('is-open');
};

$('#editOpen').addEventListener('click', () => {
  const o = lastOrder;
  if (!o) return;
  const pick = (name, v) => {
    const el = document.querySelector(`input[name="${name}"][value="${v}"]`);
    if (el) el.checked = true;
  };
  pick('e-year', String(o.year || '1'));
  pick('e-size', String(o.size || 'M'));
  pick('e-sleeves', o.sleeves === 'without' ? 'without' : 'with');
  pick('e-labcoat', o.labcoat ? 'true' : 'false');
  pick('e-method', o.method === 'cash' ? 'cash' : o.method === 'instapay' ? 'instapay' : 'wallet');
  $('#ePhone').value = o.phone || '';
  $('#eTransfer').value = o.transfer || '';
  syncSegs();
  applyEMethod();
  updateETotal();
  $('#editForm').hidden = false;
  $('#editBox').classList.add('is-open');
  $('#editOpen').hidden = true;
  $('#editForm').scrollIntoView({ block: 'start' });
});

$('#editCancel').addEventListener('click', closeEdit);

$$('input[name="e-labcoat"]').forEach((i) => i.addEventListener('change', updateETotal));

$('#eImage').addEventListener('change', () => {
  const file = $('#eImage').files && $('#eImage').files[0];
  const up = $('#eUpload');
  if (!file) { editImage = null; up.classList.remove('has-file'); return; }
  if (file.size > 4 * 1024 * 1024) { toast('حجم الصورة كبير، اختر صورة أصغر'); $('#eImage').value = ''; return; }
  const r = new FileReader();
  r.onload = () => {
    editImage = r.result;
    up.querySelector('img').src = editImage;
    up.classList.add('has-file');
  };
  r.readAsDataURL(file);
});

$('#eImageClear').addEventListener('click', () => {
  editImage = null;
  $('#eImage').value = '';
  $('#eUpload').classList.remove('has-file');
});

$('#editForm').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const saved = readSaved();
  if (!saved) return toast('تعذّر تحديد الطلب، يُرجى فتح الطلب من جديد');
  const btn = $('#editSave');
  btn.disabled = true;
  btn.setAttribute('aria-busy', 'true');
  btn.textContent = 'جارٍ الحفظ…';

  const phoneV = $('#ePhone').value.trim().replace(/[\s-]/g, '');
  const transferV = $('#eTransfer').value.trim().replace(/\s/g, '');
  const methodV = val('e-method');
  if (!/^01\d{9}$/.test(phoneV)) {
    toast('رقم الهاتف يجب أن يبدأ بـ 01 ويتكوّن من 11 رقمًا');
    btn.disabled = false;
    btn.removeAttribute('aria-busy');
    btn.textContent = 'حفظ التعديل';
    return;
  }
  if (methodV !== 'cash' && methodV === 'wallet' && !/^01\d{9}$/.test(transferV)) {
    toast('رقم المحفظة يجب أن يبدأ بـ 01 ويتكوّن من 11 رقمًا');
    btn.disabled = false;
    btn.removeAttribute('aria-busy');
    btn.textContent = 'حفظ التعديل';
    return;
  }
  if (methodV !== 'cash' && methodV === 'instapay' && !/^[A-Za-z0-9@._+-]{4,45}$/.test(transferV)) {
    toast('يُرجى إدخال رقم هاتف أو بريد إلكتروني أو اسم مستخدم صحيح');
    btn.disabled = false;
    btn.removeAttribute('aria-busy');
    btn.textContent = 'حفظ التعديل';
    return;
  }

  const payload = {
    no: saved.no,
    ref: saved.ref,
    code: saved.code,
    year: val('e-year'),
    size: val('e-size'),
    sleeves: val('e-sleeves'),
    labcoat: val('e-labcoat') === 'true',
    method: methodV,
    phone: $('#ePhone').value.trim(),
    transfer: methodV === 'cash' ? '' : $('#eTransfer').value.trim(),
    pay_plan: (lastOrder && lastOrder.pay_plan) || 'full',
  };
  if (editImage) payload.image = editImage;

  try {
    const res = await fetch(`${API}/api/orders/edit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      const msg = data.errors
        ? Object.values(data.errors)[0]
        : data.error === 'edit_window_closed'
          ? 'انتهت مدة التعديل المسموح بها'
          : data.error === 'locked'
            ? 'لا يمكن تعديل الطلب بعد تأكيد الدفع'
            : 'تعذّر حفظ التعديل، يُرجى المحاولة مرة أخرى';
      toast(msg);
      btn.disabled = false;
      btn.textContent = 'حفظ التعديل';
      return;
    }
    closeEdit();
    render(data);
    toast('تم تحديث الطلب');
  } catch {
    toast('تعذّر الاتصال، يُرجى المحاولة مرة أخرى');
    btn.disabled = false;
    btn.removeAttribute('aria-busy');
    btn.textContent = 'حفظ التعديل';
  }
});

/* boot the segmented controls once */
syncSegs();

/* ---------- find an order with phone + university code ---------- */
const findBtn = $('#findBtn');
if (findBtn) {
  $('#findBtn').addEventListener('click', async () => {
    const phone = $('#findPhone').value.trim().replace(/[\s-]/g, '');
    const code = $('#findCode').value.trim().replace(/[\s-]/g, '');
    const nameEl = $('#findName');
    const name = nameEl ? nameEl.value.trim() : '';
    if (!/^01\d{9}$/.test(phone)) return toast('رقم الموبايل يجب أن يكون 11 رقمًا ويبدأ بـ 01');
    if (!code) return toast('أدخل الكود الجامعي');
    if (name.length < 2) { toast('اكتب اسمك كما هو في الكلية'); if (nameEl) nameEl.focus(); return; }
    const btn = $('#findBtn');
    btn.disabled = true;
    btn.setAttribute('aria-busy', 'true');
    const old = btn.textContent;
    btn.textContent = 'جارٍ البحث…';
    try {
      const res = await fetch(API + '/api/orders/find', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, code, name }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok || !data.orders || !data.orders.length) {
        toast(res.status === 429 ? limitMsg(res, data) : 'لا يوجد طلب بهذه البيانات');
        return;
      }
      const o = data.orders[0];
      $('#no').value = o.no;
      $('#ref').value = o.ref;
      $('#code').value = code;
      toast('وجدنا طلبك ' + o.no);
      $('#lookupForm').requestSubmit();
    } catch {
      toast('تعذّر الاتصال، جرّب مرة أخرى');
    } finally {
      btn.disabled = false;
      btn.removeAttribute('aria-busy');
      btn.textContent = old;
    }
  });
}


const itemsText = (o) => (o && o.items && o.items.length ? o.items : [{ size: o && o.size, sleeves: o && o.sleeves, labcoat: o && o.labcoat }])
  .map((it) => `${it.size} · ${it.sleeves === 'with' ? 'بأكمام' : 'بدون أكمام'} · ${it.labcoat ? 'سكرب + بالطو' : 'سكرب فقط'}`).join('  +  ');

/* a page restored from the back-forward cache after the browser was closed must not keep
   showing the last student's order: with no session copy of the code there is nothing that
   proves this person is the one who opened it */
window.addEventListener('pageshow', (e) => {
  if (!e.persisted) return;
  const res = document.getElementById('result');
  if (!res || res.hidden) return;
  const v = readSaved();
  if (v && v.code) return;
  res.hidden = true;
  openSearch('lookup');
  toast('اكتب الكود الجامعي عشان تفتح طلبك تاني');
});

/* ---------- tell the student when the payment is confirmed ---------- */
let watchStatus = null;
let watchTimer = null;
let watchCreds = null;

function paidBanner() {
  if ($('#paidBanner')) return;
  const box = document.createElement('div');
  box.id = 'paidBanner';
  box.setAttribute('role', 'status');
  box.style.cssText = 'margin:0 0 14px;padding:12px 14px;border-radius:14px;background:#e8f7ee;color:#0a7a3d;font-weight:700;font-size:15px;display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap';
  box.innerHTML = '<span style="display:inline-flex;align-items:center;gap:8px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" width="18" height="18" style="color:var(--red);flex:0 0 auto"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg> <span>تم تأكيد الدفع. الزي جاهز للاستلام من الكلية في المواعيد المعلنة.</span></span>' +
    '<a class="btn btn--ghost btn--sm" href="https://wa.me/201212654956?text=' + encodeURIComponent('تم تأكيد دفع طلبي، متى أستلم الزي؟') + '" target="_blank" rel="noopener">اسأل عن الاستلام</a>';
  const card = $('#result');
  if (card) card.insertBefore(box, card.firstChild);
}

function readyBanner() {
  if ($('#readyBanner')) return;
  const box = document.createElement('div');
  box.id = 'readyBanner';
  box.setAttribute('role', 'status');
  box.style.cssText = 'margin:0 0 14px;padding:12px 14px;border-radius:14px;background:#eef6ff;color:#0b4a8f;font-weight:700;font-size:15px;display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap';
  box.innerHTML = '<span style="display:inline-flex;align-items:center;gap:8px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" width="18" height="18" style="color:var(--red);flex:0 0 auto"><path d="M12 3.5l7.5 4.2v8.6L12 20.5 4.5 16.3V7.7z"/><path d="M4.5 7.7L12 12l7.5-4.3"/><path d="M12 12v8.5"/></svg> <span>طلبك جاهز للاستلام من الكلية. اعرض كود التسليم عند الاستلام.</span></span>' +
    '<a class="btn btn--ghost btn--sm" href="https://wa.me/201212654956?text=' + encodeURIComponent('طلبي جاهز للاستلام، إمتى أقدر أستلمه؟') + '" target="_blank" rel="noopener">اسأل عن الموعد</a>';
  const card = $('#result');
  if (card) card.insertBefore(box, card.firstChild);
}

function checkStatus() {
  if (!watchCreds) return;
  /* a page in the background does not need a live status, and on a shared college network
     every poll costs the same IP: the flag lets the server put these in their own bucket */
  if (document.hidden) return;
  fetch(API + '/api/orders/lookup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(Object.assign({ w: 1 }, watchCreds)),
  }).then((r) => {
    if (r.status === 404) {
      clearSaved();
      watchCreds = null;
      if (watchTimer) { clearInterval(watchTimer); watchTimer = null; }
      return null;
    }
    return r.json();
  }).then((data) => {
    if (!data || !data.ok || !data.order) return;
    const next = data.order.status;
    if (watchStatus && next !== watchStatus) {
      const st = statusOf(data.order);
      $('#pillText') && ($('#pillText').textContent = st.label);
      toast(next === 'paid' ? 'تم تأكيد الدفع' : 'تحدّثت حالة الطلب: ' + st.label);
      document.title = 'طلب ' + data.order.no + ' — MG SCRUB';
      if (next === 'ready') readyBanner();
      if (next === 'paid') {
        paidBanner();
        try {
          if (window.Notification && Notification.permission === 'granted') {
            new Notification('MG SCRUB', { body: next === 'ready' ? 'طلبك ' + data.order.no + ' جاهز للاستلام من الكلية.' : 'تم تأكيد دفع طلبك ' + data.order.no + '، الزي جاهز للاستلام من الكلية.' });
          }
        } catch {}
      }
    }
    watchStatus = next;
    if ((next === 'ready' || next === 'delivered') && watchTimer) { clearInterval(watchTimer); watchTimer = null; }
  }).catch(() => {});
}

function startWatching(order, creds) {
  watchCreds = creds;
  watchStatus = order.status;
  if (watchTimer) clearInterval(watchTimer);
  watchTimer = setInterval(checkStatus, 45000);
  /* after ten minutes the order rarely changes: poll half as often */
  setTimeout(() => {
    if (!watchTimer) return;
    clearInterval(watchTimer);
    watchTimer = setInterval(checkStatus, 120000);
  }, 10 * 60 * 1000);
  if (order.status === 'paid') paidBanner();
  if (order.status === 'ready') readyBanner();
}

const notifBtn = $('#notifBtn');
if (notifBtn) {
  if (!('Notification' in window) || Notification.permission === 'granted') notifBtn.hidden = true;
  notifBtn.addEventListener('click', async () => {
    try {
      const r = await Notification.requestPermission();
      notifBtn.hidden = r === 'granted';
      toast(r === 'granted' ? 'تم تفعيل الإشعارات' : 'لم يتم تفعيل الإشعارات');
    } catch { toast('تعذّر تفعيل الإشعارات على هذا المتصفح'); }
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

/* ---------- open straight into the search view when the link asks for it ---------- */
(function initSearch() {
  const q = new URLSearchParams(location.search);
  if (q.get('find') === '1') {
    const phone = q.get('phone') || '', code = q.get('code') || '';
    openSearch('find');
    if (phone) document.getElementById('findPhone').value = phone;
    if (code) document.getElementById('findCode').value = code;
    /* the phone and the university code must not stay in the address bar or in history */
    try { history.replaceState(null, '', location.pathname); } catch {}
    if (phone && code) document.getElementById('findBtn').click();
  }
})();

