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
    var state = opts.state, list = L.rangeEntries(state, opts.from, opts.to, opts.bookIds);
    var contactName = {};
    state.contacts.forEach(function (c) { contactName[c.id] = c.name; });
    var tot = L.totals(list);
    var hs = { b: true, border: 'thin', fill: HEAD_FILL, h: 'center' };
    var cell = { border: 'thin' }, num = { border: 'thin', fmt: MONEY, h: 'right' };

    var rows = [];
    rows.push([{ v: opts.title || 'CashBook report', s: { b: true, sz: 16 } }]);
    rows.push([{ v: 'Period: ' + (opts.from || '…') + ' to ' + (opts.to || '…') }]);
    rows.push([]);
    var open = L.broughtForward(state, opts.from, opts.bookIds);
    rows.push([{ v: 'Opening balance', s: hs }, { v: 'Cash in', s: hs }, { v: 'Cash out', s: hs }, { v: 'Closing balance', s: hs }]);
    rows.push([{ v: open, s: num }, { v: tot.cashIn, s: num }, { v: tot.cashOut, s: num }, { f: 'A5+B5-C5', v: r2(open + tot.balance), s: num }]);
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

    var er = [[['Date', 'Book', 'Type', 'Category', 'Contact', 'Mode', 'Member', 'Remark', 'Cash in', 'Cash out', 'Balance']
      .map(function (h) { return { v: h, s: hs }; })][0]];
    var bal = open;
    er.push([{ v: opts.from || '', s: cell }, { s: cell }, { v: 'Opening balance', s: cell }, { s: cell }, { s: cell }, { s: cell }, { s: cell }, { s: cell }, { s: num }, { s: num }, { v: open, s: num }]);
    list.forEach(function (e, k) {
      bal = r2(bal + (e.type === 'in' ? e.amount : -e.amount));
      var rr = k + 3;
      er.push([
        { v: e.date, s: cell }, { v: e.book, s: cell }, { v: e.type === 'in' ? 'Cash in' : 'Cash out', s: cell },
        { v: e.category, s: cell }, { v: e.contactId ? contactName[e.contactId] || e.party : e.party, s: cell },
        { v: e.mode, s: cell }, { v: e.by, s: cell }, { v: e.note, s: cell },
        e.type === 'in' ? { v: e.amount, s: num } : { s: num },
        e.type === 'out' ? { v: e.amount, s: num } : { s: num },
        { f: 'K' + (rr - 1) + '+I' + rr + '-J' + rr, v: bal, s: num }
      ]);
    });
    er.push([{ s: cell }, { s: cell }, { s: cell }, { s: cell }, { s: cell }, { s: cell }, { s: cell }, { v: 'TOTAL', s: { b: true, border: 'thin', h: 'right' } },
      { f: 'SUM(I2:I' + (list.length + 2) + ')', v: tot.cashIn, s: st({ b: true }, num) },
      { f: 'SUM(J2:J' + (list.length + 2) + ')', v: tot.cashOut, s: st({ b: true }, num) },
      { f: 'K2+I' + (list.length + 3) + '-J' + (list.length + 3), v: r2(open + tot.balance), s: st({ b: true }, num) }]);
    return { sheets: [summary, { name: 'Entries', cols: [12, 16, 10, 18, 22, 10, 16, 26, 14, 14, 14], rows: er, landscape: true }] };
  }

  function toBytes(wb) { return X.build(wb); }

  return {
    reportWorkbook: reportWorkbook, toBytes: toBytes
  };
});
