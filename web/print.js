/* Builds printable HTML for reports.
   Pure functions: no DOM access. Every dynamic value is escaped. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CBPrint = factory();
})(this, function () {
  'use strict';

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  var CSS = [
    '@page { size: A4; margin: 14mm; }',
    '* { box-sizing: border-box; }',
    'body { font-family: "Noto Sans Ethiopic", "Segoe UI", Roboto, Arial, sans-serif; color: #111; font-size: 11pt; line-height: 1.35; margin: 0; }',
    'h1 { font-size: 17pt; margin: 0 0 2pt; }',
    'h2 { font-size: 12pt; margin: 14pt 0 4pt; border-bottom: 1px solid #999; padding-bottom: 2pt; }',
    '.sub { color: #444; margin: 0 0 8pt; }',
    'table { width: 100%; border-collapse: collapse; margin: 4pt 0; }',
    'tr { page-break-inside: avoid; }',
    'thead { display: table-header-group; }',
    'th, td { padding: 3pt 5pt; border-bottom: 1px solid #ddd; text-align: left; vertical-align: top; }',
    'th { background: #f0f0f0; font-size: 10pt; }',
    'td.n, th.n { text-align: right; white-space: nowrap; }',
    'tr.total td { font-weight: bold; border-top: 2px solid #111; border-bottom: 2px solid #111; }',
    'tr.head td { font-weight: bold; background: #f7f7f7; }',
    'tr.grp td, tr.lin td, tr.sumr td { -webkit-print-color-adjust: exact; print-color-adjust: exact; }',
    'tr.grp td { font-weight: bold; text-align: center; text-transform: uppercase; background: #bdd7ee; color: #1f3864; }',
    'tr.lin td { font-weight: bold; background: #e8f1fa; }',
    'tr.sumr td { font-weight: bold; background: #f2f2f2; border-top: 1px solid #111; }',
    'tr.sumr td.r { text-align: right; }',
    'tr.note td { font-weight: bold; }',
    '.meta td { border: 0; padding: 1pt 5pt 1pt 0; }',
    '.meta td:first-child { color: #444; width: 32%; }',
    '.sign { display: flex; gap: 24pt; margin-top: 36pt; }',
    '.sign div { flex: 1; border-top: 1px solid #111; padding-top: 3pt; font-size: 10pt; }',
    '.note { color: #555; font-size: 9pt; margin-top: 8pt; }',
    '.pb { page-break-before: always; }'
  ].join('\n');

  function page(title, lang, body, css) {
    return '<!doctype html><html lang="' + esc(lang || 'en') + '"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width, initial-scale=1"><title>' + esc(title) + '</title>' +
      '<style>' + CSS + (css || '') + '</style></head><body>' + body + '</body></html>';
  }

  function metaRows(pairs) {
    var h = '<table class="meta">';
    pairs.forEach(function (p) {
      if (p[1] == null || p[1] === '') return;
      h += '<tr><td>' + esc(p[0]) + '</td><td>' + esc(p[1]) + '</td></tr>';
    });
    return h + '</table>';
  }

  /* r: the report data made by reportModel() in app.js */
  function reportHtml(r) {
    var h = '<h1>' + esc(r.title) + '</h1>' + metaRows(r.meta) + '<table>';
    r.totals.forEach(function (x) { h += '<tr class="total"><td>' + esc(x[0]) + '</td><td class="n">' + esc(x[1]) + '</td></tr>'; });
    h += '</table>';
    r.sections.forEach(function (s) {
      h += (s.title ? '<h2>' + esc(s.title) + '</h2>' : '<br>') + '<table' + (s.tall ? ' class="tall"' : '') + '><thead><tr>' + s.cols.map(function (c) { return '<th' + (c.n ? ' class="n"' : '') + '>' + esc(c.h) + '</th>'; }).join('') + '</tr></thead><tbody>';
      s.rows.forEach(function (row) {
        h += '<tr' + (row.bold ? ' class="total"' : '') + '>' + s.cols.map(function (c, i) {
          var v = row.cells[i], o = v && typeof v === 'object';
          return '<td' + (c.n ? ' class="n"' : '') + '>' + esc(o ? v.a : v) + (o && v.b ? '<br><span class="note">' + esc(v.b) + '</span>' : '') + '</td>';
        }).join('') + '</tr>';
      });
      h += '</tbody></table>';
    });
    return page(r.title, r.lang, h + '<p class="note">' + esc(r.foot) + '</p>', r.wide ? '\n@page { size: A4 landscape; }\n.tall td { height: 26pt; }' : '');
  }

  return { esc: esc, reportHtml: reportHtml };
});
