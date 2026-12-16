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

  if (!/^\d{4,12}$/.test(code)) return setErr('code', 'يُرجى إدخال الكود الجامعي');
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
