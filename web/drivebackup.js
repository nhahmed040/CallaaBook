/* Backup files in the user's own Google Drive: what to ask Drive for, and what its answers mean.  When to write one is in autobackup.js; the requests go through DriveHttp.java,
   which adds the permission itself: the page never sees it.  The app can only see files it made (drive.file).
   Kept in Store under 'cashbook.drive.v1', next to what autobackup.js keeps: { mail, mine: [ids of files this installation wrote], wifi: false = also on mobile data } */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CBDrive = factory();
})(this, function () {
  'use strict';
  var KEEP = 5, APP = 'callaabook', DIR = 'application/vnd.google-apps.folder', DIRNAME = 'CallaaBook backups';
  /* '' = fine, else: 'net' try later, 'auth' ask the user, 'full' Drive is full, 'setup' the Drive part of the app is not set up at Google, 'write' anything else */
  function reason(s, text) {
    if (s >= 200 && s < 300) return '';
    if (s === 0 || s === 429 || s >= 500) return 'net';
    if (s === 401) return 'auth';
    if (s === -1) return 'setup';
    if (s === 403) return /storageQuotaExceeded/.test(text) ? 'full' : /rateLimit|userRateLimit/i.test(text) ? 'net' : /accessNotConfigured|SERVICE_DISABLED/.test(text) ? 'setup' : /insufficient/i.test(text) ? 'auth' : 'write';
    return 'write';
  }
  function fail(why) { var e = new Error(why); e.code = why; return e; }
  function query(q, more) { return 'files?q=' + encodeURIComponent(q).replace(/'/g, '%27') + '&spaces=drive&' + more; }

  /* o = { bridge, auto: what CBAuto.create gives, device } */
  function create(o) {
    var wait = {}, no = 0;
    function ask(send) { return new Promise(function (ok, bad) { var id = ++no; wait[id] = function (s) { delete wait[id]; var text = o.bridge.driveTake(id) || '', w = reason(s, text); if (w) { var e = fail(w); e.status = s; bad(e); } else ok(text); }; send(id); }); }
    function call(method, path, body) { return ask(function (id) { o.bridge.driveCall(id, method, path, body ? JSON.stringify(body) : ''); }); }
    function json(x) { try { return JSON.parse(x) || {}; } catch (e) { throw fail('net'); } }
    function folder() {
      return call('GET', query("appProperties has { key='app' and value='" + APP + "-folder' } and mimeType='" + DIR + "' and trashed=false", 'pageSize=1&orderBy=createdTime&fields=files(id)')).then(json).then(function (r) {
        if (r.files && r.files[0]) return r.files[0].id;
        return call('POST', 'files?fields=id', { name: DIRNAME, mimeType: DIR, appProperties: { app: APP + '-folder' } }).then(json).then(function (f) { if (!f.id) throw fail('write'); return f.id; });
      });
    }
    /* like PhoneBackup.write: the new file first, then the oldest ones of this installation go; keepOld = they stay for good */
    function write(name, text, keepOld) {
      return folder().then(function (dir) {
        return ask(function (id) { o.bridge.driveUpload(id, JSON.stringify({ name: name, mimeType: 'application/json', parents: [dir], appProperties: { app: APP, dev: String(o.device || '').slice(0, 30) } }), text); });
      }).then(json).then(function (f) {
        if (!f.id) throw fail('write');
        var mine = (keepOld ? [] : o.auto().get().mine || []).concat([f.id]), old = mine.slice(0, Math.max(0, mine.length - KEEP)); o.auto().set({ mine: mine });
        return old.reduce(function (p, id) { return p.then(function () {
          return call('DELETE', 'files/' + encodeURIComponent(id)).then(null, function (e) { if (e.status !== 404 && e.status !== 403) throw e; }).then(function () { o.auto().set({ mine: o.auto().get().mine.filter(function (x) { return x !== id; }) }); });
        }); }, Promise.resolve()).then(null, function () { /* the new file is there; the old ones go next time */ });
      }).then(function () { return ''; }, function (e) { return e.code || 'write'; });
    }
    /* of every phone of this Google account, newest first */
    function list() {
      return call('GET', query("appProperties has { key='app' and value='" + APP + "' } and trashed=false", 'pageSize=20&orderBy=' + encodeURIComponent('createdTime desc') + '&fields=files(id,name,size,createdTime,appProperties)')).then(json).then(function (r) {
        return (r.files || []).map(function (f) { return { id: f.id, at: Date.parse(f.createdTime) || 0, size: +f.size || 0, dev: (f.appProperties || {}).dev || '' }; });
      });
    }
    function read(id) { return call('GET', 'files/' + encodeURIComponent(id) + '?alt=media'); }
    function mail() { return call('GET', 'about?fields=user(emailAddress)').then(json).then(function (r) { return (r.user || {}).emailAddress || ''; }); }
    return { write: write, list: list, read: read, mail: mail, answer: function (id, s) { if (wait[id]) wait[id](s); } };
  }
  return { create: create, reason: reason };
});
