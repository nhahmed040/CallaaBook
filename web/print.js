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

  function page(title, lang, body) {
    return '<!doctype html><html lang="' + esc(lang || 'en') + '"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width, initial-scale=1"><title>' + esc(title) + '</title>' +
      '<style>' + CSS + '</style></head><body>' + body + '</body></html>';
  }

  function metaRows(pairs) {
    var h = '<table class="meta">';
    pairs.forEach(function (p) {
      if (p[1] == null || p[1] === '') return;
      h += '<tr><td>' + esc(p[0]) + '</td><td>' + esc(p[1]) + '</td></tr>';
    });
    return h + '</table>';
  }

  function reportHtml(d) {
    var h = '<h1>' + esc(d.title) + '</h1><p class="sub">' + esc(d.periodLabel) + '</p>';
    h += metaRows([[d.t('prepared'), d.date], [d.t('books'), d.scopeLabel]]);
    h += '<table><tr><td>' + esc(d.t('opening_balance')) + '</td><td class="n">' + esc(d.money(d.opening || 0)) + '</td></tr><tr class="total"><td>' + esc(d.t('cash_in')) + '</td><td class="n">' + esc(d.money(d.totals.cashIn)) + '</td></tr>' +
      '<tr class="total"><td>' + esc(d.t('cash_out')) + '</td><td class="n">' + esc(d.money(d.totals.cashOut)) + '</td></tr>' +
      '<tr class="total"><td>' + esc(d.t('closing_balance')) + '</td><td class="n">' + esc(d.money(Math.round(((d.opening || 0) + d.totals.balance) * 100) / 100)) + '</td></tr></table>';
    d.groups.forEach(function (g) {
      if (!g.rows.length) return;
      h += '<h2>' + esc(g.title) + '</h2><table><thead><tr><th></th><th class="n">' + esc(d.t('cash_in')) + '</th><th class="n">' + esc(d.t('cash_out')) + '</th><th class="n">' + esc(d.t('net')) + '</th></tr></thead><tbody>';
      g.rows.forEach(function (r) {
        h += '<tr><td>' + esc(r[0]) + '</td><td class="n">' + esc(d.money(r[1])) + '</td><td class="n">' + esc(d.money(r[2])) + '</td><td class="n">' + esc(d.money(r[3])) + '</td></tr>';
      });
      h += '</tbody></table>';
    });
    h += '<h2>' + esc(d.t('entries')) + '</h2><table><thead><tr><th>' + esc(d.t('date')) + '</th><th>' + esc(d.t('category')) + ' / ' + esc(d.t('contact')) + '</th><th class="n">' + esc(d.t('cash_in')) + '</th><th class="n">' + esc(d.t('cash_out')) + '</th><th class="n">' + esc(d.t('bal_short')) + '</th></tr></thead><tbody>';
    var bal = d.opening || 0;
    d.entries.forEach(function (e) {
      bal = Math.round((bal + (e.type === 'in' ? e.amount : -e.amount)) * 100) / 100;
      var sub = [e.party, e.mode ? d.t('mode_' + e.mode) : '', e.by, e.note].filter(Boolean).join(' · ');
      h += '<tr><td>' + esc(d.fmt(e.date)) + '</td><td>' + esc(e.category || '') + (sub ? '<br><span class="note">' + esc(sub) + '</span>' : '') + '</td>' +
        '<td class="n">' + (e.type === 'in' ? esc(d.money(e.amount)) : '') + '</td><td class="n">' + (e.type === 'out' ? esc(d.money(e.amount)) : '') + '</td><td class="n">' + esc(d.money(bal)) + '</td></tr>';
    });
    h += '</tbody></table>';
    return page(d.title, d.lang, h);
  }

  return { esc: esc, reportHtml: reportHtml };
});
