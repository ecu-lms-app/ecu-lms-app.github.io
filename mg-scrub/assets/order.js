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

const readSaved = () => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (v && v.code && v.no && v.ref) return v;
  } catch {}
  return null;
};
const saveSaved = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} };

/* ---------- «طلباتي»: every order placed from this phone ---------- */
const MINE_KEY = 'mgscrub_mine';
const readMine = () => { try { return JSON.parse(localStorage.getItem(MINE_KEY) || '[]') || []; } catch { return []; } };
const saveMine = (o) => {
  try {
    const list = readMine().filter((x) => x.no !== o.no);
    list.unshift({ no: o.no, ref: o.ref, code: o.code, at: o.created_at || new Date().toISOString(), size: o.size, price: o.price });
    localStorage.setItem(MINE_KEY, JSON.stringify(list.slice(0, 10)));
  } catch {}
};
const dropMine = (no) => {
  try {
    localStorage.setItem(MINE_KEY, JSON.stringify(readMine().filter((x) => x.no !== no)));
  } catch {}
  renderMine();
};
function renderMine() {
  const box = $('#mineList');
  if (!box) return;
  const list = readMine();
  box.innerHTML = '';
  $('#mineBox').hidden = !list.length;
  list.forEach((m) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'mine__row';
    b.innerHTML = `<span><b class="mono" dir="ltr">${m.no}</b><small>${m.size ? esc(m.size) + ' · ' : ''}${new Date(m.at).toLocaleDateString('ar-EG')}</small></span><span class="mine__open">فتح ›</span><span class="mine__del" role="button" aria-label="حذف من القائمة" data-del="${esc(m.no)}">×</span>`;
    b.addEventListener('click', (ev) => {
      if (ev.target && ev.target.dataset && ev.target.dataset.del) {
        ev.stopPropagation();
        dropMine(ev.target.dataset.del);
        toast('أُزيل من القائمة');
        return;
      }
      $('#code').value = m.code;
      $('#no').value = m.no;
      $('#ref').value = m.ref;
      $('#lookupForm').requestSubmit();
    });
    box.appendChild(b);
  });
}
const clearDevice = () => {
  try { localStorage.removeItem(KEY); } catch {}
  try { localStorage.removeItem(MINE_KEY); } catch {}
  renderMine();
  toast('تم مسح البيانات المحفوظة على هذا الجهاز');
};
const clearBtn = document.getElementById('clearDevice');
if (clearBtn) clearBtn.addEventListener('click', clearDevice);
function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
const clearSaved = () => { try { localStorage.removeItem(KEY); } catch {} };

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
      if (!quiet) toast(res.status === 429 ? 'تجاوزت عدد المحاولات المسموح به، يُرجى المحاولة لاحقًا' : 'لا يوجد طلب مطابق للبيانات المدخلة');
      return 'notfound';
    }
    saveSaved({ code, no, ref });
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

function render(data) {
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
  $('#dSize').textContent = o.size;
  $('#dSleeves').textContent = o.sleeves === 'with' ? 'بأكمام' : 'بدون أكمام';
  $('#dPrice').textContent = `${Number(o.price).toLocaleString('en-US')} ج.م`;
  const dm = document.getElementById('dMethod');
  if (dm) dm.textContent = o.method === 'instapay' ? 'إنستاباي' : o.method === 'wallet' ? 'محفظة إلكترونية' : '—';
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
    }).catch(() => {});
  }
  const rl = $('#receiptLink');
  if (rl) rl.href = `receipt.html?no=${encodeURIComponent(o.no)}&ref=${encodeURIComponent(o.ref)}&code=${encodeURIComponent(o.code)}`;
  const wa = $('#waSupport');
  if (wa) wa.href = 'https://wa.me/201212654956?text=' + encodeURIComponent(`استفسار عن الطلب ${o.no}`);
  lastQr = data.qr;
  lastOrder = data.order;
  saveMine(data.order);
  renderMine();
  startWatching(data.order, { no: o.no, ref: o.ref, code: o.code });
  const box = $('#qrBox');
  const cv = MGQr.canvas(data.qr, 720);
  cv.className = 'qr__canvas';
  cv.setAttribute('aria-label', 'رمز التحقق');
  box.innerHTML = '';
  box.appendChild(cv);

  $('#lookupForm').hidden = true;
  $('#result').hidden = false;
  setupEdit(o);
}

function showForm() {
  $('#result').hidden = true;
  $('#lookupForm').hidden = false;
  $('#lookupBtn').disabled = false;
  $('#lookupBtn').textContent = 'عرض الطلب';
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
  btn.textContent = 'جارٍ البحث…';
  const r = await lookup(no, ref, code, false);
  btn.disabled = false;
  btn.textContent = 'عرض الطلب';
  if (r === 'offline') showRetry();
  else if (r === 'gone') { dropMine(no); setErr('no', 'هذا الطلب لم يعد موجودًا على المتجر، أُزيل من قائمتك'); }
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

/* clear the saved device data — one order per university code */
$('#clearTrack').addEventListener('click', () => {
  clearSaved();
  $('#code').value = '';
  $('#no').value = '';
  $('#ref').value = '';
  showForm();
  $('#code').focus();
  toast('تم حذف البيانات المحفوظة على هذا الجهاز');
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
  if (saved) {
    $('#code').value = saved.code;
    $('#no').value = saved.no;
    $('#ref').value = saved.ref;
    const r = await lookup(saved.no, saved.ref, saved.code, true);
    if (r === 'ok') return;
    if (r === 'offline') showRetry();
    showForm();
  }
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
    toast(await MGQr.copyText(v, msg));
  });
});

