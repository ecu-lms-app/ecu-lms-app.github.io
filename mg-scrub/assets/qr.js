/* MG SCRUB — designed QR, copy and save (no libraries) */
(function () {
  const RED = '#cc0000';
  const INK = '#111111';

  function rr(g, x, y, w, h, r) {
    const k = Math.min(r, w / 2, h / 2);
    g.beginPath();
    if (g.roundRect) g.roundRect(x, y, w, h, k);
    else {
      g.moveTo(x + k, y);
      g.arcTo(x + w, y, x + w, y + h, k);
      g.arcTo(x + w, y + h, x, y + h, k);
      g.arcTo(x, y + h, x, y, k);
      g.arcTo(x, y, x + w, y, k);
      g.closePath();
    }
  }

  /* the MG mark: the real asset, inlined as a data URL so nothing can drift from the header
     and there is no network dependency at draw time */
  var MARK_SVG = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA5NiA5NiI+PHJlY3QgeD0iMi42IiB5PSIyLjYiIHdpZHRoPSI5MC44IiBoZWlnaHQ9IjkwLjgiIHJ4PSIxOSIgZmlsbD0iI2ZmZiIvPjxyZWN0IHg9IjQuNCIgeT0iNC40IiB3aWR0aD0iODcuMiIgaGVpZ2h0PSI4Ny4yIiByeD0iMTcuNCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjY2MwMDAwIiBzdHJva2Utd2lkdGg9IjMuNiIvPjxwYXRoIGQ9Ik0yNCA2OVYyN2wxMyAxNy41TDUwIDI3djQyIiBmaWxsPSJub25lIiBzdHJva2U9IiNjYzAwMDAiIHN0cm9rZS13aWR0aD0iNi40IiBzdHJva2UtbGluZWNhcD0ic3F1YXJlIi8+PHBhdGggZD0iTTc0LjMgMzUuNyBBMTYuMCAxNi4wIDAgMSAwIDgwLjAgNDguMCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjY2MwMDAwIiBzdHJva2Utd2lkdGg9IjYuNCIvPjxwYXRoIGQ9Ik04MC4wIDQ4SDY2IiBzdHJva2U9IiNjYzAwMDAiIHN0cm9rZS13aWR0aD0iNi40Ii8+PC9zdmc+';
  var markImg = new Image();
  var markReady = false;
  var markQueue = [];
  markImg.onload = function () {
    markReady = true;
    var q = markQueue.splice(0);
    for (var i = 0; i < q.length; i++) { try { q[i](); } catch (e) {} }
  };
  markImg.src = MARK_SVG;

  /* draw the asset at (x,y,size). If it is not decoded yet, paint it the moment it is. */
  function mark(g, x, y, size) {
    var paint = function () {
      try {
        g.save();
        g.drawImage(markImg, x, y, size, size);
        g.restore();
      } catch (e) {}
    };
    if (markReady) paint(); else markQueue.push(paint);
  }

  /* draw a QR matrix as a designed code: rounded modules, brand red, mark in the middle */
  function qrCanvas(qr, px) {
    const n = qr.size;
    const quiet = 4;
    const total = n + quiet * 2;
    /* whole-pixel modules: fractional cells blur the edges and break decoders */
    const cell = Math.max(2, Math.floor(px / total));
    px = cell * total;
    const c = document.createElement('canvas');
    c.width = c.height = px;
    const g = c.getContext('2d');
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, px, px);

    const off = quiet * cell;
    const inFinder = (r, col) =>
      (r < 7 && col < 7) || (r < 7 && col >= n - 7) || (r >= n - 7 && col < 7);

    g.fillStyle = INK;
    /* square modules: rounded ones drop the decode rate on phone scanners */
    for (let r = 0; r < n; r++) {
      const row = qr.matrix[r];
      for (let col = 0; col < n; col++) {
        if (row[col] !== '1' || inFinder(r, col)) continue;
        g.fillRect(off + col * cell, off + r * cell, cell + 0.4, cell + 0.4);
      }
    }

    const finder = (r, col) => {
      const x = off + col * cell;
      const y = off + r * cell;
      const s = 7 * cell;
      g.fillStyle = INK;
      rr(g, x + cell * 0.1, y + cell * 0.1, s - cell * 0.2, s - cell * 0.2, cell * 1.35);
      g.fill();
      g.fillStyle = '#ffffff';
      rr(g, x + cell, y + cell, s - 2 * cell, s - 2 * cell, cell * 0.95);
      g.fill();
      g.fillStyle = INK;
      rr(g, x + 2 * cell, y + 2 * cell, 3 * cell, 3 * cell, cell * 0.75);
      g.fill();
    };
    finder(0, 0); finder(0, n - 7); finder(n - 7, 0);

    const logoModules = Math.max(5, Math.round(n * 0.15));
    const ls = logoModules * cell;
    const lx = off + (n * cell - ls) / 2;
    const ly = off + (n * cell - ls) / 2;
    g.fillStyle = '#ffffff';
    rr(g, lx, ly, ls, ls, ls * 0.24);
    g.fill();
    mark(g, lx + ls * 0.14, ly + ls * 0.14, ls * 0.72, INK);
    return c;
  }

  /* the information card, drawn — not a screenshot */
  function cardCanvas(o, qr, pillText, pillTone) {
    const W = 1080;
    const P = 80;
    const rows = [
      ['اسم الطالب', o.name || '—', 'rtl'],
      ['الكود الجامعي', o.code || '—', 'ltr'],
      ['الفرقة', o.year === '1' ? 'الفرقة الأولى' : o.year === '2' ? 'الفرقة الثانية' : '—', 'rtl'],
      ['المقاس', o.size, 'ltr'],
      ['الأكمام', o.sleeves === 'with' ? 'بأكمام' : 'بدون أكمام', 'rtl'],
      ['نوع الطلب', o.labcoat ? 'سكرب + بالطو' : 'سكرب فقط', 'rtl'],
      ['الإجمالي', `${Number(o.price).toLocaleString('en-US')} ج.م`, 'rtl'],
      ['طريقة الدفع', o.method === 'instapay' ? 'إنستاباي' : o.method === 'wallet' ? 'محفظة إلكترونية' : o.method === 'cash' ? 'نقدي · يُدفع عند الطلب' : '—', 'rtl'],
      ...(o.method === 'cash' ? [] : [['الرقم المحوّل منه', o.transfer || '—', 'ltr']]),
      ['طريقة السداد', o.pay_plan === 'half' ? 'ديبوزيت نصف المبلغ' : 'المبلغ كامل', 'rtl'],
      ['تدفع الآن', `${Number(o.paid_now || o.price).toLocaleString('en-US')} ج.م`, 'rtl'],
      ...(o.pay_plan === 'half' ? [['الباقي عند الاستلام', `${Number(o.due_later || 0).toLocaleString('en-US')} ج.م`, 'rtl']] : []),
      ['رقم الطلب', o.no, 'ltr'],
      ['الرقم المرجعي', o.ref, 'ltr'],
      ['الحالة', pillText, 'rtl'],
      ['تاريخ الطلب', o.created_at ? new Date(o.created_at).toLocaleDateString('ar-EG-u-nu-latn', { timeZone: 'Africa/Cairo', day: 'numeric', month: 'long', year: 'numeric' }) : '—', 'rtl'],
    ];
    const qrBox = 360;
    const top = 70;
    const headEnd = top + 132 + 54;
    const qrTop = headEnd + 150;
    const rowsTop = qrTop + qrBox + 268;
    const rowH = 84;
    const H = rowsTop + rows.length * rowH + 210;

    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.direction = 'rtl';
    g.textBaseline = 'alphabetic';
    const font = (w, sz) => `${w} ${sz}px Tajawal, "Noto Kufi Arabic", system-ui, sans-serif`;

    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, W, H);
    g.fillStyle = RED;
    g.fillRect(0, 0, W, 12);

    /* header lockup */
    const ms = 132;
    mark(g, W - P - ms, top, ms, RED);
    g.textAlign = 'right';
    g.fillStyle = '#111111';
    g.font = font(800, 46);
    g.fillText('MG SCRUB', W - P - ms - 30, top + 62);
    g.fillStyle = '#777777';
    g.font = font(500, 25);
    g.fillText('الزي التمريضي · كلية التمريض', W - P - ms - 30, top + 104);

    g.strokeStyle = '#e9e9e9';
    g.lineWidth = 2;
    g.beginPath(); g.moveTo(P, headEnd); g.lineTo(W - P, headEnd); g.stroke();

    /* status pill */
    let y = headEnd + 44;
    g.font = font(700, 30);
    const pw = g.measureText(pillText).width + 84;
    const tone = pillTone === 'paid'
      ? { bg: '#eaf6ef', fg: '#1c6b4a' }
      : pillTone === 'unpaid'
        ? { bg: '#fdecec', fg: '#b3261e' }
        : { bg: '#fff4e6', fg: '#b4560b' };
    g.fillStyle = tone.bg;
    rr(g, W - P - pw, y - 44, pw, 66, 33);
    g.fill();
    g.fillStyle = tone.fg;
    g.beginPath(); g.arc(W - P - 34, y - 11, 7, 0, Math.PI * 2); g.fill();
    g.textAlign = 'center';
    g.fillText(pillText, W - P - pw / 2 - 10, y + 4);

    /* the code itself */
    const qx = (W - qrBox) / 2;
    g.fillStyle = '#fbfbfb';
    rr(g, qx - 24, qrTop - 24, qrBox + 48, qrBox + 48, 30);
    g.fill();
    g.strokeStyle = '#eeeeee';
    g.lineWidth = 2;
    rr(g, qx - 24, qrTop - 24, qrBox + 48, qrBox + 48, 30);
    g.stroke();
    const qcv = qrCanvas(qr, 720);
    g.drawImage(qcv, qx, qrTop, qrBox, qrBox);
    /* cold load: the asset may land after this card is drawn, so copy the code again once it has */
    if (!markReady) markQueue.push(function () { try { g.drawImage(qcv, qx, qrTop, qrBox, qrBox); } catch (e) {} });
    /* collection warning: red, line icon beside the first line, right-aligned like the rows */
    const WARN_RED = '#cc0000';
    const iconS = 34, iconGap = 26;
    const textRight = W - P - iconS - iconGap;
    const maxW = textRight - P;
    g.textAlign = 'center';
    g.fillStyle = WARN_RED;
    g.font = font(800, 26);
    const warn = 'هذا الرمز هو وسيلة استلام الطلب، فلا تشاركه مع أحد. المتجر غير مسؤول عن مشاركته أو عن استلام يتم بواسطة شخص آخر مكان الطالب.';
    const lines = [];
    let line = '';
    warn.split(' ').forEach((word) => {
      const t = line ? line + ' ' + word : word;
      if (g.measureText(t).width > maxW && line) { lines.push(line); line = word; }
      else line = t;
    });
    if (line) lines.push(line);
    const wy0 = qrTop + qrBox + 76;
    const textMid = (P + textRight) / 2;
    lines.forEach((ln, i) => g.fillText(ln, textMid, wy0 + i * 38));
    /* icon: same 24 grid and 1.8 stroke weight as the store's line icons */
    g.save();
    g.translate(W - P - iconS, wy0 - 26);
    g.scale(iconS / 24, iconS / 24);
    g.strokeStyle = WARN_RED;
    g.lineWidth = 1.8;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath(); g.moveTo(12, 4.6); g.lineTo(21, 20); g.lineTo(3, 20); g.closePath(); g.stroke();
    g.beginPath(); g.moveTo(12, 10.2); g.lineTo(12, 14.4); g.stroke();
    g.beginPath(); g.moveTo(12, 17.3); g.lineTo(12, 17.7); g.stroke();
    g.restore();

    /* detail rows */
    let ry = rowsTop;
    rows.forEach(([k, v, dir]) => {
      g.strokeStyle = '#f1f1f1';
      g.lineWidth = 2;
      g.beginPath(); g.moveTo(P, ry - 54); g.lineTo(W - P, ry - 54); g.stroke();
      g.direction = 'rtl';
      g.textAlign = 'right';
      g.fillStyle = '#777777';
      g.font = font(500, 27);
      g.fillText(k, W - P, ry);
      const labelLeft = W - P - g.measureText(k).width;
      g.direction = dir;
      g.textAlign = 'left';
      g.fillStyle = '#111111';
      g.font = font(800, 32);
      /* a long value stops short of its label instead of running into it */
      const avail = labelLeft - 40 - P;
      let vv = String(v);
      if (g.measureText(vv).width > avail) {
        while (vv.length > 1 && g.measureText(vv + '…').width > avail) vv = vv.slice(0, -1);
        vv = vv.replace(/\s+$/, '') + '…';
      }
      g.fillText(vv, P, ry);
      ry += rowH;
    });

    /* footer */
    g.strokeStyle = '#e9e9e9';
    g.lineWidth = 2;
    g.beginPath(); g.moveTo(P, H - 196); g.lineTo(W - P, H - 196); g.stroke();
    g.textAlign = 'center';
    g.direction = 'ltr';
    g.fillStyle = RED;
    g.font = font(800, 46);
    g.fillText('MG SCRUB', W / 2, H - 124);
    g.direction = 'rtl';
    g.fillStyle = '#777777';
    g.font = font(500, 25);
    g.fillText('خدمة طلابية مستقلة لكلية التمريض · الاستلام من الكلية', W / 2, H - 82);
    return c;
  }

  function toBlob(c) {
    return new Promise((res) => c.toBlob(res, 'image/png'));
  }

  async function copyText(text, msg) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await Promise.race([
          navigator.clipboard.writeText(text),
          new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 700)),
        ]);
        return msg;
      }
    } catch {}
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch {}
    document.body.removeChild(ta);
    return ok ? msg : 'تعذّر النسخ، يُرجى النسخ يدويًا: ' + text;
  }

  /* save both images: the QR alone, and the details card */
  async function save(qr, order, pillText, pillTone, onMsg) {
    try { await document.fonts.ready; } catch {}
    const [qrBlob, cardBlob] = await Promise.all([
      toBlob(qrCanvas(qr, 1440)),
      toBlob(cardCanvas(order, qr, pillText, pillTone)),
    ]);
    const name = 'MG-SCRUB-' + order.no;
    const files = [
      new File([qrBlob], name + '-QR.png', { type: 'image/png' }),
      new File([cardBlob], name + '.png', { type: 'image/png' }),
    ];
    if (navigator.canShare && navigator.canShare({ files })) {
      try {
        await navigator.share({ files, title: 'طلب ' + order.no });
        onMsg('تم حفظ الصورتين');
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return;
      }
    }
    files.forEach((f) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(f);
      a.download = f.name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 8000);
    });
    onMsg('تم حفظ الصورتين');
  }

  window.MGQr = { canvas: qrCanvas, card: cardCanvas, save, copyText };
})();
