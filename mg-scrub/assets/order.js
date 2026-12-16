/* MG SCRUB — order tracking */
const API = 'https://ecu-scrubs-api.ecu-lms.workers.dev';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add('is-in')), { threshold: 0.08 });
$$('.reveal').forEach((el) => io.observe(el));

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

async function lookup(no, ref, quiet) {
  try {
    const res = await fetch(`${API}/api/orders/lookup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ no, ref }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      if (!quiet) toast('لم يتم العثور على طلب بهذه البيانات');
      return false;
    }
    render(data);
    return true;
  } catch {
    if (!quiet) toast('تعذر الاتصال، حاول مرة أخرى');
    return false;
  }
}

function render(data) {
  const o = data.order;
  $('#oNo').textContent = o.no;
  $('#oRef').textContent = o.ref;
  const paid = o.status === 'paid';
  const pill = $('#pill');
  pill.className = 'status-pill ' + (paid ? 'status-pill--paid' : 'status-pill--pending');
  $('#pillText').textContent = paid ? 'تم استلام الدفع' : 'قيد المراجعة';
  $('#tlDate').textContent = fmt(o.created_at);
  $('#tl2').classList.toggle('tl--done', paid);
  $('#dItems').textContent = o.labcoat ? 'سكرب + بالطو' : 'سكرب فقط';
  $('#dSize').textContent = o.size;
  $('#dSleeves').textContent = o.sleeves === 'with' ? 'بأكمام' : 'بدون أكمام';
  $('#dPrice').textContent = `${Number(o.price).toLocaleString('en-US')} ج.م`;
  $('#qrBox').innerHTML = data.qr_svg;

  const form = $('#lookupForm');
  form.hidden = true;
  const r = $('#result');
  r.hidden = false;
  r.querySelectorAll('.code, .qr, .contact, .card, .status-pill').forEach((el, i) => {
    el.style.opacity = 0;
    el.style.transform = 'translateY(10px)';
    setTimeout(() => {
      el.style.transition = 'opacity .5s cubic-bezier(.16,1,.3,1), transform .5s cubic-bezier(.16,1,.3,1)';
      el.style.opacity = 1;
      el.style.transform = 'none';
    }, 90 + i * 70);
  });
}

$('#lookupForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const no = $('#no').value.trim().toUpperCase();
  const ref = $('#ref').value.trim().toUpperCase();
  const btn = $('#lookupBtn');
  if (!/^SC-\d{4}-\d{4}$/.test(no)) return toast('رقم الطلب بالشكل SC-2026-0001');
  if (ref.length < 6) return toast('أدخل الرقم المرجعي كاملًا');
  btn.disabled = true;
  btn.textContent = 'جارٍ البحث…';
  const ok = await lookup(no, ref, false);
  btn.disabled = false;
  btn.textContent = 'عرض الطلب';
  if (!ok) {
    const f = $('[data-field="no"]');
    f.classList.add('is-error');
    $('[data-err]', f).textContent = 'تحقق من رقم الطلب والرقم المرجعي';
  }
});

/* auto-fill from the order just submitted, or from a shared link */
const params = new URLSearchParams(location.search);
let saved = null;
try { saved = JSON.parse(sessionStorage.getItem('mg_last_order') || 'null'); } catch {}
const no = params.get('no') || (saved && saved.no);
const ref = params.get('ref') || (saved && saved.ref);
if (no && ref) {
  $('#no').value = no;
  $('#ref').value = ref;
  lookup(no, ref, true);
}
