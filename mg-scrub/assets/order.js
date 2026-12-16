/* MG SCRUB — order tracking */
const API = 'https://ecu-scrubs-api.ecu-lms.workers.dev';
const STATUS = {
  pending: { label: 'جاري المراجعة', tone: 'pending' },
  paid: { label: 'تم التأكد من الدفع', tone: 'paid' },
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
const clearSaved = () => { try { localStorage.removeItem(KEY); } catch {} };

async function lookup(no, ref, code, quiet) {
  try {
    const res = await fetch(`${API}/api/orders/lookup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ no, ref, code }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      if (!quiet) toast('لا يوجد طلب مطابق للبيانات المدخلة');
      return false;
    }
    saveSaved({ code, no, ref });
    render(data);
    return true;
  } catch {
    if (!quiet) toast('تعذّر الاتصال، يُرجى المحاولة مرة أخرى');
    return false;
  }
}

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
  $('#dItems').textContent = o.labcoat ? 'سكرب + بالطو' : 'سكرب فقط';
  $('#dSize').textContent = o.size;
  $('#dSleeves').textContent = o.sleeves === 'with' ? 'بأكمام' : 'بدون أكمام';
  $('#dPrice').textContent = `${Number(o.price).toLocaleString('en-US')} ج.م`;
  lastQr = data.qr;
  lastOrder = data.order;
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
  const ref = $('#ref').value.trim().toUpperCase();
  const btn = $('#lookupBtn');
  const setErr = (field, msg) => {
    const f = $(`[data-field="${field}"]`);
    f.classList.add('is-error');
    $('[data-err]', f).textContent = msg;
  };
  $$('.field').forEach((f) => { f.classList.remove('is-error'); $('[data-err]', f).textContent = ''; });

  if (!/^(129250|129260)\d{3}$/.test(code)) return setErr('code', 'يُرجى إدخال الكود الجامعي الصحيح');
  if (!/^SC-\d{4}-\d{4}$/.test(no)) return setErr('no', 'رقم الطلب بالصيغة SC-2026-0001');
  if (ref.length < 6) return setErr('ref', 'يُرجى إدخال الرقم المرجعي كاملًا');

  btn.disabled = true;
  btn.textContent = 'جارٍ البحث…';
  const ok = await lookup(no, ref, code, false);
  if (!ok) {
    btn.disabled = false;
    btn.textContent = 'عرض الطلب';
    setErr('no', 'يُرجى التحقق من الكود الجامعي ورقم الطلب والرقم المرجعي');
  }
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

/* open straight on the saved order, else on a shared link, else the form */
const params = new URLSearchParams(location.search);
const saved = readSaved();
const pNo = params.get('no');
const pRef = params.get('ref');
const pCode = params.get('code');

if (saved) {
  $('#code').value = saved.code;
  $('#no').value = saved.no;
  $('#ref').value = saved.ref;
  lookup(saved.no, saved.ref, saved.code, true).then((ok) => { if (!ok) showForm(); });
} else if (pNo && pRef && pCode) {
  $('#code').value = pCode;
  $('#no').value = pNo;
  $('#ref').value = pRef;
  lookup(pNo, pRef, pCode, true).then((ok) => { if (!ok) showForm(); });
}

/* copy the codes */
$$('[data-copy]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const v = $('#' + btn.dataset.copy).textContent.trim();
    if (!v || v === '—') return;
    const msg = await MGQr.copyText(v, btn.dataset.copy === 'oNo' ? 'تم نسخ رقم الطلب' : 'تم نسخ الرقم المرجعي');
    toast(msg);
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
