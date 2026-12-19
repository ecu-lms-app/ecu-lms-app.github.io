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
    rr(g, lx - cell * 0.7, ly - cell * 0.7, ls + cell * 1.4, ls + cell * 1.4, ls * 0.28);
    g.fill();
    drawMark(g, lx, ly, ls, { box: RED, ink: '#ffffff' });
    return c;
  }

  /* the brand mark, drawn from primitives so it stays sharp at any size */
  function drawMark(g, x, y, size, opts) {
    const box = (opts && opts.box) || '#ffffff';
    const ink = (opts && opts.ink) || RED;
    g.save();
    g.fillStyle = box;
    rr(g, x, y, size, size, size * 0.2);
    g.fill();
    g.translate(x, y);
    g.scale(size / 96, size / 96);
    g.strokeStyle = ink;
    g.lineWidth = 6.4;
    g.lineCap = 'square';
    g.lineJoin = 'miter';
    g.beginPath(); g.moveTo(24, 69); g.lineTo(24, 27); g.lineTo(37, 44.5); g.lineTo(50, 27); g.lineTo(50, 69); g.stroke();
    g.beginPath(); g.arc(64, 48, 16, -Math.PI * 0.28, Math.PI * 1.62, false); g.stroke();
    g.beginPath(); g.moveTo(80, 48); g.lineTo(66, 48); g.stroke();
    g.restore();
  }

  /* the receipt, drawn on an A4 proportioned canvas */
  function cardCanvas(o, qr, pillText, pillTone, deliveryCode) {
    const W = 1240, P = 84;
    const font = (w, sz) => `${w} ${sz}px Tajawal, "Noto Kufi Arabic", system-ui, sans-serif`;
    const money = (n) => `${Number(n || 0).toLocaleString('en-US')} ج.م`;
    const longDate = (iso) => {
      if (!iso) return '—';
      try { return new Date(iso).toLocaleDateString('ar-EG-u-nu-latn', { timeZone: 'Africa/Cairo', day: 'numeric', month: 'long', year: 'numeric' }); } catch { return '—'; }
    };
    const pieces = (o.items && o.items.length ? o.items : [{ size: o.size, sleeves: o.sleeves, labcoat: o.labcoat }]);
    const pieceText = pieces.map((it) => `${it.size} · ${it.sleeves === 'with' ? 'بأكمام' : 'بدون أكمام'} · ${it.labcoat ? 'سكرب + بالطو' : 'سكرب فقط'}`).join('  +  ');
    const sections = [
      ['بيانات الطالب', [
        ['الاسم', o.name || '—', 'rtl'],
        ['الكود الجامعي', o.code || '—', 'ltr'],
        ['الفرقة الدراسية', o.year === '1' ? 'الفرقة الأولى' : o.year === '2' ? 'الفرقة الثانية' : o.year === '3' ? 'الفرقة الثالثة' : o.year === '4' ? 'الفرقة الرابعة' : '—', 'rtl'],
      ]],
      ['تفاصيل الطلب', [
        ['القطع', pieceText, 'rtl'],
        ['الإجمالي', money(o.price), 'rtl'],
        ['الرقم المرجعي', o.ref, 'ltr'],
      ]],
      ['الدفع', [
        ['طريقة الدفع', o.method === 'instapay' ? 'إنستاباي' : o.method === 'wallet' ? 'محفظة إلكترونية' : o.method === 'cash' ? 'نقدي · يُدفع عند الطلب' : '—', 'rtl'],
        ...(o.method === 'cash' ? [] : [['الرقم المحوّل منه', o.transfer || '—', 'ltr']]),
        ['طريقة السداد', o.pay_plan === 'half' ? 'ديبوزيت نصف المبلغ' : 'المبلغ كامل', 'rtl'],
        ['المدفوع الآن', money(o.paid_now || o.price), 'rtl'],
        ...(o.pay_plan === 'half' ? [['الباقي عند الاستلام', money(o.due_later || 0), 'rtl']] : []),
      ]],
      ['الحالة والتسليم', [
        ['الحالة', pillText, 'rtl'],
        ['تاريخ الطلب', longDate(o.created_at), 'rtl'],
        ...(o.paid_at ? [['تأكيد الدفع', longDate(o.paid_at), 'rtl']] : []),
        ['التسليم', o.delivered_at ? 'تم التسليم · ' + longDate(o.delivered_at) : 'لم يُسلَّم بعد', 'rtl'],
      ]],
    ];

    const HB = 142, rowH = 44, secGap = 20, secTitle = 30;
    const warnLines = 2;
    const QR = 216;

    /* one pass lays the page out and paints it; the first pass measures, the second draws */
    function paint(g, H, draw) {
      let y = 0;
      if (draw) {
        g.fillStyle = '#ffffff';
        g.fillRect(0, 0, W, H);
        g.fillStyle = RED;
        g.fillRect(0, 0, W, HB);
        const ms = 88;
        drawMark(g, W - P - ms, (HB - ms) / 2, ms, { box: '#ffffff', ink: RED });
        g.textAlign = 'right';
        g.fillStyle = '#ffffff';
        g.font = font(800, 42);
        g.fillText('MG SCRUB', W - P - ms - 24, HB / 2 + 2);
        g.font = font(500, 22);
        g.fillStyle = 'rgba(255,255,255,.88)';
        g.fillText('الزي التمريضي · كلية التمريض', W - P - ms - 24, HB / 2 + 34);
        g.font = font(700, 21);
        const tag = 'إيصال طلب';
        const tw = g.measureText(tag).width + 42;
        g.strokeStyle = 'rgba(255,255,255,.7)';
        g.lineWidth = 2;
        rr(g, P, HB / 2 - 21, tw, 42, 21);
        g.stroke();
        g.fillStyle = '#ffffff';
        g.textAlign = 'center';
        g.fillText(tag, P + tw / 2, HB / 2 + 7);
      }
      y = HB + 66;

      /* order number + status */
      if (draw) {
        g.textAlign = 'right';
        g.direction = 'rtl';
        g.fillStyle = '#8a8a8a';
        g.font = font(500, 22);
        g.fillText('رقم الطلب', W - P, y);
        g.direction = 'ltr';
        g.fillStyle = '#111111';
        g.font = font(800, 44);
        g.fillText(o.no, W - P, y + 48);
        g.direction = 'rtl';
        g.font = font(700, 24);
        const cw = g.measureText(pillText).width + 70;
        const tone = pillTone === 'paid'
          ? { bg: '#eaf6ef', fg: '#1c6b4a' }
          : pillTone === 'unpaid'
            ? { bg: '#fdecec', fg: '#b3261e' }
            : { bg: '#fff4e6', fg: '#b4560b' };
        g.fillStyle = tone.bg;
        rr(g, P, y - 18, cw, 52, 26);
        g.fill();
        g.fillStyle = tone.fg;
        g.beginPath(); g.arc(P + cw - 24, y + 8, 6, 0, Math.PI * 2); g.fill();
        g.textAlign = 'center';
        g.fillText(pillText, P + (cw - 24) / 2, y + 16);
        g.textAlign = 'right';
      }
      y += 96;

      /* verification code */
      const qx = (W - QR) / 2;
      if (draw) {
        g.fillStyle = '#fbfbfb';
        rr(g, qx - 24, y - 24, QR + 48, QR + 48, 24);
        g.fill();
        g.strokeStyle = '#ececec';
        g.lineWidth = 2;
        rr(g, qx - 24, y - 24, QR + 48, QR + 48, 24);
        g.stroke();
        const qcv = qrCanvas(qr, 720);
        g.drawImage(qcv, qx, y, QR, QR);
        if (!markReady) markQueue.push(function () { try { g.drawImage(qcv, qx, y, QR, QR); } catch (e) {} });
      }
      y += QR + 30;
      if (draw) {
        g.textAlign = 'center';
        g.direction = 'rtl';
        g.fillStyle = '#8a8a8a';
        g.font = font(500, 21);
        g.fillText('رمز التحقق من الطلب', W / 2, y + 20);
      }
      y += 96;

      /* the collection code: the student's own receipt only */
      const codeTxt = String(deliveryCode || '').trim();
      if (codeTxt) {
        const bw = 460, bh = 168;
        const bx = (W - bw) / 2;
        if (draw) {
          g.fillStyle = '#fff6f6';
          rr(g, bx, y, bw, bh, 26);
          g.fill();
          g.strokeStyle = '#f3c9c9';
          g.lineWidth = 2;
          rr(g, bx, y, bw, bh, 26);
          g.stroke();
          g.textAlign = 'center';
          g.direction = 'rtl';
          g.fillStyle = '#8a8a8a';
          g.font = font(700, 22);
          g.fillText('رمز تأكيد الاستلام', W / 2, y + 38);
          g.direction = 'ltr';
          g.fillStyle = RED;
          g.font = font(800, 68);
          const spaced = codeTxt.split('').join(' ');
          g.fillText(spaced, W / 2, y + 112);
          g.direction = 'rtl';
          g.fillStyle = '#8a8a8a';
          g.font = font(500, 19);
          g.fillText('قلّه للموظف وقت الاستلام · ممنوع تشاركه مع حد', W / 2, y + 148);
        }
        y += bh + 40;
      }

      /* collection warning */
      const iconS = 28, iconGap = 20;
      const textRight = W - P - iconS - iconGap;
      const maxW = textRight - P;
      const warn = 'هذا الرمز هو وسيلة استلام الطلب، فلا تشاركه مع أحد. المتجر غير مسؤول عن مشاركته أو عن استلام يتم بواسطة شخص آخر مكان الطالب.';
      const lines = [];
      if (draw) {
        g.font = font(700, 23);
        let line = '';
        warn.split(' ').forEach((word) => {
          const t = line ? line + ' ' + word : word;
          if (g.measureText(t).width > maxW && line) { lines.push(line); line = word; }
          else line = t;
        });
        if (line) lines.push(line);
        const textMid = (P + textRight) / 2;
        g.fillStyle = RED;
        lines.forEach((ln, i) => g.fillText(ln, textMid, y + i * 32));
        g.save();
        g.translate(W - P - iconS, y - 22);
        g.scale(iconS / 24, iconS / 24);
        g.strokeStyle = RED;
        g.lineWidth = 1.9;
        g.lineCap = 'round';
        g.lineJoin = 'round';
        g.beginPath(); g.moveTo(12, 4.6); g.lineTo(21, 20); g.lineTo(3, 20); g.closePath(); g.stroke();
        g.beginPath(); g.moveTo(12, 10.2); g.lineTo(12, 14.4); g.stroke();
        g.beginPath(); g.moveTo(12, 17.3); g.lineTo(12, 17.7); g.stroke();
        g.restore();
      }
      y += warnLines * 32 + 26;

      /* sections */
      sections.forEach(([title, rows], si) => {
        if (si > 0) y += secGap;
        if (draw) {
          g.textAlign = 'right';
          g.direction = 'rtl';
          g.fillStyle = RED;
          g.font = font(800, 24);
          g.fillText(title, W - P, y);
          const tw2 = g.measureText(title).width;
          g.strokeStyle = '#f3dede';
          g.lineWidth = 2;
          g.beginPath(); g.moveTo(P, y - 8); g.lineTo(W - P - tw2 - 18, y - 8); g.stroke();
        }
        y += secTitle;
        rows.forEach(([k, v, dir]) => {
          if (draw) {
            g.strokeStyle = '#f2f2f2';
            g.lineWidth = 2;
            g.beginPath(); g.moveTo(P, y + 16); g.lineTo(W - P, y + 16); g.stroke();
            g.direction = 'rtl';
            g.textAlign = 'right';
            g.fillStyle = '#8a8a8a';
            g.font = font(500, 22);
            g.fillText(k, W - P, y);
            const labelLeft = W - P - g.measureText(k).width;
            g.direction = dir;
            g.textAlign = 'left';
            g.fillStyle = '#111111';
            g.font = font(800, 26);
            const avail = labelLeft - 36 - P;
            let vv = String(v == null ? '—' : v);
            if (g.measureText(vv).width > avail) {
              while (vv.length > 1 && g.measureText(vv + '…').width > avail) vv = vv.slice(0, -1);
              vv = vv.replace(/\s+$/, '') + '…';
            }
            g.fillText(vv, P, y);
          }
          y += rowH;
        });
      });

      /* footer sits at the bottom of the page */
      const fy = H - 118;
      if (draw) {
        /* support strip */
        g.textAlign = 'center';
        g.direction = 'rtl';
        g.fillStyle = '#8a8a8a';
        g.font = font(500, 21);
        g.fillText('للاستفسار أو تعديل بيانات الطلب: واتساب 0121 265 4956', W / 2, fy - 74);
        g.fillStyle = '#c9c9c9';
        g.font = font(500, 19);
        g.fillText('احتفظ بهذا الإيصال حتى استلام الزي', W / 2, fy - 42);
        g.strokeStyle = '#ececec';
        g.lineWidth = 2;
        g.beginPath(); g.moveTo(P, fy); g.lineTo(W - P, fy); g.stroke();
        drawMark(g, W / 2 - 96, fy + 22, 34, { box: '#ffffff', ink: RED });
        g.textAlign = 'left';
        g.direction = 'ltr';
        g.fillStyle = RED;
        g.font = font(800, 28);
        g.fillText('MG SCRUB', W / 2 - 50, fy + 48);
        g.direction = 'rtl';
        g.textAlign = 'center';
        g.fillStyle = '#8a8a8a';
        g.font = font(500, 20);
        g.fillText('خدمة طلابية مستقلة لكلية التمريض · الجامعة المصرية الصينية', W / 2, fy + 80);
        g.font = font(500, 18);
        g.fillText(o.no + ' · ' + longDate(o.created_at), W / 2, fy + 106);
      }
      return y;
    }

    const probe = document.createElement('canvas');
    probe.width = W; probe.height = 100;
    const need = paint(probe.getContext('2d'), 2000, false);
    const H = Math.max(1754, Math.round(need) + 200);

    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.direction = 'rtl';
    g.textBaseline = 'alphabetic';
    paint(g, H, true);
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
  async function save(qr, order, pillText, pillTone, onMsg, deliveryCode) {
    try { await document.fonts.ready; } catch {}
    const [qrBlob, cardBlob] = await Promise.all([
      toBlob(qrCanvas(qr, 1440)),
      toBlob(cardCanvas(order, qr, pillText, pillTone, deliveryCode)),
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
