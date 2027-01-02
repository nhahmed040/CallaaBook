/* Online backup and shared books (Firebase Realtime Database + Firebase Auth, REST only).
   Part 1 is pure merge logic (unit-tested in Node). Part 2 talks to the network through an
   injected fetch, so it can be tested against a mock server. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CBSync = factory();
})(this, function () {
  'use strict';

  var FIELDS = ['type', 'amount', 'date', 'category', 'note', 'code', 'party', 'mode', 'by'];

  /* ---------- part 1: merge ---------- */
  function hash(text) {
    var h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (var i = 0, ch; i < text.length; i++) {
      ch = text.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  }
  // `tr` (the other half of a transfer) only counts when set, so the signatures of ordinary entries stay what they were
  function sig(e) { return hash(FIELDS.map(function (f) { return String(e[f]); }).join('\u0001') + (e.tr ? '\u0001tr' + e.tr : '') + (e.time ? '\u0001t' + e.time : '') + (e.acc ? '\u0001a' + e.acc : '')); }

  function pack(e, u) {
    var o = { u: u };
    FIELDS.forEach(function (f) { o[f] = e[f]; });
    if (e.tr) o.tr = e.tr;
    if (e.time) o.time = e.time;
    if (e.mode === 'bank' || e.mode === 'mobile') o.acc = e.acc || '';      // the bank and the last 4 digits only
    return o;
  }

  /* E = { id: time of the last change here that was not sent }, D = { id: time } = entries the user deleted here since the last sync. Only those are deleted online: an entry that is missing for any other
     reason is taken from the online copy again.
     args: { local:[entries], S:{id:sig}, U:{id:u}, D:{id:time}, E:{id:time}, remote:{id:obj}|null, role:'owner'|'edit'|'add'|'view', now, sanitize(raw)->entry|null }
     returns { entries, S, U, push:{id:obj}, changed } */
  function merge(a) {
    var R = a.remote || {}, D = a.D || {}, E = a.E || {}, S = {}, U = {}, push = {}, changed = false;
    Object.keys(a.S || {}).forEach(function (k) { S[k] = a.S[k]; });
    Object.keys(a.U || {}).forEach(function (k) { U[k] = a.U[k]; });
    var byId = {}, order = [];
    a.local.forEach(function (e) { byId[e.id] = e; order.push(e.id); });
    var canWrite = a.role !== 'view';

    function upsert(key, r) {
      var id = Number(key), old = byId[id];
      var raw = { id: id };
      FIELDS.forEach(function (f) { raw[f] = r[f]; });
      raw.tr = r.tr || (old && old.tr) || 0;
      raw.time = r.time || (old && old.time) || '';      // an older version of the app sends no time
      raw.acc = r.acc !== undefined ? r.acc : old && old.mode === r.mode ? old.acc : '';
      if (old) { raw.photos = old.photos; raw.billId = old.billId; raw.certId = old.certId; raw.contactId = old.contactId; }
      var e = a.sanitize(raw);
      if (!e) return null;
      e.id = id;
      if (!old) order.push(id);
      byId[id] = e;
      return e;
    }
    function drop(key) {
      var id = Number(key);
      if (byId[id]) { delete byId[id]; order = order.filter(function (x) { return x !== id; }); }
    }

    if (!canWrite) {
      // view-only: the online copy is the truth
      var keep = {};
      Object.keys(R).forEach(function (key) {
        var r = R[key];
        if (!r || r.del) return;
        keep[key] = true;
        var old = byId[Number(key)];
        if (!old || sig(old) !== sig(Object.assign({}, old, r)) || U[key] !== r.u) {
          var e = upsert(key, r);
          if (e) { changed = true; S[key] = sig(e); U[key] = r.u; }
        }
      });
      Object.keys(byId).forEach(function (id) {
        if (!keep[id]) { drop(id); delete S[id]; delete U[id]; changed = true; }
      });
      return finish();
    }

    Object.keys(R).forEach(function (key) {
      var r = R[key];
      if (!r || typeof r.u !== 'number') return;
      var le = byId[Number(key)];
      if (le && !le.time && r.time && !r.del && U[key] === r.u) {      // came in while this phone still had a version without times
        var same = S[key] === sig(le); le.time = r.time; changed = true; if (same) S[key] = sig(le);
      }
      if (a.role === 'add') {          // may only add: what is online wins over any change made here
        if (r.del) { if (le) { drop(key); changed = true; } delete S[key]; }
        else if (!le || sig(le) !== sig(Object.assign({}, le, r)) || U[key] !== r.u) {
          var was = le ? sig(le) : '', ae = upsert(key, r);
          if (ae) { S[key] = sig(ae); if (was !== S[key]) changed = true; }
        }
        U[key] = r.u;
        return;
      }
      var remoteNew = U[key] === undefined || r.u > U[key];
      var localChanged = le ? (S[key] === undefined || sig(le) !== S[key]) : (!!D[key] && !r.del);
      var missing = !le && !r.del;
      /* changed on both sides: the newest change wins. `u` is the time of the change; no time known here = this phone wins, as before */
      var at = le ? E[key] : D[key];
      if (localChanged && remoteNew && at > 1 && Math.min(r.u, a.now) > at) localChanged = false;
      if ((remoteNew || missing) && !localChanged) {
        if (r.del) { if (le) { drop(key); changed = true; } delete S[key]; }
        else {
          var e = upsert(key, r);
          if (e) { S[key] = sig(e); if (!le || sig(le) !== S[key]) changed = true; }
        }
        U[key] = r.u;
      } else if (localChanged) {
        var u = Math.max(at > 1 ? Math.min(at, a.now) : a.now, r.u + 1);
        if (le) { push[key] = pack(le, u); S[key] = sig(le); }
        else { push[key] = { del: true, u: u }; delete S[key]; }
        U[key] = u;
      }
    });
    Object.keys(byId).forEach(function (id) {
      if (R[id]) return;
      var le = byId[id], u = E[id] > 1 ? Math.min(E[id], a.now) : a.now;
      push[id] = pack(le, u);
      S[id] = sig(le); U[id] = u;
    });
    return finish();

    function finish() {
      return { entries: order.map(function (id) { return byId[id]; }), S: S, U: U, push: push, changed: changed };
    }
  }

  /* ---------- part 2: network ---------- */
  var DB_RE = /^https:\/\/[a-z0-9-]+(?:-default-rtdb)?(?:\.[a-z0-9-]+)*\.(?:firebaseio\.com|firebasedatabase\.app)$/i;
  var CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

  function cleanDbUrl(u) {
    u = String(u || '').trim().replace(/^["'<\s]+|["'>\s]+$/g, '');
    if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
    u = u.replace(/^http:\/\//i, 'https://');
    var m = /^(https:\/\/[^\/?#\s]+)/i.exec(u);       // keep only the host: drop any path, .json or query
    u = m ? m[1].toLowerCase() : '';
    return DB_RE.test(u) ? u : '';
  }
  function randomString(n, alphabet) {
    var out = '', buf = new Uint8Array(n), i;
    var c = typeof crypto !== 'undefined' && crypto.getRandomValues ? crypto : null;
    if (c) c.getRandomValues(buf); else for (i = 0; i < n; i++) buf[i] = Math.floor(Math.random() * 256);
    for (i = 0; i < n; i++) out += alphabet.charAt(buf[i] % alphabet.length);
    return out;
  }
  function newBookId() { return 'sb' + randomString(12, 'abcdefghjkmnpqrstuvwxyz23456789'); }
  var ROLE_CODE = { E: 'edit', V: 'view', A: 'add', M: 'mark' };      // the first letter of an invite code tells the role
  function cleanRole(r) { return r === 'edit' || r === 'add' ? r : 'view'; }
  function newInviteCode(role) { return cleanRole(role).charAt(0).toUpperCase() + randomString(7, CODE_ALPHABET.replace(/[EVA]/g, '')); }
  function parseShare(text) {
    var m = /^\s*([a-z0-9]{6,20})[.\-\s]+([A-Za-z0-9]{6,12})\s*$/.exec(String(text || ''));
    var code = m ? m[2].toUpperCase() : '';
    var role = ROLE_CODE[code.charAt(0)];
    if (m && (role === 'mark') !== (m[1].indexOf('ls') === 0)) return null;        // a site for a foreman, not a book
    return m && role ? { bookId: m[1], code: code, role: role } : null;
  }

  function CloudError(code, message) {
    var e = new Error(message || code);
    e.code = code;
    return e;
  }

  /* env: { fetch, store:{get(),set(obj)}, now() }  - store keeps {dbUrl, apiKey, email, uid, idToken, refresh, exp} */
  function createCloud(env) {
    var now = env.now || function () { return Date.now(); };
    function cfg() {
      var c = env.store.get() || {}, d = env.defaults || {};
      if (d.dbUrl) c.dbUrl = d.dbUrl;          // the built-in connection always wins over one typed in an older version
      if (d.apiKey) c.apiKey = d.apiKey;
      return c;
    }
    function patchCfg(p) { var c = cfg(); Object.keys(p).forEach(function (k) { c[k] = p[k]; }); env.store.set(c); return c; }

    function json(res) {
      return res.text().then(function (txt) {
        var body = null;
        try { body = txt ? JSON.parse(txt) : null; } catch (e) { if (res.ok) throw netFail(); }      // e.g. the login page of a Wi-Fi: never the same as "nothing there"
        return { status: res.status, ok: res.ok, body: body };
      });
    }
    function netFail() { return CloudError('network', 'network'); }

    function authCall(endpoint, payload) {
      var c = cfg();
      if (!c.apiKey) return Promise.reject(CloudError('not-configured'));
      return env.fetch('https://identitytoolkit.googleapis.com/v1/accounts:' + endpoint + '?key=' + encodeURIComponent(c.apiKey), {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
      }).then(json, function () { throw netFail(); }).then(function (r) {
        if (!r.ok) {
          var msg = r.body && r.body.error && r.body.error.message ? String(r.body.error.message) : 'auth-failed';
          throw CloudError(/api key not valid|API_KEY_INVALID/i.test(msg) ? 'API_KEY_INVALID' : msg.split(/[\s:]/)[0]);
        }
        return r.body;
      });
    }
    function saveSession(b, email) {
      patchCfg({ email: email || b.email || cfg().email, uid: b.localId, idToken: b.idToken, refresh: b.refreshToken,
                 exp: now() + (Number(b.expiresIn) || 3600) * 1000 - 60000 });
      return cfg();
    }
    function signUp(email, password) {
      return authCall('signUp', { email: email, password: password, returnSecureToken: true }).then(function (b) { return saveSession(b, email); });
    }
    /* Google: the Android app obtains a Google ID token, Firebase turns it into our own session */
    function signInGoogle(idToken) {
      return authCall('signInWithIdp', { postBody: 'id_token=' + encodeURIComponent(idToken) + '&providerId=google.com', requestUri: 'http://localhost',
        returnIdpCredential: true, returnSecureToken: true }).then(function (b) { saveSession(b, b.email); return b; });
    }
    function signIn(email, password) {
      return authCall('signInWithPassword', { email: email, password: password, returnSecureToken: true }).then(function (b) { return saveSession(b, email); });
    }
    /* emails a link to choose a password; also gives a Google account a password */
    function resetPassword(email) { return authCall('sendOobCode', { requestType: 'PASSWORD_RESET', email: email }); }
    function signOut() { patchCfg({ email: '', uid: '', idToken: '', refresh: '', exp: 0 }); }
    function signedIn() { var c = cfg(); return !!(c.uid && c.refresh); }

    function token() {
      var c = cfg();
      if (!c.uid || !c.refresh) return Promise.reject(CloudError('not-signed-in'));
      if (c.idToken && c.exp > now()) return Promise.resolve(c.idToken);
      return env.fetch('https://securetoken.googleapis.com/v1/token?key=' + encodeURIComponent(c.apiKey), {
        method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(c.refresh)
      }).then(json, function () { throw netFail(); }).then(function (r) {
        if (!r.ok) {
          var why = String((r.body && r.body.error && r.body.error.message) || '');
          if (/^(TOKEN_EXPIRED|USER_DISABLED|USER_NOT_FOUND|INVALID_REFRESH_TOKEN|MISSING_REFRESH_TOKEN)/.test(why)) { signOut(); throw CloudError('not-signed-in'); }
          throw CloudError('server-' + r.status);      // busy or out of order: still signed in, the next sync tries again
        }
        if (!r.body || !r.body.id_token) throw netFail();
        patchCfg({ idToken: r.body.id_token, refresh: r.body.refresh_token || c.refresh, exp: now() + (Number(r.body.expires_in) || 3600) * 1000 - 60000 });
        return cfg().idToken;
      });
    }

    function db(method, path, body, query, second) {
      var base = cleanDbUrl(cfg().dbUrl);
      if (!base) return Promise.reject(CloudError('not-configured'));
      return token().then(function (tk) {
        var opts = { method: method, headers: {} };
        if (body !== undefined) { opts.body = JSON.stringify(body); opts.headers['Content-Type'] = 'application/json'; }
        return env.fetch(base + '/' + path + '.json?auth=' + encodeURIComponent(tk) + (query ? '&' + query : ''), opts);
      }).then(json, function (e) { throw e && e.code ? e : netFail(); }).then(function (r) {
        if (r.status === 401 || r.status === 403) {
          /* 401 is also the answer to an old token (wrong clock on the phone). Only a real refusal may count as "removed from the book". */
          var msg = String((r.body && r.body.error) || '');
          if (/permission denied/i.test(msg)) throw CloudError('permission');
          if (!second) { patchCfg({ exp: 0 }); return db(method, path, body, query, true); }
          throw CloudError('server-' + r.status);
        }
        if (!r.ok) throw CloudError('server-' + r.status);
        return r.body;
      });
    }

    /* online backup of one user's whole state. The database is shared with other apps, which keep their own backup under
       backups/<uid> too, so this app only ever writes to its own child: backups/<uid>/cashbook. */
    function backupPut(text) {
      return db('PUT', 'backups/' + cfg().uid + '/cashbook', { u: now(), data: text });
    }
    /* up to 3.0.1 the backup was directly in backups/<uid>: still read when there is no new one yet */
    function backupGet() {
      return db('GET', 'backups/' + cfg().uid + '/cashbook').then(function (b) {
        if (b) return b;
        return db('GET', 'backups/' + cfg().uid + '/data').then(function (d) { return typeof d === 'string' ? { data: d } : null; });
      });
    }

    /* debts and repeating entries: private to the account, the same on all its phones (kind: 'debts' | 'repeats') */
    function ownGet(kind) { return db('GET', 'users/' + cfg().uid + '/callaabook/' + kind); }
    function ownPush(kind, map) { return Object.keys(map).length ? db('PATCH', 'users/' + cfg().uid + '/callaabook/' + kind, map) : Promise.resolve(null); }

    /* labour: in buckets ('base' and one for each month).  labv/<bucket> changes with every change, so a phone only reads what is new */
    function labVersions() { return db('GET', 'users/' + cfg().uid + '/callaabook/labv'); }
    function labGet(b) { return db('GET', 'users/' + cfg().uid + '/callaabook/labour/' + b); }
    function labPush(b, map) {
      var ids = Object.keys(map); if (!ids.length) return Promise.resolve(null);
      var upd = {}; ids.forEach(function (k) { upd['labour/' + b + '/' + k] = map[k]; }); upd['labv/' + b] = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      return db('PATCH', 'users/' + cfg().uid + '/callaabook', upd);
    }

    /* shared books */
    function createBook(id, name) {
      var me = cfg(), pr = me.profile || {};
      return db('PUT', 'books/' + id + '/meta', { owner: me.uid, ownerEmail: me.email || '', ownerName: pr.name || '', name: name, created: now() });
    }
    function setBookOpening(id, n) { return db('PUT', 'books/' + id + '/meta/opening', n); }
    function setBookBudgets(id, text) { return db('PUT', 'books/' + id + '/meta/budgets', text); }
    function setBookName(id, name) { return db('PUT', 'books/' + id + '/meta/name', name); }

    /* my profile and my list of books (so a new phone finds them) */
    function profilePut(p) {
      var clean = { name: String(p.name || '').slice(0, 60), phone: String(p.phone || '').slice(0, 30), company: String(p.company || '').slice(0, 60), role: String(p.role || '').slice(0, 40) };
      return db('PUT', 'users/' + cfg().uid + '/profile', clean).then(function () { patchCfg({ profile: clean }); return clean; });
    }
    function profileGet() {
      return db('GET', 'users/' + cfg().uid + '/profile').then(function (p) { if (p) patchCfg({ profile: p }); return p; });
    }
    function indexPut(id, name, role) { return db('PUT', 'users/' + cfg().uid + '/books/' + id, { name: String(name).slice(0, 40), role: role }); }
    function indexGet() { return db('GET', 'users/' + cfg().uid + '/books'); }
    function indexDelete(id) { return db('DELETE', 'users/' + cfg().uid + '/books/' + id); }
    function getBook(id) { return db('GET', 'books/' + id); }
    function pushEntries(id, map) {
      var upd = {};
      Object.keys(map).forEach(function (k) { upd['entries/' + k] = map[k]; });
      if (!Object.keys(upd).length) return Promise.resolve(null);
      return db('PATCH', 'books/' + id, upd);
    }
    function createInvite(id, role) {
      var code = newInviteCode(role);
      var m = {}; m[code] = cleanRole(role); m['at/' + code] = { '.sv': 'timestamp' };      // the rules let it work for 7 days from `at`; links of older versions have none
      return db('PATCH', 'invites/' + id, m).then(function () { return code; });
    }
    function createSiteInvite(id) { var code = 'M' + newInviteCode('view').slice(1); return db('PUT', 'sinvites/' + id + '/' + code, 'mark').then(function () { return code; }); }
    function revokeInvites(id) { return db('DELETE', 'invites/' + id); }
    function join(id, code, role) {
      var me = cfg();
      // the invite is validated by the database rules
      return db('PUT', 'books/' + id + '/members/' + me.uid, { role: role, code: code, email: me.email || '', name: (me.profile && me.profile.name) || '' })
        .then(function (m) { return dropCode(id, me.uid).then(function () { return m; }); });
    }
    /* every member can read the members: a code must not stay there, or somebody who may only look could join again with it */
    function dropCode(id, uid) { return db('DELETE', 'books/' + id + '/members/' + uid + '/code').catch(function () { /* older rules: the owner's phone does it */ }); }
    function setRole(id, uid, role) { return db('PUT', 'books/' + id + '/members/' + uid + '/role', cleanRole(role)); }
    function removeMember(id, uid) { return db('DELETE', 'books/' + id + '/members/' + uid); }
    /* the owner puts a person from his People list straight into the book */
    function who(p, role) { return { role: cleanRole(role), name: String(p.name || '').slice(0, 60), email: String(p.email || '').slice(0, 120) }; }
    function addMember(id, p, role) { var m = who(p, role); return db('PUT', 'books/' + id + '/members/' + p.uid, m).then(function () { return m; }); }
    function deleteBook(id) { return db('DELETE', 'invites/' + id).then(function () { return db('DELETE', 'books/' + id); }); }   // invites first: their rule needs the book's owner


    return {
      cfg: cfg, patchCfg: patchCfg, signUp: signUp, signIn: signIn, signInGoogle: signInGoogle, signOut: signOut, resetPassword: resetPassword, signedIn: signedIn,
      ownGet: ownGet, ownPush: ownPush, labVersions: labVersions, labGet: labGet, labPush: labPush,
      backupPut: backupPut, backupGet: backupGet,
      createBook: createBook, setBookName: setBookName, setBookOpening: setBookOpening, setBookBudgets: setBookBudgets, profilePut: profilePut, profileGet: profileGet,
      indexPut: indexPut, indexGet: indexGet, indexDelete: indexDelete, getBook: getBook, pushEntries: pushEntries,
      createInvite: createInvite, createSiteInvite: createSiteInvite, revokeInvites: revokeInvites, join: join,
      dropCode: dropCode, setRole: setRole, removeMember: removeMember, addMember: addMember, db: db, authCall: authCall, token: token, deleteBook: deleteBook
    };
  }

  return {
    sig: sig, pack: pack, merge: merge, FIELDS: FIELDS,
    createCloud: createCloud, cleanDbUrl: cleanDbUrl, newBookId: newBookId, newInviteCode: newInviteCode, parseShare: parseShare
  };
});
