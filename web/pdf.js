/* Makes a PDF file from a report (see reportModel in app.js), without a server or a print dialog.
   Each page is drawn on a canvas with the phone's own fonts, so Afaan Oromoo and Amharic text always come out right,
   and stored in the PDF as a picture. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CBPdf = factory();
})(this, function () {
  'use strict';
  var W = 1240, H = 1754, M = 80;            // A4 at 150 dpi, margin; r.wide turns the page
  function turn(wide) { W = wide ? 1754 : 1240; H = wide ? 1240 : 1754; }
  var FONT = '"Noto Sans Ethiopic", Inter, Roboto, "Segoe UI", Arial, sans-serif';
  var COL = { text: '#1b2430', muted: '#5d6876', line: '#d5dae1', head: '#eef1f5', in: '#12805c', out: '#c0392b' };

  function font(size, bold) { return (bold ? '700 ' : '400 ') + size + 'px ' + FONT; }

  /* words that do not fit are broken by letters */
  function wrap(ctx, text, width, maxLines) {
    var out = [], line = '';
    String(text).split(/\s+/).forEach(function (w) {
      var test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width <= width) { line = test; return; }
      if (line) out.push(line);
      line = w;
      while (ctx.measureText(line).width > width && line.length > 1) {
        var n = line.length - 1;
        while (n > 1 && ctx.measureText(line.slice(0, n)).width > width) n--;
        out.push(line.slice(0, n)); line = line.slice(n);
      }
    });
    if (line) out.push(line);
    if (out.length > maxLines) { out = out.slice(0, maxLines); out[maxLines - 1] = out[maxLines - 1].replace(/.$/, '…'); }
    return out;
  }

  /* first pass: decide what goes where; returns a list of drawing steps for every page */
  function layout(ctx, r) {
    var pages = [], ops, y;
    function page() { ops = []; pages.push(ops); y = M; }
    function text(s, x, yy, size, bold, color, align) { ops.push(['t', String(s), x, yy, size, bold, color, align || 'left']); }
    function rect(x, yy, w, h, color) { ops.push(['r', x, yy, w, h, color]); }
    var bottom = H - M - 30;
    page();
    ctx.font = font(44, true);
    wrap(ctx, r.title, W - 2 * M, 2).forEach(function (l) { text(l, M, y + 40, 44, true, COL.text); y += 54; });
    y += 8;
    r.meta.forEach(function (m) {
      ctx.font = font(24, false);
      wrap(ctx, m[0] + ': ' + m[1], W - 2 * M, 3).forEach(function (l) { text(l, M, y + 24, 24, false, COL.muted); y += 34; });
    });
    y += 18;
    var bw = (W - 2 * M - 16 * (r.totals.length - 1)) / r.totals.length;
    r.totals.forEach(function (x, i) {
      var bx = M + i * (bw + 16), size = 30;
      rect(bx, y, bw, 104, COL.head);
      text(x[0], bx + 16, y + 36, 22, false, COL.muted);
      ctx.font = font(size, true);
      while (size > 14 && ctx.measureText(x[1]).width > bw - 32) { size--; ctx.font = font(size, true); }
      text(x[1], bx + 16, y + 80, size, true, x[2] ? COL[x[2]] : COL.text);
    });
    y += 104 + 36;

    r.sections.forEach(function (s) {
      if (!s.rows.length) return;
      var total = 0;
      s.cols.forEach(function (c) { total += c.w; });
      var x = M, cols = s.cols.map(function (c) { var w = (W - 2 * M) * c.w / total, o = { x: x, w: w, n: c.n, h: c.h }; x += w; return o; });
      function head() {
        rect(M, y, W - 2 * M, 44, COL.head);
        cols.forEach(function (c) {
          var size = 21; ctx.font = font(size, true);
          while (size > 13 && ctx.measureText(c.h).width > c.w - 16) { size--; ctx.font = font(size, true); }
          text(c.h, c.n ? c.x + c.w - 8 : c.x + 8, y + 30, size, true, COL.text, c.n ? 'right' : 'left');
        });
        y += 44;
      }
      if (y + 190 > bottom) page();
      if (s.title) text(s.title, M, y + 26, 28, true, COL.text); y += 44;
      head();
      s.rows.forEach(function (row) {
        var bold = !!row.bold, cells = [], h = 0;
        cols.forEach(function (c, i) {
          var v = row.cells[i], main = v && typeof v === 'object' ? v.a : v, sub = v && typeof v === 'object' ? v.b : '';
          var size = 22; ctx.font = font(size, bold || !!sub);
          if (c.n) while (size > 12 && ctx.measureText(main || '').width > c.w - 16) { size--; ctx.font = font(size, bold); }
          var a = main == null || main === '' ? [] : c.n ? [String(main)] : wrap(ctx, main, c.w - 16, 3);
          ctx.font = font(18, false);
          var b = sub ? wrap(ctx, sub, c.w - 16, 3) : [];
          cells.push({ a: a, b: b, size: size });
          h = Math.max(h, a.length * 29 + b.length * 24);
        });
        h += 16; if (s.tall && h < 58) h = 58;
        if (y + h > bottom) { page(); head(); }
        cells.forEach(function (cell, i) {
          var c = cols[i], yy = y + 8, tx = c.n ? c.x + c.w - 8 : c.x + 8, al = c.n ? 'right' : 'left';
          cell.a.forEach(function (l) { text(l, tx, yy + 22, cell.size, bold || cell.b.length > 0 && !c.n, row.color && row.color[i] ? COL[row.color[i]] : COL.text, al); yy += 29; });
          cell.b.forEach(function (l) { text(l, tx, yy + 17, 18, false, COL.muted, al); yy += 24; });
        });
        y += h;
        rect(M, y - 1, W - 2 * M, row.bold ? 2 : 1, row.bold ? COL.text : COL.line);
      });
      y += 40;
    });
    return pages;
  }

  function draw(ctx, ops, foot) {
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    ops.concat(foot).forEach(function (o) {
      if (o[0] === 'r') { ctx.fillStyle = o[5]; ctx.fillRect(o[1], o[2], o[3], o[4]); return; }
      ctx.font = font(o[4], o[5]); ctx.fillStyle = o[6]; ctx.textAlign = o[7]; ctx.fillText(o[1], o[2], o[3]);
    });
  }

  /* pictures (JPEG bytes) -> one PDF, one picture per page */
  function assemble(jpgs, w, h, title) {
    var pw = w > h ? 841.89 : 595.28, ph = w > h ? 595.28 : 841.89;
    var parts = [], len = 0, off = [];
    function bytes(s) { var b = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 255; return b; }
    function add(x) { var b = typeof x === 'string' ? bytes(x) : x; parts.push(b); len += b.length; }
    function obj(n, body) { off[n] = len; add(n + ' 0 obj\n' + body + '\nendobj\n'); }
    function stream(n, dict, data) { off[n] = len; add(n + ' 0 obj\n<< ' + dict + ' /Length ' + data.length + ' >>\nstream\n'); add(data); add('\nendstream\nendobj\n'); }
    function hex(s) { var o = 'FEFF'; for (var i = 0; i < s.length; i++) o += ('000' + s.charCodeAt(i).toString(16)).slice(-4); return '<' + o + '>'; }
    add('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, '<< /Type /Pages /Count ' + jpgs.length + ' /Kids [' + jpgs.map(function (_, i) { return (4 + i * 3) + ' 0 R'; }).join(' ') + '] >>');
    obj(3, '<< /Title ' + hex(title) + ' /Producer (CallaaBook) >>');
    jpgs.forEach(function (j, i) {
      var p = 4 + i * 3;
      obj(p, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + pw + ' ' + ph + '] /Resources << /XObject << /I ' + (p + 2) + ' 0 R >> >> /Contents ' + (p + 1) + ' 0 R >>');
      stream(p + 1, '', bytes('q ' + pw + ' 0 0 ' + ph + ' 0 0 cm /I Do Q'));
      stream(p + 2, '/Type /XObject /Subtype /Image /Width ' + w + ' /Height ' + h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode', j);
    });
    var n = off.length, start = len;
    add('xref\n0 ' + n + '\n0000000000 65535 f \n');
    for (var k = 1; k < n; k++) add(('000000000' + off[k]).slice(-10) + ' 00000 n \n');
    add('trailer\n<< /Size ' + n + ' /Root 1 0 R /Info 3 0 R >>\nstartxref\n' + start + '\n%%EOF');
    var out = new Uint8Array(len), at = 0;
    parts.forEach(function (b) { out.set(b, at); at += b.length; });
    return out;
  }

  function build(r) {
    turn(r.wide);
    var probe = document.createElement('canvas').getContext('2d');
    var pages = layout(probe, r);
    var scale = pages.length > 40 ? 0.8 : 1;           // very long reports: slightly smaller pictures keep the file easy to send
    var cv = document.createElement('canvas');
    cv.width = Math.round(W * scale); cv.height = Math.round(H * scale);
    var ctx = cv.getContext('2d'), jpgs = [];
    ctx.scale(scale, scale);
    return new Promise(function (resolve, reject) {
      function next(i) {
        try {
          turn(r.wide);      // another sheet may be drawn at the same time
          if (i === pages.length) { cv.width = cv.height = 0; resolve(assemble(jpgs, Math.round(W * scale), Math.round(H * scale), r.title)); return; }
          draw(ctx, pages[i], [['t', r.foot, M, H - 44, 18, false, COL.muted, 'left'], ['t', (i + 1) + ' / ' + pages.length, W - M, H - 44, 18, false, COL.muted, 'right']]);
          var bin = atob(cv.toDataURL('image/jpeg', 0.8).split(',')[1]), b = new Uint8Array(bin.length);
          for (var k = 0; k < bin.length; k++) b[k] = bin.charCodeAt(k);
          jpgs.push(b);
          setTimeout(function () { next(i + 1); }, 0);    // let the screen breathe between pages
        } catch (e) { reject(e); }
      }
      next(0);
    });
  }
  return { build: build };
});
