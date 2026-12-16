/* MG SCRUB — student order page */
const API = 'https://ecu-scrubs-api.ecu-lms.workers.dev';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------- entrance reveals ---------- */
const io = new IntersectionObserver(
  (entries) => {
    entries.forEach((e, i) => {
      if (e.isIntersecting) {
        const el = e.target;
        setTimeout(() => el.classList.add('is-in'), Math.min(i * 70, 210));
        io.unobserve(el);
      }
    });
  },
  { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
);
$$('.reveal').forEach((el) => io.observe(el));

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
  const sync = () => {
    const idx = inputs.findIndex((i) => i.checked);
    seg.dataset.active = String(Math.max(idx, 0));
  };
  inputs.forEach((i) => i.addEventListener('change', sync));
  sync();
});

/* ---------- price ---------- */
const PRICES = { scrub: 1000, coat: 1300 };
function currentPrice() {
  const coat = $('input[name="labcoat"]:checked');
  return coat && coat.value === 'true' ? PRICES.coat : PRICES.scrub;
}
function renderPrice() {
  $('#total').innerHTML = `${currentPrice().toLocaleString('en-US')} <small>ج.م</small>`;
}
$$('input[name="labcoat"]').forEach((i) => i.addEventListener('change', renderPrice));
renderPrice();

/* ---------- copy pay number ---------- */
$$('[data-copy]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(btn.dataset.copy);
      toast('تم نسخ الرقم');
    } catch {
      toast('انسخ الرقم يدويًا: ' + btn.dataset.copy);
    }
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
  return out;
}

fileInput.addEventListener('change', async () => {
  const file = fileInput.files && fileInput.files[0];
  if (!file) return;
  if (!file.type.startsWith('image/')) return toast('اختر صورة صحيحة');
  try {
    imageData = await compress(file);
    $('#preview').src = imageData;
    upload.classList.add('has-file');
    setError('image', '');
  } catch {
    toast('تعذر قراءة الصورة، جرّب صورة أخرى');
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
}

function validate() {
  const v = (id) => ($(id) ? $(id).value.trim() : '');
  let ok = true;
  const fail = (f, m) => { setError(f, m); ok = false; };

  if (v('#name').length < 3) fail('name', 'اكتب الاسم بالكامل');
  else setError('name', '');

  if (!/^01\d{9}$/.test(v('#phone').replace(/[\s-]/g, ''))) fail('phone', 'رقم مكوّن من 11 رقمًا يبدأ بـ 01');
  else setError('phone', '');

  if (!/^\d{4,12}$/.test(v('#code'))) fail('code', 'الكود الجامعي أرقام فقط');
  else setError('code', '');

  if (!v('#year')) fail('year', 'اختر الفرقة الدراسية');
  else setError('year', '');

  if (!$('input[name="size"]:checked')) fail('size', 'اختر المقاس');
  else setError('size', '');

  const method = $('input[name="method"]:checked').value;
  const transfer = v('#transfer').replace(/\s/g, '');
  if (method === 'wallet' && !/^01\d{9}$/.test(transfer)) fail('transfer', 'رقم محفظة مكوّن من 11 رقمًا');
  else if (method === 'instapay' && !/^[A-Za-z0-9@._+-]{4,45}$/.test(transfer)) fail('transfer', 'أدخل رقم أو عنوان إنستاباي');
  else setError('transfer', '');

  if (!imageData) fail('image', 'أرفق صورة إثبات التحويل');
  else setError('image', '');

  return ok;
}

/* ---------- submit ---------- */
const form = $('#orderForm');
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!validate()) {
    const first = $('.is-error');
    if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }
  const btn = $('#submitBtn');
  btn.disabled = true;
  btn.textContent = 'جارٍ الإرسال…';

  const payload = {
    name: $('#name').value.trim(),
    phone: $('#phone').value.trim(),
    code: $('#code').value.trim(),
    year: $('#year').value,
    size: $('input[name="size"]:checked').value,
    sleeves: $('input[name="sleeves"]:checked').value,
    labcoat: $('input[name="labcoat"]:checked').value === 'true',
    method: $('input[name="method"]:checked').value,
    transfer: $('#transfer').value.trim(),
    image: imageData,
  };

  try {
    const res = await fetch(`${API}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      if (data.errors) {
        Object.entries(data.errors).forEach(([k, m]) => setError(k, m));
        toast('راجع الحقول المطلوبة');
      } else if (data.error === 'rate_limited') {
        toast('محاولات كثيرة، انتظر قليلًا ثم أعد المحاولة');
      } else {
        toast('تعذر إرسال الطلب، حاول مرة أخرى');
      }
      btn.disabled = false;
      btn.textContent = 'إرسال الطلب';
      return;
    }

    $('#oNo').textContent = data.order.no;
    $('#oRef').textContent = data.order.ref;
    $('#qrBox').innerHTML = data.qr_svg;
    $('#trackLink').href = `order.html?no=${encodeURIComponent(data.order.no)}&ref=${encodeURIComponent(data.order.ref)}`;
    try {
      sessionStorage.setItem('mg_last_order', JSON.stringify({ no: data.order.no, ref: data.order.ref }));
    } catch {}

    form.hidden = true;
    document.body.classList.add('is-done');
    const s = $('#success');
    s.hidden = false;
    window.scrollTo({ top: 0, behavior: 'auto' });
    s.querySelectorAll('.code, .qr, .contact, .status-pill, .btn').forEach((el, i) => {
      el.style.opacity = 0;
      el.style.transform = 'translateY(10px)';
      setTimeout(() => {
        el.style.transition = 'opacity .5s cubic-bezier(.16,1,.3,1), transform .5s cubic-bezier(.16,1,.3,1)';
        el.style.opacity = 1;
        el.style.transform = 'none';
      }, 120 + i * 80);
    });
  } catch {
    toast('لا يوجد اتصال، تحقق من الإنترنت');
    btn.disabled = false;
    btn.textContent = 'إرسال الطلب';
  }
});

/* clear a field error as soon as it is edited */
$$('.input, .select').forEach((el) => {
  el.addEventListener('input', () => {
    const wrap = el.closest('[data-field]');
    if (wrap && wrap.classList.contains('is-error')) setError(wrap.dataset.field, '');
  });
});
