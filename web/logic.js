/* Pure data logic for CallaaBook: no DOM access, so it can be unit-tested in Node. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CBLogic = factory();
})(this, function () {
  'use strict';

  var LANGS = ['en', 'om', 'am'];
  var CURRENCIES = ['ETB', 'USD', 'EUR', 'GBP', 'KES', 'SAR', 'AED', 'none'];
  var THEMES = ['system', 'light', 'dark'];
  var CATS = typeof module === 'object' && module.exports ? require('./cats.js') : window.CBCats;
  var BANKS = typeof module === 'object' && module.exports ? require('./banks.js') : window.CBBanks;
  var LAB = typeof module === 'object' && module.exports ? require('./lablogic.js') : window.CBLab;
  var CALENDARS = ['gregorian', 'ethiopian'];
  var MODES = ['cash', 'bank', 'mobile', 'cheque', 'other'];
  var KINDS = ['customer', 'supplier', 'other'];
  var STAFF_ROLES = ['manager', 'accountant', 'cashier', 'viewer'];

  var idCounter = 0;
  function newId() {
    idCounter += 1;
    return Date.now() * 1000 + (idCounter % 1000);
  }

  function round2(n) { return Math.round(n * 100) / 100; }
  function money2(v) { var n = Number(v); return isFinite(n) && Math.abs(n) <= 1e12 ? round2(n) : 0; }
  function str(v, max) { return String(v == null ? '' : v).trim().slice(0, max); }
  function num(v, min, max) {
    var n = Number(v);
    if (!isFinite(n)) n = 0;
    if (n < min) n = min;
    if (max != null && n > max) n = max;
    return round2(n);
  }
  function isDate(s) {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    var d = new Date(s + 'T00:00:00Z');
    return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
  }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function validId(v) { return typeof v === 'number' && isFinite(v) && v > 0; }
  function round3(n) { return Math.round(n * 1000) / 1000; }
  function round6(n) { return Math.round(n * 1e6) / 1e6; }
  /* List of photo ids: valid, unique, at most 12. */
  function photoIds(list) {
    var seen = {}, out = [];
    (Array.isArray(list) ? list : []).forEach(function (v) {
      if (validId(v) && !seen[v] && out.length < 12) { seen[v] = true; out.push(v); }
    });
    return out;
  }

  /* Keep the first item for each id; give duplicates a fresh id.  Never cuts the list: what is left out here is lost at the next save,
     and with sync it looked like deleted (up to 3.19.1 a book kept only 5,000 entries). */
  function mapList(list, fn) {
    var seen = {}, out = [];
    (Array.isArray(list) ? list : []).forEach(function (raw) {
      var x = fn(raw);
      if (!x) return;
      while (seen[x.id]) x.id = newId();
      seen[x.id] = true;
      out.push(x);
    });
    return out;
  }

  /* ---------- entries ---------- */
  function sanitizeEntry(e) {
    if (!e || typeof e !== 'object') return null;
    var amt = round2(Number(e.amount));
    if (!isFinite(amt) || amt <= 0) return null;
    return {
      id: validId(e.id) ? e.id : newId(),
      type: e.type === 'out' ? 'out' : 'in',
      amount: amt,
      date: isDate(e.date) ? e.date : todayStr(),
      time: isTime(e.time) ? e.time : '',      // '' for entries from before 3.12
      category: str(e.category, 40),
      note: str(e.note, 80),
      party: str(e.party, 60),
      photos: photoIds(e.photos),
      mode: MODES.indexOf(e.mode) >= 0 ? e.mode : '',
      acc: BANKS.pays(e.mode) ? BANKS.cleanRef(e.acc) : '',      // account it was paid to or from (banks.js)
      by: str(e.by, 40),
      contactId: validId(e.contactId) ? e.contactId : 0,
      tr: validId(e.tr) ? e.tr : 0             // transfer between two books: id of the entry in the other book
    };
  }
  function uniqueEntries(list) { return mapList(list, sanitizeEntry); }

  /* ---------- contacts and businesses ---------- */
  function sanitizeContact(c) {
    if (!c || typeof c !== 'object') return null;
    var name = str(c.name, 60);
    if (!name) return null;
    return {
      id: validId(c.id) ? c.id : newId(),
      name: name,
      phone: str(c.phone, 30),
      email: str(c.email, 60),
      address: str(c.address, 80),
      kind: KINDS.indexOf(c.kind) >= 0 ? c.kind : 'other',
      note: str(c.note, 80)
    };
  }
  function sanitizeStaff(m) {
    if (!m || typeof m !== 'object') return null;
    var name = str(m.name, 60);
    if (!name) return null;
    return { id: validId(m.id) ? m.id : newId(), name: name, phone: str(m.phone, 30), role: STAFF_ROLES.indexOf(m.role) >= 0 ? m.role : 'cashier' };
  }
  function sanitizeBusiness(b) {
    if (!b || typeof b !== 'object') return null;
    var name = str(b.name, 40);
    if (!name) return null;
    return { id: str(b.id, 40) || ('biz' + newId()), name: name, staff: mapList(b.staff, sanitizeStaff) };
  }

  /* ---------- debts ----------
     A running account per person. Every record says what moved: 'gave' = I gave goods or money, 'got' = I got goods or money.
     gave - got = what the person owes me (negative: what I owe). It is separate from the cash books; `entryId` points to the
     cash entry when money really moved. `u` = time of the last change (the newest version wins when phones sync); a deleted
     record stays as { id, u, x: 1 } so that the deletion reaches the other phones too. */
  function sanitizeDebt(d) {
    if (!d || typeof d !== 'object' || !validId(d.id)) return null;
    var u = typeof d.u === 'number' && isFinite(d.u) && d.u > 0 ? d.u : 1;
    if (d.x === 1) return { id: d.id, u: u, x: 1 };
    var amt = round2(Number(d.amount)), name = str(d.person, 60).replace(/\s+/g, ' ');
    if (!isFinite(amt) || amt <= 0 || !name) return null;
    var parts = fitParts(d.parts, amt);
    return { id: d.id, u: u, person: name, phone: str(d.phone, 30), type: d.type === 'got' ? 'got' : 'gave', amount: amt,
      date: isDate(d.date) ? d.date : todayStr(), time: isTime(d.time) ? d.time : '', due: parts.length ? parts[0].d : isDate(d.due) ? d.due : '', parts: parts, mode: MODES.indexOf(d.mode) >= 0 ? d.mode : '', acc: BANKS.pays(d.mode) ? BANKS.cleanRef(d.acc) : '', note: str(d.note, 80), photos: photoIds(d.photos), entryId: validId(d.entryId) ? d.entryId : 0 };
  }
  /* paying in parts: parts = [{ d: date, a: amount }], oldest first, always adding up to the amount; [] = in one piece.
     If the amount was changed elsewhere, the last parts take the difference.  `due` = first date, for versions without parts. */
  function fitParts(list, amount) {
    var out = (Array.isArray(list) ? list : []).slice(0, 60).map(function (p) { return p && isDate(p.d) && round2(Number(p.a)) > 0 ? { d: p.d, a: round2(Number(p.a)) } : null; }).filter(Boolean);
    if (out.length < 2) return [];
    out.sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; });
    var diff = round2(amount - out.reduce(function (s, p) { return s + p.a; }, 0));
    if (diff > 0) out[out.length - 1].a = round2(out[out.length - 1].a + diff);
    while (diff < 0 && out.length) { var l = out[out.length - 1], cut = Math.min(l.a, -diff); l.a = round2(l.a - cut); diff = round2(diff + cut); if (!l.a) out.pop(); }
    return out;
  }
  /* n equal parts; whole numbers when the amount is one, the last part takes the rest */
  function splitAmount(amount, n) {
    var unit = amount % 1 || amount < n ? 100 : 1, each = Math.floor(amount * unit / n + 1e-6) / unit, out = [];
    for (var i = 1; i < n; i++) out.push(each);
    out.push(round2(amount - each * (n - 1))); return out;
  }
  /* move the parts from number i on, so that part i falls on `date`: monthly stays monthly, weekly weekly, others keep their distance */
  function shiftParts(parts, i, date, cal) {
    var rest = parts.slice(i), every = ['month', 'week'].filter(function (e) { return rest.length > 1 && rest.every(function (p, k) { return p.d === repeatDate({ every: e, start: rest[0].d }, k, cal); }); })[0];
    var days = Math.round((new Date(date + 'T00:00:00Z') - new Date(rest[0].d + 'T00:00:00Z')) / 86400000);
    return parts.slice(0, i).concat(rest.map(function (p, k) { return { d: every ? repeatDate({ every: every, start: date }, k, cal) : addDaysStr(p.d, days), a: p.a }; }));
  }
  function personKey(name) { return String(name || '').replace(/\s+/g, ' ').trim().toLowerCase(); }
  /* order of entries: day, then time (entries without a time come first in their day), then the order they were written */
  function isTime(s) { return typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s); }
  function nowTime() { var d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  function byWhen(a, b) { var x = a.time || '', y = b.time || ''; return a.date < b.date ? -1 : a.date > b.date ? 1 : x < y ? -1 : x > y ? 1 : a.id - b.id; }
  /* Ethiopian clock: the day starts at 6 in the morning, so 20:40 is 2:40 in the evening. part = 0 morning, 1 afternoon, 2 evening, 3 night */
  function ethTime(s) { if (!isTime(s)) return null; var h = +s.slice(0, 2); return { h: (h + 6) % 12 || 12, m: s.slice(3), part: h < 6 ? 3 : h < 12 ? 0 : h < 18 ? 1 : 2 }; }
  function fromEthTime(part, h, m) { var base = [6, 12, 18, 0][part]; return String(base + (h % 12) % 6).padStart(2, '0') + ':' + String(m).padStart(2, '0'); }
  function byDate(a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : a.id - b.id; }
  /* One account per person: totals, records (oldest first, with the balance after each) and what is due.
     Payments settle the oldest amounts first, so a due date only counts while its amount is still open. */
  function debtPeople(debts, today) {
    var map = {}, out = [], soon = addDaysStr(today, 3);
    (debts || []).forEach(function (d) {
      if (d.x) return;
      var k = personKey(d.person), p = map[k];
      if (!p) { p = map[k] = { key: k, name: d.person, phone: '', records: [], gave: 0, got: 0, net: 0, open: [], due: '', overdue: 0, level: '' }; out.push(p); }
      p.records.push(d);
    });
    out.forEach(function (p) {
      var bal = 0;
      p.records.sort(byWhen);
      p.records = p.records.map(function (d) {
        if (d.type === 'gave') p.gave = round2(p.gave + d.amount); else p.got = round2(p.got + d.amount);
        bal = round2(bal + (d.type === 'gave' ? d.amount : -d.amount));
        p.name = d.person; if (d.phone) p.phone = d.phone;
        return { d: d, balance: bal };
      });
      p.net = bal;
      if (!p.net) return;
      var side = p.net > 0 ? 'gave' : 'got', paid = p.net > 0 ? p.got : p.gave;
      p.records.forEach(function (r) {
        if (r.d.type !== side) return;
        var use = Math.min(paid, r.d.amount), left = round2(r.d.amount - use);
        paid = round2(paid - use);
        r.left = left;                                            // what is still open of this one
        if (r.d.parts && r.d.parts.length) {
          var done = use;
          r.parts = r.d.parts.map(function (x, i) {
            var u = Math.min(done, x.a), l = round2(x.a - u); done = round2(done - u);
            if (l > 0) p.open.push({ id: r.d.id, part: i, left: l, due: x.d });
            return { d: x.d, a: x.a, left: l };
          });
        } else if (left > 0) p.open.push({ id: r.d.id, left: left, due: r.d.due });
      });
      p.open.forEach(function (o) {
        if (!o.due) return;
        if (!p.due || o.due < p.due) p.due = o.due;
        if (o.due < today) p.overdue = round2(p.overdue + o.left);
      });
      p.level = !p.due ? '' : p.due < today ? 'overdue' : p.due <= soon ? 'soon' : 'later';
    });
    return out;
  }
  /* local list + online copy { id: {u, d: text | x: 1} } -> { list, push, changed }: for every record the newest version wins */
  function mergeDebts(local, remote, clean) {
    clean = clean || sanitizeDebt;
    var list = [], push = {}, changed = false, seen = {};
    remote = remote && typeof remote === 'object' ? remote : {};
    function wire(d) { if (d.x) return { u: d.u, x: 1 }; var c = {}; Object.keys(d).forEach(function (k) { if (k !== 'u' && k !== 'photos') c[k] = d[k]; }); return { u: d.u, d: JSON.stringify(c) }; }     // photos stay on their phone, as with entries
    function read(id, r, old) {
      if (!r || typeof r !== 'object') return null;
      if (r.x === 1) return clean({ id: Number(id), u: r.u, x: 1 });
      try { var o = JSON.parse(r.d); o.id = Number(id); o.u = r.u; if (old && !old.x) { o.photos = old.photos; if (o.time === undefined) o.time = old.time; if (o.parts === undefined && o.due === old.due) o.parts = old.parts; if (o.mode === undefined) { o.mode = old.mode; o.acc = old.acc; } } return clean(o); } catch (e) { return null; }      // an older version does not know the time and the parts
    }
    local.forEach(function (d) {
      seen[d.id] = 1;
      var r = read(d.id, remote[d.id], d);
      if (r && r.u > d.u) { list.push(r); changed = true; return; }
      if (!r || r.u < d.u) push[d.id] = wire(d);
      list.push(d);
    });
    Object.keys(remote).forEach(function (id) {
      if (seen[id]) return;
      var r = read(id, remote[id]);
      if (r) { list.push(r); if (!r.x) changed = true; }
    });
    return { list: list, push: push, changed: changed };
  }
  function addDaysStr(s, n) { var d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }

  /* ---------- monthly budgets of a book: { category: limit }, '*' = all spending ---------- */
  function sanitizeBudgets(o) {
    var out = {}, n = 0;
    if (o && typeof o === 'object') Object.keys(o).sort().forEach(function (k) { var c = str(k, 40), v = money2(o[k]); if (c && v > 0 && n < 60) { out[c] = v; n++; } });
    return out;
  }
  function budgetsText(b) { var o = sanitizeBudgets(b.budgets); return Object.keys(o).length ? JSON.stringify(o) : ''; }
  function budgetsFrom(text) { try { return sanitizeBudgets(JSON.parse(text)); } catch (e) { return {}; } }
  /* how much of each limit is used in a month; transfers to another book are not spending */
  function budgetStatus(b, month, cal) {
    var key = keyFn(cal), spent = {}, all = 0, lim = b.budgets || {};
    b.entries.forEach(function (e) {
      if (e.type !== 'out' || e.tr || key(e.date) !== month) return;
      var c = e.category.toLowerCase();
      spent[c] = round2((spent[c] || 0) + e.amount); all = round2(all + e.amount);
    });
    return Object.keys(lim).map(function (k) {
      var s = k === '*' ? all : spent[k.toLowerCase()] || 0;
      return { name: k, limit: lim[k], spent: s, left: round2(lim[k] - s), pct: Math.round(s / lim[k] * 100) };
    }).sort(function (x, y) { return (y.name === '*') - (x.name === '*') || y.pct - x.pct; });
  }

  /* ---------- repeating entries ----------
     start = date of the first one, n = number of the next one (0 = the first), every = week | month | year.
     bk = online id of the book when it has one (the same on every phone), otherwise its id on this phone. */
  function sanitizeRepeat(r) {
    if (!r || typeof r !== 'object' || !validId(r.id)) return null;
    var u = typeof r.u === 'number' && isFinite(r.u) && r.u > 0 ? r.u : 1;
    if (r.x === 1) return { id: r.id, u: u, x: 1 };
    var amt = round2(Number(r.amount));
    if (!isFinite(amt) || amt <= 0 || !isDate(r.start) || !str(r.bk, 40)) return null;
    return { id: r.id, u: u, bk: str(r.bk, 40), type: r.type === 'in' ? 'in' : 'out', amount: amt, category: str(r.category, 40), note: str(r.note, 80), mode: MODES.indexOf(r.mode) >= 0 ? r.mode : '',
      every: r.every === 'week' || r.every === 'year' ? r.every : 'month', cal: r.cal === 'ethiopian' ? 'ethiopian' : 'gregorian', start: r.start, n: r.n > 0 && r.n < 5000 ? Math.floor(r.n) : 0 };
  }
  /* date of number k. Months count in the calendar the entry was made with (12 Ethiopian months; Pagume is skipped);
     a day that a month does not have becomes its last day. */
  function repeatDate(r, k, cal) {
    if (r.every === 'week') return addDaysStr(r.start, 7 * k);
    var p = cal.parts(r.start), m = Math.min(p.m, 12), day = p.m > 12 ? 30 : p.d, i = m - 1 + (r.every === 'year' ? 12 * k : k), y = p.y + Math.floor(i / 12);
    m = i % 12 + 1;
    return cal.fromParts(y, m, Math.min(day, cal.daysInMonth(y, m)));
  }

  /* ---------- whole state ---------- */
  function defaultState() {
    return {
      v: 3,
      current: 'main',
      settings: { lang: 'en', currency: 'ETB', theme: 'system', calendar: 'gregorian', pinHash: '', pinSalt: '' },
      books: [{ id: 'main', name: 'Main', businessId: '', opening: 0, entries: [] }],
      contacts: [],
      debts: [],
      accts: [],      // bank accounts of people (banks.js)
      cats: { add: [], hide: [] },      // my list of categories (cats.js)
      repeats: [],
      labour: LAB ? LAB.empty() : { r: {}, v: {}, q: {} },      // sites, workers, attendance, wages (lablogic.js)
      businesses: [],
      business: '',
      trash: []
    };
  }

  /* ---------- Recently deleted: removed items stay recoverable for 30 days ---------- */
  var TRASH_DAYS = 30, TRASH_MAX = 200;
  var TRASH_KINDS = ['entry', 'contact', 'book'];
  function sanitizeTrash(list, now) {
    var out = [], seen = {};
    now = now || Date.now();
    (Array.isArray(list) ? list : []).forEach(function (r) {
      if (!r || typeof r !== 'object' || TRASH_KINDS.indexOf(r.kind) < 0) return;
      if (!r.payload || typeof r.payload !== 'object') return;
      var at = Number(r.deletedAt);
      if (!isFinite(at) || at <= 0 || now - at > TRASH_DAYS * 86400000) return;
      var id = validId(r.id) ? r.id : newId();
      if (seen[id]) return;
      seen[id] = true;
      out.push({
        id: id, kind: r.kind, label: str(r.label, 120), deletedAt: at, payload: r.payload,
        ctx: r.ctx && typeof r.ctx === 'object' ? r.ctx : {},
        photos: (Array.isArray(r.photos) ? r.photos : []).filter(validId).slice(0, 2000)
      });
    });
    out.sort(function (a, b) { return b.deletedAt - a.deletedAt; });
    return out.slice(0, TRASH_MAX);
  }
  /* Photos still needed by items in the trash (so they are not removed early). */
  function trashPhotoIds(trash) {
    var ids = [];
    (trash || []).forEach(function (r) { ids = ids.concat(r.photos || []); });
    return ids;
  }
  /* Clean copy of a trashed payload, ready to be put back (null if unusable). */
  function trashRestoreItem(rec) {
    var x = rec.payload;
    switch (rec.kind) {
      case 'entry': return sanitizeEntry(x);
      case 'contact': return sanitizeContact(x);
      case 'book':
        var b = sanitizeState({ books: [x], contacts: [] }, {}).books[0];
        if (b && !(x && Array.isArray(x.entries) && x.entries.length) && b.entries.length === 0) b.name = str(x && x.name, 40) || b.name;
        return b;
    }
    return null;
  }

  /* opts.keepPin: carry pinHash/pinSalt from raw (true for local storage, false for imports) */
  /* Link between a local book and its shared online copy. */
  function sanitizeSync(x) {
    if (!x || typeof x !== 'object' || !/^[a-z0-9]{6,20}$/.test(String(x.id || ''))) return null;
    function map(m, isNum) {
      var out = {};
      if (m && typeof m === 'object') Object.keys(m).forEach(function (k) {
        if (/^\d{1,20}$/.test(k) && (isNum ? typeof m[k] === 'number' && isFinite(m[k]) : typeof m[k] === 'string' && m[k].length < 20)) out[k] = m[k];
      });
      return out;
    }
    return {
      id: x.id, uid: str(x.uid, 60),
      role: x.role === 'owner' || x.role === 'edit' || x.role === 'add' ? x.role : 'view',
      S: map(x.S, false), U: map(x.U, true),
      D: map(x.D, true), E: map(x.E, true),          // deleted or changed here and not sent yet: { id: time }
      last: typeof x.last === 'number' && isFinite(x.last) ? x.last : 0,
      ix: x.ix === true,
      nm: typeof x.nm === 'string' ? x.nm.slice(0, 40) : '',
      bg: typeof x.bg === 'string' ? x.bg.slice(0, 6000) : '',
      op: money2(x.op)            // opening balance at the last sync
    };
  }

  function sanitizeState(raw, opts) {
    var keepPin = !!(opts && opts.keepPin);
    var s = defaultState();
    if (!raw || typeof raw !== 'object') return s;

    var rs = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
    if (LANGS.indexOf(rs.lang) >= 0) s.settings.lang = rs.lang;
    if (CURRENCIES.indexOf(rs.currency) >= 0) s.settings.currency = rs.currency;
    if (THEMES.indexOf(rs.theme) >= 0) s.settings.theme = rs.theme;
    if (CALENDARS.indexOf(rs.calendar) >= 0) s.settings.calendar = rs.calendar;
    if (rs.clock === 'eth') s.settings.clock = 'eth';
    if (keepPin && typeof rs.pinHash === 'string' && typeof rs.pinSalt === 'string' && rs.pinHash && rs.pinSalt) {
      s.settings.pinHash = rs.pinHash.slice(0, 64);
      s.settings.pinSalt = rs.pinSalt.slice(0, 64);
    }

    s.contacts = mapList(raw.contacts, sanitizeContact);
    var biz = [], bSeen = {};
    (Array.isArray(raw.businesses) ? raw.businesses : []).forEach(function (rb) {
      var b = sanitizeBusiness(rb);
      if (!b) return;
      while (bSeen[b.id]) b.id = b.id + '_';
      bSeen[b.id] = true; biz.push(b);
    });
    s.businesses = biz;
    s.business = typeof raw.business === 'string' && bSeen[raw.business] ? raw.business : '';
    var cIds = {};
    s.contacts.forEach(function (c) { cIds[c.id] = true; });

    if (Array.isArray(raw.books)) {
      var books = [], seenIds = {};
      raw.books.forEach(function (b, i) {
        if (!b || typeof b !== 'object') return;
        var id = str(b.id, 40) || ('b' + (i + 1));
        while (seenIds[id]) id = id + '_';
        seenIds[id] = true;
        var nb = {
          id: id,
          name: str(b.name, 40) || ('Book ' + (books.length + 1)),
          businessId: bSeen[b.businessId] ? b.businessId : '',
          opening: money2(b.opening),            // money already there when the book was started (can be negative)
          budgets: sanitizeBudgets(b.budgets),
          updated: isDate(b.updated) ? b.updated : '',
          entries: uniqueEntries(b.entries).map(function (e) { if (e.contactId && !cIds[e.contactId]) e.contactId = 0; return e; })
        };
        var sy = sanitizeSync(b.sync);
        if (sy) nb.sync = sy;
        else if (b.nolink === true) nb.nolink = true;
        books.push(nb);
      });
      if (books.length) {
        s.books = books;
        s.current = typeof raw.current === 'string' && seenIds[raw.current] ? raw.current : books[0].id;
      }
    }
    s.debts = mapList(raw.debts, sanitizeDebt);
    s.cats = CATS ? CATS.sanitize(raw.cats) : { add: [], hide: [] };
    s.repeats = mapList(raw.repeats, sanitizeRepeat);
    s.accts = mapList(raw.accts, BANKS.sanitize);
    if (LAB) s.labour = LAB.sanitize(raw.labour);
    s.trash = sanitizeTrash(raw.trash);
    return s;
  }

  /* Data saved by the first version: a bare array of entries. */
  function migrateOld(arr) {
    var s = defaultState();
    s.books[0].entries = uniqueEntries(arr);
    return s;
  }

  /* ---------- PIN hashing (casual lock, not strong crypto) ---------- */
  function cyrb53(text, seed) {
    var h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
    for (var i = 0, ch; i < text.length; i++) {
      ch = text.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
  }
  function hashPin(pin, salt) {
    var h = salt + ':' + pin;
    for (var i = 0; i < 3000; i++) h = cyrb53(h + ':' + pin, i);
    return h;
  }
  function newSalt() {
    var s = '';
    for (var i = 0; i < 4; i++) s += Math.floor(Math.random() * 0xffffffff).toString(16);
    return s.slice(0, 32);
  }
  function validPin(pin) { return /^\d{4,8}$/.test(pin); }

  /* ---------- CSV ---------- */
  function csvCell(v) {
    var s = String(v == null ? '' : v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // neutralise spreadsheet formulas
    return '"' + s.replace(/"/g, '""') + '"';
  }

  function sortedForExport(entries) {
    return entries.slice().sort(byWhen);
  }

  function rowsToCsv(rows) {
    return '﻿' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n');
  }

  function buildCsv(entries) {
    var rows = [['Date', 'Type', 'Amount', 'Category', 'Remark', 'Cost code', 'Payee', 'Time']];
    sortedForExport(entries).forEach(function (e) {
      rows.push([e.date, e.type === 'in' ? 'Cash in' : 'Cash out', e.amount.toFixed(2), e.category, e.note, e.code, e.party, e.time]);
    });
    return rowsToCsv(rows);
  }

  function parseCsv(text) {
    text = String(text || '').replace(/^﻿/, '');
    var rows = [], row = [], cell = '', inQ = false, i = 0, c;
    while (i < text.length) {
      c = text[i];
      if (inQ) {
        if (c === '"') {
          if (text[i + 1] === '"') { cell += '"'; i += 2; continue; }
          inQ = false; i++; continue;
        }
        cell += c; i++; continue;
      }
      if (c === '"') { inQ = true; i++; continue; }
      if (c === ',') { row.push(cell); cell = ''; i++; continue; }
      if (c === '\r') { i++; continue; }
      if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; i++; continue; }
      cell += c; i++;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (x) { return x.trim() !== ''; }); });
  }

  function unquoteFormula(s) {
    return /^'[=+\-@\t\r]/.test(s) ? s.slice(1) : s;
  }

  /* Returns { entries: [...], skipped: n } */
  function entriesFromCsv(text) {
    var rows = parseCsv(text);
    var idx = { date: 0, type: 1, amount: 2, category: 3, remark: 4, code: 5, payee: 6, time: 7 };
    if (rows.length && /^date$/i.test(rows[0][0].trim())) {
      var head = rows.shift().map(function (h) { return h.trim().toLowerCase(); });
      var names = { date: 'date', type: 'type', amount: 'amount', category: 'category', remark: 'remark', code: 'cost code', payee: 'payee', time: 'time' };
      Object.keys(names).forEach(function (k) {
        var p = head.indexOf(names[k]);
        idx[k] = p; // -1 when the column is absent
      });
    }
    var out = [], skipped = 0;
    function cellAt(r, k) { return idx[k] >= 0 && r[idx[k]] != null ? r[idx[k]] : ''; }
    rows.forEach(function (r) {
      var e = sanitizeEntry({
        type: /out/i.test(cellAt(r, 'type')) ? 'out' : 'in',
        amount: parseFloat(String(cellAt(r, 'amount')).replace(/,/g, '')),
        date: cellAt(r, 'date').trim(), time: cellAt(r, 'time').trim(),
        category: unquoteFormula(cellAt(r, 'category')),
        note: unquoteFormula(cellAt(r, 'remark')),
        code: cellAt(r, 'code').trim().toLowerCase(),
        party: unquoteFormula(cellAt(r, 'payee'))
      });
      if (e) out.push(e); else skipped++;
    });
    return { entries: uniqueEntries(out), skipped: skipped };
  }

  /* ---------- totals, filters, reports ---------- */
  function totals(entries) {
    var i = 0, o = 0;
    entries.forEach(function (e) { if (e.type === 'in') i += e.amount; else o += e.amount; });
    i = round2(i); o = round2(o);
    return { cashIn: i, cashOut: o, balance: round2(i - o) };
  }

  /* A book's own balance: its opening balance plus everything recorded in it. */
  function bookBalance(b) { return round2((b.opening || 0) + totals(b.entries).balance); }
  /* Balance of the book right after each entry, by date and then by order of recording: { entry id: balance }. */
  function runningBalances(b) {
    var bal = b.opening || 0, out = {};
    b.entries.slice().sort(byWhen)
      .forEach(function (e) { bal = round2(bal + (e.type === 'in' ? e.amount : -e.amount)); out[e.id] = bal; });
    return out;
  }
  /* Money already in the given books (or all books) before the first day of a report. */
  function broughtForward(state, from, bookIds) {
    var sum = 0;
    state.books.forEach(function (b) {
      if (bookIds && bookIds.indexOf(b.id) < 0) return;
      sum += b.opening || 0;
      if (from) b.entries.forEach(function (e) { if (e.date < from) sum += e.type === 'in' ? e.amount : -e.amount; });
    });
    return round2(sum);
  }

  function filterEntries(entries, f) {
    var q = String((f && f.q) || '').trim().toLowerCase();
    return entries.filter(function (e) {
      if (f && f.type && f.type !== 'all' && e.type !== f.type) return false;
      if (f && f.from && e.date < f.from) return false;
      if (f && f.to && e.date > f.to) return false;
      if (f && f.mode && e.mode !== f.mode) return false;
      if (f && f.by && e.by !== f.by) return false;
      if (f && f.category && e.category !== f.category) return false;
      if (f && f.contactId && e.contactId !== f.contactId) return false;
      if (q) {
        var hay = (e.category + ' ' + e.note + ' ' + e.party + ' ' + e.by + ' ' + (e.mode || '')).toLowerCase();
        if (f && f.contactText) hay += ' ' + f.contactText(e);
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
  }

  /* Running totals per contact over every book: money received from / paid to them. */
  function contactBalances(state) {
    var map = {};
    state.contacts.forEach(function (c) { map[c.id] = { cashIn: 0, cashOut: 0, net: 0, count: 0, last: '' }; });
    state.books.forEach(function (b) {
      b.entries.forEach(function (e) {
        var m = e.contactId && map[e.contactId];
        if (!m) return;
        if (e.type === 'in') m.cashIn = round2(m.cashIn + e.amount); else m.cashOut = round2(m.cashOut + e.amount);
        m.net = round2(m.cashIn - m.cashOut);
        m.count++;
        if (e.date > m.last) m.last = e.date;
      });
    });
    return map;
  }

  /* All entries of the given books (or all books) inside a date range, newest last, with the book name. */
  function rangeEntries(state, from, to, bookIds, extra) {
    var out = [], names = {}, f = { from: from, to: to };
    Object.keys(extra || {}).forEach(function (k) { f[k] = extra[k]; });
    state.contacts.forEach(function (c) { names[c.id] = (c.name + ' ' + c.phone + ' ' + c.email).toLowerCase(); });
    f.contactText = function (e) { return names[e.contactId] || ''; };
    // a transfer between two books of the same report is neither income nor spending: both halves are left out
    var halves = {};
    state.books.forEach(function (b) { if (!bookIds || bookIds.indexOf(b.id) >= 0) b.entries.forEach(function (e) { if (e.tr) halves[e.id] = 1; }); });
    state.books.forEach(function (b) {
      if (bookIds && bookIds.indexOf(b.id) < 0) return;
      filterEntries(b.entries, f).forEach(function (e) {
        if (e.tr && halves[e.tr]) return;
        var c = {}; Object.keys(e).forEach(function (k) { c[k] = e[k]; });
        c.bookId = b.id; c.book = b.name; out.push(c);
      });
    });
    return out.sort(byWhen);
  }
  /* true when a report shows only some of the entries (then a balance would be misleading) */
  function isFiltered(f) { return !!(f && ((f.type && f.type !== 'all') || f.category || f.mode || f.by || f.contactId || String(f.q || '').trim())); }
  /* One row per day that has entries, oldest first: { date, cashIn, cashOut, net, balance } (balance counts on from `opening`). */
  function dailySummary(entries, opening) {
    var rows = [], map = {}, bal = opening || 0;
    entries.slice().sort(byWhen).forEach(function (e) {
      var r = map[e.date];
      if (!r) { r = map[e.date] = { date: e.date, cashIn: 0, cashOut: 0, net: 0, balance: 0 }; rows.push(r); }
      if (e.type === 'in') r.cashIn = round2(r.cashIn + e.amount); else r.cashOut = round2(r.cashOut + e.amount);
      r.net = round2(r.cashIn - r.cashOut);
    });
    rows.forEach(function (r) { bal = round2(bal + r.net); r.balance = bal; });
    return rows;
  }

  function monthOf(date) { return date.slice(0, 7); }

  /* The month functions take an optional calendar (see calendar.js); months are keys like "2026-11". */
  function keyFn(cal) { return cal ? cal.monthKey : monthOf; }

  function monthTotals(entries, month, cal) {
    var key = keyFn(cal);
    return totals(entries.filter(function (e) { return key(e.date) === month; }));
  }

  function categoryTotals(entries, month, type, cal) {
    var map = {};
    var key = keyFn(cal);
    entries.forEach(function (e) {
      if (e.type !== type || key(e.date) !== month) return;
      map[e.category] = round2((map[e.category] || 0) + e.amount);
    });
    return Object.keys(map).map(function (k) { return { name: k, total: map[k] }; })
      .sort(function (a, b) { return b.total - a.total; });
  }

  function shiftMonth(month, delta) {
    var y = parseInt(month.slice(0, 4), 10), m = parseInt(month.slice(5, 7), 10) - 1 + delta;
    y += Math.floor(m / 12);
    m = ((m % 12) + 12) % 12;
    return y + '-' + String(m + 1).padStart(2, '0');
  }

  function lastMonths(entries, endMonth, n, cal) {
    var out = [];
    var shift = cal ? cal.shiftMonth : shiftMonth;
    for (var k = n - 1; k >= 0; k--) {
      var m = shift(endMonth, -k);
      var t = monthTotals(entries, m, cal);
      out.push({ month: m, cashIn: t.cashIn, cashOut: t.cashOut });
    }
    return out;
  }

  /* Calculator: + - * / (also x, ×, ÷, −), brackets, decimals, unary minus, and "%" after a number. NaN when it does not make sense. */
  function calcEval(text) {
    var src = String(text == null ? '' : text).replace(/×|x|X/g, '*').replace(/÷/g, '/').replace(/−|–/g, '-').replace(/,/g, '').replace(/\s+/g, '');
    var i = 0;
    if (!src || src.length > 200 || /[^0-9+\-*\/().%]/.test(src)) return NaN;
    function num() {
      var m = /^(\d+\.?\d*|\.\d+)/.exec(src.slice(i));
      if (!m) return NaN;
      i += m[1].length;
      var v = parseFloat(m[1]);
      while (src.charAt(i) === '%') { v = v / 100; i++; }
      return v;
    }
    function factor() {
      var c = src.charAt(i);
      if (c === '-') { i++; return -factor(); }
      if (c === '+') { i++; return factor(); }
      if (c === '(') {
        i++;
        var v = expr();
        if (src.charAt(i) !== ')') return NaN;
        i++;
        while (src.charAt(i) === '%') { v = v / 100; i++; }
        return v;
      }
      return num();
    }
    function term() {
      var v = factor();
      while (i < src.length && (src.charAt(i) === '*' || src.charAt(i) === '/')) {
        var op = src.charAt(i++), r = factor();
        v = op === '*' ? v * r : v / r;
      }
      return v;
    }
    function expr() {
      var v = term();
      while (i < src.length && (src.charAt(i) === '+' || src.charAt(i) === '-')) {
        var op = src.charAt(i++), r = term();
        v = op === '+' ? v + r : v - r;
      }
      return v;
    }
    var out = expr();
    if (i !== src.length || !isFinite(out)) return NaN;
    return Math.round(out * 1e8) / 1e8;
  }

  /* ---------- search ---------- */
  function searchAll(state, query, limit) {
    var q = String(query || '').trim().toLowerCase(), max = limit || 8, out = { entries: [], contacts: [] };
    if (q.length < 2) return out;
    function has() { for (var i = 0; i < arguments.length; i++) if (String(arguments[i] == null ? '' : arguments[i]).toLowerCase().indexOf(q) >= 0) return true; return false; }
    state.books.forEach(function (b) {
      b.entries.forEach(function (e) {
        if (out.entries.length < max * 3 && has(e.note, e.category, e.party, e.amount, e.date)) out.entries.push({ bookId: b.id, book: b.name, entry: e });
      });
    });
    state.contacts.forEach(function (c) { if (out.contacts.length < max && has(c.name, c.phone, c.email, c.company, c.note)) out.contacts.push(c); });
    out.entries = out.entries.slice(0, max * 3);
    return out;
  }

  return {
    rowsToCsv: rowsToCsv, calcEval: calcEval, searchAll: searchAll,
    MODES: MODES, KINDS: KINDS, STAFF_ROLES: STAFF_ROLES,
    sanitizeContact: sanitizeContact, sanitizeBusiness: sanitizeBusiness, contactBalances: contactBalances,
    rangeEntries: rangeEntries, isFiltered: isFiltered, dailySummary: dailySummary,
    LANGS: LANGS, CURRENCIES: CURRENCIES, THEMES: THEMES, CALENDARS: CALENDARS,
    newId: newId, addDaysStr: addDaysStr, fitParts: fitParts, splitAmount: splitAmount, shiftParts: shiftParts, todayStr: todayStr, isDate: isDate, isTime: isTime, nowTime: nowTime, byWhen: byWhen, ethTime: ethTime, fromEthTime: fromEthTime, round2: round2,
    sanitizeEntry: sanitizeEntry, sanitizeState: sanitizeState, defaultState: defaultState, migrateOld: migrateOld,
    hashPin: hashPin, newSalt: newSalt, validPin: validPin,
    buildCsv: buildCsv, parseCsv: parseCsv, entriesFromCsv: entriesFromCsv,
    totals: totals, bookBalance: bookBalance, runningBalances: runningBalances, broughtForward: broughtForward, money2: money2, filterEntries: filterEntries, monthOf: monthOf,
    monthTotals: monthTotals, categoryTotals: categoryTotals, shiftMonth: shiftMonth, lastMonths: lastMonths,
    photoIds: photoIds,
    sanitizeDebt: sanitizeDebt, personKey: personKey, debtPeople: debtPeople, mergeDebts: mergeDebts, sanitizeBudgets: sanitizeBudgets, budgetsText: budgetsText, budgetsFrom: budgetsFrom, budgetStatus: budgetStatus, sanitizeRepeat: sanitizeRepeat, repeatDate: repeatDate,
    TRASH_DAYS: TRASH_DAYS, sanitizeTrash: sanitizeTrash, trashPhotoIds: trashPhotoIds, trashRestoreItem: trashRestoreItem
  };
});
