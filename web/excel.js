/* Excel (.xlsx) export: a date-range report workbook (Summary and Entries sheets).
   Pure functions: no DOM access. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./logic.js'), require('./xlsx.js'));
  else root.CBExcel = factory(root.CBLogic, root.CBXlsx);
})(this, function (L, X) {
  'use strict';

  var r2 = L.round2;
  var MONEY = '#,##0.00';

  /* ---------- styles ---------- */
  var T = 'Times New Roman', C = 'Cambria';
  function st(o, base) { var r = {}; Object.keys(base || {}).forEach(function (k) { r[k] = base[k]; }); Object.keys(o || {}).forEach(function (k) { r[k] = o[k]; }); return r; }
  var HEAD_FILL = 'D9D9D9', SEC_FILL = 'F2F2F2';

  function reportWorkbook(opts) {
    var state = opts.state, list = L.rangeEntries(state, opts.from, opts.to, opts.bookIds, opts.filter), part = L.isFiltered(opts.filter);
    var contactName = {};
    state.contacts.forEach(function (c) { contactName[c.id] = c.name; });
    var tot = L.totals(list);
    var hs = { b: true, border: 'thin', fill: HEAD_FILL, h: 'center' };
    var cell = { border: 'thin' }, num = { border: 'thin', fmt: MONEY, h: 'right' };

    var rows = [];
    rows.push([{ v: opts.title || 'CallaaBook report', s: { b: true, sz: 16 } }]);
    rows.push([{ v: 'Period: ' + (opts.from || '…') + ' to ' + (opts.to || '…') }]);
    rows.push(opts.filterText ? [{ v: 'Filter: ' + opts.filterText }] : []);
    var open = part ? 0 : L.broughtForward(state, opts.from, opts.bookIds);   // a filtered report has no opening or closing balance
    if (part) {
      rows.push([{ v: 'Cash in', s: hs }, { v: 'Cash out', s: hs }, { v: 'Net', s: hs }]);
      rows.push([{ v: tot.cashIn, s: num }, { v: tot.cashOut, s: num }, { f: 'A5-B5', v: tot.balance, s: num }]);
    } else {
      rows.push([{ v: 'Opening balance', s: hs }, { v: 'Cash in', s: hs }, { v: 'Cash out', s: hs }, { v: 'Closing balance', s: hs }]);
      rows.push([{ v: open, s: num }, { v: tot.cashIn, s: num }, { v: tot.cashOut, s: num }, { f: 'A5+B5-C5', v: r2(open + tot.balance), s: num }]);
    }
    rows.push([]);
    function group(title, keyFn) {
      var m = {};
      list.forEach(function (e) {
        var k = keyFn(e) || '-';
        m[k] = m[k] || { i: 0, o: 0 };
        if (e.type === 'in') m[k].i += e.amount; else m[k].o += e.amount;
      });
      rows.push([{ v: title, s: hs }, { v: 'Cash in', s: hs }, { v: 'Cash out', s: hs }, { v: 'Net', s: hs }]);
      Object.keys(m).sort().forEach(function (k) {
        rows.push([{ v: k, s: cell }, { v: r2(m[k].i), s: num }, { v: r2(m[k].o), s: num }, { v: r2(m[k].i - m[k].o), s: num }]);
      });
      rows.push([]);
    }
    group('Category', function (e) { return e.category; });
    group('Payment mode', function (e) { return e.mode; });
    group('Member', function (e) { return e.by; });
    group('Contact', function (e) { return e.contactId ? contactName[e.contactId] : e.party; });
    group('Book', function (e) { return e.book; });
    var summary = { name: 'Summary', cols: [34, 16, 16, 16], rows: rows };

    var er = [[['Date', 'Time', 'Book', 'Type', 'Category', 'Contact', 'Mode', 'Member', 'Remark', 'Cash in', 'Cash out', 'Balance']
      .map(function (h) { return { v: h, s: hs }; })][0]];
    var bal = open;
    er.push([{ v: opts.from || '', s: cell }, { s: cell }, { s: cell }, { v: 'Opening balance', s: cell }, { s: cell }, { s: cell }, { s: cell }, { s: cell }, { s: cell }, { s: num }, { s: num }, { v: open, s: num }]);
    list.forEach(function (e, k) {
      bal = r2(bal + (e.type === 'in' ? e.amount : -e.amount));
      var rr = k + 3;
      er.push([
        { v: e.date, s: cell }, { v: e.time, s: cell }, { v: e.book, s: cell }, { v: e.type === 'in' ? 'Cash in' : 'Cash out', s: cell },
        { v: e.category, s: cell }, { v: e.contactId ? contactName[e.contactId] || e.party : e.party, s: cell },
        { v: e.mode, s: cell }, { v: e.by, s: cell }, { v: e.note, s: cell },
        e.type === 'in' ? { v: e.amount, s: num } : { s: num },
        e.type === 'out' ? { v: e.amount, s: num } : { s: num },
        { f: 'L' + (rr - 1) + '+J' + rr + '-K' + rr, v: bal, s: num }
      ]);
    });
    er.push([{ s: cell }, { s: cell }, { s: cell }, { s: cell }, { s: cell }, { s: cell }, { s: cell }, { s: cell }, { v: 'TOTAL', s: { b: true, border: 'thin', h: 'right' } },
      { f: 'SUM(J2:J' + (list.length + 2) + ')', v: tot.cashIn, s: st({ b: true }, num) },
      { f: 'SUM(K2:K' + (list.length + 2) + ')', v: tot.cashOut, s: st({ b: true }, num) },
      { f: 'L2+J' + (list.length + 3) + '-K' + (list.length + 3), v: r2(open + tot.balance), s: st({ b: true }, num) }]);
    if (part) {                       // no running balance: drop the opening row's text and the Balance column
      er[1] = [{ s: cell }, { s: cell }, { s: cell }, { s: cell }, { s: cell }, { s: cell }, { s: cell }, { s: cell }, { s: cell }, { s: num }, { s: num }];
      er = er.map(function (r) { return r.slice(0, 11); });
    }
    var days = [[{ v: 'Date', s: hs }, { v: 'Cash in', s: hs }, { v: 'Cash out', s: hs }, { v: part ? 'Net' : 'Balance', s: hs }]];
    if (!part) days.push([{ v: 'Opening balance', s: cell }, { s: num }, { s: num }, { v: open, s: num }]);
    L.dailySummary(list, open).forEach(function (d) {
      var rr = days.length + 1;
      days.push([{ v: d.date, s: cell }, { v: d.cashIn, s: num }, { v: d.cashOut, s: num }, part ? { f: 'B' + rr + '-C' + rr, v: d.net, s: num } : { f: 'D' + (rr - 1) + '+B' + rr + '-C' + rr, v: d.balance, s: num }]);
    });
    var bs = st({ b: true }, num), nd = days.length;
    if (nd === 1) { days.push([{ s: cell }, { s: num }, { s: num }, { s: num }]); nd = 2; }      // nothing found: a sum must not count itself
    days.push([{ v: 'TOTAL', s: { b: true, border: 'thin' } }, { f: 'SUM(B2:B' + nd + ')', v: tot.cashIn, s: bs }, { f: 'SUM(C2:C' + nd + ')', v: tot.cashOut, s: bs },
      part ? { f: 'SUM(D2:D' + nd + ')', v: tot.balance, s: bs } : { f: 'D2+B' + (nd + 1) + '-C' + (nd + 1), v: r2(open + tot.balance), s: bs }]);
    return { sheets: [summary, { name: 'Day by day', cols: [18, 16, 16, 16], rows: days }, { name: 'Entries', cols: [12, 8, 16, 10, 18, 22, 10, 16, 26, 14, 14, 14], rows: er, landscape: true }] };
  }

  function toBytes(wb) { return X.build(wb); }

  return {
    reportWorkbook: reportWorkbook, toBytes: toBytes
  };
});
