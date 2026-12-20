/* MG SCRUB — printable receipt */
const API = 'https://ecu-scrubs-api.ecu-lms.workers.dev';
const $ = (s) => document.querySelector(s);
const STATUS = {
  pending: { label: 'جاري المراجعة', cls: 'pending' },
  paid: { label: 'تم التأكد من الدفع', cls: 'paid' },
  unpaid: { label: 'لم يتم استلام النقود', cls: 'unpaid' },
};
const fmt = (iso) => {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('ar-EG-u-nu-latn', { timeZone: 'Africa/Cairo', dateStyle: 'long', timeStyle: 'short' });
  } catch { return iso; }
};
const normRef = (v) => String(v || '').trim().toUpperCase().replace(/[\s-]/g, '');
const params = new URLSearchParams(location.search);
/* the university code only ever sits in this browsing session, never in the long-lived copy */
const saved = (() => {
  try {
    const s = JSON.parse(sessionStorage.getItem('mgscrub_track_s') || 'null');
    if (s && s.no && s.ref && s.code) return s;
  } catch {}
  try {
    const v = JSON.parse(localStorage.getItem('mgscrub_track') || 'null');
    if (!v) return null;
    if (v.at && Date.now() - Number(v.at) > 30 * 864e5) { localStorage.removeItem('mgscrub_track'); return null; }
    return v;
  } catch { return null; }
})();
const cred = {
  no: (params.get('no') || (saved && saved.no) || '').trim().toUpperCase(),
  ref: normRef(params.get('ref') || (saved && saved.ref) || ''),
  code: (params.get('code') || (saved && saved.code) || '').trim().replace(/[\s-]/g, ''),
};
/* the receipt link carries the order number, reference and code: read them once, then take
   them out of the address bar so they are not left in history or a screenshot */
try { if (location.search) history.replaceState(null, '', location.pathname); } catch {}

function fail(msg) {
  $('#msg').textContent = msg;
  $('#msg').hidden = false;
  $('#sheet').hidden = true;
  $('#acts').hidden = true;
}

async function boot() {
  if (!cred.no || !cred.ref || !cred.code) return fail('لا توجد بيانات طلب. افتح الإيصال من صفحة التتبع.');
  try {
    const res = await fetch(`${API}/api/orders/lookup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cred),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) return fail('تعذّر العثور على الطلب. تحقّق من البيانات أو افتح الإيصال من صفحة التتبع.');
    render(data);
  } catch {
    fail('تعذّر الاتصال بالخادم. تحقّق من الشبكة ثم أعد المحاولة.');
  }
}


const itemsText = (o) => (o && o.items && o.items.length ? o.items : [{ size: o && o.size, sleeves: o && o.sleeves, labcoat: o && o.labcoat }])
  .map((it) => `${it.size} · ${it.sleeves === 'with' ? 'بأكمام' : 'بدون أكمام'} · ${it.labcoat ? 'سكرب + بالطو' : 'سكرب فقط'}`).join('  +  ');

function render(data) {
  const o = data.order;
  const st = STATUS[o.status] || STATUS.pending;
  const pill = $('#pill');
  pill.className = 'pill ' + st.cls;
  $('#pillText').textContent = st.label;
  $('#rNo').textContent = o.no;
  $('#rRef').textContent = o.ref;
  $('#rName').textContent = o.name;
  $('#rCode').textContent = o.code;
  $('#rYear').textContent = o.year === '1' ? 'الفرقة الأولى' : o.year === '2' ? 'الفرقة الثانية' : '—';
  $('#rSize').textContent = o.size;
  $('#rSleeves').textContent = o.sleeves === 'with' ? 'بأكمام' : 'بدون أكمام';
  $('#rItems').textContent = itemsText(o);
  const multi = !!(o.items && o.items.length > 1);
  $('#rSize').textContent = multi ? `${o.items.length} قطع` : o.size;
  $('#rSleeves').textContent = multi ? '—' : (o.sleeves === 'with' ? 'بأكمام' : 'بدون أكمام');
  if ($('#rSizeRow')) $('#rSizeRow').hidden = !multi;
  if ($('#rSleevesRow')) $('#rSleevesRow').hidden = !multi;
  $('#rPrice').textContent = `${Number(o.price).toLocaleString('en-US')} ج.م`;
  $('#rPlan').textContent = o.pay_plan === 'half' ? 'ديبوزيت نصف المبلغ' : 'المبلغ كامل';
  $('#rNow').textContent = `${Number(o.paid_now || o.price).toLocaleString('en-US')} ج.م`;
  if ($('#rLaterRow')) $('#rLaterRow').hidden = o.pay_plan !== 'half';
  if ($('#rLater')) $('#rLater').textContent = `${Number(o.due_later || 0).toLocaleString('en-US')} ج.م`;
  $('#rMethod').textContent = o.method === 'cash' ? 'نقدي · يُدفع عند الطلب' : o.method === 'instapay' ? 'إنستاباي' : 'محفظة إلكترونية';
  if ($('#rTransfer')) $('#rTransfer').textContent = o.transfer || '—';
  if ($('#rTransferRow')) $('#rTransferRow').hidden = o.method === 'cash';
  if ($('#rTransferK')) $('#rTransferK').textContent = o.method === 'instapay' ? 'الحساب المحوّل منه' : 'الرقم المحوّل منه';
  $('#rDate').textContent = fmt(o.created_at);
  $('#rDelivery').textContent = o.delivered_at ? 'تم التسليم · ' + fmt(o.delivered_at) : 'لم يُسلَّم بعد';
  if (o.paid_at && $('#rPaidAt')) { $('#rPaidAt').textContent = fmt(o.paid_at); $('#rPaidRow').hidden = false; }
  const box = $('#qrBox');
  box.innerHTML = '';
  const cv = MGQr.canvas(data.qr, 520);
  cv.className = 'qr__canvas';
  cv.setAttribute('aria-label', 'رمز التحقق');
  box.appendChild(cv);
  /* the collection code: shown on the student's own receipt only */
  fetch(`${API}/api/orders/handover`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(cred),
  }).then((r) => r.json()).then((j) => {
    if (!j || !j.ok || !j.delivery_code) return;
    const box = $('#handoverBox');
    const code = $('#handoverCode');
    if (!box || !code) return;
    code.textContent = String(j.delivery_code).split('').join(' ');
    box.hidden = false;
  }).catch(() => {});

  $('#msg').hidden = true;
  $('#sheet').hidden = false;
  $('#acts').hidden = false;
  document.title = 'إيصال ' + o.no + ' — MG SCRUB';
}

$('#printBtn').addEventListener('click', () => { try { window.print(); } catch {} });
boot();