/* save the QR and the card */
$('#saveQr').addEventListener('click', async () => {
  if (!lastQr || !lastOrder) return toast('لا يوجد طلب لعرضه');
  const st = statusOf(lastOrder);
  toast('جارٍ تجهيز الصور…');
  await MGQr.save(lastQr, lastOrder, st.label, st.tone, toast);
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
    seg.dataset.active = String(Math.max(idx, 0));
    seg.dataset.on = idx >= 0 ? '1' : '0';
  });
};
$$('.seg').forEach((seg) => {
  $$('input', seg).forEach((i) => i.addEventListener('change', syncSegs));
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
  pick('e-method', o.method === 'instapay' ? 'instapay' : 'wallet');
  $('#ePhone').value = o.phone || '';
  $('#eTransfer').value = o.transfer || '';
  syncSegs();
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
  btn.textContent = 'جارٍ الحفظ…';

  const phoneV = $('#ePhone').value.trim().replace(/[\s-]/g, '');
  const transferV = $('#eTransfer').value.trim().replace(/\s/g, '');
  const methodV = val('e-method');
  if (!/^01\d{9}$/.test(phoneV)) {
    toast('رقم الهاتف يجب أن يبدأ بـ 01 ويتكوّن من 11 رقمًا');
    btn.disabled = false;
    btn.textContent = 'حفظ التعديل';
    return;
  }
  if (methodV === 'wallet' && !/^01\d{9}$/.test(transferV)) {
    toast('رقم المحفظة يجب أن يبدأ بـ 01 ويتكوّن من 11 رقمًا');
    btn.disabled = false;
    btn.textContent = 'حفظ التعديل';
    return;
  }
  if (methodV === 'instapay' && !/^[A-Za-z0-9@._+-]{4,45}$/.test(transferV)) {
    toast('يُرجى إدخال رقم أو عنوان إنستاباي صحيح');
    btn.disabled = false;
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
    method: val('e-method'),
    phone: $('#ePhone').value.trim(),
    transfer: $('#eTransfer').value.trim(),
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
    btn.textContent = 'حفظ التعديل';
  }
});

/* boot the segmented controls once */
syncSegs();

/* ---------- find an order with phone + university code ---------- */
const forgotBtn = $('#forgotRef');
if (forgotBtn) {
  forgotBtn.addEventListener('click', () => {
    const box = $('#findBox');
    box.hidden = !box.hidden;
    forgotBtn.textContent = box.hidden ? 'نسيت الرقم المرجعي؟' : 'إغلاق';
    if (!box.hidden) $('#findPhone').focus();
  });
  $('#findBtn').addEventListener('click', async () => {
    const phone = $('#findPhone').value.trim().replace(/[\s-]/g, '');
    const code = $('#findCode').value.trim().replace(/[\s-]/g, '');
    if (!/^01\d{9}$/.test(phone)) return toast('رقم الموبايل يجب أن يكون 11 رقمًا ويبدأ بـ 01');
    if (!code) return toast('أدخل الكود الجامعي');
    const btn = $('#findBtn');
    btn.disabled = true;
    const old = btn.textContent;
    btn.textContent = 'جارٍ البحث…';
    try {
      const res = await fetch(API + '/api/orders/find', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, code }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok || !data.orders || !data.orders.length) {
        toast(res.status === 429 ? 'تجاوزت عدد المحاولات، جرّب بعد قليل' : 'لا يوجد طلب بهذه البيانات');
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
      btn.textContent = old;
    }
  });
}


const itemsText = (o) => (o && o.items && o.items.length ? o.items : [{ size: o && o.size, sleeves: o && o.sleeves, labcoat: o && o.labcoat }])
  .map((it) => `${it.size} · ${it.sleeves === 'with' ? 'بأكمام' : 'بدون أكمام'} · ${it.labcoat ? 'سكرب + بالطو' : 'سكرب فقط'}`).join('  +  ');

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
  fetch(API + '/api/orders/lookup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(watchCreds),
  }).then((r) => {
    if (r.status === 404) {
      if (watchCreds && watchCreds.no) dropMine(watchCreds.no);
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

/* ---------- open straight into «طلبي» when coming from the order page ---------- */
(function initMine() {
  renderMine();
  const q = new URLSearchParams(location.search);
  if (q.get('find') === '1') {
    const fb = document.getElementById('findBox');
    const btn = document.getElementById('forgotRef');
    if (fb) { fb.hidden = false; if (btn) btn.textContent = 'إغلاق'; }
    if (q.get('phone')) document.getElementById('findPhone').value = q.get('phone');
    if (q.get('code')) document.getElementById('findCode').value = q.get('code');
    if (q.get('phone') && q.get('code')) document.getElementById('findBtn').click();
  }
})();

