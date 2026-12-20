/* MG SCRUB — small, dependency-free .xlsx writer.
   Builds a real Excel file (zip + OOXML) in the browser: RTL sheet, Arabic headers,
   typed cells (text / number / date), column widths, frozen header and autofilter. */
(function () {
  'use strict';

  var CRC_TABLE = (function () {
    var t = new Uint32Array(256);
    for (var i = 0; i < 256; i++) {
      var c = i;
      for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      t[i] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    var c = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  function utf8(s) { return new TextEncoder().encode(s); }

  /* ---- minimal store-only zip ---- */
  function zip(files) {
    var chunks = [];
    var central = [];
    var offset = 0;
    var now = new Date();
    var time = ((now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() / 2)) & 0xFFFF;
    var date = (((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()) & 0xFFFF;

    function u16(v) { return [v & 0xFF, (v >>> 8) & 0xFF]; }
    function u32(v) { return [v & 0xFF, (v >>> 8) & 0xFF, (v >>> 16) & 0xFF, (v >>> 24) & 0xFF]; }

    files.forEach(function (f) {
      var name = utf8(f.name);
      var data = f.data;
      var crc = crc32(data);
      var local = [].concat(
        u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(time), u16(date),
        u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0)
      );
      chunks.push(new Uint8Array(local), name, data);
      central.push([].concat(
        u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(time), u16(date),
        u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0), u16(0),
        u16(0), u16(0), u32(0), u32(offset)
      ).concat(Array.from(name)));
      offset += local.length + name.length + data.length;
    });

    var centralStart = offset;
    var centralBytes = [];
    central.forEach(function (c) {
      centralBytes.push(new Uint8Array(c));
      offset += c.length;
    });
    var end = [].concat(
      u32(0x06054b50), u16(0), u16(0), u16(files.length), u16(files.length),
      u32(offset - centralStart), u32(centralStart), u16(0)
    );

    var all = chunks.concat(centralBytes, [new Uint8Array(end)]);
    var total = all.reduce(function (n, a) { return n + a.length; }, 0);
    var out = new Uint8Array(total);
    var p = 0;
    all.forEach(function (a) { out.set(a, p); p += a.length; });
    return out;
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&apos;')
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');
  }

  function colLetter(n) {
    var s = '';
    while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
    return s;
  }

  /* Excel serial date, taken from the local wall-clock parts so the sheet matches the panel */
  function serial(d) {
    var ms = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds());
    return (ms - Date.UTC(1899, 11, 30)) / 86400000;
  }

  function toDate(v) {
    if (v instanceof Date) return isNaN(v) ? null : v;
    if (typeof v === 'number') return new Date(v);
    if (typeof v === 'string' && v) {
      var d = new Date(v);
      return isNaN(d) ? null : d;
    }
    return null;
  }

  var STYLES = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<numFmts count="2">' +
    '<numFmt numFmtId="164" formatCode="dd/mm/yyyy"/>' +
    '<numFmt numFmtId="165" formatCode="dd/mm/yyyy hh:mm"/>' +
    '</numFmts>' +
    '<fonts count="3">' +
    '<font><sz val="11"/><name val="Calibri"/><family val="2"/></font>' +
    '<font><b/><sz val="11"/><color rgb="FF1A1A1A"/><name val="Calibri"/><family val="2"/></font>' +
    '<font><b/><sz val="11"/><color rgb="FF9C0006"/><name val="Calibri"/><family val="2"/></font>' +
    '</fonts>' +
    '<fills count="4">' +
    '<fill><patternFill patternType="none"/></fill>' +
    '<fill><patternFill patternType="gray125"/></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FFFDECEC"/><bgColor indexed="64"/></patternFill></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FFF7F4EF"/><bgColor indexed="64"/></patternFill></fill>' +
    '</fills>' +
    '<borders count="2">' +
    '<border><left/><right/><top/><bottom/><diagonal/></border>' +
    '<border>' +
    '<left style="thin"><color rgb="FFD9D4CC"/></left>' +
    '<right style="thin"><color rgb="FFD9D4CC"/></right>' +
    '<top style="thin"><color rgb="FFD9D4CC"/></top>' +
    '<bottom style="thin"><color rgb="FFD9D4CC"/></bottom>' +
    '<diagonal/></border>' +
    '</borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="7">' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
    '<xf numFmtId="0" fontId="2" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">' +
    '<alignment horizontal="center" vertical="center" readingOrder="2"/></xf>' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1">' +
    '<alignment horizontal="right" vertical="center" readingOrder="2"/></xf>' +
    '<xf numFmtId="3" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1">' +
    '<alignment horizontal="left" vertical="center"/></xf>' +
    '<xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1">' +
    '<alignment horizontal="center" vertical="center"/></xf>' +
    '<xf numFmtId="165" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1">' +
    '<alignment horizontal="center" vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1">' +
    '<alignment horizontal="right" vertical="center" wrapText="1" readingOrder="2"/></xf>' +
    '</cellXfs>' +
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
    '</styleSheet>';

  var STYLE = { text: 2, num: 3, date: 4, datetime: 5, wrap: 6 };

  function cellXml(ref, value, type, wrap) {
    if (type === 'num') {
      var n = Number(value);
      if (!isFinite(n)) return '<c r="' + ref + '" s="2"/>';
      return '<c r="' + ref + '" s="3"><v>' + n + '</v></c>';
    }
    if (type === 'date' || type === 'datetime') {
      var d = toDate(value);
      if (!d) return '<c r="' + ref + '" s="2"/>';
      var s = serial(d);
      if (type === 'date') s = Math.floor(s);
      return '<c r="' + ref + '" s="' + STYLE[type] + '"><v>' + s + '</v></c>';
    }
    var str = value == null ? '' : String(value);
    if (!str) return '<c r="' + ref + '" s="' + (wrap ? 6 : 2) + '"/>';
    return '<c r="' + ref + '" s="' + (wrap ? 6 : 2) + '" t="inlineStr"><is><t xml:space="preserve">' + esc(str) + '</t></is></c>';
  }

  /* rough display width of a string in Excel character units (Arabic is wide, spaces are narrow) */
  function dispLen(v) {
    var s = v == null ? '' : String(v);
    var n = 0;
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      var c = s.charCodeAt(i);
      if (c >= 0x0600 && c <= 0x06FF) n += 1.05;
      else if (ch >= '0' && ch <= '9') n += 0.95;
      else if (ch === ' ') n += 0.52;
      else if (ch >= 'A' && ch <= 'Z') n += 1.02;
      else n += 0.92;
    }
    return n;
  }

  function linesFor(text, width) {
    var usable = Math.max(4, width - 1.6);
    return String(text == null ? '' : text).split('\n').reduce(function (n, part) {
      return n + Math.max(1, Math.ceil(dispLen(part) / usable));
    }, 0);
  }

  function sheetXml(sheet) {
    var cols = sheet.cols || [];
    var rows = sheet.rows || [];

    /* fit every column to its real content: header never wraps, long text wraps inside a cap */
    var widths = cols.map(function (c, ci) {
      var headW = dispLen(c.header) + 2.2;
      var cellW = 0;
      rows.forEach(function (row) { cellW = Math.max(cellW, dispLen(row[ci]) + 2.2); });
      var min = c.min || 8;
      var max = c.max || c.width || 24;
      var w = Math.max(min, Math.min(max, Math.max(headW, cellW)));
      if (headW > w) w = headW;
      return Math.min(w, 46);
    });
    cols.forEach(function (c, ci) { c._w = widths[ci]; });

    var width = cols.map(function (c, ci) {
      return '<col min="' + (ci + 1) + '" max="' + (ci + 1) + '" width="' + (Math.round(widths[ci] * 10) / 10) + '" customWidth="1"/>';
    }).join('');

    var head = '<row r="1" ht="30" customHeight="1">' + cols.map(function (c, i) {
      return '<c r="' + colLetter(i + 1) + '1" s="1" t="inlineStr"><is><t>' + esc(c.header) + '</t></is></c>';
    }).join('') + '</row>';

    var body = rows.map(function (row, ri) {
      var r = ri + 2;
      var lines = 1;
      var cells = cols.map(function (c, ci) {
        var wrap = (c.type || 'text') === 'text' && linesFor(row[ci], widths[ci]) > 1;
        if (wrap) lines = Math.max(lines, linesFor(row[ci], widths[ci]));
        return cellXml(colLetter(ci + 1) + r, row[ci], c.type || 'text', wrap);
      }).join('');
      var ht = lines > 1 ? (15.5 * lines + 7) : 21;
      return '<row r="' + r + '" ht="' + (Math.round(ht * 10) / 10) + '" customHeight="1">' + cells + '</row>';
    }).join('');

    var lastRef = colLetter(Math.max(cols.length, 1)) + (rows.length + 1);
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>' +
      '<dimension ref="A1:' + lastRef + '"/>' +
      '<sheetViews><sheetView rightToLeft="1" tabSelected="1" workbookViewId="0">' +
      '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>' +
      '</sheetView></sheetViews>' +
      '<sheetFormatPr defaultRowHeight="21"/>' +
      '<cols>' + width + '</cols>' +
      '<sheetData>' + head + body + '</sheetData>' +
      '<autoFilter ref="A1:' + lastRef + '"/>' +
      '<pageMargins left="0.3" right="0.3" top="0.5" bottom="0.5" header="0.3" footer="0.3"/>' +
      '<pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/>' +
      '</worksheet>';
  }

  function build(sheet) {
    sheet.cols.forEach(function (c, i) { c._i = i; });
    var files = [
      { name: '[Content_Types].xml', data: utf8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
        '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
        '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
        '</Types>') },
      { name: '_rels/.rels', data: utf8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
        '</Relationships>') },
      { name: 'xl/workbook.xml', data: utf8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
        '<sheets><sheet name="' + esc(sheet.name || 'Sheet1') + '" sheetId="1" r:id="rId1"/></sheets>' +
        '</workbook>') },
      { name: 'xl/_rels/workbook.xml.rels', data: utf8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
        '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
        '</Relationships>') },
      { name: 'xl/styles.xml', data: utf8(STYLES) },
      { name: 'xl/worksheets/sheet1.xml', data: utf8(sheetXml(sheet)) }
    ];
    return new Blob([zip(files)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  function save(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
  }

  window.MGX = {
    build: build,
    save: save,
    download: function (filename, sheet) { save(build(sheet), filename); }
  };
})();
