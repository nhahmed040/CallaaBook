/* Automatic backup files on the phone: when to write one, and what to say about it.  The folder and the files are in PhoneBackup.java.
   Kept in Store under 'cashbook.autobackup.v1': { every: 'day' | 'week', last: time, n: how much data the last file had, h: what it looked like, err: '' | 'folder' | 'write' } */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CBAuto = factory();
})(this, function () {
  'use strict';
  var PHONE = 'cashbook.autobackup.v1';
  function two(n) { return ('0' + n).slice(-2); }
  function dayNo(ms) { var d = new Date(ms); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000); }      // days of the calendar here, not 24 hours
  function due(a, now) {
    if (!a.every) return false;
    if (!a.last || a.last > now + 3600000) return true;      // never, or the clock of the phone was wrong
    return dayNo(now) - dayNo(a.last) >= (a.every === 'week' ? 7 : 1);
  }
  function fileName(ms) { var d = new Date(ms); return 'callaabook-auto-' + d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()) + '-' + two(d.getHours()) + two(d.getMinutes()) + two(d.getSeconds()) + '.json'; }
  function shrunk(before, now) { return before >= 10 && now < before / 2; }
  function hash(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h + ':' + s.length; }

  /* Also used for Google Drive, with another key and a bridge made of drivebackup.js.
     o = { key, bridge, store, build() -> Promise of the text, count(), look() -> text that changes with the data, changed(ok), now() } */
  function create(o) {
    var busy = null, KEY = o.key || PHONE;
    function get() { try { return JSON.parse(o.store.getItem(KEY)) || {}; } catch (e) { return {}; } }
    function put(a) { try { o.store.setItem(KEY, JSON.stringify(a)); } catch (e) { /* storage is full; the page warns about that itself */ } }
    function set(v) { var a = get(); Object.keys(v).forEach(function (k) { a[k] = v[k]; }); put(a); return a; }
    function folder() { try { return JSON.parse(o.bridge.backupState()) || {}; } catch (e) { return {}; } }
    function on() { return !!(get().every && folder().set); }
    function end(r) { var b = busy; busy = null; if (b) b(r); }
    /* -> 'saved' | 'same' (nothing new since the last file) | 'empty' | 'busy' | 'folder' | 'write' */
    function run(asked) {
      if (busy) return Promise.resolve('busy');
      var f = folder(), n = o.count(), a = get();
      if (!n) return Promise.resolve('empty');               // an empty app must never push out good files
      if (!f.ok) { set({ err: 'folder' }); o.changed(false); return Promise.resolve('folder'); }
      var h = hash(o.look()), at = o.now();
      if (!asked && a.h === h && f.last) { set({ last: at, err: '' }); o.changed(true); return Promise.resolve('same'); }
      return new Promise(function (ok) {
        busy = function (err) { if (err) set({ err: err }); else set({ last: at, n: n, h: h, err: '' }); o.changed(!err); ok(err || 'saved'); };
        o.build().then(function (text) { o.bridge.backupWrite(fileName(at), text, shrunk(a.n || 0, n)); }).then(null, function () { end('write'); });
      });
    }
    function auto() { var a = get(); return a.every && folder().set && due(a, o.now()) ? run(false) : Promise.resolve(''); }
    function off() { o.bridge.backupForget(); put({}); o.changed(false); }
    return { get: get, set: set, folder: folder, on: on, run: run, auto: auto, off: off, written: end };
  }
  return { create: create, due: due, fileName: fileName, shrunk: shrunk };
});
