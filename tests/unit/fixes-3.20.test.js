'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const L = require('../../web/logic.js'), S = require('../../web/sync.js'), B = require('../../web/lablogic.js'), X = require('../../web/excel.js'), C = require('../../web/calendar.js');
const entry = (o) => L.sanitizeEntry(Object.assign({ id: 5, type: 'in', amount: 10, date: '2026-01-01' }, o));
const base = entry(), T = 1e12, now = T + 9000;
const merge = (o) => S.merge(Object.assign({ S: { 5: S.sig(base) }, U: { 5: T }, D: {}, E: {}, role: 'owner', now, sanitize: L.sanitizeEntry }, o));

test('changed on two phones: the newest change wins', () => {
  const r = { 5: S.pack(entry({ amount: 30 }), T + 5000) };
  let m = merge({ local: [entry({ amount: 20 })], E: { 5: T + 1000 }, remote: r }); assert.equal(m.entries[0].amount, 30); assert.deepEqual(m.push, {});
  m = merge({ local: [entry({ amount: 20 })], E: { 5: T + 7000 }, remote: r }); assert.equal(m.entries[0].amount, 20); assert.equal(m.push[5].amount, 20); assert.equal(m.push[5].u, T + 7000);
  m = merge({ local: [entry({ amount: 20 })], remote: r }); assert.equal(m.push[5].amount, 20);      // no time known: as before
});
test('deleting against changing: the newest wins, both ways', () => {
  const r = { 5: S.pack(entry({ amount: 30 }), T + 5000) }, del = { 5: { del: true, u: T + 5000 } };
  let m = merge({ local: [], D: { 5: T + 1000 }, remote: r }); assert.equal(m.entries[0].amount, 30); assert.deepEqual(m.push, {});
  m = merge({ local: [], D: { 5: T + 7000 }, remote: r }); assert.equal(m.entries.length, 0); assert.equal(m.push[5].del, true);
  m = merge({ local: [entry({ amount: 20 })], E: { 5: T + 1000 }, remote: del }); assert.equal(m.entries.length, 0);
  m = merge({ local: [entry({ amount: 20 })], E: { 5: T + 7000 }, remote: del }); assert.equal(m.push[5].amount, 20);
});
test('two phones that change at random end up the same', () => {
  let seed = 7; const rnd = (n) => (seed = (seed * 1103515245 + 12345) % 2147483648) % n;
  for (let round = 0; round < 200; round++) {
    const online = {}, ph = [0, 1].map(() => ({ e: [], S: {}, U: {}, D: {}, E: {} })); let t = T, last = {};
    const sync = (p) => { const m = S.merge({ local: p.e, S: p.S, U: p.U, D: p.D, E: p.E, remote: JSON.parse(JSON.stringify(online)), role: 'edit', now: t, sanitize: L.sanitizeEntry }); Object.assign(online, JSON.parse(JSON.stringify(m.push))); p.e = m.entries; p.S = m.S; p.U = m.U; p.D = {}; p.E = {}; };
    for (let i = 0; i < 30; i++) {
      const p = ph[rnd(2)], id = 1 + rnd(4), k = rnd(4), at = p.e.findIndex((x) => x.id === id); t += 1000;
      if (k === 0) sync(p);
      else if (k === 1 && at >= 0) { p.e = p.e.filter((x) => x.id !== id); p.D[id] = t; delete p.E[id]; last[id] = null; }
      else if (at >= 0) { const a = 1 + rnd(1e6); p.e = p.e.map((x) => (x.id === id ? entry({ id, amount: a }) : x)); p.E[id] = t; last[id] = a; }
      else if (i < 6 && !online[id] && !ph.some((q) => q.e.some((x) => x.id === id))) { const a = 1 + rnd(1e6); p.e = p.e.concat([entry({ id, amount: a })]); p.E[id] = t; last[id] = a; }
    }
    t += 1000; sync(ph[0]); t += 1000; sync(ph[1]); t += 1000; sync(ph[0]); t += 1000; sync(ph[1]);
    const show = (p) => JSON.stringify(p.e.map((x) => [x.id, x.amount]).sort()); assert.equal(show(ph[0]), show(ph[1]));
    const want = JSON.stringify(Object.keys(last).filter((i) => last[i] !== null).map((i) => [+i, last[i]]).sort()); assert.equal(show(ph[0]), want, 'round ' + round);
  }
});
test('an amount that rounds to nothing is refused', () => { assert.equal(L.sanitizeEntry({ amount: 0.004 }), null); assert.equal(entry({ amount: 0.006 }).amount, 0.01); });

