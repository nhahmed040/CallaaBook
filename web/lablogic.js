/* Labour: sites, workers, attendance, advances and wages.  Counting only, no screens (those are in labour.js).
   state.labour = { r: { id: record }, v: { bucket: version last read online }, q: { id: not sent yet } }
   q[id] = 1, or { m: marks before the first change that was not sent } for a day, or 2 = replaces what is online
   Records (u = time of the last change; { k, u, x: 1, d } = deleted):
     s site     { n: name, b: cash book, c: 1 = closed, o: its id online when shared with foremen (sitelink.js) }
     (s also has t: type of the project, pd: payday { n: days, 0 = month, s: first day }; a worker may have his own pd)
     w worker   { n: name, ph: phone, j: job, s: [site ids], z: 1 = left, rt: [{ d: from, r: wage of a day, o: overtime per hour, 0 = r / 8, k: how he is paid }] }
                   k missing = by day;  'm' = by month { a: salary, q: an absent day takes off a / q, c: calendar 'g' | 'e', s: the project that pays it };  'p' = by piece;  'x' = nothing (left, project closed).
                   r is 0 for all but the first, so that a phone with an older version never takes a salary for the wage of a day
     d day      { s: site, d: date, m: { worker: [days 0 | 0.5 | 1, overtime hours] } }        id = d<site>_<date>, the same on every phone
     j work     { s: site, d: date, a: worker it is listed under, n: kind of work, un: unit, q: quantity, p: price (0 = not known yet), g: team, h: 'eq' | 'ty' (shares typed), w: { worker: his share }, t: note }
     i kind of work { n: name, un: unit, p: last price }       g team { n: name, m: [workers], l: leader, h: 'eq' | 'ty' last choice, s: site }
     p payment  { y: 'adv' | 'pay', s: site, d: date, t: time, to: wages up to, e: book entry or 0, n: note,
                  w: { worker: [cash, { other site: advance of that site taken off here }, account it went to] }, r: who received the money for all }
   What a worker still gets at a site = wages - advances - payments there.  An advance of site A taken off at site B
   lowers B and raises A by the same amount, so the total stays right and no money moves between the books.
   Online the records lie in buckets: 'base' (sites, workers) and one for each month, so a change only sends and reads its own bucket. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(function () { return require('./calendar.js'); });
  else root.CBLab = factory(function () { return root.CBCal; });
})(this, function (calendars) {
  'use strict';
  function r2(n) { return Math.round((n + Number.EPSILON * (n < 0 ? -1 : 1)) * 100) / 100; }
  function str(v, n) { return typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : ''; }
  function isDate(s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + 'T00:00:00Z')); }
  function isId(s) { return typeof s === 'string' && /^[a-z][a-z0-9]{4,11}$/.test(s); }
  function num(v, max) { var n = r2(Number(v)); return isFinite(n) && n > 0 ? Math.min(n, max) : 0; }
  function empty() { return { r: {}, v: {}, q: {} }; }
  function newId(k) { var s = k; while (s.length < 8) s += Math.floor(Math.random() * 36).toString(36); return s; }
  function dayId(site, date) { return 'd' + site + '_' + date; }
  function validKey(id) { return isId(id) || /^d[a-z0-9]{5,12}_\d{4}-\d{2}-\d{2}$/.test(id); }

  var TYPES = ['con', 'farm', 'shop', 'hotel', 'fact', 'tran', 'other'];      // the first is the default and is not stored
  function cleanPd(p) { return p && typeof p === 'object' && isDate(p.s) && typeof p.n === 'number' && p.n >= 0 && p.n <= 366 && p.n === Math.floor(p.n) ? { n: p.n, s: p.s } : null; }
  function addDays(d, n) { var x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }
  function diff(a, b) { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000); }
  /* first day of period k (0, 1, 2 ...); a month keeps its day in the calendar of the user, the 12 Ethiopian months without Pagume */
  function periodStart(pd, k, cal) {
    if (pd.n) return addDays(pd.s, pd.n * k);
    var p = cal.parts(pd.s), m = Math.min(p.m, 12), day = p.m > 12 ? 30 : p.d, i = m - 1 + k, y = p.y + Math.floor(i / 12); m = (i % 12 + 12) % 12 + 1;
    return cal.fromParts(y, m, Math.min(day, cal.daysInMonth(y, m)));
  }
  function payday(pd, k, cal) { return addDays(periodStart(pd, k + 1, cal), -1); }      // the last day of the period
  /* number of the last payday up to a date; -1 = none yet */
  function lastPayday(pd, date, cal) {
    var d = diff(pd.s, date); if (d < 0) return -1;
    if (pd.n) return Math.floor((d + 1) / pd.n) - 1;
    var k = Math.floor(d / 30) + 1; while (k >= 0 && payday(pd, k, cal) > date) k--; return k;
  }
  /* the payday of a site: weekly from its first marked day when nothing was chosen */
  function sitePd(lab, site, today) {
    var s = lab.r[site]; if (s.pd) return s.pd; var first = today;
    for (var id in lab.r) { var r = lab.r[id]; if (r.k === 'd' && !r.x && r.s === site && r.d < first) first = r.d; }
    return { n: 7, s: first };
  }
  /* where the wages of a site stand: { due, day: payday that is due ('' = none), late: days, from, to: last finished period, next, rows: { worker: due } } */
  function payStatus(lab, site, today, cal) {
    var main = sitePd(lab, site, today), groups = {}, out = { due: 0, day: '', late: 0, next: '', rows: {} }, k0 = lastPayday(main, today, cal);
    if (k0 >= 0) { out.from = periodStart(main, k0, cal); out.to = payday(main, k0, cal); }
    workers(lab).forEach(function (w) { var p = w.r.pd || main, j = p.n + '/' + p.s; (groups[j] = groups[j] || { pd: p, w: {} }).w[w.id] = 1; });
    if (!Object.keys(groups).length) groups.x = { pd: main, w: {} };
    Object.keys(groups).forEach(function (j) {
      var g = groups[j], k = lastPayday(g.pd, today, cal), nx = payday(g.pd, k + 1, cal);
      function sum(i, keep) { var n = 0; if (i < 0) return 0; dues(lab, payday(g.pd, i, cal), site, '').rows.forEach(function (r) { if (!g.w[r.w] || !(r.due > 0)) return; n += r.due; if (keep) out.rows[r.w] = r.due; }); return r2(n); }
      if ((!out.next || nx < out.next) && (g.pd === main || Object.keys(g.w).some(function (w) { return lab.r[w].s.indexOf(site) >= 0 && !lab.r[w].z; }))) out.next = nx;
      var n = sum(k, true); if (!n) return; out.due = r2(out.due + n);
      var a = 0, b = k; while (a < b) { var c = Math.floor((a + b) / 2); if (sum(c) > 0) b = c; else a = c + 1; }      // the oldest payday that is still open
      var day = payday(g.pd, a, cal); if (!out.day || day < out.day) out.day = day;
    });
    if (out.day) out.late = diff(out.day, today); return out;
  }
  function cleanRate(x) {
    var o = { d: x.d, r: num(x.r, 1e7), o: num(x.o, 1e6) };
    if (x.k === 'm' && num(x.a, 1e9) && isId(x.s)) { o.r = 0; o.k = 'm'; o.a = num(x.a, 1e9); o.q = x.q >= 20 && x.q <= 31 ? Math.round(x.q) : 30; o.c = x.c === 'e' ? 'e' : 'g'; o.s = x.s; }
    else if (x.k === 'p' || x.k === 'x') { o.r = 0; o.k = x.k; }
    return o;
  }
  function clean(r) {
    if (!r || typeof r !== 'object') return null;
    var u = r.u > 0 && isFinite(r.u) ? r.u : 1, o, k;
    if (r.x === 1) return ['s', 'w', 'd', 'p', 'j', 'i', 'g'].indexOf(r.k) < 0 ? null : isDate(r.d) ? { k: r.k, u: u, x: 1, d: r.d } : { k: r.k, u: u, x: 1 };
    if (r.k === 's') { if (!str(r.n, 40)) return null; o = { k: 's', u: u, n: str(r.n, 40), b: str(r.b, 40) }; if (r.c === 1) o.c = 1; if (typeof r.o === 'string' && /^ls[a-z0-9]{12}$/.test(r.o)) o.o = r.o; if (TYPES.indexOf(r.t) > 0) o.t = r.t; if (cleanPd(r.pd)) o.pd = cleanPd(r.pd); if (isDate(r.tx)) o.tx = r.tx; return o; }
    if (r.k === 'w') {
      if (!str(r.n, 60)) return null;
      var rt = (Array.isArray(r.rt) ? r.rt : []).filter(function (x) { return x && isDate(x.d); }).map(cleanRate).sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; });
      o = { k: 'w', u: u, n: str(r.n, 60), ph: str(r.ph, 30), j: str(r.j, 40), s: (Array.isArray(r.s) ? r.s : []).filter(function (x, i, a) { return isId(x) && a.indexOf(x) === i; }), rt: rt }; if (r.z === 1) o.z = 1; if (cleanPd(r.pd)) o.pd = cleanPd(r.pd); if (r.tm === 'y' || r.tm === 'n') o.tm = r.tm; if (isDate(r.pn)) o.pn = r.pn; return o;
    }
    if (r.k === 'i') { if (!str(r.n, 40) || !str(r.un, 16)) return null; return { k: 'i', u: u, n: str(r.n, 40), un: str(r.un, 16), p: num(r.p, 1e9) }; }
    if (r.k === 'g') { if (!str(r.n, 40)) return null; var mm = (Array.isArray(r.m) ? r.m : []).filter(function (x, i, a) { return isId(x) && a.indexOf(x) === i; }); if (!mm.length) return null; return { k: 'g', u: u, n: str(r.n, 40), m: mm, l: mm.indexOf(r.l) >= 0 ? r.l : mm[0], h: r.h === 'ty' ? 'ty' : 'eq', s: isId(r.s) ? r.s : '' }; }
    if (r.k === 'j') {
      if (!isId(r.s) || !isDate(r.d) || !isId(r.a) || !str(r.n, 40) || !str(r.un, 16) || !(Number(r.q) > 0)) return null;
      o = { k: 'j', u: u, s: r.s, d: r.d, a: r.a, n: str(r.n, 40), un: str(r.un, 16), q: Math.min(Math.round(Number(r.q) * 1000) / 1000, 1e9), p: num(r.p, 1e9), h: r.h === 'ty' ? 'ty' : 'eq', w: {} };
      if (isId(r.g)) o.g = r.g; if (str(r.t, 80)) o.t = str(r.t, 80); for (k in r.w || {}) if (isId(k)) o.w[k] = num(r.w[k], 1e9); return Object.keys(o.w).length ? o : null;
    }
    if (r.k === 'd') {
      if (!isId(r.s) || !isDate(r.d)) return null;
      o = { k: 'd', u: u, s: r.s, d: r.d, m: {} };
      for (k in r.m || {}) { var a = r.m[k]; if (isId(k) && Array.isArray(a)) o.m[k] = [a[0] >= 1 ? 1 : a[0] > 0 ? 0.5 : 0, num(a[1], 24)]; }
      return o;
    }
    if (r.k === 'p') {
      if (!isId(r.s) || !isDate(r.d)) return null;
      o = { k: 'p', u: u, y: r.y === 'adv' ? 'adv' : 'pay', s: r.s, d: r.d, t: /^\d{2}:\d{2}$/.test(r.t) ? r.t : '', to: isDate(r.to) ? r.to : r.d, e: typeof r.e === 'number' && r.e > 0 ? r.e : 0, n: str(r.n, 80), w: {} };
      for (k in r.w || {}) {
        var c = r.w[k], off = {}; if (!isId(k) || !Array.isArray(c)) continue;
        for (var s in c[1] || {}) if (isId(s) && s !== r.s && num(c[1][s], 1e9)) off[s] = num(c[1][s], 1e9);
        var cash = num(c[0], 1e9); var acc = typeof c[2] === 'string' && /^[^|]{1,40}\|[A-Z0-9+]{1,4}\|\d{1,17}$/.test(c[2]) ? c[2] : ''; var tx = num(c[3], 1e9), pn = num(c[4], 1e9); if (tx || pn) o.w[k] = [cash, off, acc, tx, pn]; else if (cash || Object.keys(off).length) o.w[k] = acc ? [cash, off, acc] : Object.keys(off).length ? [cash, off] : [cash];
      }
      if (isId(r.r) && o.w[r.r] !== undefined) o.r = r.r; return Object.keys(o.w).length ? o : null;
    }
    return null;
  }
  function sanitize(raw) {
    var o = empty(), k; if (!raw || typeof raw !== 'object') return o;
    for (k in raw.r || {}) { var c = validKey(k) && clean(raw.r[k]); if (c) o.r[k] = c; }
    for (k in raw.v || {}) if (typeof raw.v[k] === 'string' && bucketOk(k)) o.v[k] = raw.v[k].slice(0, 40);
    for (k in raw.q || {}) if (o.r[k]) { var b = raw.q[k] && raw.q[k].m; o.q[k] = raw.q[k] === 2 ? 2 : b && typeof b === 'object' ? { m: JSON.parse(JSON.stringify(b)) } : 1; }
    return o;
  }
  function bucketOk(b) { return b === 'base' || /^\d{4}-\d{2}$/.test(b); }
  function bucket(r) { return r.k === 's' || r.k === 'w' || r.k === 'i' || r.k === 'g' ? 'base' : r.d ? r.d.slice(0, 7) : 'base'; }
  function put(lab, id, r) { var old = lab.r[id]; r.u = Math.max(Date.now(), ((old && old.u) || 0) + 1); lab.r[id] = r; if (!lab.q[id]) lab.q[id] = old && old.k === 'd' ? { m: old.x ? {} : old.m } : 1; return r; }
  function drop(lab, id) { var r = lab.r[id]; if (r && !r.x) put(lab, id, r.d ? { k: r.k, x: 1, d: r.d } : { k: r.k, x: 1 }); }
  function list(lab, k) { var out = [], id; for (id in lab.r) { var r = lab.r[id]; if (r.k === k && !r.x) out.push({ id: id, r: r }); } return out; }
  function byName(a, b) { return a.r.n.localeCompare(b.r.n) || (a.id < b.id ? -1 : 1); }
  function sites(lab) { return list(lab, 's').sort(function (a, b) { return (a.r.c || 0) - (b.r.c || 0) || byName(a, b); }); }
  function workers(lab) { return list(lab, 'w').sort(byName); }

  function rawRate(w, date) { var x = w.rt[0] || { r: 0, o: 0 }; for (var i = 1; i < w.rt.length && w.rt[i].d <= date; i++) x = w.rt[i]; return x; }
  /* k '' day, 'm' month, 'p' piece, 'x' nothing */
  function rateOn(w, date) { var x = rawRate(w, date), k = x.k || ''; if (k === 'm' && date < x.d) k = 'x'; return { r: x.r, o: x.o || r2((k === 'm' ? x.a / x.q : x.r) / 8), k: k, a: x.a || 0, q: x.q || 0, s: x.s || '', c: x.c || '' }; }
  function noWage(w, date) { var q = rateOn(w, date); return !q.k && !q.r; }
  /* how he is paid from a day on: { r, o } | { k: 'm', a, q, c, s, o } | { k: 'p' } | { k: 'x' } */
  function setPay(w, date, v) { if (!v.k) { setRate(w, date, v.r, v.o); return; } w.rt = w.rt.filter(function (x) { return x.d < date; }); w.rt.push(cleanRate(Object.assign({ d: date }, v))); }
  /* nothing from the day after `date` (he left, or the project was closed); only matters for a salary */
  function stopPay(w, date) { if (rateOn(w, date).k !== 'm') return false; setPay(w, addDays(date, 1), { k: 'x' }); return true; }
  function resumePay(w, date) { if (rateOn(w, date).k !== 'x' && rateOn(w, addDays(date, 1)).k !== 'x') return; var old = w.rt.filter(function (x) { return x.k !== 'x'; }).pop(); if (old) { var v = JSON.parse(JSON.stringify(old)); delete v.d; if (rateOn(w, date).k === 'x') setPay(w, date, v); else w.rt = w.rt.filter(function (x) { return !(x.k === 'x' && x.d > date); }); } }

  /* ----- salaries -----
     A month is worth the whole salary whatever its length: each of the first 30 days is 1/30, the last day makes it full.  Pagume is worth nothing.
     absent: [{ d, v }] what absent days take off; a month never goes below 0.
     -> { 'y-m/site': value } up to a day */
  function salaryTo(w, absent, upTo) {
    var acc = {}, off = {}, out = {};
    function calOf(x) { return calendars().get(x.c === 'e' ? 'ethiopian' : 'gregorian'); }
    w.rt.forEach(function (x, i) {
      if (x.k !== 'm') return; var end = w.rt[i + 1] ? addDays(w.rt[i + 1].d, -1) : upTo, cur = x.d, cal = calOf(x); if (upTo < end) end = upTo;
      while (cur <= end) {
        var p = cal.parts(cur), dim = cal.daysInMonth(p.y, p.m), last = addDays(cur, dim - p.d), e = last < end ? last : end, to = p.d + diff(cur, e);
        var fr = function (n) { return p.m > 12 || n <= 0 ? 0 : n >= dim ? 1 : Math.min(n, 30) / 30; }, key = p.y + '-' + p.m + '/' + x.s;
        acc[key] = (acc[key] || 0) + x.a * (fr(to) - fr(p.d - 1)); cur = addDays(last, 1);
      }
    });
    absent.forEach(function (a) { if (a.d > upTo) return; var x = rawRate(w, a.d), p = calOf(x).parts(a.d), key = p.y + '-' + p.m + '/' + x.s; off[key] = (off[key] || 0) + a.v; });
    for (var k in acc) out[k] = r2(Math.max(0, acc[k] - (off[k] || 0))); return out;
  }
  function absentOf(w, date, m, site) { var q = rateOn(w, date); return q.k === 'm' && q.s === site && m[0] < 1 ? (1 - m[0]) * q.a / q.q : 0; }
  function now() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

  /* ----- work by piece ----- */
  function share(total, ids) { var c = Math.round(total * 100), n = ids.length, each = Math.floor(c / n), rest = c - each * n, out = {}; ids.forEach(function (w, i) { out[w] = (each + (i < rest ? 1 : 0)) / 100; }); return out; }
  function jobTotal(j) { return r2(j.q * j.p); }
  /* still needs the owner: no price, or typed shares that do not add up */
  function pending(j) { var n = 0; for (var k in j.w) n += j.w[k]; return !j.p || Math.abs(r2(n) - jobTotal(j)) > 0.004; }
  function jobs(lab, site, date) { return list(lab, 'j').filter(function (x) { return x.r.s === site && (!date || x.r.d === date); }); }
  function kindOf(lab, n, un) { var k = str(n, 40).toLowerCase(); return list(lab, 'i').filter(function (x) { return x.r.n.toLowerCase() === k && x.r.un === un; })[0] || null; }
  var UNIT = { 'm2': 'M²', 'm²': 'M²', 'sqm': 'M²', 'm3': 'M³', 'm³': 'M³', 'cum': 'M³', 'm': 'M', 'ml': 'M', 'lm': 'M', 'meter': 'M', 'metre': 'M', 'km': 'KM', 'kg': 'KG', 'kilo': 'KG', 'pcs': 'PCS', 'pc': 'PCS', 'piece': 'PCS', 'pieces': 'PCS', 'no': 'Nº', 'nº': 'Nº', 'n°': 'Nº', 'nr': 'Nº', 'number': 'Nº', 'qtl': 'quintal', 'quintals': 'quintal', 'kuntal': 'quintal', 'ltr': 'litre', 'lt': 'litre', 'l': 'litre', 'liter': 'litre', 'hr': 'hour', 'hrs': 'hour', 'ha': 'hectare', 't': 'ton', 'tons': 'ton' };
  function unit(s) { var v = str(s, 16), k = v.toLowerCase().replace(/[\s.^]/g, ''); return UNIT[k] || v; }
  /* everything a worker earned between two days, line by line; the lines add up to `earned` of sums() */
  function ledger(lab, id, from, to) {
    var w = lab.r[id], out = [], absent = []; if (!w || w.x) return out; var t = now(), end = to && to < t ? to : t;
    list(lab, 'd').forEach(function (x) { var m = x.r.m[id]; if (!m || (to && x.r.d > to)) return; var a = absentOf(w, x.r.d, m, x.r.s); if (a) absent.push({ d: x.r.d, v: a }); if (x.r.d >= from) out.push({ t: 'day', d: x.r.d, s: x.r.s, m: m, g: r2(wage(w, x.r.d, m) - a) }); });
    list(lab, 'j').forEach(function (x) { if (x.r.w[id] === undefined || x.r.d < from || (to && x.r.d > to)) return; out.push({ t: 'job', d: x.r.d, s: x.r.s, id: x.id, j: x.r, g: x.r.w[id] }); });
    if (w.rt.some(function (x) { return x.k === 'm'; })) {
      var Z = salaryTo(w, absent, end), A = salaryTo(w, absent, from > t ? t : addDays(from, -1)), months = {};
      for (var k in Z) months[k] = r2(Z[k] - (A[k] || 0));
      absent.forEach(function (a) { if (a.d < from) return; var x = rawRate(w, a.d), p = calendars().get(x.c === 'e' ? 'ethiopian' : 'gregorian').parts(a.d), key = p.y + '-' + p.m + '/' + x.s; if (months[key] !== undefined) months[key] = r2(months[key] + r2(a.v)); });
      for (k in months) if (months[k]) out.push({ t: 'sal', d: '', s: k.split('/')[1], y: +k.split('-')[0], m: +k.split('/')[0].split('-')[1], g: months[k] });
    }
    return out.sort(function (a, b) { return a.d === b.d ? 0 : !a.d ? -1 : !b.d ? 1 : a.d < b.d ? -1 : 1; });
  }
  /* a new wage from a day on; earlier days keep theirs */
  function setRate(w, date, r, o) { var n = { d: date, r: num(r, 1e7), o: num(o, 1e6) }; if (!w.rt.length) { n.d = '2000-01-01'; w.rt = [n]; return; } w.rt = w.rt.filter(function (x) { return x.d < date; }); if (!w.rt.length) n.d = '2000-01-01'; w.rt.push(n); }
  function wage(w, date, m) { var q = rateOn(w, date); return r2(m[0] * q.r + m[1] * q.o); }

  /* { worker: { site: { days, ot, earned, adv, paid, left } } } for everything up to `to` ('' = all); with `from` only what happened in between, and left0 = left before it */
  function sums(lab, from, to) {
    var out = {}, W = lab.r, id, k, absent = {}, t0 = now(), end = to && to < t0 ? to : t0;
    function cell(w, s) { var a = out[w] || (out[w] = {}); return a[s] || (a[s] = { days: 0, ot: 0, earned: 0, adv: 0, paid: 0, tax: 0, pen: 0, left: 0, left0: 0 }); }
    function add(w, s, key, n, date, sign) { var c = cell(w, s), early = from && date < from; if (!early) c[key] += n; if (sign) { if (early) c.left0 += sign * n; c.left += sign * n; } }
    for (id in W) {
      var r = W[id]; if (r.x) continue;
      if (r.k === 'd') { if (to && r.d > to) continue; for (k in r.m) { var wk = W[k]; if (!wk || wk.x) continue; var m = r.m[k]; add(k, r.s, 'days', m[0], r.d, 0); add(k, r.s, 'ot', m[1], r.d, 0); add(k, r.s, 'earned', wage(wk, r.d, m), r.d, 1); var ab = absentOf(wk, r.d, m, r.s); if (ab) (absent[k] = absent[k] || []).push({ d: r.d, v: ab }); } }
      else if (r.k === 'j') { if (to && r.d > to) continue; for (k in r.w) if (W[k] && !W[k].x) add(k, r.s, 'earned', r.w[k], r.d, 1); }
      else if (r.k === 'w' && r.rt.some(function (x) { return x.k === 'm'; })) (out._m = out._m || []).push(id);
      else if (r.k === 'p') {
        if (from && to && r.d > to) continue;                    // a statement shows its own days; what is still to pay counts every payment
        for (k in r.w) { add(k, r.s, r.y === 'adv' ? 'adv' : 'paid', r.w[k][0], r.d, -1); if (r.w[k][3]) add(k, r.s, 'tax', r.w[k][3], r.d, -1); if (r.w[k][4]) add(k, r.s, 'pen', r.w[k][4], r.d, -1); for (var s in r.w[k][1] || {}) { add(k, r.s, 'adv', r.w[k][1][s], r.d, -1); add(k, s, 'adv', -r.w[k][1][s], r.d, -1); } }
      }
    }
    var M = out._m || []; delete out._m;
    M.forEach(function (w) {
      var Z = salaryTo(W[w], absent[w] || [], end), A = from ? salaryTo(W[w], absent[w] || [], from > t0 ? t0 : addDays(from, -1)) : {};
      for (var x in Z) { var s = x.split('/')[1], a = A[x] || 0; if (a) { var c = cell(w, s); c.left0 += a; c.left += a; } if (Z[x] - a) add(w, s, 'earned', r2(Z[x] - a), from || end, 1); }
    });
    for (id in out) for (k in out[id]) for (var f in out[id][k]) out[id][k][f] = r2(out[id][k][f]);
    return out;
  }
  function total(row, key) { var n = 0; for (var s in row || {}) n += row[s][key]; return r2(n); }
  /* who gets what: [{ w, s, left, off: { site: amount }, due }], one line for each worker and site where something is left; rest = those with nothing to get */
  function dues(lab, to, site, worker) {
    var S = sums(lab, '', to), rows = [], none = 0;
    workers(lab).forEach(function (x) {
      if (worker && x.id !== worker) return;
      var a = S[x.id]; if (!a) return; var neg = [], any = false;
      Object.keys(a).sort().forEach(function (s) { if (a[s].left < 0 && s !== site) neg.push([s, -a[s].left]); });
      Object.keys(a).sort().forEach(function (s) {
        if (site && s !== site) return; var left = a[s].left, off = {}; if (left <= 0) return;
        neg.forEach(function (n) { var t = r2(Math.min(left, n[1])); if (t > 0) { off[n[0]] = t; n[1] = r2(n[1] - t); left = r2(left - t); } });
        rows.push({ w: x.id, s: s, left: a[s].left, off: off, due: left, days: a[s].days }); any = true;
      });
      if (!any && site && a[site] && a[site].left < 0) none++;
    });
    return { rows: rows, none: none };
  }

  /* ----- income tax and pension (Ethiopia) -----
     Tax is counted for a whole Ethiopian month (Pagume belongs to Nehase) over all projects where it is switched on (site.tx = first day it counts).
     worker.tm: '' = free up to 30 working days in 12 months, a monthly salary always pays; 'y' always; 'n' never.  worker.pn = first day pension counts.
     What was kept from a payment stands in it: w[id] = [cash, off, account, tax, pension]. */
  var NEW = [[2000, 0, 0], [4000, 0.15, 300], [7000, 0.2, 500], [10000, 0.25, 850], [14000, 0.3, 1350], [Infinity, 0.35, 2050]];      // Proclamation 1395/2025, from Hamle 2017
  var OLD = [[600, 0, 0], [1650, 0.1, 60], [3200, 0.15, 142.5], [5250, 0.2, 302.5], [7800, 0.25, 565], [10900, 0.3, 955], [Infinity, 0.35, 1500]];      // Proclamation 979/2016
  function taxOf(g, y, m) { var T = y > 2017 || (y === 2017 && m >= 11) ? NEW : OLD; for (var i = 0; i < T.length; i++) if (g <= T[i][0]) return r2(Math.max(0, g * T[i][1] - T[i][2])); return 0; }
  function taxMonth(date) { var E = calendars().get('ethiopian'), p = E.parts(date), m = Math.min(12, p.m); return { y: p.y, m: m, a: E.fromParts(p.y, m, 1), b: m === 12 ? addDays(E.fromParts(p.y + 1, 1, 1), -1) : E.fromParts(p.y, m, 30) }; }
  function taxed(lab, site) { return site ? !!(lab.r[site] && !lab.r[site].x && lab.r[site].tx) : sites(lab).some(function (s) { return s.r.tx; }); }
  /* different days worked in the 12 months up to a day */
  function workDays(lab, id, to) { var from = addDays(to, -365), o = {}; for (var k in lab.r) { var r = lab.r[k]; if (r.x || !(r.d > from && r.d <= to)) continue; if (r.k === 'd' && r.m[id] && (r.m[id][0] || r.m[id][1])) o[r.d] = 1; else if (r.k === 'j' && r.w[id] !== undefined) o[r.d] = 1; } return Object.keys(o).length; }
  /* what should have been kept for everything earned up to a day: { T: { site: tax }, P: { site: pension }, on: pays tax in the last month, days } */
  function owed(lab, id, to) {
    var w = lab.r[id], out = { T: {}, P: {}, on: false, days: 0 }, S = {}, first = ''; if (!w || w.x) return out;
    sites(lab).forEach(function (s) { if (s.r.tx) { S[s.id] = taxMonth(s.r.tx).a; if (!first || S[s.id] < first) first = S[s.id]; } });
    var pn = w.pn ? taxMonth(w.pn).a : ''; if (pn && (!first || pn < first)) first = pn; var t = now(); if (to > t) to = t; if (!first || first > to) return out;
    for (var M = taxMonth(first); M.a <= to; M = taxMonth(addDays(M.b, 1))) {
      var end = M.b < to ? M.b : to, g = {}, G = 0, last = '', sal = rateOn(w, end).k === 'm', s, rows = ledger(lab, id, M.a, end);
      rows.forEach(function (x) {
        if (x.t === 'sal') sal = true; else if (x.d > last && (x.t === 'job' || x.m[0] || x.m[1])) last = x.d;
        if (S[x.s] && S[x.s] <= M.a) { g[x.s] = (g[x.s] || 0) + x.g; G += x.g; }
        if (pn && pn <= M.a) out.P[x.s] = (out.P[x.s] || 0) + 0.07 * (x.t === 'day' ? x.g - r2(x.m[1] * rateOn(w, x.d).o) : x.g);      // not from overtime
      });
      if (!last && !sal) { if (M.b >= to) { out.days = workDays(lab, id, to); out.on = w.tm === 'y' || (w.tm !== 'n' && out.days > 30); } continue; }
      var n = last ? workDays(lab, id, last) : 0; out.days = n; out.on = w.tm === 'y' || (w.tm !== 'n' && (sal || n > 30));
      if (!out.on || !(G > 0)) continue; var tax = taxOf(r2(G), M.y, M.m); for (s in g) out.T[s] = (out.T[s] || 0) + tax * g[s] / G;
    }
    for (s in out.T) out.T[s] = r2(Math.max(0, out.T[s])); for (s in out.P) out.P[s] = r2(Math.max(0, out.P[s])); return out;
  }
  /* what to keep from a payment for one project: left = { site: still to get before tax }.  Other projects keep their own part when they are paid. */
  function keep(lab, id, to, site, left) {
    var O = owed(lab, id, to), had = { T: {}, P: {} };
    list(lab, 'p').forEach(function (p) { var c = p.r.w[id]; if (!c) return; if (c[3]) had.T[p.r.s] = (had.T[p.r.s] || 0) + c[3]; if (c[4]) had.P[p.r.s] = (had.P[p.r.s] || 0) + c[4]; });
    function need(k) { var all = {}, n = 0, s; for (s in O[k]) all[s] = 1; for (s in had[k]) all[s] = 1; for (s in all) { var d = (O[k][s] || 0) - (had[k][s] || 0); n += d; if (s !== site) n -= Math.min(Math.max(0, left[s] || 0), Math.max(0, d)); } return r2(Math.max(0, n)); }
    var due = Math.max(0, left[site] || 0), a = Math.min(due, need('T')), b = Math.min(r2(due - a), need('P')); return { tax: r2(a), pen: r2(b), on: O.on, days: O.days };
  }
  function marks(lab, site, date) { var r = lab.r[dayId(site, date)]; return r && !r.x ? r.m : {}; }
  /* m = [days, overtime] or null = not marked */
  function mark(lab, site, date, worker, m) {
    var id = dayId(site, date), old = lab.r[id], o = {}, k; for (k in old && !old.x ? old.m : {}) o[k] = old.m[k];
    if (m) o[worker] = m; else delete o[worker];
    if (Object.keys(o).length) put(lab, id, { k: 'd', s: site, d: date, m: o }); else drop(lab, id);
  }
  function elsewhere(lab, worker, date, site) { var n = 0, at = []; sites(lab).forEach(function (s) { if (s.id === site) return; var m = marks(lab, s.id, date)[worker]; if (m && m[0]) { n += m[0]; at.push(s.r.n); } }); return { n: n, at: at }; }
  /* the people of a site on a day: those who belong there, and anyone marked that day */
  function crew(lab, site, date) { var m = marks(lab, site, date); return workers(lab).filter(function (w) { return m[w.id] || (!w.r.z && w.r.s.indexOf(site) >= 0); }); }
  function used(lab, id) { for (var k in lab.r) { var r = lab.r[k]; if (!r.x && ((r.k === 'd' && (r.s === id || r.m[id])) || (r.k === 'j' && (r.s === id || r.w[id] !== undefined)) || (r.k === 'w' && r.rt.some(function (x) { return x.s === id; })) || (r.k === 'p' && (r.s === id || r.w[id] || Object.keys(r.w).some(function (w) { return r.w[w][1] && r.w[w][1][id]; }))))) return true; } return false; }

  /* one bucket read from the account: newer wins; of a day changed on two phones, every mark is kept */
  function merge(lab, b, remote) {
    var push = {}, changed = false, id; remote = remote && typeof remote === 'object' ? remote : {};
    for (id in remote) {
      if (!validKey(id)) continue; var r = null, l = lab.r[id];
      try { r = clean(remote[id].x ? { k: remote[id].k, d: remote[id].d, u: remote[id].u, x: 1 } : Object.assign(JSON.parse(remote[id].d), { u: remote[id].u })); } catch (e) { r = null; }
      if (!r || bucket(r) !== b) continue;
      var same = l && JSON.stringify(wire(clean(l))) === JSON.stringify(wire(r));
      if (same) { delete lab.q[id]; continue; }
if (l && lab.q[id] && lab.q[id] !== 2 && l.k === 'd' && r.k === 'd') {        // changed here too: each worker's mark is taken from the phone that changed it
        var base = lab.q[id].m || {}, mine = l.x ? {} : l.m, its = r.x ? {} : r.m, out = {}, ids = {}, k, J = JSON.stringify, parts = id.slice(1).split('_');
        for (k in mine) ids[k] = 1; for (k in its) ids[k] = 1;
        for (k in ids) { var here = J(mine[k]) !== J(base[k]), there = J(its[k]) !== J(base[k]), v = here && (!there || l.u >= r.u) ? mine[k] : its[k]; if (v) out[k] = v; }
        if (J(out) !== J(mine)) changed = true;
        l.u = Math.max(l.u, r.u); lab.q[id] = { m: its }; put(lab, id, Object.keys(out).length ? { k: 'd', s: parts[0], d: parts[1], m: out } : { k: 'd', x: 1, d: parts[1] }); continue;
      }
      if (!l || r.u > l.u || (r.u === l.u && JSON.stringify(r) > JSON.stringify(l))) { lab.r[id] = r; delete lab.q[id]; if (!l && r.x) continue; changed = true; }
      else if (!lab.q[id]) lab.q[id] = 1;
    }
    for (id in lab.r) { var x = lab.r[id]; if (bucket(x) !== b) continue; if (!remote[id] && !lab.q[id]) lab.q[id] = 1; if (lab.q[id]) push[id] = wire(x); }
    return { push: push, changed: changed };
  }
  function wire(r) { var o = {}, k; if (r.x) { o = { u: r.u, x: 1, k: r.k }; if (r.d) o.d = r.d; return o; } for (k in r) if (k !== 'u') o[k] = r[k]; return { u: r.u, d: JSON.stringify(o) }; }
  function buckets(lab) { var o = {}; for (var id in lab.r) o[bucket(lab.r[id])] = 1; return Object.keys(o); }
  /* a backup took the place of what was here: everything in it is new for the other phones, and what it does not have is deleted there */
  function restored(old, next) { var id, now = Date.now(); next.v = {}; next.q = {}; for (id in next.r) { next.r[id].u = now; next.q[id] = 2; } for (id in old.r) if (!next.r[id]) { var r = old.r[id]; next.r[id] = r.d ? { k: r.k, u: now, x: 1, d: r.d } : { k: r.k, u: now, x: 1 }; next.q[id] = 2; } }
  return { empty: empty, sanitize: sanitize, clean: clean, newId: newId, dayId: dayId, put: put, drop: drop, sites: sites, workers: workers, list: list, rateOn: rateOn, setRate: setRate, rawRate: rawRate, setPay: setPay, stopPay: stopPay, resumePay: resumePay, taxOf: taxOf, taxMonth: taxMonth, taxed: taxed, workDays: workDays, owed: owed, keep: keep, noWage: noWage, absentOf: absentOf, ledger: ledger, share: share, jobTotal: jobTotal, pending: pending, jobs: jobs, kindOf: kindOf, unit: unit, wage: wage, sums: sums, total: total, dues: dues, marks: marks, mark: mark,
    elsewhere: elsewhere, crew: crew, used: used, merge: merge, wire: wire, buckets: buckets, bucketOf: bucket, bucketOk: bucketOk, restored: restored, TYPES: TYPES, cleanPd: cleanPd, periodStart: periodStart, payday: payday, lastPayday: lastPayday, sitePd: sitePd, payStatus: payStatus, r2: r2 };
});
