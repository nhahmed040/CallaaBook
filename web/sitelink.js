/* Sites shared with a foreman: what is online, and how both phones come to the same marks.  No screens (labour.js has them).
   sites/<id>   meta { owner, ownerName, name, closed, type, kinds: [{ n, un }], teams: { id: { n, m } } }   no prices      id starts with 'ls'
                members/<uid> { role: 'mark', name, email, code, w: true = may see wages }
                crew/<worker> { n, ph, j }                     written by the owner
                wages/<worker> number                          only there while somebody may see them; the rules let nobody else read it
                new/<worker> { n, ph, j, b, at }               added by a foreman; the owner's phone moves it into his list
                days/<day number>/<worker> { d: 1 | 0.5 | 0 | -1 (taken back), t: overtime, n: day number, b: who, at: when, l: 1 = set by the owner, closed for foremen,
                                                 j: work by piece listed under this worker [{ i: id, n: kind, un: unit, q: quantity, m: [workers], g: team }], never with a price }
                ver                                            changes with every change, so an unchanged site costs one small read
   sinvites/<id>/<code> 'mark'
   users/<me>/callaabook/sites/<id> { n: name, o: 1 = mine, l: id of the site in my labour records }
   Kept on the phone (per account): C = { own: { id: { ver, seen, by, crew, wages, meta, members, again: look at everything next time } }, got: { id: site given to me }, notes: [] } */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./lablogic.js'));
  else root.CBSites = factory(root.CBLab);
})(this, function (B) {
  'use strict';
  var DAY = 86400000, LOOK = 20, OPEN = 2, SEND = 14;      // days read; days a foreman may still change; days the rules accept (marked in time, sent late)
  function dayNo(d) { return Math.round(Date.parse(d + 'T00:00:00Z') / DAY); }
  function dateOf(n) { return new Date(n * DAY).toISOString().slice(0, 10); }
  function empty() { return { own: {}, got: {}, notes: [] }; }
  function keys(o) { return Object.keys(o || {}); }
  function denied(e) { return !!(e && e.code === 'permission'); }
  function newId() { var s = 'ls', A = 'abcdefghjkmnpqrstuvwxyz23456789'; while (s.length < 14) s += A.charAt(Math.floor(Math.random() * A.length)); return s; }
  function isSite(id) { return /^ls[a-z0-9]{12}$/.test(id); }
  function stamp() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function sig(d, t) { return d < 0 ? '' : d + '|' + (t || 0); }
  function val(s) { s = String(s || '').split('#')[0]; if (!s) return null; var a = s.split('|'); return [+a[0], +a[1]]; }
  /* work by piece in a fixed form, so that two phones can compare it */
  function arr(x) { return Array.isArray(x) ? x : x && typeof x === 'object' ? keys(x).map(function (k) { return x[k]; }) : []; }      // the database may give a list back as an object
  function cleanJobs(j) {
    return arr(j).slice(0, 40).map(function (x) {
      if (!x || typeof x !== 'object' || !/^j[a-z0-9]{4,11}$/.test(x.i) || !text(x.n, 40) || !text(x.un, 16) || !(Number(x.q) > 0)) return null;
      var m = arr(x.m).filter(function (w, i, a) { return /^w[a-z0-9]{4,11}$/.test(w) && a.indexOf(w) === i; }).sort(), o = { i: x.i, n: text(x.n, 40), un: text(x.un, 16), q: Math.round(Number(x.q) * 1000) / 1000, m: m }; if (/^g[a-z0-9]{4,11}$/.test(x.g)) o.g = x.g; return m.length ? o : null;
    }).filter(Boolean).sort(function (a, b) { return a.i < b.i ? -1 : 1; });
  }
  function jsig(j) { var c = cleanJobs(j); return c.length ? '#' + JSON.stringify(c.map(function (x) { return [x.i, x.n, x.un, x.q, x.m, x.g || '']; })) : ''; }
  function jval(s) { var k = String(s || '').indexOf('#'); return k < 0 ? [] : JSON.parse(s.slice(k + 1)).map(function (x) { var o = { i: x[0], n: x[1], un: x[2], q: x[3], m: x[4] }; if (x[5]) o.g = x[5]; return o; }); }
  function full(r) { return r ? sig(r.d, r.t) + jsig(r.j) : ''; }
  function okMark(r, n) { return r && typeof r === 'object' && String(r.n) === String(n) && [1, 0.5, 0, -1].indexOf(r.d) >= 0 && typeof r.at === 'number'; }
  function days(cloud, id, today) { return cloud.db('GET', 'sites/' + id + '/days', undefined, 'orderBy=' + encodeURIComponent('"$key"') + '&startAt=' + encodeURIComponent('"' + (dayNo(today) - LOOK) + '"')); }
  function text(v, n) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n); }

  /* ---------- the owner ---------- */
  function metaOf(cloud, name) { var c = cloud.cfg(); return { owner: c.uid, ownerName: text((c.profile || {}).name || c.email, 60), name: text(name, 40) }; }
  function create(cloud, id, name) { return cloud.db('PUT', 'sites/' + id + '/meta', metaOf(cloud, name)); }
  function indexPut(cloud, id, v) { return cloud.db('PUT', 'users/' + cloud.cfg().uid + '/callaabook/sites/' + id, v); }
  function indexDelete(cloud, id) { return cloud.db('DELETE', 'users/' + cloud.cfg().uid + '/callaabook/sites/' + id); }
  function index(cloud) { return cloud.db('GET', 'users/' + cloud.cfg().uid + '/callaabook/sites').then(function (x) { return x && typeof x === 'object' ? x : {}; }); }
  function erase(cloud, id) { return cloud.db('DELETE', 'sinvites/' + id).then(null, function (e) { if (!denied(e)) throw e; }).then(function () { return cloud.db('DELETE', 'sites/' + id); }).then(null, function (e) { if (!denied(e)) throw e; }).then(function () { return indexDelete(cloud, id); }); }
  /* puts a site online (or finds that it is there); gives its online id */
  function link(cloud, lab, local) {
    var s = lab.r[local], id = s.o;
    function make(nid) { return create(cloud, nid, s.n).then(function () { var r = JSON.parse(JSON.stringify(lab.r[local])); r.o = nid; B.put(lab, local, r); return indexPut(cloud, nid, { n: s.n, o: 1, l: local }); }).then(function () { return nid; }); }
    if (!id) return make(newId());
    return cloud.db('GET', 'sites/' + id + '/meta/owner').then(function (o) { return o === cloud.cfg().uid ? id : make(newId()); }, function (e) { if (!denied(e)) throw e; return make(id).then(null, function (x) { if (!denied(x)) throw x; return make(newId()); }); });
  }
  function crewOf(lab, local) { var out = {}; B.workers(lab).forEach(function (w) { if (!w.r.z && w.r.s.indexOf(local) >= 0) out[w.id] = { n: w.r.n, ph: w.r.ph, j: w.r.j }; }); return out; }
  function marksOf(lab, local, from, to) { var out = {}; for (var n = from; n <= to; n++) { var m = B.marks(lab, local, dateOf(n)); for (var w in m) out[n + '/' + w] = sig(m[w][0], m[w][1]); }
    var J = {}; B.jobs(lab, local).forEach(function (x) { var n = dayNo(x.r.d), k = n + '/' + x.r.a, o = { i: x.id, n: x.r.n, un: x.r.un, q: x.r.q, m: keys(x.r.w) }; if (x.r.g) o.g = x.r.g; if (n >= from && n <= to) (J[k] = J[k] || []).push(o); });
    for (var k in J) out[k] = (out[k] || '') + jsig(J[k]); return out; }
  /* the work a foreman wrote under a worker on a day; the prices are mine: the last one of that kind of work */
  function putJobs(lab, local, date, w, list) {
    var want = {}; list.forEach(function (x) { want[x.i] = x; });
    B.jobs(lab, local, date).forEach(function (x) { if (x.r.a === w && !want[x.id]) B.drop(lab, x.id); });
    list.forEach(function (x) {
      var old = lab.r[x.i], live = old && old.k === 'j' && !old.x ? old : null, m = x.m.filter(function (k) { return lab.r[k] && !lab.r[k].x; }), kind = B.kindOf(lab, x.n, x.un), team = x.g && lab.r[x.g] && !lab.r[x.g].x ? lab.r[x.g] : null; if (!m.length) return;
      if (live && live.n === x.n && live.un === x.un && live.q === x.q && keys(live.w).sort().join() === m.slice().sort().join()) return;
      var j = { k: 'j', s: local, d: date, a: w, n: x.n, un: x.un, q: x.q, p: live && live.n === x.n && live.un === x.un ? live.p : kind ? kind.r.p : 0, h: live ? live.h : team ? team.h : 'eq', w: {} }; if (team) j.g = x.g;
      if (j.h === 'ty' && m.length > 1) m.forEach(function (k) { j.w[k] = 0; }); else j.w = B.share(B.jobTotal(j), m);
      var c = B.clean(j); if (c) B.put(lab, x.i, c);
    });
  }
  /* -> true when something changed in the labour records */
  function syncOwn(cloud, lab, local, C, today) {
    var id = lab.r[local].o, me = cloud.cfg().uid, c = C.own[id] || (C.own[id] = { ver: '', seen: {}, by: {}, members: {} });
    return cloud.db('GET', 'sites/' + id + '/ver').then(function (ver) {
      if ((ver || '') === c.ver && c.ver && !c.again && !plan(null, {}).any) return false;
      return Promise.all([days(cloud, id, today), cloud.db('GET', 'sites/' + id + '/new'), cloud.db('GET', 'sites/' + id + '/members')]).then(function (r) {
        if (!lab.r[local] || lab.r[local].x) return false;
        c.members = r[2] || {};
        var p = plan(r[0] || {}, r[1] || {});                                    // at once, without waiting: nothing typed meanwhile is lost
        c.ver = ver || ''; keys(p.seen).forEach(function (k) { c.seen[k] = p.seen[k]; });
        if (!p.any) { delete c.again; return p.changed; }
        p.upd.ver = stamp();
        return cloud.db('PATCH', 'sites/' + id, p.upd).then(function () { keys(p.later).forEach(function (k) { c.seen[k] = p.later[k]; }); c.crew = p.crew; c.wages = p.wages; c.meta = p.meta; delete c.again; return p.changed; });
      });
    });
    /* R = null: only look whether I have something to send */
    function plan(R, fresh) {
      var to = dayNo(today), from = to - LOOK, out = { upd: {}, seen: {}, later: {}, any: false, changed: false }, all = {}, k;
      function send(path, v) { out.upd[path] = v; out.any = true; }
      if (R) {
        keys(fresh).forEach(function (w) {
          var f = fresh[w]; if (f && text(f.n, 60) && !lab.r[w]) { var x = B.clean({ k: 'w', n: text(f.n, 60), ph: text(f.ph, 30), j: text(f.j, 40), s: [local], rt: [] }); if (x && /^w[a-z0-9]{4,11}$/.test(w)) { B.put(lab, w, x); out.changed = true; } }
          send('new/' + w, null);
        });
        var by = {};
        keys(R).forEach(function (n) { if (+n < from || +n > to + 1) return; keys(R[n]).forEach(function (w) { var r = R[n][w]; if (!okMark(r, n) || !lab.r[w] || lab.r[w].x) return; all[n + '/' + w] = r; if (r.b !== me && (!by[n] || by[n].at < r.at)) by[n] = { b: r.b, at: r.at }; }); });
        c.by = by;
      }
      var L = marksOf(lab, local, from, to);
      for (k in c.seen) if (+k.split('/')[0] < from) delete c.seen[k];
      var look = {}; for (k in L) look[k] = 1; for (k in all) look[k] = 1; for (k in c.seen) look[k] = 1;
      for (k in look) {
        var l = L[k] || '', base = c.seen[k], a = k.split('/');
        if (!R) { if (l !== (base || '')) out.any = true; continue; }
        var q = all[k], r = full(q), rec = lab.r[B.dayId(local, dateOf(+a[0]))];
        if (l === r) { out.seen[k] = l; continue; }
        if (base === undefined && c.ver) base = '';
        var take = base === undefined ? q && q.b !== me && (!l || !rec || q.at > rec.u) : l === base;      // the first look of this phone: it does not know yet who changed what
        if (take) {
          B.mark(lab, local, dateOf(+a[0]), a[1], val(r)); putJobs(lab, local, dateOf(+a[0]), a[1], jval(r)); out.changed = true; out.seen[k] = r;
          if (paid(a[1], dateOf(+a[0]))) C.notes = C.notes.concat([{ s: local, w: a[1], d: dateOf(+a[0]), b: q ? name(c, q.b) : '', at: Date.now() }]).slice(-30);
        } else { var v = val(l) || [-1, 0], nd = { d: v[0], t: v[1], n: +a[0], b: me, at: Date.now(), l: 1 }, jv = jval(l); if (jv.length) nd.j = jv; send('days/' + k, l ? nd : null); out.later[k] = l; }
      }
      var s = lab.r[local], crew = crewOf(lab, local), w = {}; out.crew = JSON.stringify(crew); if (out.crew !== c.crew) send('crew', crew);
      if (keys(c.members).some(function (u) { return c.members[u].w === true; })) keys(crew).forEach(function (x) { var n = B.rateOn(lab.r[x], today).r; if (n) w[x] = n; /* only wages of a day */ });
      out.wages = JSON.stringify(w); if (out.wages !== (c.wages || '{}') || (R && !c.wages)) send('wages', keys(w).length ? w : null);
      var kinds = B.list(lab, 'i').map(function (x) { return { n: x.r.n, un: x.r.un }; }).sort(function (x, y) { return x.n < y.n ? -1 : 1; }), teams = {}; B.list(lab, 'g').sort(function (x, y) { return x.id < y.id ? -1 : 1; }).forEach(function (x) { var m = x.r.m.filter(function (k) { return crew[k]; }); if (m.length) teams[x.id] = { n: x.r.n, m: m }; });
      out.meta = JSON.stringify([s.n, !!s.c, s.t || '', kinds, teams]); if (out.meta !== c.meta) { send('meta/name', s.n); send('meta/type', s.t || null); send('meta/kinds', kinds.length ? kinds : null); send('meta/teams', keys(teams).length ? teams : null); send('meta/closed', s.c ? true : null); }
      return out;
    }
    function paid(w, d) { return B.list(lab, 'p').some(function (p) { return p.r.y === 'pay' && p.r.s === local && p.r.w[w] && p.r.to >= d; }); }
  }
  function name(c, u) { var m = c.members[u] || {}; return m.name || m.email || ''; }

  /* ---------- the foreman ---------- */
  function given(id, n) { return { n: text(n, 40), ver: '', crew: {}, add: {}, wages: null, days: {}, q: {}, nw: {} }; }
  function canMark(g, date, today) { var n = dayNo(date), t = dayNo(today); return !g.closed && n <= t && n >= t - OPEN; }
  function seenMark(g, n, w) { var q = g.q[n + '/' + w], r = q || (g.days[n] || {})[w]; return r && r.d >= 0 ? [r.d, r.t || 0] : null; }
  function ownerSet(g, n, w) { var r = (g.days[n] || {})[w]; return !!(r && r.l === 1); }
  function marksGiven(g, date) { var n = dayNo(date), out = {}; crewGiven(g).forEach(function (w) { var m = seenMark(g, n, w.id); if (m) out[w.id] = m; }); return out; }
  function crewGiven(g) { var all = {}; [g.nw, g.add, g.crew].forEach(function (x) { keys(x).forEach(function (w) { all[w] = x[w]; }); }); return keys(all).map(function (w) { return { id: w, n: all[w].n || '–', ph: all[w].ph || '', j: all[w].j || '', isNew: !g.crew[w] }; }).sort(function (a, b) { return a.n.localeCompare(b.n) || (a.id < b.id ? -1 : 1); }); }
  function setMark(g, date, w, m) { var n = dayNo(date); if (ownerSet(g, n, w)) return false; var j = jobsAt(g, n, w); g.q[n + '/' + w] = { d: m ? m[0] : -1, t: m ? m[1] : 0, n: n, at: Date.now() }; if (j.length) g.q[n + '/' + w].j = j; return true; }
  function jobsAt(g, n, w) { var r = g.q[n + '/' + w] || (g.days[n] || {})[w]; return r ? cleanJobs(r.j) : []; }
  /* all work of a day: [{ w: worker it stands under, j }] */
  function jobsGiven(g, date) { var n = dayNo(date), out = [], seen = {}; keys(g.days[n]).concat(keys(g.q).filter(function (k) { return k.split('/')[0] === String(n); }).map(function (k) { return k.split('/')[1]; })).forEach(function (w) { if (seen[w]) return; seen[w] = 1; jobsAt(g, n, w).forEach(function (j) { out.push({ w: w, j: j }); }); }); return out; }
  /* add, change (same i) or take away (j = null) */
  function setJob(g, date, w, i, j) {
    var n = dayNo(date); if (ownerSet(g, n, w)) return false; var m = seenMark(g, n, w), l = jobsAt(g, n, w).filter(function (x) { return x.i !== i; }); if (j) l = cleanJobs(l.concat([j]));
    g.q[n + '/' + w] = { d: m ? m[0] : -1, t: m ? m[1] : 0, n: n, at: Date.now() }; if (l.length) g.q[n + '/' + w].j = l; return true;
  }
  function addWorker(g, v) { var id = B.newId('w'); g.nw[id] = { n: text(v.n, 60), ph: text(v.ph, 30), j: text(v.j, 40) }; return id; }
  function syncGiven(cloud, id, g, today) {
    var me = cloud.cfg().uid, at = 'sites/' + id, sent = false;
    function read() {
      return Promise.all([cloud.db('GET', at + '/meta'), cloud.db('GET', at + '/members/' + me), cloud.db('GET', at + '/crew'), cloud.db('GET', at + '/new'), days(cloud, id, today)]).then(function (r) {
        if (!r[0] || !r[1]) throw Object.assign(new Error('gone'), { code: 'permission' });
        g.n = text(r[0].name, 40); g.by = text(r[0].ownerName, 60); g.closed = r[0].closed === true; g.t = B.TYPES.indexOf(r[0].type) > 0 ? r[0].type : 'con'; g.kinds = arr(r[0].kinds).filter(Boolean); g.teams = {}; keys(r[0].teams).forEach(function (k) { var x = r[0].teams[k]; if (x) g.teams[k] = { n: text(x.n, 40), m: arr(x.m) }; }); g.crew = r[2] || {}; g.add = r[3] || {}; g.days = r[4] || {};
        if (r[1].w !== true) { g.wages = null; return null; }
        return cloud.db('GET', at + '/wages').then(function (w) { g.wages = w || {}; }, function (e) { if (!denied(e)) throw e; g.wages = null; });
      });
    }
    function pushNew() {
      return keys(g.nw).reduce(function (ch, w) { return ch.then(function () {
        if (g.crew[w] || g.add[w]) { delete g.nw[w]; return null; }
        var v = { n: g.nw[w].n, ph: g.nw[w].ph, j: g.nw[w].j, b: me, at: Date.now() };
        return cloud.db('PUT', at + '/new/' + w, v).then(function () { g.add[w] = v; delete g.nw[w]; sent = true; }, function (e) { if (!denied(e)) throw e; });
      }); }, Promise.resolve());
    }
    function pushMarks() {
      var t = dayNo(today), list = {};
      keys(g.q).forEach(function (k) { var a = k.split('/'), r = (g.days[a[0]] || {})[a[1]]; if (+a[0] < t - SEND || ownerSet(g, a[0], a[1]) || (!r && g.q[k].d < 0 && !g.q[k].j)) { delete g.q[k]; return; } if (!g.crew[a[1]] && !g.add[a[1]]) { if (!g.nw[a[1]]) delete g.q[k]; return; } var q = g.q[k]; list[k] = { d: q.d, t: q.t, n: q.n, b: me, at: q.at }; if (q.j) list[k].j = q.j; });
      function done(k) { var a = k.split('/'); (g.days[a[0]] = g.days[a[0]] || {})[a[1]] = list[k]; if (g.q[k] && g.q[k].at === list[k].at) delete g.q[k]; sent = true; }
      if (!keys(list).length) return Promise.resolve();
      var upd = {}; keys(list).forEach(function (k) { upd['days/' + k] = list[k]; });
      return cloud.db('PATCH', at, upd).then(function () { keys(list).forEach(done); }, function (e) {
        if (!denied(e)) throw e;                                                  // one was refused (changed by the owner just now): send them one by one
        return keys(list).reduce(function (ch, k) { return ch.then(function () { return cloud.db('PUT', at + '/days/' + k, list[k]).then(function () { done(k); }, function (x) { if (!denied(x)) throw x; if (g.q[k] && g.q[k].at === list[k].at) delete g.q[k]; g.ver = ''; }); }); }, Promise.resolve());
      });
    }
    return cloud.db('GET', at + '/ver').then(function (ver) {
      var was = g.gone; delete g.gone;
      var fresh = (ver || '') !== g.ver || !g.ver, work = keys(g.q).length || keys(g.nw).length || g.bump;
      if (!fresh && !work) return !!was;
      return read().then(function () { g.ver = ver || ''; if (keys(g.q).length || keys(g.nw).length) g.bump = 1; return pushNew(); }).then(pushMarks).then(function () { return sent || g.bump ? cloud.db('PUT', at + '/ver', stamp()).then(function () { delete g.bump; }) : null; })      /* bump: sent, but the owner was not told yet (connection lost in between) */.then(function () { return true; });
    }).then(null, function (e) { if (!denied(e)) throw e; if (!g.gone) { g.gone = Date.now(); return 'gone'; } return false; });      // taken away (or the rules are not there): hidden, looked for again for some days
  }
  function join(cloud, id, code) {
    var c = cloud.cfg();
    return cloud.db('PUT', 'sites/' + id + '/members/' + c.uid, { role: 'mark', code: code, email: text(c.email, 120), name: text((c.profile || {}).name, 60) }).then(function () { return cloud.db('PUT', 'sites/' + id + '/ver', stamp()); });
  }
  function leave(cloud, id) { return cloud.db('DELETE', 'sites/' + id + '/members/' + cloud.cfg().uid).then(null, function (e) { if (!denied(e)) throw e; }).then(function () { return indexDelete(cloud, id); }); }

  /* ---------- everything, once per sync: -> { changed, gone: [names] } ---------- */
  function syncAll(cloud, lab, C, today) {
    var out = { changed: false, gone: [] };
    return index(cloud).then(function (idx) {
      var ch = Promise.resolve();
      keys(idx).filter(isSite).forEach(function (id) {
        var x = idx[id] || {}, r = x.l && lab.r[x.l];
        if (x.o === 1) {
          if (r && r.x) ch = ch.then(function () { return erase(cloud, id); }).then(function () { delete C.own[id]; });       // deleted in my list
          else if (r && !r.o) { var y = JSON.parse(JSON.stringify(r)); y.o = id; B.put(lab, x.l, y); out.changed = true; }      // after restoring a backup
        } else if (!C.got[id]) { C.got[id] = given(id, x.n); out.changed = true; }
      });
      keys(C.got).forEach(function (id) { if (!idx[id]) { delete C.got[id]; out.changed = true; } });
      B.sites(lab).forEach(function (s) { if (!s.r.o) return; ch = ch.then(function () { return syncOwn(cloud, lab, s.id, C, today); }).then(function (x) { if (x) out.changed = true; }, function (e) { if (!denied(e)) throw e; }); });
      return ch.then(function () { return keys(C.got).reduce(function (p, id) { return p.then(function () {
        var g = C.got[id]; if (g.gone && Date.now() - g.gone > 5 * DAY) { delete C.got[id]; return indexDelete(cloud, id); }
        return syncGiven(cloud, id, g, today).then(function (x) { if (x) out.changed = true; if (x === 'gone') out.gone.push(g.n); });
      }); }, Promise.resolve()); });
    }).then(function () { return out; });
  }
  return { empty: empty, dayNo: dayNo, dateOf: dateOf, newId: newId, isSite: isSite, link: link, create: create, index: index, indexPut: indexPut, indexDelete: indexDelete, erase: erase, syncOwn: syncOwn, syncGiven: syncGiven, syncAll: syncAll, join: join, leave: leave,
    given: given, canMark: canMark, marksGiven: marksGiven, crewGiven: crewGiven, setMark: setMark, setJob: setJob, jobsGiven: jobsGiven, ownerSet: ownerSet, addWorker: addWorker, stamp: stamp, OPEN: OPEN };
});
