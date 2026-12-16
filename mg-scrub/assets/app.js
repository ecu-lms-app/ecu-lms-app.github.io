/* MG SCRUB — student order page */
const API = 'https://ecu-scrubs-api.ecu-lms.workers.dev';
const STATUS = {
  pending: { label: 'جاري المراجعة', tone: 'pending' },
  paid: { label: 'تم التأكد من الدفع', tone: 'paid' },
  unpaid: { label: 'لم يتم استلام النقود', tone: 'unpaid' },
};
const statusOf = (o) => STATUS[o && o.status] || STATUS.pending;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

let lastQr = null;
let lastOrder = null;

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
    seg.dataset.on = idx >= 0 ? '1' : '0';
  };
  inputs.forEach((i) => i.addEventListener('change', sync));
  sync();
});

/* ---------- price ---------- */
const PRICES = { scrub: 1000, coat: 1300 };
function currentPrice() {
  const coat = $('input[name="labcoat"]:checked');
  if (!coat) return null;
  return coat.value === 'true' ? PRICES.coat : PRICES.scrub;
}
function renderPrice() {
  const p = currentPrice();
  $('#total').innerHTML = p === null ? '— <small>ج.م</small>' : `${p.toLocaleString('en-US')} <small>ج.م</small>`;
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
      toast('يُرجى نسخ الرقم يدويًا: ' + btn.dataset.copy);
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
  if (!file.type.startsWith('image/')) return toast('يُرجى اختيار ملف صورة صالح');
  try {
    imageData = await compress(file);
    $('#preview').src = imageData;
    upload.classList.add('has-file');
    setError('image', '');
  } catch {
    toast('تعذّرت قراءة الصورة، يُرجى اختيار صورة أخرى');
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

  if (v('#name').length < 3) fail('name', 'يُرجى كتابة الاسم بالكامل');
  else setError('name', '');

  if (!/^01\d{9}$/.test(v('#phone').replace(/[\s-]/g, ''))) fail('phone', 'رقم الهاتف يجب أن يبدأ بـ 01 ويتكوّن من 11 رقمًا');
  else setError('phone', '');

  if (!/^(129250|129260)\d{3}$/.test(v('#code'))) fail('code', 'يجب أن يبدأ الكود الجامعي بـ 129250 أو 129260 ويتبعه ثلاثة أرقام');
  else setError('code', '');

  if (!$('input[name="year"]:checked')) fail('year', 'اختيار الفرقة الدراسية');
  else setError('year', '');

  if (!$('input[name="size"]:checked')) fail('size', 'يُرجى اختيار المقاس');
  else setError('size', '');

  const method = $('input[name="method"]:checked').value;
  const transfer = v('#transfer').replace(/\s/g, '');
  if (method === 'wallet' && !/^01\d{9}$/.test(transfer)) fail('transfer', 'رقم المحفظة يجب أن يبدأ بـ 01 ويتكوّن من 11 رقمًا');
  else if (method === 'instapay' && !/^[A-Za-z0-9@._+-]{4,45}$/.test(transfer)) fail('transfer', 'يُرجى إدخال رقم أو عنوان إنستاباي');
  else setError('transfer', '');

  if (!imageData) fail('image', 'يُرجى إرفاق صورة إثبات التحويل');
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
    year: $('input[name="year"]:checked').value,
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
        toast('يُرجى مراجعة الحقول المطلوبة');
      } else if (data.error === 'code_used') {
        setError('code', 'هذا الكود الجامعي مسجَّل بطلب سابق، ولا يُسمح بأكثر من طلب واحد لكل كود');
        toast('هذا الكود الجامعي مسجَّل بطلب سابق');
        document.querySelector('[data-field="code"]').scrollIntoView({ block: 'center' });
      } else if (data.error === 'rate_limited') {
        toast('تجاوزت عدد المحاولات المسموح به، يُرجى المحاولة لاحقًا');
      } else {
        toast('تعذّر إرسال الطلب، يُرجى المحاولة مرة أخرى');
      }
      btn.disabled = false;
      btn.textContent = 'إرسال الطلب';
      return;
    }

    $('#oNo').textContent = data.order.no;
    $('#oRef').textContent = data.order.ref;
    lastQr = data.qr;
    lastOrder = data.order;
    const box = $('#qrBox');
    const cv = MGQr.canvas(data.qr, 720);
    cv.className = 'qr__canvas';
    cv.setAttribute('aria-label', 'رمز التحقق');
    box.innerHTML = '';
    box.appendChild(cv);
    try {
      localStorage.setItem('mgscrub_track', JSON.stringify({ code: payload.code, no: data.order.no, ref: data.order.ref }));
    } catch {}

    form.hidden = true;
    document.body.classList.add('is-done');
    const s = $('#success');
    s.hidden = false;
    window.scrollTo({ top: 0, behavior: 'auto' });
  } catch {
    toast('تعذّر الاتصال بالشبكة، يُرجى التحقق من الاتصال');
    btn.disabled = false;
    btn.textContent = 'إرسال الطلب';
  }
});

/* clear a field error as soon as it is edited */
$$('.input').forEach((el) => {
  el.addEventListener('input', () => {
    const wrap = el.closest('[data-field]');
    if (wrap && wrap.classList.contains('is-error')) setError(wrap.dataset.field, '');
  });
});

/* ---------- copy the codes ---------- */
$$('[data-copy]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const v = $('#' + btn.dataset.copy).textContent.trim();
    if (!v || v === '—') return;
    const msg = await MGQr.copyText(v, btn.dataset.copy === 'oNo' ? 'تم نسخ رقم الطلب' : 'تم نسخ الرقم المرجعي');
    toast(msg);
  });
});

/* ---------- save the QR and the card ---------- */
$('#saveQr').addEventListener('click', async () => {
  if (!lastQr || !lastOrder) return toast('يُرجى إرسال الطلب أولًا');
  const st = statusOf(lastOrder);
  toast('جارٍ تجهيز الصور…');
  await MGQr.save(lastQr, lastOrder, st.label, st.tone, toast);
});
