/* Labour: income tax, pension and the payment sheet to sign.  The calculation is in lablogic.js (owed, keep).
   CBTax(c) gets its tools from labour.js. */
(function (root) {
  'use strict';
  var T = {
    en: { tx: 'Income tax and pension', tx_on: 'Keep income tax from wages', tx_from: 'Tax counts from', tx_from_note: 'Always from the first day of an Ethiopian month.', tx_worker: 'Income tax', tx_auto: 'By itself: free up to 30 days', tx_yes: 'Always', tx_no: 'Never', tx_w_note: 'The 30 days are only for unskilled workers, counted over 12 months in all your projects. A monthly salary always pays tax.', tx_pen: 'Keep pension, 7%', tx_pen_note: 'You add 11% yourself. Counted without overtime.', tx_tax: 'Income tax', tx_pension: 'Pension 7%', tx_days: 'No tax: {n} of 30 days', tx_near: '{n} of 30 days without tax', tx_over: 'Pays tax: {n} days in 12 months', tx_before: 'before tax and pension', tx_kept: 'Kept for tax: {t}', tx_kept_p: 'Kept for pension: {p}',
      ps: 'Payment sheet to sign', ps_kind: 'Kind of sheet', ps_all: 'Attendance and wages', ps_name: 'Name at the top', ps_title: 'Daily Labour Payment Sheet', ps_no: 'No', ps_n: 'Name', ps_days: 'No of working days', ps_rate: 'Daily payment', ps_other: 'Overtime and other', ps_gross: 'Total payment', ps_taxable: 'Taxable income', ps_tax: 'Tax', ps_ded: 'Total deduction', ps_net: 'Net payment', ps_sign: 'Sign', ps_prep: 'Prepared by', ps_check: 'Checked by', ps_appr: 'Approved by', ps_by: 'Name, signature, date', ps_note: 'Tax is counted for the whole Ethiopian month, not for each sheet.', ps_emp: 'Pension paid by the employer, 11%', about_new_tax: 'Labour: income tax, pension and a payment sheet to sign' },
    om: { tx: 'Gibira galii fi soorama', tx_on: 'Mindaa irraa gibira galii hambisi', tx_from: 'Gibirri kan lakkaa\'amu', tx_from_note: 'Yeroo hunda guyyaa jalqabaa ji\'a Itoophiyaa irraa eegala.', tx_worker: 'Gibira galii', tx_auto: 'Ofumaan: hanga guyyaa 30 bilisa', tx_yes: 'Yeroo hunda', tx_no: 'Gonkumaa', tx_w_note: 'Guyyaan 30 hojjattoota ogummaa hin qabne qofaaf; ji\'a 12 keessatti pirojektii kee hunda irratti lakkaa\'ama. Mindaan ji\'aa yeroo hunda gibira kaffala.', tx_pen: 'Soorama 7% hambisi', tx_pen_note: 'Ati 11% ofii kee irraa dabalta. Hojii sa\'aatii dabalataa hin dabalatu.', tx_tax: 'Gibira galii', tx_pension: 'Soorama 7%', tx_days: 'Gibira hin qabu: guyyaa 30 keessaa {n}', tx_near: 'Guyyaa gibira hin qabne 30 keessaa {n}', tx_over: 'Gibira kaffala: ji\'a 12 keessatti guyyaa {n}', tx_before: 'gibiraa fi sooramaan dura', tx_kept: 'Gibiraaf kan hafe: {t}', tx_kept_p: 'Sooramaaf kan hafe: {p}',
      ps: 'Waraqaa kaffaltii kan mallattaa\'u', ps_kind: 'Gosa waraqaa', ps_all: 'Argamaa fi mindaa', ps_name: 'Maqaa gubbaa irratti', ps_title: 'Waraqaa Kaffaltii Hojjattoota Guyyaa', ps_no: 'Lakk', ps_n: 'Maqaa', ps_days: 'Guyyoota hojii', ps_rate: 'Kaffaltii guyyaa', ps_other: 'Dabalataa fi kan biraa', ps_gross: 'Kaffaltii waliigalaa', ps_taxable: 'Galii gibiraaf', ps_tax: 'Gibira', ps_ded: 'Waliigala hir\'ifame', ps_net: 'Kaffaltii qulqulluu', ps_sign: 'Mallattoo', ps_prep: 'Kan qopheesse', ps_check: 'Kan mirkaneesse', ps_appr: 'Kan raggaasise', ps_by: 'Maqaa, mallattoo, guyyaa', ps_note: 'Gibirri ji\'a Itoophiyaa guutuuf lakkaa\'ama, waraqaa tokkoon tokkoof miti.', ps_emp: 'Soorama hojjachiisaan kaffalu, 11%', about_new_tax: 'Hojjattoota: gibira galii, soorama fi waraqaa kaffaltii mallattaa\'u' },
    am: { tx: 'የገቢ ግብር እና ጡረታ', tx_on: 'ከደመወዝ የገቢ ግብር ቀንስ', tx_from: 'ግብር የሚቆጠርበት', tx_from_note: 'ሁልጊዜ ከኢትዮጵያ ወር የመጀመሪያ ቀን ይጀምራል።', tx_worker: 'የገቢ ግብር', tx_auto: 'በራሱ፦ እስከ 30 ቀን ነፃ', tx_yes: 'ሁልጊዜ', tx_no: 'በጭራሽ', tx_w_note: '30 ቀኑ ሙያ ለሌላቸው ሠራተኞች ብቻ ነው፤ በ12 ወር ውስጥ በሁሉም ፕሮጀክቶችዎ ይቆጠራል። የወር ደመወዝ ሁልጊዜ ግብር ይከፍላል።', tx_pen: 'ጡረታ 7% ቀንስ', tx_pen_note: 'እርስዎ 11% ይጨምራሉ። የትርፍ ሰዓት አይቆጠርም።', tx_tax: 'የገቢ ግብር', tx_pension: 'ጡረታ 7%', tx_days: 'ግብር የለም፦ ከ30 ቀን {n}', tx_near: 'ግብር ከሌለባቸው 30 ቀናት {n}', tx_over: 'ግብር ይከፍላል፦ በ12 ወር {n} ቀን', tx_before: 'ከግብርና ከጡረታ በፊት', tx_kept: 'ለግብር የተቀነሰ፦ {t}', tx_kept_p: 'ለጡረታ የተቀነሰ፦ {p}',
      ps: 'የሚፈረም የክፍያ ሰነድ', ps_kind: 'የሰነድ ዓይነት', ps_all: 'መገኘት እና ደመወዝ', ps_name: 'ከላይ የሚጻፍ ስም', ps_title: 'የቀን ሠራተኞች የክፍያ ሰነድ', ps_no: 'ተ.ቁ', ps_n: 'ስም', ps_days: 'የሥራ ቀናት', ps_rate: 'የቀን ክፍያ', ps_other: 'ትርፍ ሰዓትና ሌላ', ps_gross: 'ጠቅላላ ክፍያ', ps_taxable: 'ግብር የሚከፈልበት', ps_tax: 'ግብር', ps_ded: 'ጠቅላላ ተቀናሽ', ps_net: 'የተጣራ ክፍያ', ps_sign: 'ፊርማ', ps_prep: 'ያዘጋጀው', ps_check: 'ያረጋገጠው', ps_appr: 'ያጸደቀው', ps_by: 'ስም፣ ፊርማ፣ ቀን', ps_note: 'ግብር የሚቆጠረው ለሙሉው የኢትዮጵያ ወር ነው፤ ለእያንዳንዱ ሰነድ አይደለም።', ps_emp: 'አሠሪው የሚከፍለው ጡረታ፣ 11%', about_new_tax: 'ሠራተኞች፦ የገቢ ግብር፣ ጡረታ እና የሚፈረም የክፍያ ሰነድ' }
  };
  Object.keys(T).forEach(function (l) { var d = root.CB_I18N[l] || (root.CB_I18N[l] = {}); Object.keys(T[l]).forEach(function (k) { d[k] = T[l][k]; }); });

  root.CBTax = function (c) {
    var h = c.h, B = c.B, el = h.el, t = h.t, L = h.L, money = h.money;
    function lab() { return h.state().labour; }
    function plain(n) { return n ? n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''; }
    function check(m, label, on, change) { var l = el('label', 'check'), i = el('input'); i.type = 'checkbox'; i.checked = !!on; i.addEventListener('change', function () { change(i.checked); }); l.appendChild(i); l.appendChild(el('span', null, label)); m.appendChild(l); return i; }

    /* in the form of a project; gives the first day tax counts, or '' */
    function siteField(m, s, dirty) {
      var on = !!(s && s.tx), from = on ? s.tx : B.taxMonth(c.today()).a, box = el('div'), b = h.btn(h.fmtDate(from), 'whenbtn', function () { h.pickDate(t('tx_from'), from, function (v) { from = B.taxMonth(v).a; b.textContent = h.fmtDate(from); dirty(); }); });
      check(m, t('tx_on'), on, function (v) { on = v; box.hidden = !v; }); c.field(box, t('tx_from'), b); box.appendChild(el('p', 'dnote', t('tx_from_note'))); box.hidden = !on; m.appendChild(box);
      return function () { return on ? from : ''; };
    }
    /* in the form of a worker, when tax is used at all; gives { tm, pn } */
    function workerField(m, w) {
      if (!B.taxed(lab()) && !w.pn && !w.tm) return function () { return {}; };
      var s = c.select([['', t('tx_auto')], ['y', t('tx_yes')], ['n', t('tx_no')]], w.tm || ''), pn = w.pn || ''; c.field(m, t('tx_worker'), s); m.appendChild(el('p', 'dnote', t('tx_w_note')));
      check(m, t('tx_pen'), !!pn, function (v) { pn = v ? w.pn || B.taxMonth(c.today()).a : ''; }); m.appendChild(el('p', 'dnote', t('tx_pen_note')));
      return function () { var o = {}; if (s.value) o.tm = s.value; if (pn) o.pn = pn; return o; };
    }
    /* a word about the 30 days: near = only from day 25 on */
    function daysText(id, date, near) {
      var w = lab().r[id]; if (!B.taxed(lab()) || w.tm || B.rateOn(w, date).k === 'm') return ''; var n = B.workDays(lab(), id, date);
      return n > 30 ? t('tx_over', { n: n }) : near && n < 25 ? '' : n >= 25 ? '⚠ ' + t('tx_near', { n: n }) : t('tx_days', { n: n });
    }
    /* what was kept, as lines under a name */
    function lines(me, tax, pen) { if (tax) me.appendChild(el('div', 'detail', '− ' + t('tx_tax') + ': ' + money(tax))); if (pen) me.appendChild(el('div', 'detail', '− ' + t('tx_pension') + ': ' + money(pen))); }

    /* ----- the sheet to sign: what was earned between two days, and what goes off ----- */
    function rows(from, to, siteId) {
      var S = B.sums(lab(), from, to), out = [], before = L.addDaysStr(from, -1);
      B.workers(lab()).forEach(function (w) {
        var a = S[w.id]; if (!a) return; var r = { n: w.r.n, days: 0, rate: 0, other: 0, gross: 0, taxable: 0, tax: 0, pen: 0, adv: 0 }, basic = 0;
        Object.keys(a).forEach(function (s) { if (siteId && s !== siteId) return; r.gross += a[s].earned; r.adv += a[s].adv; r.days += a[s].days; }); r.gross = B.r2(r.gross); r.adv = B.r2(r.adv); if (!(r.gross > 0) && !(r.adv > 0)) return;
        var q = B.rateOn(w.r, to); r.rate = q.k ? 0 : q.r; basic = B.r2(r.days * r.rate); r.other = B.r2(r.gross - basic);
        var O = B.owed(lab(), w.id, to), P = B.owed(lab(), w.id, before);
        ['T', 'P'].forEach(function (k) { var n = 0; Object.keys(O[k]).concat(Object.keys(P[k])).filter(function (s, i, l) { return l.indexOf(s) === i && (!siteId || s === siteId); }).forEach(function (s) { n += (O[k][s] || 0) - (P[k][s] || 0); }); r[k === 'T' ? 'tax' : 'pen'] = B.r2(Math.max(0, n)); });
        if (O.on) Object.keys(a).forEach(function (s) { if ((!siteId || s === siteId) && B.taxed(lab(), s) && to >= lab().r[s].tx) r.taxable += a[s].earned; }); r.taxable = B.r2(r.taxable);
        r.ded = B.r2(r.tax + r.pen + r.adv); r.net = B.r2(r.gross - r.ded); out.push(r);
      });
      return out;
    }
    /* the columns this sheet needs: [key, text, width in the PDF, width in Excel] */
    function cols(R, siteId) {
      function any(k) { return R.some(function (r) { return r[k]; }); } var tx = B.taxed(lab(), siteId);
      return [['no', 'ps_no', 5, 5], ['n', 'ps_n', 20, 26], ['days', 'ps_days', 9, 10], ['rate', 'ps_rate', 10, 11], any('other') && ['other', 'ps_other', 11, 13], ['gross', 'ps_gross', 12, 13], tx && ['taxable', 'ps_taxable', 12, 13], tx && ['tax', 'ps_tax', 10, 11], any('pen') && ['pen', 'tx_pension', 10, 11], any('adv') && ['adv', 'lb_advance', 10, 11], (tx || any('pen') || any('adv')) && ['ded', 'ps_ded', 11, 12], ['net', 'ps_net', 12, 13], ['sign', 'ps_sign', 16, 20]].filter(Boolean);
    }
    function sumOf(R, k) { return B.r2(R.reduce(function (z, r) { return z + (r[k] || 0); }, 0)); }
    var ADD = { days: 1, other: 1, gross: 1, taxable: 1, tax: 1, pen: 1, adv: 1, ded: 1, net: 1 };
    function employer(R) { return B.r2(sumOf(R, 'pen') / 7 * 11); }
    function model(from, to, siteId, name) {
      var R = rows(from, to, siteId), C = cols(R, siteId), pn = employer(R);
      function cell(r, k, i) { return k === 'no' ? String(i + 1) : k === 'n' ? r.n : k === 'sign' ? '' : k === 'days' ? (r.days ? String(r.days) : '') : plain(r[k]); }
      return { title: name || t('ps_title'), wide: true, meta: (name ? [[t('ps_kind'), t('ps_title')]] : []).concat([[t('lb_site'), siteId ? c.siteName(siteId) : t('lb_all_sites')], [t('period'), h.fmtDate(from) + ' – ' + h.fmtDate(to)]], pn ? [[t('ps_emp'), money(pn)]] : []),
        totals: [[t('ps_gross'), money(sumOf(R, 'gross'))], [t('ps_ded'), money(sumOf(R, 'ded'))], [t('ps_net'), money(sumOf(R, 'net')), 'in']],
        sections: [{ title: t('ps'), tall: true, cols: C.map(function (x) { return { h: t(x[1]), w: x[2], n: ['no', 'n', 'sign'].indexOf(x[0]) < 0 }; }), rows: R.map(function (r, i) { return { cells: C.map(function (x) { return cell(r, x[0], i); }) }; }).concat(R.length ? [{ bold: true, cells: C.map(function (x) { return x[0] === 'n' ? t('total') : ADD[x[0]] ? (x[0] === 'days' ? String(sumOf(R, 'days')) : plain(sumOf(R, x[0]))) : ''; }) }] : []) },
          { title: '', tall: true, cols: ['ps_prep', 'ps_check', 'ps_appr'].map(function (k) { return { h: t(k), w: 33 }; }), rows: [{ cells: ['ps_prep', 'ps_check', 'ps_appr'].map(function () { return { a: '', b: t('ps_by') + ':' }; }) }] }],
        foot: (B.taxed(lab(), siteId) ? t('ps_note') + ' · ' : '') + 'CallaaBook', lang: h.state().settings.lang, file: 'CallaaBook-' + h.safeName(siteId ? c.siteName(siteId) : name || t('ps')) + '-' + to };
    }
    function workbook(from, to, siteId, name) {
      var R = rows(from, to, siteId), C = cols(R, siteId), at = {}, A = 'ABCDEFGHIJKLMNOP', E = A.charAt(C.length - 1), pn = employer(R); C.forEach(function (x, i) { at[x[0]] = A.charAt(i); });
      var hs = { b: true, border: 'thin', fill: 'DCE6F1', h: 'center', v: 'center', wrap: true }, s = { border: 'thin', v: 'center' }, n = { border: 'thin', fmt: '#,##0.00', h: 'right', v: 'center' }, d = { border: 'thin', fmt: '0.##', h: 'center', v: 'center' }, big = { b: true, sz: 16, h: 'center' };
      var out = [[{ v: name || t('ps_title'), s: big }], [{ v: name ? t('ps_title') : '', s: { b: true, sz: 13, h: 'center' } }], [{ v: (siteId ? c.siteName(siteId) : t('lb_all_sites')) + '     ' + t('period') + ': ' + h.fmtDate(from) + ' – ' + h.fmtDate(to), s: { h: 'center' } }], [], C.map(function (x) { return { v: t(x[1]), s: hs }; })], heights = { 5: 32 };
      R.forEach(function (r, i) {
        var k = out.length + 1; heights[k] = 24;
        out.push(C.map(function (x) {
          var q = x[0], off = ['tax', 'pen', 'adv'].filter(function (z) { return at[z]; });
          if (q === 'no') return { v: i + 1, s: d }; if (q === 'n') return { v: r.n, s: s }; if (q === 'sign') return { v: '', s: s }; if (q === 'days') return { v: r.days || '', s: d }; if (q === 'rate') return { v: r.rate || '', s: n };
          if (q === 'gross') { var g = (r.days && r.rate ? [at.days + k + '*' + at.rate + k] : []).concat(r.other ? [at.other + k] : []); return g.length ? { f: g.join('+'), v: r.gross, s: n } : { v: r.gross, s: n }; }
          if (q === 'ded') return { f: off.map(function (z) { return at[z] + k; }).join('+'), v: r.ded, s: n };
          if (q === 'net') return { f: at.gross + k + (at.ded ? '-' + at.ded + k : ''), v: r.net, s: n };
          return { v: r[q] || 0, s: n };
        }));
      });
      var z = out.length, bold = function (x) { return Object.assign({}, x, { b: true }); };
      if (R.length) { out.push(C.map(function (x) { return x[0] === 'n' ? { v: t('total'), s: bold(s) } : ADD[x[0]] ? { f: 'SUM(' + at[x[0]] + '6:' + at[x[0]] + z + ')', v: sumOf(R, x[0]), s: bold(x[0] === 'days' ? d : n) } : { v: '', s: s }; })); heights[z + 1] = 22; }
      out.push([]); if (pn) out.push([{ v: '' }, { v: t('ps_emp') + ': ' + money(pn) }]); if (B.taxed(lab(), siteId)) out.push([{ v: '' }, { v: t('ps_note'), s: { i: true } }]); out.push([]);
      ['ps_prep', 'ps_check', 'ps_appr'].forEach(function (k) { out.push([{ v: '' }, { v: t(k) + ': ______________________     ' + t('ps_sign') + ': ______________     ' + t('date') + ': ____________' }]); heights[out.length] = 24; });
      return { sheets: [{ name: 'Payment', cols: C.map(function (x) { return x[3]; }), rows: out, merges: ['A1:' + E + '1', 'A2:' + E + '2', 'A3:' + E + '3'], heights: heights, landscape: true }] };
    }
    return { siteField: siteField, workerField: workerField, daysText: daysText, lines: lines, model: model, workbook: workbook };
  };
})(window);