test('Excel: every formula of a report gives the value that is stored with it', () => {
  const es = [entry({ id: 1, amount: 100, category: 'A' }), entry({ id: 2, type: 'out', amount: 30.5, category: 'B', date: '2026-01-02' }), entry({ id: 3, amount: 7, date: '2026-01-03' })];
  const st = L.sanitizeState({ books: [{ id: 'main', name: 'M', opening: 50, entries: es }] }, {});
  for (const filter of [{}, { type: 'out' }, { q: 'nothing like this' }]) for (const from of ['2026-01-01', '2026-01-02', '2027-01-01']) {
    X.reportWorkbook({ state: st, from, to: '2027-12-31', bookIds: null, filter }).sheets.forEach((s) => {
      const at = (ref) => { const c = (s.rows[+ref.slice(1) - 1] || [])[ref.charCodeAt(0) - 65]; return c && typeof c.v === 'number' ? c.v : 0; };
      s.rows.forEach((r, y) => r.forEach((c, x) => {
        if (!c || !c.f) return; const me = String.fromCharCode(65 + x) + (y + 1), sum = /^SUM\((\w)(\d+):\w(\d+)\)$/.exec(c.f); let v = 0;
        if (sum) { assert.ok(+sum[3] >= +sum[2] && +sum[3] < y + 1, s.name + ' ' + me + ' ' + c.f); for (let i = +sum[2]; i <= +sum[3]; i++) v += at(sum[1] + i); }
        else c.f.replace(/([+-]?)([A-Z]\d+)/g, (_, g, ref) => { assert.notEqual(ref, me); v += (g === '-' ? -1 : 1) * at(ref); });
        assert.ok(Math.abs(v - c.v) < 0.005, s.name + ' ' + me + ' ' + c.f + ' = ' + v + ', stored ' + c.v);
      }));
    });
  }
});
test('income tax: no jump between two bands, old and new law', () => {
  for (const [y, m, edges] of [[2018, 1, [2000, 4000, 7000, 10000, 14000]], [2017, 10, [600, 1650, 3200, 5250, 7800, 10900]]]) edges.forEach((g) => assert.ok(Math.abs(B.taxOf(g + 0.01, y, m) - B.taxOf(g, y, m)) < 0.02, y + ' ' + g));
  assert.equal(B.taxOf(14000, 2018, 1), 2850); assert.equal(B.taxOf(10900, 2017, 10), 2315);
});
test('wages: the lines of the ledger add up to what was earned, for random workers', () => {
  let seed = 3; const rnd = (n) => (seed = (seed * 1103515245 + 12345) % 2147483648) % n; const day = (n) => C.daysToIso(C.isoToDays('2025-08-01') + n);
  for (let i = 0; i < 150; i++) {
    const lab = B.empty(), w = { k: 'w', u: 1, n: 'W', s: ['sabcde', 'sbcdef'], rt: [] };
    for (let k = 0; k <= rnd(4); k++) { const d = k ? day(rnd(200)) : day(0), q = rnd(3); w.rt.push(q === 0 ? { d, r: 100 + rnd(900), o: rnd(90) } : q === 1 ? { d, k: 'm', a: 3000 + rnd(9000), q: 26 + rnd(5), c: rnd(2) ? 'e' : 'g', s: 'sabcde' } : { d, k: 'p' }); }
    lab.r.wabcde = B.clean(w); ['sabcde', 'sbcdef'].forEach((s) => { lab.r[s] = B.clean({ k: 's', u: 1, n: s }); });
    for (let k = 0; k < 60; k++) { const s = rnd(2) ? 'sabcde' : 'sbcdef', d = day(rnd(200)); lab.r[B.dayId(s, d)] = B.clean({ k: 'd', u: 1, s, d, m: { wabcde: [rnd(3) / 2, rnd(4)] } }); }
    for (let k = 0; k < 5; k++) lab.r['jabcd' + k] = B.clean({ k: 'j', u: 1, s: 'sbcdef', d: day(rnd(200)), a: 'wabcde', n: 'x', un: 'M', q: 1, p: 500, w: { wabcde: 500 } });
    const from = day(rnd(120)), to = day(120 + rnd(80)), S1 = B.sums(lab, from, to).wabcde || {}, got = {};
    B.ledger(lab, 'wabcde', from, to).forEach((x) => { got[x.s] = (got[x.s] || 0) + x.g; });
    ['sabcde', 'sbcdef'].forEach((s) => assert.ok(Math.abs((got[s] || 0) - ((S1[s] || {}).earned || 0)) < 0.15, i + ' ' + s + ' ' + got[s] + ' / ' + (S1[s] || {}).earned));
  }
});
