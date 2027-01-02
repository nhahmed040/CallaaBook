(function () {
  'use strict';
  var BOOK_SIGN = '<svg class="lic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5.500A2.500 2.500 0 017.500 3H19v15H7.500A2.500 2.500 0 005 20.500zM5 20.500A2.500 2.500 0 007.500 21H19v-3M9 7.500h6"/></svg>';
  var CALC_SIGN = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="4" y="2.5" width="16" height="19" rx="2.5"/><rect x="7.5" y="5.8" width="9" height="3.6" rx=".6"/><path stroke-width="2.6" stroke-linecap="round" d="M8 13h.01M12 13h.01M16 13h.01M8 17.2h.01M12 17.2h.01M16 17.2h.01"/></svg>';   /* the calculator sign */

  var L = window.CBLogic;
  var Store = window.CBStore, WEB = window.CB_WEB;   // store.js
  var paused = false;                // web: another tab took over; this one must not write any more
  var STORAGE_KEY = 'cashbook.data.v2'; // same key as 1.1: data is upgraded in place
  var OLD_KEY = 'cashbook.entries.v1';
  var SECTIONS = ['overview', 'boq', 'budget', 'bills', 'client', 'labour', 'diary', 'books'];

  var $ = function (id) { return document.getElementById(id); };
  var CAL = window.CBCal;

  /* ---------- state ---------- */
  var legacyProjects = false;        // the saved data still held projects (removed in v3)
  var DAMAGED = 'cashbook.damaged.', saveFailed = false;      // see putAside(), alertBar()
  var state = loadState();
  var ui = {
    view: 'entries', bookOpen: false, bookQ: '', bookSort: 'updated',
    q: '', type: 'all', from: '', to: '', mode: '', by: '', category: '', contactId: 0, cq: '', ckind: 'all', rFrom: '', rTo: '', rScope: 'book', rKind: 'entries', rInit: false, rF: { type: 'all', category: '', mode: '', contactId: 0, by: '', q: '' },
    month: CAL.get(state.settings.calendar).monthKey(L.todayStr()),
    editingId: null, person: '', debtShow: 'open', debtQ: '',
    labourDate: L.todayStr()
  };

  /* Saved data that cannot be read is put aside under its own name, never overwritten; damagedBar() offers it as a file. */
  function putAside(raw) {
    var k = DAMAGED + Date.now();
    try { Store.setItem(k, raw); return; } catch (e) { /* no room for two copies: move it */ }
    try { Store.removeItem(STORAGE_KEY); Store.setItem(k, raw); } catch (e) { try { Store.setItem(STORAGE_KEY, raw); } catch (e2) { /* ignore */ } paused = true; saveFailed = true; }      // then nothing is written at all
  }
  function loadState() {
    var raw = null;
    try {
      raw = Store.getItem(STORAGE_KEY);
      if (raw) { var parsedRaw = JSON.parse(raw); if (!parsedRaw || !Array.isArray(parsedRaw.books)) throw new Error('not our data'); legacyProjects = !!(parsedRaw && typeof parsedRaw === 'object' && 'projects' in parsedRaw); return L.sanitizeState(parsedRaw, { keepPin: true }); }
      var old = Store.getItem(OLD_KEY);
      if (old) return L.migrateOld(JSON.parse(old));
    } catch (e) { if (raw) putAside(raw); }
    return L.sanitizeState(null, { keepPin: true });
  }

  /* small "pop" animation when a number changes */
  function setVal(node, text) {
    node.style.setProperty('--n', String(Math.max(8, text.length)));   // style.css shrinks long amounts so they stay on one line
    if (node.textContent === text) return;
    var had = node.textContent !== '';
    node.textContent = text;
    if (had) { node.classList.remove('bump'); void node.offsetWidth; node.classList.add('bump'); }
  }
  function buzz() { try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) { /* ignore */ } }
  var rev = 0;                       // bumps on every local change (sync checks it)
  var WIDGET = !!window.AndroidBridge && typeof window.AndroidBridge.widgetData === 'function', WKEY = 'cashbook.widget.v1', widgetWas = '', widgetTap = '';
  function saveRaw() {
    if (paused) return;
    var was = saveFailed;
    try { Store.setItem(STORAGE_KEY, JSON.stringify(state)); saveFailed = false; } catch (e) { saveFailed = true; }
    if (was !== saveFailed) alertBar();
    widgetPush();
  }
  /* the red bar: the last change is only on the screen, or older data could not be read */
  function alertBar() {
    var bar = $('alertBar'), bad = [];
    try { bad = Store.keys().filter(function (k) { return k.indexOf(DAMAGED) === 0; }); } catch (e) { /* ignore */ }
    bar.textContent = ''; bar.hidden = !saveFailed && !bad.length;
    if (bar.hidden) return;
    bar.appendChild(el('span', null, t(saveFailed ? 'save_full' : 'data_damaged')));
    if (saveFailed) { bar.appendChild(btn(t('backup_now'), '', function () { doBackup(); })); bar.appendChild(btn(t('save_retry'), '', function () { saveRaw(); if (!saveFailed) toast(t('saved')); })); return; }
    bar.appendChild(btn(t('damaged_save'), '', async function () {
      var k = bad[0]; if (!saveFile('callaabook-unreadable-' + k.slice(DAMAGED.length) + '.json', 'application/json', Store.getItem(k))) return;
      if (await window.CBAsk.ask(t('damaged_drop'), { yes: 'rem', danger: true })) { Store.removeItem(k); alertBar(); }
    }));
  }
  /* each book remembers the day it last changed: a cheap fingerprint of its name and entries is compared on every save */
  var bookFp = {};
  /* The entries of each shared book as they were at the last save, with their signature. What is gone at the next save was deleted by the user
     (only those are deleted online), what looks different was changed: sync.D and sync.E keep when (sync.js). */
  var bookIds = {}, idsFp = {}, idsState = null;
  function seeEntries(b) { var o = {}; b.entries.forEach(function (e) { o[e.id] = b.sync ? window.CBSync.sig(e) : 1; }); bookIds[b.id] = o; idsFp[b.id] = fingerprint(b); return o; }
  function noteDeleted() {
    if (idsState !== state) { bookIds = {}; idsFp = {}; idsState = state; }      // another set of data (restore): nothing was deleted
    state.books.forEach(function (b) {
      var old = bookIds[b.id]; if (old && idsFp[b.id] === fingerprint(b)) return;
      var now = seeEntries(b), sy = b.sync, t0 = Date.now(); if (!old || !sy) return;
      if (!sy.D) sy.D = {}; if (!sy.E) sy.E = {};
      Object.keys(old).forEach(function (id) { if (!now[id]) { sy.D[id] = t0; delete sy.E[id]; } });
      Object.keys(now).forEach(function (id) { if (old[id] !== 1 && now[id] !== old[id]) { sy.E[id] = t0; delete sy.D[id]; } });
    });
  }
  function fingerprint(b) {
    var s = JSON.stringify([b.name, b.entries, b.opening || 0, L.budgetsText(b)]), h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return h + ':' + s.length;
  }
  function touchBooks() {
    noteDeleted();
    state.books.forEach(function (b) {
      var f = fingerprint(b);
      if (bookFp[b.id] !== undefined && bookFp[b.id] !== f) b.updated = L.todayStr();
      bookFp[b.id] = f;
    });
  }
  function save() {
    rev++;
    touchBooks();
    saveRaw();
    if (window.__scheduleSync) window.__scheduleSync();
  }
  function canEdit(b) { return !b.sync || b.sync.role === 'owner' || b.sync.role === 'edit'; }
  function canAdd(b) { return !b.sync || b.sync.role !== 'view'; }
  /* someone who may only add can still correct an entry until it has been sent to the shared book */
  function canChange(b, e) { return canEdit(b) || (b.sync.role === 'add' && b.sync.S[e.id] === undefined); }
  function rightsNote(b) { return t(b.sync && b.sync.role === 'add' ? 'add_only_note' : 'view_only_note'); }

  function book() {
    for (var i = 0; i < state.books.length; i++) if (state.books[i].id === state.current) return state.books[i];
    state.current = state.books[0].id;
    return state.books[0];
  }
  function bookById(id) {
    for (var i = 0; i < state.books.length; i++) if (state.books[i].id === id) return state.books[i];
    return null;
  }
  function byId(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  /* ---------- i18n / formatting ---------- */
  function t(key, vars) {
    var dict = window.CB_I18N[state.settings.lang] || {};
    var s = dict[key] != null ? dict[key] : (window.CB_I18N.en[key] != null ? window.CB_I18N.en[key] : key);
    if (vars) Object.keys(vars).forEach(function (k) { s = s.split('{' + k + '}').join(vars[k]); });
    return s;
  }
  function codeLabel(c) { return t('code_' + c); }

  function money(n) {
    var cur = state.settings.currency;
    if (cur !== 'none') {
      try { return new Intl.NumberFormat('en', { style: 'currency', currency: cur }).format(n); } catch (e) { /* fall back */ }
    }
    return n.toLocaleString('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function plain(n) { return Number(n).toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); }   // narrow columns: no currency
  function pct(n) { return (Math.round(n * 10) / 10) + '%'; }

  function applyStaticText() {
    document.documentElement.lang = state.settings.lang === 'om' ? 'om' : state.settings.lang === 'am' ? 'am' : 'en';
    Array.prototype.forEach.call(document.querySelectorAll('[data-i18n]'), function (el) {
      el.textContent = t(el.getAttribute('data-i18n'));
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-i18n-ph]'), function (el) {
      el.setAttribute('placeholder', t(el.getAttribute('data-i18n-ph')));
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-i18n-aria]'), function (el) {
      el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria')));
    });
    $('fab').setAttribute('aria-label', t('add_entry'));
  }

  /* ---------- theme ---------- */
  var darkQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  /* text size and spacing: a choice of this device */
  function uiPrefs() { try { return JSON.parse(Store.getItem('cbs.ui.v1')) || {}; } catch (e) { return {}; } }
  function applyUi() {
    var u = uiPrefs(), r = document.documentElement;
    r.setAttribute('data-density', u.density === 'compact' ? 'compact' : 'comfortable');
    r.setAttribute('data-text', ['s', 'm', 'l', 'xl'].indexOf(u.text) >= 0 ? u.text : 'm');
  }
  function setUi(k, v) { var u = uiPrefs(); u[k] = v; try { Store.setItem('cbs.ui.v1', JSON.stringify(u)); } catch (e) { /* only until the app is closed */ } applyUi(); }
  applyUi();
  function applyTheme() {
    var th = state.settings.theme;
    var dark = th === 'dark' || (th === 'system' && darkQuery && darkQuery.matches);
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    try { if (window.AndroidBridge && window.AndroidBridge.setDark) window.AndroidBridge.setDark(dark); } catch (e) { /* older app */ }
  }
  if (darkQuery && darkQuery.addEventListener) darkQuery.addEventListener('change', applyTheme);

  /* ---------- calendar ---------- */
  function cal() { return CAL.get(state.settings.calendar); }
  /* Dates are stored as Gregorian ISO strings; this only changes how they are shown.
     suffix = true adds "E.C." (printed documents). */
  function fmtDate(iso, suffix) {
    if (!iso) return '';
    return cal().formatDate(iso, state.settings.lang, suffix ? { suffix: true } : undefined);
  }

  function fmtTime(s) {
    if (!s) return '';
    if (state.settings.clock !== 'eth') return s;
    var e = L.ethTime(s); return e.h + ':' + e.m + ' ' + t('tp_' + e.part);
  }
  function fmtWhen(e) { return fmtDate(e.date) + (e.time ? ' ' + fmtTime(e.time) : ''); }

  var nativeValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');

  function dropDate(input) {
    if (input._ethW) {
      if (input._ethW.parentNode) input._ethW.parentNode.removeChild(input._ethW);
      input._ethW = null;
    }
    if (Object.prototype.hasOwnProperty.call(input, 'value')) delete input.value; // back to the native property
    input.classList.remove('vh');
  }

  /* In Ethiopian mode a date input is kept (hidden) as the data holder and three selects
     (day, month, year) are shown instead. Setting input.value from code keeps them in step. */
  function makeDate(input, optional) {
    dropDate(input);
    var C = cal();
    if (C.id !== 'ethiopian') return;
    var lang = state.settings.lang;
    var wrap = el('div', 'ethdate');
    var dSel = document.createElement('select'), mSel = document.createElement('select'), ySel = document.createElement('select');
    dSel.setAttribute('aria-label', t('day'));
    mSel.setAttribute('aria-label', t('month'));
    ySel.setAttribute('aria-label', t('year'));
    wrap.appendChild(dSel); wrap.appendChild(mSel); wrap.appendChild(ySel);
    input.parentNode.insertBefore(wrap, input.nextSibling);
    input._ethW = wrap;
    input.classList.add('vh');
    var thisYear = C.parts(L.todayStr()).y;

    function fillDays(y, m) {
      var keep = dSel.value;
      dSel.textContent = '';
      if (optional) dSel.appendChild(option('', '—'));
      var n = y && m ? C.daysInMonth(y, m) : (m === 13 ? 5 : 30);
      for (var d = 1; d <= n; d++) dSel.appendChild(option(String(d), String(d)));
      if (keep && +keep > n) keep = String(n); // e.g. Pagume 6 -> 5 in a non-leap year
      dSel.value = keep || (optional ? '' : '1');
    }

    function sync() {
      var p = C.parts(nativeValue.get.call(input));
      var yearFrom = Math.min(thisYear - 12, p ? p.y : thisYear), yearTo = Math.max(thisYear + 8, p ? p.y : thisYear);
      mSel.textContent = ''; ySel.textContent = '';
      if (optional) { mSel.appendChild(option('', '—')); ySel.appendChild(option('', '—')); }
      for (var m = 1; m <= 13; m++) mSel.appendChild(option(String(m), C.monthName(m, lang)));
      for (var y = yearFrom; y <= yearTo; y++) ySel.appendChild(option(String(y), String(y)));
      if (p) {
        mSel.value = String(p.m); ySel.value = String(p.y);
        dSel.textContent = '';
        fillDays(p.y, p.m);
        dSel.value = String(p.d);
      } else if (optional) {
        mSel.value = ''; ySel.value = '';
        dSel.textContent = '';
        fillDays(0, 0);
      } else {
        // a required date is never left empty: start from today
        nativeValue.set.call(input, L.todayStr());
        sync();
      }
    }

    function write() {
      var y = +ySel.value, m = +mSel.value, d = +dSel.value;
      nativeValue.set.call(input, y && m && d ? C.fromParts(y, m, d) : '');
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }

    mSel.addEventListener('change', function () { fillDays(+ySel.value, +mSel.value); write(); });
    ySel.addEventListener('change', function () { fillDays(+ySel.value, +mSel.value); write(); });
    dSel.addEventListener('change', write);

    Object.defineProperty(input, 'value', {
      configurable: true,
      get: function () { return nativeValue.get.call(input); },
      set: function (v) { nativeValue.set.call(input, v); sync(); }
    });
    sync();
  }

  function enhanceStaticDates() {
    renderWhen();
    makeDate($('fromDate'), true);
    makeDate($('toDate'), true);
    makeDate($('rFrom'), true);
    makeDate($('rTo'), true);
  }

  /* ---------- small helpers ---------- */
  var toastTimer = null;
  function toast(msg, action) {
    var e = $('toast');
    e.textContent = msg;
    e.classList.toggle('hasact', !!action);
    if (action) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'toastact';
      b.textContent = action.label;
      b.addEventListener('click', function () { e.classList.remove('show'); clearTimeout(toastTimer); action.run(); });
      e.appendChild(b);
    }
    e.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { e.classList.remove('show'); }, action ? 7000 : 2600);
  }

  function openModal(id) { $(id)._dirty = false; $(id).classList.add('open'); }
  function closeModal(id) { $(id).classList.remove('open'); }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function btn(label, cls, onClick) {
    var b = el('button', cls || '', label);
    b.type = 'button';
    b.addEventListener('click', onClick);
    return b;
  }
  function option(value, label) {
    var o = document.createElement('option');
    o.value = value;
    o.textContent = label;
    return o;
  }
  function kv(label, value, cls, total) {
    var r = el('div', 'kvrow' + (total || cls === 'total' ? ' total' : ''));
    r.appendChild(el('span', null, label));
    var b = el('b', cls === 'pos' || cls === 'neg' ? cls : '', value);
    r.appendChild(b);
    return r;
  }
  function addDays(s, n) {
    var d = new Date(s + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }
  function safeName(s) { return String(s).replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^_+|_+$/g, '') || 'book'; }

  /* ---------- photos ---------- */
  var photoCache = {};
  function photoData(id) {
    if (photoCache[id]) return Promise.resolve(photoCache[id]);
    return window.CBPhotos.get(id).then(function (d) { if (d) photoCache[id] = d; return d; });
  }
  function newPhotoState(ids) { return { ids: (ids || []).slice(), added: [], removed: [] }; }
  function deletePhotoIds(ids) {
    (ids || []).forEach(function (id) { window.CBPhotos.del(id); delete photoCache[id]; });
  }
  function commitPhotos(st) { deletePhotoIds(st.removed); st.removed = []; st.added = []; }
  function rollbackPhotos(st) { deletePhotoIds(st.added); st.added = []; st.removed = []; }
  function entryPhotoIds(entries) {
    var ids = [];
    entries.forEach(function (e) { ids = ids.concat(e.photos || []); });
    return ids;
  }
  function allPhotoIds() {
    var ids = [];
    state.books.forEach(function (b) { ids = ids.concat(entryPhotoIds(b.entries)); });
    ids = ids.concat(entryPhotoIds(state.debts), L.trashPhotoIds(state.trash));
    return ids.filter(function (id, i) { return ids.indexOf(id) === i; });
  }

  /* ---------- Recently deleted (30 days) ---------- */
  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  /* Put a removed item in the trash. Its photos stay on the phone until it is deleted for good. */
  function trashPut(kind, label, payload, ctx, photos, noUndo) {
    var rec = { id: L.newId(), kind: kind, label: String(label || '').slice(0, 120), deletedAt: Date.now(), payload: clone(payload), ctx: ctx || {}, photos: (photos || []).slice() };
    state.trash = [rec].concat(state.trash || []).slice(0, 200);
    if (!noUndo) pendingUndo = rec;
    return rec;
  }
  var pendingUndo = null;
  /* shows the "Deleted · Undo" message after save(); call once the screen is redrawn */
  function undoToast() {
    var rec = pendingUndo;
    pendingUndo = null;
    if (!rec) return;
    toast(t('deleted_toast', { n: rec.label }), { label: t('undo'), run: function () { if (trashRestore(rec)) { save(); renderAll(); toast(t('restored_item')); } } });
  }
  function trashDrop(rec) {
    state.trash = state.trash.filter(function (r) { return r.id !== rec.id; });
    var keep = {};
    L.trashPhotoIds(state.trash).concat(allPhotoIdsNoTrash()).forEach(function (id) { keep[id] = 1; });
    deletePhotoIds((rec.photos || []).filter(function (id) { return !keep[id]; }));
  }
  function allPhotoIdsNoTrash() {
    var ids = [];
    state.books.forEach(function (b) { ids = ids.concat(entryPhotoIds(b.entries)); });
    return ids.concat(entryPhotoIds(state.debts));
  }
  /* returns true when the item is back; the caller saves and redraws */
  function trashRestore(rec) {
    var x = L.trashRestoreItem(rec), c = rec.ctx || {};
    if (!x) { toast(t('restore_fail')); return false; }
    function freshId(list) { while (list.some(function (q) { return q.id === x.id; })) x.id = L.newId(); }
    switch (rec.kind) {
      case 'entry':
        var bk = state.books.filter(function (b) { return b.id === c.bookId; })[0] || book();
        freshId(bk.entries); bk.entries.push(x); break;
      case 'contact':
        freshId(state.contacts); state.contacts.push(x); break;
      case 'book':
        while (state.books.some(function (b) { return b.id === x.id; })) x.id = x.id + '_';
        delete x.sync; delete x.nolink;
        if (!state.businesses.some(function (q) { return q.id === x.businessId; })) x.businessId = '';
        state.books.push(x); break;
    }
    state.trash = state.trash.filter(function (r) { return r.id !== rec.id; });
    return true;
  }
  /* photos of trash items that expired while the app was closed */
  function purgeExpiredTrashPhotos() {
    try {
      var raw = JSON.parse(Store.getItem(STORAGE_KEY) || 'null');
      if (!raw || !Array.isArray(raw.trash)) return;
      var gone = {};
      raw.trash.forEach(function (r) { if (r && Array.isArray(r.photos) && Date.now() - Number(r.deletedAt) > L.TRASH_DAYS * 86400000) r.photos.forEach(function (id) { gone[id] = 1; }); });
      var keep = {};
      allPhotoIds().forEach(function (id) { keep[id] = 1; });
      deletePhotoIds(Object.keys(gone).map(Number).filter(function (id) { return !keep[id]; }));
    } catch (e) { /* ignore */ }
  }

  function viewPhoto(id, onRemove) {
    var img = $('photoImg');
    img.removeAttribute('src');
    $('photoMeta').textContent = '';
    $('photoRemove').hidden = !onRemove;
    $('photoRemove').onclick = function () { closeModal('photoView'); if (onRemove) onRemove(); };
    photoData(id).then(function (d) {
      if (d) img.src = d; else $('photoMeta').textContent = t('photo_missing');
    });
    openModal('photoView');
  }
  $('photoClose').addEventListener('click', function () { closeModal('photoView'); });
  $('photoView').addEventListener('click', function (ev) { if (ev.target === this) closeModal('photoView'); });

  function thumbButton(id, onClick) {
    var b = el('button', 'thumb', '🖼️');
    b.type = 'button';
    b.setAttribute('aria-label', t('photos'));
    photoData(id).then(function (d) {
      if (!d) return;
      var img = document.createElement('img');
      img.alt = '';
      img.src = d;
      b.textContent = '';
      b.appendChild(img);
    });
    b.addEventListener('click', onClick);
    return b;
  }

  /* Read-only strip of thumbnails; tapping one opens the viewer. */
  function thumbsOnly(container, ids) {
    if (!ids || !ids.length) return;
    var strip = el('div', 'photostrip');
    ids.forEach(function (id) { strip.appendChild(thumbButton(id, function () { viewPhoto(id, null); })); });
    container.appendChild(strip);
  }

  /* Editable strip. st = { ids, added, removed }. With a `live` callback, changes apply at once
     (and the callback receives the new id list); otherwise the owner commits or rolls back. */
  function photoWidget(container, st, live, withLabel) {
    var input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.multiple = true;
    input.hidden = true;
    var camInput = document.createElement('input');
    camInput.type = 'file';
    camInput.accept = 'image/*';
    camInput.setAttribute('capture', 'environment');
    camInput.hidden = true;

    async function removePhoto(id) {
      if (!await window.CBAsk.ask(t('confirm_remove_photo'), { yes: 'rem', danger: true })) return;
      st.ids = st.ids.filter(function (x) { return x !== id; });
      var wasAdded = st.added.indexOf(id) >= 0;
      if (wasAdded) {
        st.added = st.added.filter(function (x) { return x !== id; });
        deletePhotoIds([id]);
      } else if (live) {
        deletePhotoIds([id]);
      } else {
        st.removed.push(id);
      }
      if (live) live(st.ids);
      render();
    }

    function render() {
      container.textContent = '';
      if (withLabel) container.appendChild(el('span', 'photolabel', t('photos')));
      var strip = el('div', 'photostrip');
      st.ids.forEach(function (id) {
        strip.appendChild(thumbButton(id, function () { viewPhoto(id, function () { removePhoto(id); }); }));
      });
      if (st.ids.length < 12) strip.appendChild(btn('📷 ' + t('add_photo'), 'addphoto', function () {
        actionSheet(t('add_photo'), [
          { label: '📷 ' + t('take_photo'), run: function () { camInput.click(); } },
          { label: '🖼 ' + t('choose_photo'), run: function () { input.click(); } }
        ]);
      }));
      container.appendChild(strip);
      container.appendChild(input);
      container.appendChild(camInput);
    }

    function addFrom(inp) {
      var files = Array.prototype.slice.call(inp.files || [], 0, 12 - st.ids.length);
      inp.value = '';
      var failed = false;
      files.reduce(function (chain, file) {
        return chain.then(function () {
          return window.CBPhotos.fileToDataUrl(file).then(function (url) {
            var id = L.newId();
            return window.CBPhotos.put(id, url).then(function () {
              photoCache[id] = url;
              st.ids.push(id);
              st.added.push(id);
            });
          }).catch(function () { failed = true; });
        });
      }, Promise.resolve()).then(function () {
        if (failed) toast(t('photo_fail'));
        if (live) live(st.ids);
        render();
      });
    }
    input.addEventListener('change', function () { addFrom(input); });
    camInput.addEventListener('change', function () { addFrom(camInput); });

    render();
  }

  /* ---------- printing ---------- */
  function printDoc(title, html) {
    if (window.AndroidBridge && typeof window.AndroidBridge.printHtml === 'function') {
      window.AndroidBridge.printHtml(title, html);
      return;
    }
    var f = document.createElement('iframe');
    f.setAttribute('aria-hidden', 'true');
    f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    f.onload = function () {
      try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { toast(t('print_failed')); }
      setTimeout(function () { if (f.parentNode) f.parentNode.removeChild(f); }, 60000);
    };
    f.srcdoc = html;
    document.body.appendChild(f);
  }

  /* ---------- generic form dialog ---------- */
  var formStates = [];
  function rollbackForm() { formStates.forEach(rollbackPhotos); formStates = []; }

  /* opts: { title, fields:[{key,label,type,value,options,required,min,max,step,ph,text}], submitLabel,
             onSubmit(values) -> error string | null, onDelete() } */
  function openForm(opts) {
    rollbackForm();
    $('formTitle').textContent = opts.title;
    $('formErr').textContent = '';
    $('formSubmit').textContent = opts.submitLabel || t('save');
    var body = $('formBody');
    body.textContent = '';
    var inputs = {}, toggles = [];
    (opts.fields || []).forEach(function (f) {
      if (f.type === 'note') { var np = el('p', 'note', f.text); body.appendChild(np); if (f.showFor) toggles.push({ node: np, f: f }); return; }
      if (f.type === 'photos') {
        var holder = el('div');
        photoWidget(holder, f.state, null, true);
        body.appendChild(holder);
        formStates.push(f.state);
        return;
      }
      var label = el('label', 'field');
      label.appendChild(el('span', null, f.label));
      var input;
      if (f.type === 'select') {
        input = document.createElement('select');
        f.options.forEach(function (o) { input.appendChild(option(o.value, o.label)); });
        input.value = f.value != null ? String(f.value) : (f.options.length ? f.options[0].value : '');
      } else {
        input = document.createElement('input');
        input.type = f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text';
        if (f.type === 'number') {
          input.step = f.step || 'any';
          input.inputMode = 'decimal';
          if (f.min != null) input.min = f.min;
          if (f.max != null) input.max = f.max;
        } else if (f.type !== 'date') {
          input.maxLength = f.max || 60;
        }
        if (f.ph) input.placeholder = f.ph;
        input.value = f.value != null ? f.value : '';
        if (f.list) {
          var dl = document.createElement('datalist');
          dl.id = 'dl_' + f.key;
          f.list.forEach(function (x) { dl.appendChild(option(x, '')); });
          body.appendChild(dl);
          input.setAttribute('list', dl.id);
        }
      }
      inputs[f.key] = { input: input, field: f, label: label };
      if (f.showFor) toggles.push({ node: label, f: f });
      if (f.type === 'number' && !f.noCalc) {
        var arow = el('div', 'amtrow');
        arow.appendChild(input);
        var cb = btn('', 'calcbtn', function () { openCalculator(input.value, function (v) { input.value = v; input.dispatchEvent(new Event('input')); }); });
        cb.innerHTML = CALC_SIGN; cb.title = 'Calculator'; cb.setAttribute('aria-label', 'Calculator'); arow.appendChild(cb);
        label.appendChild(arow);
      } else if (f.pick && hasPhoneBook) {
        var prow = el('div', 'amtrow');
        prow.appendChild(input);
        prow.appendChild(btn('📱', 'calcbtn', function () { pickFromPhone(function (c) { f.pick(c, inputs); }); }));
        label.appendChild(prow);
      } else {
        label.appendChild(input);
      }
      if (f.type === 'date') makeDate(input, !f.required);
      body.appendChild(label);
    });
    function applyShow() {
      toggles.forEach(function (x) {
        var src = inputs[x.f.showFor.key];
        x.node.hidden = !src || x.f.showFor.values.indexOf(src.input.value) < 0;
      });
    }
    Object.keys(inputs).forEach(function (k) { if (inputs[k].field.type === 'select') inputs[k].input.addEventListener('change', applyShow); });
    applyShow();
    $('formDelete').hidden = !opts.onDelete;
    $('formForm').onsubmit = function (ev) {
      ev.preventDefault();
      var values = {};
      var missing = false;
      Object.keys(inputs).forEach(function (k) {
        var f = inputs[k].field, v = inputs[k].input.value;
        if (f.type === 'number') {
          var n = parseFloat(v);
          if (!isFinite(n)) n = NaN;
          if (f.required && !(n > 0) && !inputs[k].label.hidden) missing = true;
          values[k] = isFinite(n) ? n : 0;
        } else {
          v = v.trim();
          if (f.required && !v && !inputs[k].label.hidden) missing = true;
          values[k] = v;
        }
      });
      if (missing) { $('formErr').textContent = t('required'); return; }
      window.CBAsk.after(opts.onSubmit(values), function (err) {
        if (err) { $('formErr').textContent = err; return; }
        formStates.forEach(commitPhotos);
        formStates = [];
        closeModal('formModal');
      });
    };
    $('formDelete').onclick = function () {
      if (opts.onDelete) window.CBAsk.after(opts.onDelete(), function (r) { if (r !== false) { rollbackForm(); closeModal('formModal'); } });
    };
    openModal('formModal');
    var first = body.querySelector('input,select');
    if (first && opts.focus !== false) setTimeout(function () { if (!body.contains(document.activeElement)) first.focus(); }, 60);
  }
  $('formCancel').addEventListener('click', function () { rollbackForm(); closeModal('formModal'); });
  $('formModal').addEventListener('click', function (ev) { if (ev.target === this) { rollbackForm(); closeModal('formModal'); } });

  /* ---------- linking helpers (bill payments / certificate receipts <-> cash entries) ---------- */
  function removeEntryFromBook(bookId, entryId) {
    var b = bookById(bookId);
    if (!b) return;
    b.entries.forEach(function (e) { if (e.id === entryId) deletePhotoIds(e.photos); });
    b.entries = b.entries.filter(function (e) { return e.id !== entryId; });
  }

  /* ---------- rendering: books / entries ---------- */
  function visibleBooks() {
    if (!state.business) return state.books;
    var list = state.books.filter(function (b) { return b.businessId === state.business; });
    return list.length ? list : state.books;
  }

  function renderBooks() {
    var sel = $('bookSelect');
    sel.textContent = '';
    var bs = $('bizSelect');
    bs.textContent = '';
    bs.hidden = !state.businesses.length;
    if (state.businesses.length) {
      bs.appendChild(option('', t('all_businesses')));
      state.businesses.forEach(function (x) { bs.appendChild(option(x.id, x.name)); });
      if (!byId(state.businesses, state.business)) state.business = '';
      bs.value = state.business;
    }
    var shown = visibleBooks();
    if (!shown.some(function (b) { return b.id === state.current; })) state.current = shown[0].id;
    shown.forEach(function (b) { sel.appendChild(option(b.id, (window.__bookIcon ? window.__bookIcon(b) : '') + b.name)); });
    sel.value = book().id;
  }

  function fillSelect(sel, first, items, current) {
    sel.textContent = '';
    sel.appendChild(option('', first));
    items.forEach(function (i) { sel.appendChild(option(i[0], i[1])); });
    sel.value = current != null && current !== 0 && sel.querySelector('option[value="' + String(current).replace(/"/g, '') + '"]') ? String(current) : '';
  }

  function fillFilters(b) {
    var ids = {}, cats = {}, bys = {};
    b.entries.forEach(function (e) {
      if (e.contactId) ids[e.contactId] = true;
      if (e.category) cats[e.category] = true;
      if (e.by) bys[e.by] = true;
    });
    var cs = state.contacts.filter(function (c) { return ids[c.id]; }).map(function (c) { return [String(c.id), c.name]; });
    fillSelect($('contactFilter'), t('all_contacts'), cs, ui.contactId);
    ui.contactId = Number($('contactFilter').value) || 0;
    fillSelect($('modeFilter'), t('all_modes'), L.MODES.map(function (m) { return [m, t('mode_' + m)]; }), ui.mode);
    ui.mode = $('modeFilter').value;
    fillSelect($('byFilter'), t('all_members'), Object.keys(bys).sort().map(function (x) { return [x, x]; }), ui.by);
    ui.by = $('byFilter').value;
    fillSelect($('catFilter'), t('all_categories'), Object.keys(cats).sort().map(function (x) { return [x, x]; }), ui.category);
    ui.category = $('catFilter').value;
  }

  function renderEntries() {
    var b = book();
    $('fab').classList.toggle('vo', !canAdd(b));
    var tot = L.totals(b.entries);
    setVal($('balance'), money(L.bookBalance(b)));
    $('openLine').hidden = !b.opening;
    $('openLine').textContent = b.opening ? t('opening_balance') + ': ' + money(b.opening) : '';
    var runBal = L.runningBalances(b);
    setVal($('totalIn'), money(tot.cashIn));
    setVal($('totalOut'), money(tot.cashOut));

    fillFilters(b);
    var filters = {
      q: ui.q, type: ui.type, from: ui.from, to: ui.to, mode: ui.mode, by: ui.by, category: ui.category, contactId: ui.contactId,
      contactText: function (e) { var c = e.contactId ? byId(state.contacts, e.contactId) : null; return c ? (c.name + ' ' + c.phone + ' ' + c.email).toLowerCase() : ''; }
    };
    var shown = L.filterEntries(b.entries, filters).sort(function (a, c) {
      return L.byWhen(c, a);
    });

    var active = !!(ui.q || ui.type !== 'all' || ui.from || ui.to || ui.mode || ui.by || ui.category || ui.contactId);
    var nFilters = (ui.type !== 'all' ? 1 : 0) + (ui.from || ui.to ? 1 : 0) + (ui.mode ? 1 : 0) + (ui.by ? 1 : 0) + (ui.category ? 1 : 0) + (ui.contactId ? 1 : 0);
    $('filterBtn').textContent = t('filter') + (nFilters ? ' (' + nFilters + ')' : '');
    $('filterBtn').classList.toggle('on', nFilters > 0);
    $('filterBtn').setAttribute('aria-expanded', String(!$('filterPanel').hidden));
    $('filterActs').hidden = !active;
    var ft = $('filterTotals');
    if (active) {
      var s = L.totals(shown);
      ft.textContent = t('filtered') + ': +' + money(s.cashIn) + '  −' + money(s.cashOut) + '  = ' + money(s.balance);
      ft.hidden = false;
    } else {
      ft.hidden = true;
    }

    var list = $('list');
    list.textContent = '';
    var dayNet = {}, lastDay = null, today = L.todayStr();
    shown.forEach(function (e) { dayNet[e.date] = (dayNet[e.date] || 0) + (e.type === 'in' ? e.amount : -e.amount); });
    shown.forEach(function (e) {
      if (e.date !== lastDay) {
        lastDay = e.date;
        var dh = el('li', 'dayhead');
        var dl = el('span', null, fmtDate(e.date));
        if (e.date === today) dl.appendChild(el('span', 'chip', t('today')));
        dh.appendChild(dl);
        var dn = dayNet[e.date];
        dh.appendChild(el('span', 'dnet', (dn < 0 ? '\u2212' : '+') + money(Math.abs(dn))));
        list.appendChild(dh);
      }
      var li = el('li', 'item');
      li.tabIndex = 0;
      li.setAttribute('role', 'button');
      li.appendChild(el('span', 'ico ' + e.type, e.type === 'in' ? '\u2193' : '\u2191'));
      var meta = el('div', 'meta');
      meta.appendChild(el('div', 'title', e.tr ? '⇄ ' + t(e.type === 'out' ? 'tr_to' : 'tr_from', { b: e.party }) : e.category || (e.type === 'in' ? t('cash_in') : t('cash_out'))));
      var bits = [];                     // the date is in the day heading above
      if (e.time) bits.push(fmtTime(e.time));
      if (e.party && !e.tr) bits.push(e.party);
      if (e.mode) bits.push(t('mode_' + e.mode) + (e.acc ? ' ' + BK.label(e.acc) : ''));
      if (e.by) bits.push('👤 ' + e.by);
      if (e.note) bits.push(e.note);
      if (e.photos && e.photos.length) bits.push('📷' + e.photos.length);
      meta.appendChild(el('div', 'detail', bits.join(' · ')));
      li.appendChild(meta);
      var right = el('div', 'amtcol');
      right.appendChild(el('span', 'amt ' + e.type, (e.type === 'in' ? '+' : '−') + money(e.amount)));
      right.appendChild(el('small', 'runbal', t('bal_short') + ' ' + money(runBal[e.id])));
      li.appendChild(right);
      var open = function () { openEntry(e.id); };
      li.addEventListener('click', open);
      li.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); open(); } });
      list.appendChild(li);
    });

    var emptyEl = $('empty');
    emptyEl.hidden = shown.length > 0;
    emptyEl.textContent = b.entries.length ? t('no_match') : t('no_entries');

  }

  function renderBars(container, rows, cls) {
    container.textContent = '';
    if (!rows.length) { container.appendChild(el('p', 'muted small', t('no_data'))); return; }
    var max = rows[0].total || 1;
    rows.forEach(function (r) {
      var row = el('div', 'bar-row');
      var top = el('div', 'bar-top');
      top.appendChild(el('span', null, r.name || t('uncategorized')));
      top.appendChild(el('span', null, money(r.total)));
      var bar = el('div', 'bar ' + cls);
      var fill = document.createElement('i');
      fill.style.width = Math.max(2, Math.round((r.total / max) * 100)) + '%';
      bar.appendChild(fill);
      row.appendChild(top);
      row.appendChild(bar);
      container.appendChild(row);
    });
  }

  function renderReports() {
    var entries = book().entries.filter(function (e) { return !e.tr; });      // a transfer is not income or spending
    $('monthLabel').textContent = cal().monthLabel(ui.month, state.settings.lang);
    var m = L.monthTotals(entries, ui.month, cal());
    setVal($('mIn'), money(m.cashIn));
    setVal($('mOut'), money(m.cashOut));
    setVal($('mNet'), money(m.balance));
    var mv = L.monthTotals(book().entries.filter(function (e) { return e.tr; }), ui.month, cal());
    $('mTransfers').hidden = !(mv.cashIn || mv.cashOut);
    $('mTransfers').textContent = '⇄ ' + t('transfers') + ': +' + money(mv.cashIn) + ' · −' + money(mv.cashOut);
    renderBudgets();
    initExportPanel();
    renderBars($('catOut'), L.categoryTotals(entries, ui.month, 'out', cal()), 'out');
    renderBars($('catIn'), L.categoryTotals(entries, ui.month, 'in', cal()), 'in');

    var dayBox = $('dayList'), run = L.runningBalances(book()), inMonth = book().entries.filter(function (e) { return cal().monthKey(e.date) === ui.month; });
    dayBox.textContent = '';
    var endOf = {};
    inMonth.slice().sort(L.byWhen).forEach(function (e) { endOf[e.date] = run[e.id]; });
    if (!inMonth.length) dayBox.appendChild(el('p', 'muted small', t('no_data')));
    else {
      var dh = el('div', 'dayrow dayhd');
      [t('date'), t('cash_in'), t('cash_out'), t('bal_short')].forEach(function (x) { dh.appendChild(el('span', null, x)); });
      dayBox.appendChild(dh);
      L.dailySummary(inMonth, 0).reverse().forEach(function (d) {
        var row = el('div', 'dayrow');
        row.appendChild(el('span', null, fmtDate(d.date)));
        row.appendChild(el('span', 'pin', d.cashIn ? plain(d.cashIn) : '')); row.appendChild(el('span', 'pout', d.cashOut ? plain(d.cashOut) : ''));
        row.appendChild(el('span', null, plain(endOf[d.date])));
        dayBox.appendChild(row);
      });
    }

    var months = L.lastMonths(entries, ui.month, 6, cal());
    var max = 0;
    months.forEach(function (x) { max = Math.max(max, x.cashIn, x.cashOut); });
    var chart = $('chart');
    chart.textContent = '';
    months.forEach(function (x) {
      var col = el('div', 'col');
      var pair = el('div', 'pair');
      [['in', x.cashIn], ['out', x.cashOut]].forEach(function (p) {
        var bar = el('i', p[0]);
        bar.style.height = max ? Math.round((p[1] / max) * 100) + '%' : '0%';
        bar.title = (p[0] === 'in' ? t('cash_in') : t('cash_out')) + ': ' + money(p[1]);
        pair.appendChild(bar);
      });
      col.appendChild(pair);
      col.appendChild(el('small', null, cal().shortLabel(x.month, state.settings.lang)));
      col.title = cal().monthLabel(x.month, state.settings.lang);
      chart.appendChild(col);
    });
  }

  $('textSel').addEventListener('change', function () { setUi('text', this.value); });
  $('densitySel').addEventListener('change', function () { setUi('density', this.value); });
  function renderSettings() {
    $('langSel').value = state.settings.lang;
    $('themeSel').value = state.settings.theme;
    $('calSel').value = state.settings.calendar;
    $('clockSel').value = state.settings.clock === 'eth' ? 'eth' : 'phone';
    var cs = $('curSel');
    cs.textContent = '';
    L.CURRENCIES.forEach(function (c) { cs.appendChild(option(c, c === 'none' ? '—' : c)); });
    cs.value = state.settings.currency;

    var hasPin = !!state.settings.pinHash;
    $('pinStatus').textContent = hasPin ? t('pin_on') : t('pin_off');
    $('setPinBtn').textContent = hasPin ? t('change_pin') : t('set_pin');
    $('removePinBtn').hidden = !hasPin;
    if (FINGER) { var fs = fingerState(); $('fingerBtn').hidden = fs === 'no'; $('fingerState').textContent = t(fingerOn() ? 'fp_on' : 'fp_off'); $('fingerBtn').setAttribute('aria-checked', fingerOn() ? 'true' : 'false'); }
    $('widgetBtn').hidden = !WIDGET; if (WIDGET) $('widgetState').textContent = window.CBWidget.bookOf(state, widgetGet()).name + (window.CBWidget.hidden(state, widgetGet()) ? ' · ' + t('wg_hidden') : '');
    $('aboutVer').textContent = APP_VERSION + ' (build ' + APP_BUILD + ')';
    $('densitySel').value = uiPrefs().density === 'compact' ? 'compact' : 'comfortable'; $('textSel').value = uiPrefs().text || 'm';
    ['themeSel', 'textSel', 'densitySel', 'langSel', 'calSel', 'clockSel'].forEach(pickButtons);
    settingsNav();
  }
  /* a short list as tap buttons; the hidden select stays the one that holds the value and tells the rest of the app */
  function pickButtons(id) {
    var s = $(id), box = s.nextElementSibling;
    if (!box || !box.classList.contains('pick')) { box = el('span', 'pick'); box.setAttribute('role', 'group'); s.hidden = true; s.parentNode.insertBefore(box, s.nextSibling); }
    var had = box.contains(document.activeElement); box.textContent = '';
    [].forEach.call(s.options, function (o) {
      var on = o.value === s.value, b = btn(o.textContent, on ? 'on' : '', function () { if (s.value === o.value) return; s.value = o.value; s.dispatchEvent(new Event('change')); if (!$('view-settings').hidden) renderSettings(); });
      b.setAttribute('aria-pressed', on ? 'true' : 'false'); box.appendChild(b); if (on && had) b.focus();
    });
  }
  /* computer: the groups of the page as a menu on the left */
  function settingsNav() {
    var nav = $('setNav'), list = [].filter.call(document.querySelectorAll('#view-settings .setgrp'), function (g) { return !g.hidden; });
    nav.textContent = '';
    list.forEach(function (g) {
      var b = btn(g.querySelector('h3').textContent, '', function () { navLock = Date.now(); mark(g); g.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
      b.dataset.g = g.id; nav.appendChild(b);
    });
    function mark(g) { [].forEach.call(nav.children, function (b) { b.classList.toggle('on', b.dataset.g === g.id); }); }
    settingsSpy = function () {
      if ($('view-settings').hidden || Date.now() - navLock < 900) return;
      var cur = list[0]; list.forEach(function (g) { if (g.getBoundingClientRect().top < 140) cur = g; });
      if (cur) mark(cur);
    };
    if (list[0]) mark(list[0]);
    settingsSpy();
  }
  var navLock = 0, settingsSpy = null;
  window.addEventListener('scroll', function () { if (settingsSpy) settingsSpy(); }, { passive: true });

  /* ---------- search ---------- */
  function openSearch() {
    var ov = el('div', 'overlay open sheetov'), m = el('div', 'modal importmodal');
    function close() { if (ov.parentNode) ov.parentNode.removeChild(ov); }
    m.appendChild(el('h2', null, t('search')));
    var inp = document.createElement('input');
    inp.type = 'search'; inp.className = 'srchinp'; inp.placeholder = t('search_ph'); inp.maxLength = 60;
    m.appendChild(inp);
    var out = el('div'); m.appendChild(out);
    m.appendChild(btn(t('close'), 'block', close));
    function line(a, b, c, run) {
      var row = el('div', 'improw'), tx = el('span', 'stext');
      tx.appendChild(el('b', null, a)); tx.appendChild(el('small', 'muted', b));
      row.appendChild(tx); if (c) row.appendChild(el('span', null, c));
      row.addEventListener('click', run); out.appendChild(row);
    }
    function group(title, n) { if (n) out.appendChild(el('div', 'srchgrp', title + ' (' + n + ')')); }
    function render() {
      out.textContent = '';
      var r = L.searchAll(state, inp.value, 8);
      var total = r.entries.length;
      if (inp.value.trim().length >= 2 && !total) out.appendChild(el('p', 'muted small', t('search_none')));
      group(t('entries'), r.entries.length);
      r.entries.forEach(function (x) {
        var e = x.entry;
        line((e.category || e.note || e.party || (e.type === 'in' ? t('cash_in') : t('cash_out'))), x.book + ' · ' + fmtWhen(e) + (e.note && e.category ? ' · ' + e.note : ''), (e.type === 'out' ? '−' : '+') + money(e.amount),
          function () { close(); state.current = x.bookId; ui.bookOpen = true; save(); showView('entries'); renderAll(); openEntry(e.id); });
      });
    }
    inp.addEventListener('input', render);
    ov.appendChild(m);
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    document.body.appendChild(ov);
    inp.focus();
  }
  $('searchBtn').addEventListener('click', openSearch);

  /* ---------- quick add: tap a recent category ---------- */
  function renderCatChips() {
    var box = $('catChips'), type = $('entryForm').elements.type.value, cnt = {};
    box.textContent = '';
    state.books.forEach(function (b) { b.entries.forEach(function (e) { if (e.type === type && e.category && !e.tr) cnt[e.category] = (cnt[e.category] || 0) + 1; }); });
    Object.keys(cnt).filter(function (c) { return state.cats.hide.indexOf((type === 'in' ? 'in|' : 'out|') + c.toLowerCase()) < 0; }).sort(function (a, c) { return cnt[c] - cnt[a] || (a < c ? -1 : 1); }).slice(0, 6).forEach(function (c) {
      box.appendChild(btn(c, '', function () { setCat(c); $('entryModal')._dirty = true; }));
    });
  }
  Array.prototype.forEach.call(document.querySelectorAll('#entryForm input[name=type]'), function (r) { r.addEventListener('change', renderCatChips); });

  /* ---------- render all / views ---------- */
  function renderAll() {
    widgetPush();
    applyTheme();
    applyStaticText();
    enhanceStaticDates();
    renderBooks();
    renderBookList();
    renderRepeats();
    applyEntriesScreen();
    renderEntries();
    renderDebts();
    if (labour) labour.render();
    renderReports();
    renderSettings();
    renderBiz();
    renderBackupState();
    if (window.__renderCloud) window.__renderCloud();
  }

  var VIEWS = ['entries', 'debts', 'labour', 'reports', 'settings'], beforeReports = 'entries';
  function showView(name) {
    if (name === 'reports' && ui.view !== 'reports') beforeReports = ui.view;
    ui.view = name; $('reportBtn').classList.toggle('on', name === 'reports');
    VIEWS.forEach(function (v) { $('view-' + v).hidden = v !== name; });
    Array.prototype.forEach.call(document.querySelectorAll('.tabs button'), function (b) {
      b.classList.toggle('active', b.getAttribute('data-view') === name);
    });
    document.body.classList.remove('view-entries', 'view-debts', 'view-labour', 'view-reports', 'view-settings');
    document.body.classList.add('view-' + name);
    applyEntriesScreen();
    window.scrollTo(0, 0);
  }

  /* ---------- entry add / edit ---------- */
  var editingEntry = null, entryParty = '', entryAcct = null;
  function entryWho() { var c = byId(state.contacts, Number($('contactSel').value) || 0), n = c ? c.name : entryParty; return n ? { name: n } : null; }
  var entryPhotoSt = newPhotoState([]);

  function openEntry(id, type) {
    var e = null;
    if (id) {
      e = byId(book().entries, id);
      if (!e) return;
    }
    if (e ? !canChange(book(), e) : !canAdd(book())) { toast(rightsNote(book())); return; }
    if (e && e.tr) { editTransfer(e, book()); return; }
    if (e && labour && labour.paymentOf(e.id)) { toast(t('lb_from_labour')); labour.open(labour.paymentOf(e.id)); return; }
    ui.editingId = id || null;
    $('repeatSel').value = ''; $('repeatSel').hidden = !!e;
    $('toTransfer').hidden = !!e || state.books.filter(canAdd).length < 2;
    editingEntry = e;
    entryPhotoSt = newPhotoState(e ? e.photos : []);
    photoWidget($('entryPhotos'), entryPhotoSt, null, true);
    $('entryTitle').textContent = e ? t('edit_entry') : t('add_entry');
    $('entryForm').elements.type.value = e ? e.type : type || 'in';
    $('amount').value = e ? e.amount : '';
    $('date').value = e ? e.date : L.todayStr();
    $('time').value = e ? e.time : L.nowTime();
    renderWhen();
    setCat(e ? e.category : '');
    $('note').value = e ? e.note : '';
    renderCatChips();
    $('deleteEntry').hidden = !e;
    fillContactSel(e ? e.contactId : 0);
    var ms = $('modeSel');
    ms.textContent = '';
    ms.appendChild(option('', t('mode_none')));
    L.MODES.forEach(function (m) { ms.appendChild(option(m, t('mode_' + m))); });
    ms.value = e ? e.mode : '';
    entryParty = e ? e.party : ''; $('entryAcct').textContent = '';
    entryAcct = bank.field({ who: entryWho, mode: function () { return $('modeSel').value; }, ref: e ? e.acc : '', keep: !!e, pick: function (a) { $('entryModal')._dirty = true; if (a && !entryWho() && a.who !== '*me') entryParty = a.name; } });
    $('entryAcct').appendChild(entryAcct.node);
    $('by').value = e ? e.by : myName();
    var bl = $('byList');
    bl.textContent = '';
    var bySeen = {};
    var biz = byId(state.businesses, book().businessId);
    var byNames = [myName()].concat(biz ? biz.staff.map(function (m) { return m.name; }) : [], book().entries.map(function (x) { return x.by; }));
    byNames.forEach(function (n) { if (n && !bySeen[n]) { bySeen[n] = true; bl.appendChild(option(n, '')); } });

    openModal('entryModal');
    $('entryForm').scrollTop = 0;
    if (!e) setTimeout(function () { if (!$('entryForm').contains(document.activeElement) || document.activeElement.type === 'radio') $('amount').focus(); }, 50);   // not when the user is already in another box
  }

  /* ----- date and time on top of the form.  The two inputs always hold the values (Gregorian, 24 hours);
     with the Ethiopian calendar or clock a button shows them in words and opens the choice ----- */
  function renderWhen() {
    var ed = cal().id === 'ethiopian', et = state.settings.clock === 'eth';
    $('date').hidden = ed; $('dateBtn').hidden = !ed; $('time').hidden = et; $('timeBtn').hidden = !et;
    if (ed && !$('date').value) $('date').value = L.todayStr();
    $('dateBtn').textContent = fmtDate($('date').value); $('timeBtn').textContent = fmtTime($('time').value) || t('time');
  }
  function whenSheet(title, node, done) {
    var ov = el('div', 'overlay open sheetov'), m = el('div', 'modal'), r = el('div', 'row');
    function close() { ov.parentNode.removeChild(ov); }
    ov.setAttribute('data-noguard', '1'); m.appendChild(el('h2', null, title)); m.appendChild(node);
    r.appendChild(btn(t('cancel'), '', close)); r.appendChild(btn(t('ok_btn'), 'primary', function () { done(); close(); })); m.appendChild(r);
    ov.addEventListener('click', function (ev) { if (ev.target === ov) close(); });
    ov.appendChild(m); document.body.appendChild(ov);
  }
  function pickDate(title, value, done) {
    var w = el('div'), i = document.createElement('input'); i.type = 'date'; i.value = value; w.appendChild(i); makeDate(i, false);
    whenSheet(title, w, function () { if (i.value) done(i.value); });
  }
  function pickEthTime(value, done) {
    var v = L.ethTime(value || L.nowTime()), w = el('div', 'row ethtime'), H = document.createElement('select'), M = document.createElement('select'), P = document.createElement('select');
    /* the four parts of the day have six hours each: 12, 1, 2, 3, 4, 5 and 6, 7, 8, 9, 10, 11 */
    function hours(keep) { var a = +P.value % 2 ? [6, 7, 8, 9, 10, 11] : [12, 1, 2, 3, 4, 5]; H.textContent = ''; a.forEach(function (h) { H.appendChild(option(String(h), String(h))); }); H.value = String(a.indexOf(keep) >= 0 ? keep : a[0]); }
    [0, 1, 2, 3].forEach(function (p) { P.appendChild(option(String(p), t('tp_' + p))); }); P.value = String(v.part); hours(v.h);
    for (var k = 0; k < 60; k++) M.appendChild(option(String(k).padStart(2, '0'), String(k).padStart(2, '0'))); M.value = v.m;
    P.addEventListener('change', function () { hours(0); });
    [[P, 'time'], [H, 'hour'], [M, 'minute']].forEach(function (x) { x[0].setAttribute('aria-label', t(x[1])); w.appendChild(x[0]); });
    whenSheet(t('time'), w, function () { done(L.fromEthTime(+P.value, +H.value, +M.value)); });
  }
  function whenSet(id) { return function (v) { $(id).value = v; $('entryModal')._dirty = true; renderWhen(); }; }
  $('dateBtn').addEventListener('click', function () { pickDate(t('date'), $('date').value, whenSet('date')); });
  $('timeBtn').addEventListener('click', function () { pickEthTime($('time').value, whenSet('time')); });
  /* the same two boxes for a form made in code */
  function whenField(date, time, changed) {
    var w = el('div', 'when'), eth = cal().id === 'ethiopian', D, H;
    function box(type, label, v, set) { var i = document.createElement('input'); i.type = type; i.value = v; i.setAttribute('aria-label', t(label)); i.addEventListener('change', function () { set(i.value); changed(); }); w.appendChild(i); return i; }
    if (eth) { D = btn(fmtDate(date), 'whenbtn wdate', function () { pickDate(t('date'), date, function (v) { date = v; D.textContent = fmtDate(v); changed(); }); }); w.appendChild(D); }
    else { D = box('date', 'date', date, function (v) { if (v) date = v; else D.value = date; }); D.classList.add('wdate'); }
    if (state.settings.clock === 'eth') { H = btn(fmtTime(time) || t('time'), 'whenbtn', function () { pickEthTime(time, function (v) { time = v; H.textContent = fmtTime(v); changed(); }); }); w.appendChild(H); }
    else H = box('time', 'time', time, function (v) { time = v; });
    return { node: w, date: function () { return date; }, time: function () { return time; } };
  }

  /* ----- category: the button in the form and the list behind it (cats.js) ----- */
  function setCat(v) { $('category').value = v || ''; $('catBtn').textContent = v || t('category'); $('catBtn').classList.toggle('noval', !v); }
  function catNames(books, type) {
    var cnt = {}, name = {};
    books.forEach(function (b) { b.entries.forEach(function (e) { if (e.type !== type || !e.category || e.tr) return; var k = e.category.toLowerCase(); cnt[k] = (cnt[k] || 0) + 1; name[k] = e.category; }); });
    return Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a] || (a < b ? -1 : 1); }).map(function (k) { return name[k]; });
  }
  $('catBtn').addEventListener('click', function () {
    var type = $('entryForm').elements.type.value === 'out' ? 'out' : 'in', b = book();
    function each(old, f) { var k = old.toLowerCase(); state.books.forEach(function (x) { x.entries.forEach(function (e) { if (e.type === type && !e.tr && e.category.toLowerCase() === k && canChange(x, e)) f(e, x); }); }); }
    window.CBCats.open({ lang: state.settings.lang, el: el, btn: btn, toast: toast, type: type, value: $('category').value, cats: state.cats,
      used: catNames([b], type), others: catNames(state.books.filter(function (x) { return x !== b; }), type), save: save,
      pick: function (n) { if (n !== $('category').value) $('entryModal')._dirty = true; setCat(n); },
      current: setCat,
      count: function (old) { var n = 0; each(old, function () { n++; }); return n; },
      rename: function (old, now) {
        var k = old.toLowerCase(); each(old, function (e) { e.category = now; });
        if (type === 'out') state.books.forEach(function (x) {
          if (x.sync && x.sync.role !== 'owner') return;
          Object.keys(x.budgets || {}).forEach(function (c) { if (c.toLowerCase() === k) { var v = x.budgets[c]; delete x.budgets[c]; x.budgets[now] = v; } });
        });
        state.repeats.forEach(function (r) { if (!r.x && r.type === type && r.category.toLowerCase() === k) { r.category = now; stampDebt(r); } });
        if (editingEntry && editingEntry.category === now) editingEntry = byId(b.entries, editingEntry.id) || editingEntry;
        save(); renderAll();
      } });
  });
  $('deskIn').addEventListener('click', function () { openEntry(null, 'in'); });
  $('deskOut').addEventListener('click', function () { openEntry(null, 'out'); });
  /* keyboard: only when nothing is being typed and no window is open; Esc closes the top window (and asks if something was typed) */
  document.addEventListener('keydown', function (ev) {
    if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.isComposing || paused) return;
    var openWin = document.querySelector('.overlay.open');
    if (ev.key === 'Escape') { if (openWin && !$('lock').classList.contains('open')) { ev.preventDefault(); window.cbBack(); } return; }
    if (openWin || /^(INPUT|SELECT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '')) return;
    var k = ev.key.toLowerCase(), add = k === 'n' || k === 'i' || k === 'o';
    if (!(add || k === '/') || ui.view !== 'entries' || !(ui.bookOpen || wide())) return;
    ev.preventDefault();
    if (add) openEntry(null, k === 'o' ? 'out' : 'in'); else $('q').focus();
  });
  $('shareBookBtn').addEventListener('click', function () { if (window.__shareBook) window.__shareBook(book()); });
  $('joinBookBtn').addEventListener('click', function () { if (window.__joinByCode) window.__joinByCode(); });
  $('fab').addEventListener('click', buzz);
  $('fab').addEventListener('click', function () {
    if (ui.view === 'debts') { editDebt(null, { person: ui.person ? personOf(ui.person) : null }); return; }
    openEntry(null);
  });
  $('cancelEntry').addEventListener('click', function () { rollbackPhotos(entryPhotoSt); closeModal('entryModal'); });
  $('entryModal').addEventListener('click', function (ev) { if (ev.target === this) { rollbackPhotos(entryPhotoSt); closeModal('entryModal'); } });
  $('entryForm').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var f = $('entryForm');
    var b = book();
    var type = f.elements.type.value === 'out' ? 'out' : 'in';
    var prev = editingEntry;
    var party = entryParty;

    var contactId = Number($('contactSel').value) || 0;
    var contact = contactId ? byId(state.contacts, contactId) : null;
    if (contact) party = contact.name; else contactId = 0;
    var draft = L.sanitizeEntry({
      mode: $('modeSel').value, acc: entryAcct.ref(), by: $('by').value, contactId: contactId,
      id: ui.editingId || L.newId(),
      type: type,
      amount: parseFloat($('amount').value),
      date: $('date').value, time: $('time').value,
      category: $('category').value,
      note: $('note').value,
      party: party, photos: entryPhotoSt.ids
    });
    if (!draft) return;

    var entries = b.entries;
    if (ui.editingId) {
      for (var i = 0; i < entries.length; i++) if (entries[i].id === ui.editingId) entries[i] = draft;
    } else {
      entries.push(draft);
    }
    debtFromEntry(draft);
    if (!ui.editingId && $('repeatSel').value) {
      state.repeats.push(stampDebt(L.sanitizeRepeat({ id: L.newId(), bk: bookRef(b), type: type, amount: draft.amount, category: draft.category, note: draft.note, mode: draft.mode, every: $('repeatSel').value, cal: state.settings.calendar, start: draft.date, n: 1 })));
    }
    commitPhotos(entryPhotoSt);
    save();
    closeModal('entryModal');
    renderAll();
    budgetWarning(b, draft, prev);
  });

  $('deleteEntry').addEventListener('click', async function () {
    if (!ui.editingId || !await window.CBAsk.ask(t('confirm_delete'), { yes: 'del', danger: true })) return;
    var b = book();
    var ent = b.entries.filter(function (x) { return x.id === ui.editingId; })[0];
    deletePhotoIds(entryPhotoSt.removed);
    if (ent) trashPut('entry', (ent.category || ent.note || ent.party || '') + ' ' + money(ent.amount), ent, { bookId: b.id }, entryPhotoSt.ids);
    entryPhotoSt = newPhotoState([]);
    b.entries = b.entries.filter(function (x) { return x.id !== ui.editingId; });
    save();
    closeModal('entryModal');
    renderAll();
    undoToast();
  });

  /* ---------- transfers between two books: one entry in each, tied by their ids ---------- */
  function stampTime(date) { return date === L.todayStr() ? L.nowTime() : ''; }      // written without a time box: known only for today
  function editTransfer(e, b) {
    var other = e ? entryAnywhere(e.tr) : null, fields = [], opts = state.books.filter(canAdd).map(function (x) { return { value: x.id, label: x.name }; });
    if (e && other && !canChange(other.b, other.e)) { toast(rightsNote(other.b)); return; }
    if (!e) {
      if (opts.length < 2) { toast(t('tr_two')); return; }
      var here = canAdd(b) ? b.id : opts[0].value;
      fields.push({ key: 'a', label: t('tr_out_of'), type: 'select', options: opts, value: here });
      fields.push({ key: 'b', label: t('tr_into'), type: 'select', options: opts, value: opts.filter(function (o) { return o.value !== here; })[0].value });
    } else fields.push({ type: 'note', text: e.type === 'out' ? b.name + ' → ' + e.party : e.party + ' → ' + b.name });
    if (e && !other) fields.push({ type: 'note', text: t('tr_half') });
    fields.push({ key: 'amount', label: t('amount'), type: 'number', value: e ? e.amount : '', required: true, min: 0.01 });
    fields.push({ key: 'date', label: t('date'), type: 'date', value: e ? e.date : L.todayStr(), required: true });
    fields.push({ key: 'note', label: t('remark'), type: 'text', value: e ? e.note : '', max: 80 });
    openForm({ title: '⇄ ' + t('transfer'), fields: fields,
      onSubmit: function (v) {
        var amt = L.round2(v.amount);
        if (!(amt > 0) || !L.isDate(v.date)) return t('required');
        if (e) {
          [e].concat(other ? [other.e] : []).forEach(function (x) { x.amount = amt; x.date = v.date; x.note = v.note; });
        } else {
          if (v.a === v.b) return t('tr_same');
          var A = bookById(v.a), B = bookById(v.b), i1 = L.newId(), i2 = L.newId();
          A.entries.push(L.sanitizeEntry({ id: i1, tr: i2, type: 'out', amount: amt, date: v.date, time: stampTime(v.date), category: t('transfer'), party: B.name, note: v.note, by: myName() }));
          B.entries.push(L.sanitizeEntry({ id: i2, tr: i1, type: 'in', amount: amt, date: v.date, time: stampTime(v.date), category: t('transfer'), party: A.name, note: v.note, by: myName() }));
        }
        save(); renderAll();
        return null;
      },
      onDelete: e ? async function () {
        if (!await window.CBAsk.ask(t('tr_del'), { yes: 'del', danger: true })) return false;
        var sides = [{ b: b, e: e }].concat(other ? [other] : []);
        sides.forEach(function (s) {
          trashPut('entry', '⇄ ' + s.b.name + ' ' + money(s.e.amount), s.e, { bookId: s.b.id }, [], true);
          s.b.entries = s.b.entries.filter(function (x) { return x.id !== s.e.id; });
        });
        var recs = state.trash.slice(0, sides.length);
        save(); renderAll();
        toast(t('deleted_toast', { n: t('transfer') }), { label: t('undo'), run: function () { recs.forEach(trashRestore); save(); renderAll(); toast(t('restored_item')); } });
      } : null });
  }
  $('toTransfer').addEventListener('click', function () { $('cancelEntry').click(); editTransfer(null, book()); });

  /* ---------- repeating entries: the app asks on the day, nothing is added by itself ---------- */
  function bookRef(b) { return b.sync ? b.sync.id : b.id; }
  function bookByRef(r) { return state.books.filter(function (b) { return b.id === r || (b.sync && b.sync.id === r); })[0] || null; }
  function repeatNext(r) { return L.repeatDate(r, r.n, CAL.get(r.cal)); }
  function repeatName(r) { return r.category || r.note || t(r.type === 'in' ? 'cash_in' : 'cash_out'); }
  function liveRepeats() { return state.repeats.filter(function (r) { return !r.x && bookByRef(r.bk); }); }
  function takeRepeat(r, add) {
    var b = bookByRef(r.bk), date = repeatNext(r), id = r.id + CAL.isoToDays(date);     // the same id on every phone: adding it on two phones gives one entry
    if (add && !byId(b.entries, id)) b.entries.push(L.sanitizeEntry({ id: id, type: r.type, amount: r.amount, date: date, time: stampTime(date), category: r.category, note: r.note, mode: r.mode, by: myName() }));
    r.n++; stampDebt(r);
    save(); renderAll();
    toast(t(add ? 'rp_added' : 'rp_skipped', { n: repeatName(r) }));
    if (add) budgetWarning(b, byId(b.entries, id), null);
  }
  function renderRepeats() {
    var box = $('repeatBox'), today = L.todayStr();
    box.textContent = '';
    var due = liveRepeats().filter(function (r) { return repeatNext(r) <= today && canAdd(bookByRef(r.bk)); }).sort(function (a, b) { return repeatNext(a) < repeatNext(b) ? -1 : 1; });
    box.hidden = !due.length;
    if (!due.length) return;
    box.appendChild(el('b', null, '🔁 ' + t('rp_due')));
    due.slice(0, 6).forEach(function (r) {
      var row = el('div', 'rprow'), tx = el('div', 'rptx');
      tx.appendChild(el('b', null, repeatName(r)));
      tx.appendChild(el('span', 'rpamt ' + (r.type === 'in' ? 'pin' : 'pout'), (r.type === 'in' ? '+' : '−') + money(r.amount)));
      tx.appendChild(el('small', 'muted', bookByRef(r.bk).name + ' · ' + fmtDate(repeatNext(r))));
      row.appendChild(tx);
      row.appendChild(btn(t('rp_add'), 'primary', function () { takeRepeat(r, true); }));
      row.appendChild(btn(t('rp_skip'), '', function () { takeRepeat(r, false); }));
      box.appendChild(row);
    });
  }
  function everyOptions() { return [{ value: 'week', label: t('rp_week') }, { value: 'month', label: t('rp_month') }, { value: 'year', label: t('rp_year') }]; }
  function repeatsOf(b) { return liveRepeats().filter(function (r) { return bookByRef(r.bk) === b; }); }
  function repeatList(b) {
    var list = repeatsOf(b);
    if (!list.length) { toast(t('rp_none')); return; }
    actionSheet('🔁 ' + t('rp_title') + ' – ' + b.name, list.map(function (r) {
      return { label: repeatName(r) + ' · ' + money(r.amount) + ' · ' + t('rp_' + r.every) + ' · ' + fmtDate(repeatNext(r)), run: function () { editRepeat(r); } };
    }));
  }
  function editRepeat(r) {
    openForm({ title: '🔁 ' + repeatName(r), fields: [{ key: 'amount', label: t('amount'), type: 'number', value: r.amount, required: true, min: 0.01 }, { key: 'category', label: t('category'), type: 'text', value: r.category, max: 40 },
      { key: 'note', label: t('remark'), type: 'text', value: r.note, max: 80 }, { key: 'every', label: t('rp_title'), type: 'select', options: everyOptions(), value: r.every }, { key: 'next', label: t('rp_next'), type: 'date', value: repeatNext(r), required: true }],
      onSubmit: function (v) {
        if (!L.isDate(v.next) || !(L.round2(v.amount) > 0)) return t('required');
        if (v.every !== r.every || v.next !== repeatNext(r)) { r.start = v.next; r.n = 0; r.cal = state.settings.calendar; }
        r.every = v.every; r.amount = L.round2(v.amount); r.category = v.category.slice(0, 40); r.note = v.note;
        stampDebt(r); save(); renderAll();
        return null;
      },
      onDelete: async function () {
        if (!await window.CBAsk.ask(t('rp_stop'), { yes: 'stop', danger: true })) return false;
        state.repeats = state.repeats.map(function (x) { return x.id === r.id ? stampDebt({ id: r.id, u: r.u, x: 1 }) : x; });
        save(); renderAll();
      } });
  }

  /* ---------- monthly budgets ---------- */
  function budgetName(n) { return n === '*' ? t('bg_all') : n; }
  function renderBudgets() {
    var b = book(), box = $('budgetList'), list = L.budgetStatus(b, ui.month, cal());
    box.textContent = '';
    if (!list.length) box.appendChild(el('p', 'muted small', t('bg_none')));
    list.forEach(function (x) {
      var row = el('div', 'bgrow' + (x.pct >= 100 ? ' over' : x.pct >= 80 ? ' near' : '')), head = el('div', 'bghead'), bar = el('div', 'bgbar'), i = el('i');
      head.appendChild(el('b', null, budgetName(x.name))); head.appendChild(el('span', null, plain(x.spent) + ' / ' + plain(x.limit)));
      i.style.width = Math.min(100, x.pct) + '%'; bar.appendChild(i);
      row.appendChild(head); row.appendChild(bar);
      row.appendChild(el('small', 'muted', x.pct + '% · ' + (x.left >= 0 ? t('bg_left', { a: money(x.left) }) : t('bg_over', { a: money(-x.left) }))));
      box.appendChild(row);
    });
    $('budgetSet').hidden = !!(b.sync && b.sync.role !== 'owner');
  }
  $('budgetSet').addEventListener('click', function () {
    var b = book(), names = {}, count = {};
    Object.keys(b.budgets || {}).forEach(function (k) { if (k !== '*') names[k.toLowerCase()] = k; });
    b.entries.forEach(function (e) { if (e.type === 'out' && !e.tr && e.category) { var k = e.category.toLowerCase(); names[k] = names[k] || e.category; count[k] = (count[k] || 0) + 1; } });
    var keys = Object.keys(names).sort(function (x, y) { return ((b.budgets || {})[names[y]] ? 1 : 0) - ((b.budgets || {})[names[x]] ? 1 : 0) || (count[y] || 0) - (count[x] || 0); }).slice(0, 25);
    var fields = [{ type: 'note', text: t('bg_note') }, { key: 'all', label: t('bg_all'), type: 'number', value: (b.budgets || {})['*'] || '', min: 0, noCalc: true }];
    keys.forEach(function (k, i) { fields.push({ key: 'c' + i, label: names[k], type: 'number', value: (b.budgets || {})[names[k]] || '', min: 0, noCalc: true }); });
    fields.push({ key: 'nn', label: t('bg_new'), type: 'text', value: '', max: 40 }, { key: 'na', label: t('bg_new_amt'), type: 'number', value: '', min: 0, noCalc: true });
    openForm({ title: t('budget') + ' – ' + b.name, focus: false, fields: fields, onSubmit: function (v) {
      var o = { '*': v.all };
      keys.forEach(function (k, i) { o[names[k]] = v['c' + i]; });
      if (v.nn && v.na > 0) o[names[v.nn.toLowerCase()] || v.nn] = v.na;
      b.budgets = L.sanitizeBudgets(o);
      save(); renderAll();
      return null;
    } });
  });
  /* after saving: say so when this entry brought a budget to 80 % or over its limit */
  function budgetWarning(b, e, prev) {
    if (!e || e.type !== 'out' || e.tr) return;
    var m = cal().monthKey(e.date), hit = null;
    if (m !== cal().monthKey(L.todayStr())) return;
    L.budgetStatus(b, m, cal()).forEach(function (x) {
      if (x.name !== '*' && x.name.toLowerCase() !== e.category.toLowerCase()) return;
      var before = x.spent - e.amount + (prev && prev.type === 'out' && cal().monthKey(prev.date) === m && (x.name === '*' || prev.category.toLowerCase() === x.name.toLowerCase()) ? prev.amount : 0);
      if (x.spent > x.limit || (x.pct >= 80 && before / x.limit < 0.8)) { if (!hit || x.pct > hit.pct) hit = x; }
    });
    if (hit) toast('⚠️ ' + t('budget') + ' – ' + budgetName(hit.name) + ': ' + (hit.left < 0 ? t('bg_over', { a: money(-hit.left) }) : t('bg_left', { a: money(hit.left) })));
  }

  /* ---------- debts: a running account per person (kept apart from the cash books) ---------- */
  /* ---------- bank accounts of people (banks.js) ---------- */
  var BK = window.CBBanks; BK.texts(window.CB_I18N);
  var bank = BK.ui({ el: el, btn: btn, t: t, toast: toast, fmtDate: fmtDate, today: L.todayStr, newId: L.newId, dismiss: dismiss, list: function () { return state.accts; },
    put: function (a) { var old = byId(state.accts, a.id); a.u = old ? old.u : 1; stampDebt(a); if (old) state.accts = state.accts.map(function (x) { return x.id === a.id ? a : x; }); else state.accts.push(a); save(); renderAll(); },
    drop: function (a) { state.accts = state.accts.map(function (x) { return x.id === a.id ? stampDebt({ id: x.id, u: x.u, x: 1 }) : x; }); save(); renderAll(); } });
  bank.of = function (p) { return BK.of(state.accts, p); }; bank.ref = BK.ref; bank.label = BK.label;
  /* the name was changed: the accounts go with it */
  bank.renamed = function (w, name) { state.accts.forEach(function (a) { if (!a.x && a.w === w) { a.name = name; a.who = BK.key(name); stampDebt(a); } }); };
  function accountsRenamed(from, name) { state.accts.forEach(function (a) { if (!a.x && !a.w && a.who === from) { a.name = name; a.who = BK.key(name); stampDebt(a); } }); }
  $('myAccts').addEventListener('click', function () { bank.manage({ me: true }); });
  function people() { return L.debtPeople(state.debts, L.todayStr()); }
  function personOf(key) { return people().filter(function (p) { return p.key === key; })[0] || null; }
  function debtById(id) { return byId(state.debts, id); }
  function stampDebt(d) { d.u = Math.max(Date.now(), (d.u || 0) + 1); return d; }
  function entryAnywhere(id) {
    for (var i = 0; id && i < state.books.length; i++) { var e = byId(state.books[i].entries, id); if (e) return { b: state.books[i], e: e }; }
    return null;
  }
  /* a restored backup replaces the debts on the other phones too */
  function restoredDebts(next) {
    var have = {}, now = Date.now();
    next.debts.forEach(function (d) { have[d.id] = 1; d.u = now; });
    state.debts.forEach(function (d) { if (!have[d.id]) next.debts.push({ id: d.id, u: now, x: 1 }); });
    have = {};
    next.repeats.forEach(function (d) { have[d.id] = 1; d.u = now; });
    var ha = {}; next.accts.forEach(function (d) { ha[d.id] = 1; d.u = now; }); state.accts.forEach(function (d) { if (!ha[d.id]) next.accts.push({ id: d.id, u: now, x: 1 }); });
    state.repeats.forEach(function (d) { if (!have[d.id]) next.repeats.push({ id: d.id, u: now, x: 1 }); });
    window.CBLab.restored(state.labour, next.labour);
  }
  /* a cash entry that belongs to a debt record was edited in its book */
  function debtFromEntry(e) {
    state.debts.forEach(function (d) {
      if (d.x || d.entryId !== e.id) return;
      if (d.amount === e.amount && d.date === e.date && d.time === e.time && (!d.mode || d.mode === e.mode) && d.acc === e.acc && (d.type === 'got') === (e.type === 'in')) return;
      d.amount = e.amount; d.date = e.date; d.time = e.time; d.parts = L.fitParts(d.parts, d.amount); d.mode = e.mode; d.acc = e.acc; d.type = e.type === 'in' ? 'got' : 'gave'; stampDebt(d);
    });
  }
  function owesText(p) { return p.net > 0 ? t('d_owes_me') : p.net < 0 ? t('d_i_owe') : t('d_settled'); }
  function dueText(p) { return p.due ? dueWords(p.due) : ''; }

  /* days until (or after) the pay-back date, in words */
  function dueWords(due) {
    var n = Math.round((new Date(due + 'T00:00:00Z') - new Date(L.todayStr() + 'T00:00:00Z')) / 86400000);
    return n < -1 ? t('d_late_n', { n: -n }) : n === -1 ? t('d_late1') : !n ? t('d_today') : n === 1 ? t('d_tomorrow') : t('d_in', { n: n });
  }
  function nextMonth(d) { return L.repeatDate({ every: 'month', start: d }, 1, cal()); }

  function amountBox(v, on) {
    var w = el('div', 'amtrow'), i = document.createElement('input'), c = btn('', 'calcbtn', function () { openCalculator(i.value, function (x) { i.value = x; i.dispatchEvent(new Event('input', { bubbles: true })); }); });
    i.type = 'number'; i.step = '0.01'; i.min = '0.01'; i.inputMode = 'decimal'; i.placeholder = t('amount'); i.setAttribute('aria-label', t('amount')); i.className = 'damount'; i.value = v; i.addEventListener('input', on);
    c.innerHTML = CALC_SIGN; c.title = 'Calculator'; c.setAttribute('aria-label', 'Calculator'); w.appendChild(i); w.appendChild(c); return { node: w, input: i };
  }
  /* rec: record to change, or null; pre: { person: account, type, pay: true for "paid back" }.  The form itself is in debts.js */
  function editDebt(rec, pre) {
    pre = pre || {};
    var writable = state.books.filter(canAdd);
    window.CBDebts.form({ L: L, el: el, btn: btn, t: t, money: money, fmtDate: fmtDate, debts: state.debts, bank: bank, entry: entryAnywhere, owes: owesText,
      books: writable.map(function (b) { return { id: b.id, name: b.name }; }), book: canAdd(book()) ? book().id : writable.length ? writable[0].id : '',
      when: whenField, pickDate: pickDate, nextMonth: nextMonth, cal: cal, photos: function (box, st) { photoWidget(box, st, null, true); }, commit: commitPhotos, rollback: rollbackPhotos, dismiss: dismiss,
      amount: amountBox,
      phoneBook: hasPhoneBook ? pickFromPhone : null,
      groups: function () {
        var seen = {}, last = function (p) { return p.records[p.records.length - 1].d.u; }, all = people().sort(function (a, b) { return last(b) - last(a); });
        all.forEach(function (p) { seen[p.key] = 1; });
        function row(p) { return { name: p.name, phone: p.phone, info: p.net ? money(Math.abs(p.net)) : '', cls: p.net > 0 ? 'in' : p.net < 0 ? 'out' : '' }; }
        var ct = state.contacts.filter(function (c) { var k = L.personKey(c.name); if (seen[k]) return false; seen[k] = 1; return true; }).sort(function (a, b) { return a.name.localeCompare(b.name); });
        return [[t('d_with'), all.filter(function (p) { return p.net; }).map(row)], [t('d_settled'), all.filter(function (p) { return !p.net; }).map(row)], [t('d_contacts'), ct.map(function (c) { return { name: c.name, phone: c.phone }; })]];
      },
      save: saveDebt, remove: function (r) { return deleteDebts([r], t('d_del_one')); }
    }, { rec: rec, person: pre.person || null, type: pre.type, pay: pre.pay });
  }
  function saveDebt(v) {
    var rec = v.rec, link = rec ? entryAnywhere(rec.entryId) : null, known = personOf(L.personKey(v.person)), name = known ? known.name : v.person;      // "ali" and "Ali" are one account
    var phone = v.phone || (known ? known.phone : ''), ct = state.contacts.filter(function (c) { return L.personKey(c.name) === L.personKey(name); })[0];
    var d = L.sanitizeDebt({ id: rec ? rec.id : L.newId(), u: rec ? rec.u : 1, person: name, phone: phone, type: v.type, amount: v.amount, date: v.date, time: v.time, due: v.due, parts: v.parts, mode: v.mode, acc: v.acc, note: v.note, photos: v.photos, entryId: rec ? rec.entryId : 0 });
    if (!d) return t('required');
    function cash(b, x) {        // the entry in the book for a debt record
      var e = L.sanitizeEntry({ id: L.newId(), type: x.type === 'got' ? 'in' : 'out', amount: x.amount, date: x.date, time: x.time, category: t('debts'), note: x.note, party: name, contactId: ct ? ct.id : 0, by: myName(), mode: x.mode || 'cash', acc: x.acc, photos: [] });
      b.entries.push(e); x.entryId = e.id;
    }
    if (link) {
      if (!canChange(link.b, link.e)) return rightsNote(link.b);
      link.e.type = d.type === 'got' ? 'in' : 'out'; link.e.amount = d.amount; link.e.date = d.date; link.e.time = d.time; link.e.mode = d.mode; link.e.acc = d.acc;
      if (L.personKey(rec.person) !== L.personKey(name)) { link.e.party = name; link.e.contactId = ct ? ct.id : 0; }
    } else {
      d.entryId = 0;
      var b = v.book ? bookById(v.book) : null;
      if (b) {
        v.fix.forEach(function (id) { var x = debtById(id); if (x && !x.x && !x.entryId) { cash(b, x); stampDebt(x); } });
        cash(b, d);
      }
    }
    stampDebt(d);
    if (rec) state.debts = state.debts.map(function (x) { return x.id === rec.id ? d : x; }); else state.debts.push(d);
    ui.person = L.personKey(name);
    save(); renderAll();
    return null;
  }
  /* a later pay-back date for what is late, or else for what is due next (for everything open when nothing has a date) */
  function moreTime(p) {
    var today = L.todayStr(), pickFrom = p.open.filter(function (o) { return p.overdue ? o.due && o.due < today : p.due ? o.due === p.due : true; });
    var from = p.due && p.due > today ? p.due : today;
    /* parts that come after the ones to move: move only these, or the later ones too? */
    var ids = {}, later = false; pickFrom.forEach(function (o) { if (o.part !== undefined && ids[o.id] === undefined) ids[o.id] = o.part; });
    p.open.forEach(function (o) { if (o.part !== undefined && ids[o.id] !== undefined && pickFrom.indexOf(o) < 0) later = true; });
    function set(due) {
      if (!later) { move(due, false); return; }
      actionSheet(t('d_more_time_q') + ': ' + fmtDate(due), [{ label: t('d_only_this'), run: function () { move(due, false); } }, { label: t('d_and_after'), run: function () { move(due, true); } }]);
    }
    function move(due, all) {
      var seen = {}, old = [];
      pickFrom.forEach(function (o) {
        var d = debtById(o.id); if (!seen[d.id]) { seen[d.id] = 1; old.push([d.id, d.due, clone(d.parts || [])]); }
        if (o.part === undefined) d.due = due;
        else if (!all) d.parts[o.part].d = due;
        else if (o.part === ids[o.id]) d.parts = L.shiftParts(d.parts, o.part, due, cal());
      });
      old.forEach(function (x) { var d = debtById(x[0]); d.parts = L.fitParts(d.parts, d.amount); if (d.parts.length) d.due = d.parts[0].d; stampDebt(d); });
      save(); renderAll();
      toast(t('d_moved', { d: fmtDate(due) }), { label: t('undo'), run: function () { old.forEach(function (x) { var d = debtById(x[0]); if (d && !d.x) { d.due = x[1]; d.parts = L.fitParts(x[2], d.amount); stampDebt(d); } }); save(); renderAll(); } });
    }
    actionSheet(t('d_more_time_q'), [['d_w1', L.addDaysStr(from, 7)], ['d_w2', L.addDaysStr(from, 14)], ['d_m1', nextMonth(from)]].map(function (x) {
      return { label: t(x[0]) + ' · ' + fmtDate(x[1]), run: function () { set(x[1]); } };
    }).concat([{ label: '📅 ' + t('d_other_date'), run: function () { pickDate(t('d_more_time_q'), L.addDaysStr(from, 7), set); } }]));
  }
  /* ---------- labour (screens in labour.js, counting in lablogic.js) ---------- */
  function labLive(l) { return Object.keys(l.r).filter(function (id) { return !l.r[id].x; }).length; }
  var PAY_NOTIF = 'cashbook.paynotif.v1'; function payNotifOn() { try { return Store.getItem(PAY_NOTIF) !== '0'; } catch (e) { return true; } }
  var labour = window.CBLabour({ L: L, el: el, btn: btn, t: t, money: money, setVal: setVal, fmtDate: fmtDate, fmtTime: fmtTime, box: $('view-labour'), cal: cal, toast: toast, buzz: buzz, actionSheet: actionSheet, pickDate: pickDate, when: whenField, amount: amountBox, dismiss: dismiss,
    state: function () { return state; }, save: save, renderAll: renderAll, myName: myName, safeName: safeName, pdfMenu: pdfMenu, excel: saveWorkbook, phoneBook: hasPhoneBook ? pickFromPhone : null,
    sites: function () { return window.__sites || null; }, bank: bank, pref: function (k) { return uiPrefs()[k]; }, setPref: setUi, photoState: function () { return newPhotoState([]); }, photos: function (box, st) { photoWidget(box, st, null, true); }, commit: commitPhotos, rollback: rollbackPhotos, thumbs: thumbsOnly,
    copyPhotos: function (ids) { return ids.map(function (id) { var n = L.newId(); photoData(id).then(function (d) { if (d) return window.CBPhotos.put(n, d); }); return n; }); },
    remind: window.AndroidBridge && window.AndroidBridge.setNotifications ? { on: payNotifOn, ok: function () { try { return !payNotifOn() || window.AndroidBridge.notificationsAllowed(); } catch (e) { return true; } }, set: function (v) { try { Store.setItem(PAY_NOTIF, v ? '1' : '0'); } catch (e) { /* ignore */ } if (v) { try { window.AndroidBridge.requestNotificationPermission(); } catch (e) { /* ignore */ } } renderAll(); } } : null, call: function (ph, n) { var x = ph.replace(/[^+0-9]/g, ''); if (x) actionSheet(n, [{ label: '📞 ' + ph, run: function () { var a = document.createElement('a'); a.href = 'tel:' + x; document.body.appendChild(a); a.click(); a.remove(); } }]); },
    foreign: function () { return !!(window.__debtsForeign && window.__debtsForeign()); }, claim: function () { $('debtClaim').click(); },
    books: function () { return state.books.filter(canAdd); }, current: function () { return canAdd(book()) ? book().id : ''; }, bookByRef: bookByRef, bookRef: function (id) { return bookRef(bookById(id)); }, entry: entryAnywhere, canChange: function (x) { return canChange(x.b, x.e); }, rights: rightsNote,
    newBook: function (name) { var id = 'b' + L.newId(); state.books.push({ id: id, name: name.slice(0, 40), businessId: state.business || '', updated: L.todayStr(), entries: [] }); return id; },
    cash: function (bookId, x) {
      var b = bookById(bookId), e = b && canAdd(b) ? L.sanitizeEntry({ id: L.newId(), type: 'out', amount: x.amount, date: x.date, time: x.time, category: t('lb_cat'), note: x.note.slice(0, 80), party: x.party || '', contactId: 0, by: myName(), mode: x.mode || 'cash', acc: x.acc, photos: x.photos }) : null;
      if (!e) return 0; b.entries.push(e); return e.id;
    },
    removeEntry: function (id) { var x = entryAnywhere(id); if (x && canChange(x.b, x.e)) { x.b.entries = x.b.entries.filter(function (e) { return e.id !== id; }); deletePhotoIds(x.e.photos); } }
  });
  /* returns false when the user changed their mind */
  async function deleteDebts(list, question) {
    if (!await window.CBAsk.ask(question, { yes: 'del', danger: true })) return false;
    var links = list.map(function (d) { return entryAnywhere(d.entryId); }).filter(function (x) { return x && canChange(x.b, x.e); });
    var withCash = links.length > 0 && await window.CBAsk.ask(t('d_del_cash', { n: links.length }), { yes: 'delThem', danger: true, no: 'keep' }), old = list.map(clone);
    if (withCash) links.forEach(function (x) { x.b.entries = x.b.entries.filter(function (e) { return e.id !== x.e.id; }); });
    var ids = {};
    list.forEach(function (d) { ids[d.id] = 1; });
    state.debts = state.debts.map(function (d) { return ids[d.id] ? stampDebt({ id: d.id, u: d.u, x: 1 }) : d; });
    if (ui.person && !personOf(ui.person)) ui.person = '';
    save(); renderAll();
    toast(t('deleted_toast', { n: list.length > 1 ? list[0].person : money(list[0].amount) }), { label: t('undo'), run: function () {
      old.forEach(function (o) { var cur = debtById(o.id); o.u = cur ? cur.u : o.u; stampDebt(o); state.debts = state.debts.map(function (d) { return d.id === o.id ? o : d; }); });
      if (withCash) links.forEach(function (x) { var b = bookById(x.b.id); if (b && !byId(b.entries, x.e.id)) b.entries.push(x.e); });
      save(); renderAll(); toast(t('restored_item'));
    } });
    var ph = entryPhotoIds(old);
    if (ph.length) setTimeout(function () { var used = allPhotoIds(); deletePhotoIds(ph.filter(function (id) { return used.indexOf(id) < 0; })); }, 9000);      // when Undo is gone
    return true;
  }

  function debtSort() { var s = uiPrefs().debtSort; return ['due', 'amount', 'name', 'new'].indexOf(s) >= 0 ? s : 'due'; }
  function renderDebts() {
    var list = people(), me = 0, they = 0, late = 0;
    list.forEach(function (p) { if (p.net > 0) they = L.round2(they + p.net); else me = L.round2(me - p.net); if (p.level === 'overdue') late++; });
    $('debtBadge').hidden = !late; $('debtBadge').textContent = late;
    syncDebtReminders(list);
    var one = ui.person ? list.filter(function (p) { return p.key === ui.person; })[0] : null;
    if (!one) ui.person = '';
    $('debtHome').hidden = !!one; $('debtPerson').hidden = !one; document.body.classList.toggle('debt-person', !!one);
    if (one) { renderPerson(one); return; }
    setVal($('dThey'), money(they)); setVal($('dMe'), money(me));
    var fg = !!(window.__debtsForeign && window.__debtsForeign());
    $('debtForeign').hidden = !fg;
    Array.prototype.forEach.call(document.querySelectorAll('#debtTabs button'), function (b) { b.classList.toggle('on', b.getAttribute('data-d') === ui.debtShow); });
    var q = ui.debtQ.trim().toLowerCase();
    var shown = list.filter(function (p) {
      if (q && (p.name + ' ' + p.phone).toLowerCase().indexOf(q) < 0) return false;
      return ui.debtShow === 'late' ? p.level === 'overdue' : ui.debtShow === 'done' ? !p.net : ui.debtShow === 'they' ? p.net > 0 : ui.debtShow === 'me' ? p.net < 0 : !!p.net;
    }).sort(function (a, b) {
      var s = debtSort(), byName = a.name.localeCompare(b.name), byAmt = Math.abs(b.net) - Math.abs(a.net);
      if (s === 'name') return byName;
      if (s === 'amount') return byAmt || byName;
      if (s === 'new') { var m = a.records[a.records.length - 1].d, n = b.records[b.records.length - 1].d; return L.byWhen(n, m); }
      if (a.net && b.net) return !a.due === !b.due ? (a.due < b.due ? -1 : a.due > b.due ? 1 : byAmt || byName) : a.due ? -1 : 1;
      var r = { overdue: 0, soon: 1 }, x = a.level in r ? r[a.level] : 2, y = b.level in r ? r[b.level] : 2;
      return x - y || byAmt || byName;
    });
    var ul = $('debtList');
    ul.textContent = '';
    shown.forEach(function (p) {
      var li = el('li', 'item'), meta = el('div', 'meta'), right = el('div', 'amtcol');
      li.tabIndex = 0; li.setAttribute('role', 'button');
      li.appendChild(el('span', 'ico ' + (p.net < 0 ? 'out' : 'in'), p.name.charAt(0).toUpperCase()));
      meta.appendChild(el('div', 'title', p.name));
      meta.appendChild(el('div', 'detail' + (p.level === 'overdue' ? ' late' : ''), dueText(p) || p.phone || fmtDate(p.records[p.records.length - 1].d.date)));
      li.appendChild(meta);
      right.appendChild(el('span', 'amt ' + (p.net < 0 ? 'out' : 'in'), money(Math.abs(p.net))));
      right.appendChild(el('small', 'runbal', owesText(p)));
      li.appendChild(right);
      var open = function () { ui.person = p.key; renderDebts(); window.scrollTo(0, 0); };
      li.addEventListener('click', open);
      li.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') open(); });
      ul.appendChild(li);
    });
    $('debtEmpty').hidden = shown.length > 0;
    $('debtEmpty').textContent = list.length ? t('d_none_here') : t('d_empty');
    $('debtSharePdf').hidden = !list.some(function (p) { return p.net; });
    $('debtTools').hidden = list.length < 2 && !ui.debtQ; $('debtSort').lastElementChild.textContent = t('d_sort_' + debtSort());
    $('debtTabs').hidden = !list.length;
    $('debtMoreBtn').hidden = $('debtSharePdf').hidden && $('debtNotif').hidden;
    $('dTheyCard').classList.toggle('on', ui.debtShow === 'they'); $('dMeCard').classList.toggle('on', ui.debtShow === 'me');
  }

  /* the parts of a debt in short: how many are paid, then the next three */
  function partLines(box, parts) {
    var paid = parts.filter(function (x) { return !x.left; }).length, open = parts.filter(function (x) { return x.left; });
    if (paid || !open.length) box.appendChild(el('div', 'detail paid', '✓ ' + t('d_parts_paid', { a: paid, b: parts.length })));
    open.slice(0, 3).forEach(function (x) { var l = el('div', 'detail part' + (x.d < L.todayStr() ? ' late' : '')); l.appendChild(el('span', null, fmtDate(x.d) + ' · ' + dueWords(x.d))); l.appendChild(el('b', null, money(x.left))); box.appendChild(l); });
    if (open.length > 3) box.appendChild(el('div', 'detail', t('d_parts_more', { n: open.length - 3 })));
  }
  function renderPerson(p) {
    $('dpName').textContent = p.name; $('dpPhone').textContent = p.phone;
    setVal($('dpNet'), money(Math.abs(p.net))); $('dpOwes').textContent = owesText(p);
    $('dpCard').className = 'card balance' + (p.net < 0 ? ' iowe' : '');
    $('dpDue').textContent = p.due ? dueWords(p.due) + (p.overdue && p.overdue !== Math.abs(p.net) ? ': ' + money(p.overdue) : '') + ' · ' + fmtDate(p.due) : '';
    $('dpPaid').hidden = !p.net; $('dpPaid').className = 'block dppaid ' + (p.net < 0 ? 'mine' : ''); $('dpPaid').lastElementChild.textContent = t(p.net < 0 ? 'd_i_paid' : 'd_paid_back');
    $('dpTime').hidden = !p.net; $('dpTimeTx').textContent = t(p.due ? 'd_more_time' : 'd_set_due');
    $('dpDue').hidden = !$('dpDue').textContent;
    var num = p.phone.replace(/[^+0-9]/g, '');
    $('dpCall').hidden = !num; if (num) $('dpCall').href = 'tel:' + num;
    $('dpRemind').hidden = !(p.net > 0);
    var ul = $('dpList'), open = {};
    ul.textContent = '';
    p.open.forEach(function (o) { open[o.id] = o; });
    p.records.slice().reverse().forEach(function (r) {
      var d = r.d, li = el('li', 'item'), meta = el('div', 'meta'), right = el('div', 'amtcol'), link = entryAnywhere(d.entryId);
      li.tabIndex = 0; li.setAttribute('role', 'button');
      li.appendChild(el('span', 'ico ' + (d.type === 'got' ? 'in' : 'out'), d.type === 'got' ? '\u2193' : '\u2191'));
      meta.appendChild(el('div', 'title', t(d.type === 'got' ? 'd_got' : 'd_gave')));
      meta.appendChild(el('div', 'detail', [fmtWhen(d), d.acc ? '🏦 ' + BK.label(d.acc) : '', d.note, link ? '📒 ' + link.b.name : ''].filter(Boolean).join(' · ')));
      if (r.left !== undefined && r.left < d.amount) meta.appendChild(el('div', 'detail paid', r.left ? t('d_paid_of', { a: money(L.round2(d.amount - r.left)), b: money(d.amount) }) : '✓ ' + t('d_paid_full')));
      if (!r.parts && d.due && open[d.id]) meta.appendChild(el('div', 'detail' + (d.due < L.todayStr() ? ' late' : ''), dueWords(d.due) + ' · ' + fmtDate(d.due)));
      thumbsOnly(meta, d.photos);
      li.appendChild(meta);
      right.appendChild(el('span', 'amt ' + (d.type === 'got' ? 'in' : 'out'), money(d.amount)));
      right.appendChild(el('small', 'runbal', t('bal_short') + ' ' + money(r.balance)));
      li.appendChild(right);
      if (r.parts) { var pbx = el('div', 'partbox'); partLines(pbx, r.parts); li.appendChild(pbx); }
      var edit = function () { editDebt(d); };
      li.addEventListener('click', edit);
      li.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') edit(); });
      ul.appendChild(li);
    });
  }

  function payTo() { var a = bank.of({ me: true })[0]; return a ? '\n' + t('bk_pay_to', { b: BK.short(a.bank), a: a.no, n: a.own || myName() }).replace(/[,፣]\s*$/, '') : ''; }
  /* message to someone who owes me: WhatsApp or SMS, opened with the text ready; the user sends it */
  function remindPerson(p) {
    var text = t('d_msg', { n: p.name, a: money(p.net), d: p.due ? ' (' + t('due_date') + ' ' + fmtDate(p.due) + ')' : '' }) + payTo() + (myName() ? '\n' + myName() : '');
    var num = p.phone.replace(/[^+0-9]/g, '');
    var intl = num.charAt(0) === '+' ? num.slice(1) : num.indexOf('00') === 0 ? num.slice(2) : num.charAt(0) === '0' ? '251' + num.slice(1) : num;   // 09... is an Ethiopian number
    function go(url) { var a = document.createElement('a'); a.href = url; if (!window.AndroidBridge && /^https/.test(url)) a.target = '_blank'; document.body.appendChild(a); a.click(); a.remove(); }
    var B = window.AndroidBridge, share = B && B.shareText ? function () { B.shareText(text, ''); } : navigator.share ? function () { navigator.share({ text: text }).catch(function () { /* closed */ }); } : null;
    var has = num.replace(/\D/g, '').length >= 7;
    actionSheet(t('d_remind') + ' – ' + p.name, (share ? [{ label: '📤 ' + t('d_share'), run: share }] : []).concat(!has ? [{ label: '📞 ' + t('d_add_phone'), run: function () { editPerson(p); } }] : [
      { label: 'WhatsApp', run: function () { go('https://wa.me/' + intl + '?text=' + encodeURIComponent(text)); } },
      { label: 'SMS', run: function () { go('sms:' + num + '?body=' + encodeURIComponent(text)); } }
    ]));
  }

  /* statement of one person as report data; all = also the other cash entries with this person from every book */
  function personModel(p, all) {
    var sec = { title: t('d_account'), cols: [{ h: t('date'), w: 19 }, { h: t('details'), w: 32 }, { h: t('d_given'), w: 17, n: true }, { h: t('d_received'), w: 17, n: true }, { h: t('bal_short'), w: 17, n: true }],
      rows: p.records.map(function (r) {
        var d = r.d;
        return { cells: [fmtDate(d.date), { a: d.note || t(d.type === 'got' ? 'd_received' : 'd_given'), b: d.parts && d.parts.length ? t('d_in_parts') + ': ' + d.parts.length : d.due ? t('due_date') + ' ' + fmtDate(d.due) : '' }, d.type === 'gave' ? money(d.amount) : '', d.type === 'got' ? money(d.amount) : '', money(r.balance)] };
      }) };
    sec.rows.push({ bold: true, cells: [t('total'), '', money(p.gave), money(p.got), money(p.net)] });
    var sections = [sec], used = {}, pr = [];
    p.records.forEach(function (r) { (r.parts || []).forEach(function (x, i) { pr.push({ cells: [fmtDate(x.d), { a: t('d_part_n', { a: i + 1, b: r.parts.length }), b: r.d.note }, money(x.a), !x.left ? t('d_paid_full') : x.left < x.a ? t('d_still', { a: money(x.left) }) : x.d < L.todayStr() ? dueWords(x.d) : t('d_open')] }); }); });
    if (pr.length) sections.push({ title: t('d_in_parts'), cols: [{ h: t('due_date'), w: 22 }, { h: t('details'), w: 30 }, { h: t('amount'), w: 22, n: true }, { h: t('d_state'), w: 26 }], rows: pr });
    p.records.forEach(function (r) { used[r.d.entryId] = 1; });
    if (all) {
      var names = {}, rows = [], i = 0, o = 0;
      state.contacts.forEach(function (c) { names[c.id] = L.personKey(c.name); });
      L.rangeEntries(state, '', '', null).forEach(function (e) {
        if (e.tr || used[e.id] || (names[e.contactId] || L.personKey(e.party)) !== p.key) return;
        if (e.type === 'in') i += e.amount; else o += e.amount;
        rows.push({ cells: [{ a: fmtDate(e.date), b: fmtTime(e.time) }, { a: e.category || t(e.type === 'in' ? 'cash_in' : 'cash_out'), b: [e.book, e.note].filter(Boolean).join(' · ') }, e.type === 'in' ? money(e.amount) : '', e.type === 'out' ? money(e.amount) : ''] });
      });
      if (rows.length) {
        rows.push({ bold: true, cells: [t('total'), '', money(L.round2(i)), money(L.round2(o))] });
        sections.push({ title: t('d_other_cash'), cols: [{ h: t('date'), w: 19 }, { h: t('details'), w: 40 }, { h: t('cash_in'), w: 20, n: true }, { h: t('cash_out'), w: 20, n: true }], rows: rows });
      }
    }
    return { title: t('d_statement') + ' – ' + p.name, meta: [[t('d_person'), p.name + (p.phone ? ' · ' + p.phone : '')], [t('prepared'), fmtDate(L.todayStr()) + (myName() ? ' · ' + myName() : '')]],
      totals: [[t('d_given'), money(p.gave)], [t('d_received'), money(p.got)], [p.net < 0 ? t('d_is_owed', { n: p.name }) : t('d_owes', { n: p.name }), money(Math.abs(p.net)), p.net < 0 ? 'out' : 'in']],
      sections: sections, foot: 'CallaaBook · ' + p.name, lang: state.settings.lang, file: 'CallaaBook-' + safeName(p.name) + '-' + L.todayStr() };
  }
  /* everybody who owes or is owed */
  function debtsModel() {
    var list = people().filter(function (p) { return p.net; }).sort(function (a, b) { return b.net - a.net; }), they = 0, me = 0;
    list.forEach(function (p) { if (p.net > 0) they += p.net; else me -= p.net; });
    they = L.round2(they); me = L.round2(me);
    return { title: t('debts'), meta: [[t('prepared'), fmtDate(L.todayStr()) + (myName() ? ' · ' + myName() : '')]], totals: [[t('d_they_owe'), money(they), 'in'], [t('d_you_owe'), money(me), 'out'], [t('net'), money(L.round2(they - me))]],
      sections: [{ title: t('debts'), cols: [{ h: t('d_person'), w: 34 }, { h: t('due_date'), w: 20 }, { h: t('d_they_owe'), w: 20, n: true }, { h: t('d_you_owe'), w: 20, n: true }],
        rows: list.map(function (p) { return { cells: [{ a: p.name, b: p.phone }, p.due ? fmtDate(p.due) : '', p.net > 0 ? money(p.net) : '', p.net < 0 ? money(-p.net) : ''], color: ['', p.level === 'overdue' ? 'out' : '', 'in', 'out'] }; }).concat([{ bold: true, cells: [t('total'), '', money(they), money(me)] }]) }],
      foot: 'CallaaBook', lang: state.settings.lang, file: 'CallaaBook-debts-' + L.todayStr() };
  }
  function pdfMenu(title, model) {
    actionSheet(title, [
      { label: t('share_pdf'), run: function () { makePdf(function (n, b) { shareBinary(n, PDF_MIME, b); }, model()); } },
      { label: t('save_pdf'), run: function () { makePdf(function (n, b) { saveBinary(n, PDF_MIME, b); }, model()); } },
      { label: t('print'), run: function () { var m = model(); printDoc(m.title, window.CBPrint.reportHtml(m)); } }
    ]);
  }

  /* phone reminders (Android): 9:00 on the due day and the day before */
  var DEBT_NOTIF = 'cashbook.debtnotif.v1', debtNotifTimer = null;
  function debtNotifOn() { try { return Store.getItem(DEBT_NOTIF) === '1'; } catch (e) { return false; } }
  function syncDebtReminders(list) {
    if (!window.AndroidBridge || !window.AndroidBridge.setNotifications) return;
    clearTimeout(debtNotifTimer);
    debtNotifTimer = setTimeout(function () {
      var ev = [], now = Date.now();
      if (debtNotifOn()) list.forEach(function (p) {
        var by = {};
        p.open.forEach(function (o) { if (o.due) by[o.due] = L.round2((by[o.due] || 0) + o.left); });
        Object.keys(by).forEach(function (due) {
          [[due, 'd_nt_today'], [addDays(due, -1), 'd_nt_tomorrow']].forEach(function (x) {
            var k = x[0].split('-'), at = new Date(Number(k[0]), Number(k[1]) - 1, Number(k[2]), 9, 0, 0).getTime();
            if (at > now) ev.push({ at: at, title: t(x[1], { n: p.name }), text: owesText(p) + ': ' + money(by[due]) });
          });
        });
      });
      if (debtNotifOn()) liveRepeats().forEach(function (r) {
        var k = repeatNext(r).split('-'), at = new Date(Number(k[0]), Number(k[1]) - 1, Number(k[2]), 9, 0, 0).getTime();
        if (at > now) ev.push({ at: at, title: '🔁 ' + repeatName(r) + ': ' + money(r.amount), text: t('rp_due') + ' · ' + bookByRef(r.bk).name });
      });
      if (payNotifOn() && labour) labour.events().forEach(function (x) { var k = x.d.split('-'), at = new Date(Number(k[0]), Number(k[1]) - 1, Number(k[2]), 9, 0, 0).getTime(); if (at > now) ev.push({ at: at, title: x.title, text: x.text }); });
      ev.sort(function (a, b) { return a.at - b.at; });
      ev = ev.slice(0, 60); ev.forEach(function (e, i) { e.id = i + 1; });
      try { window.AndroidBridge.setNotifications(JSON.stringify(ev)); } catch (e) { /* reminders are optional */ }
    }, 800);
  }
  (function () {
    var box = $('debtNotif'), cb = $('debtNotifOn');
    if (!window.AndroidBridge || !window.AndroidBridge.requestNotificationPermission) { box.hidden = true; return; }
    function note() {
      var ok = true;
      try { ok = window.AndroidBridge.notificationsAllowed(); } catch (e) { /* ignore */ }
      $('debtNotifNote').textContent = cb.checked && !ok ? t('nt_blocked') : t('d_nt_note');
    }
    cb.checked = debtNotifOn();
    note();
    cb.addEventListener('change', function () {
      try { Store.setItem(DEBT_NOTIF, cb.checked ? '1' : '0'); } catch (e) { /* ignore */ }
      if (cb.checked) { try { window.AndroidBridge.requestNotificationPermission(); } catch (e) { /* ignore */ } }
      renderDebts(); setTimeout(note, 1500);
    });
    window.addEventListener('focus', note);
  })();

  Array.prototype.forEach.call(document.querySelectorAll('#debtTabs button'), function (b) { b.addEventListener('click', function () { ui.debtShow = b.getAttribute('data-d'); renderDebts(); }); });
  $('debtQ').addEventListener('input', function () { ui.debtQ = this.value; renderDebts(); });
  [['dTheyCard', 'they'], ['dMeCard', 'me']].forEach(function (x) {
    function go() { ui.debtShow = ui.debtShow === x[1] ? 'open' : x[1]; renderDebts(); }
    $(x[0]).addEventListener('click', go); $(x[0]).addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); go(); } });
  });
  $('debtSort').addEventListener('click', function () {
    actionSheet(t('d_sort'), ['due', 'amount', 'name', 'new'].map(function (k) { return { label: (debtSort() === k ? '✓ ' : '') + t('d_sort_' + k), run: function () { setUi('debtSort', k); renderDebts(); } }; }));
  });
  $('dpPaid').addEventListener('click', function () { var p = personOf(ui.person); editDebt(null, { person: p, type: p.net < 0 ? 'gave' : 'got', pay: true }); });
  $('dpTime').addEventListener('click', function () { moreTime(personOf(ui.person)); });
  $('debtMoreBtn').addEventListener('click', function () { openModal('debtMore'); });
  $('debtMoreClose').addEventListener('click', function () { closeModal('debtMore'); });
  $('debtMore').addEventListener('click', function (e) { if (e.target === this) closeModal('debtMore'); });
  $('debtSharePdf').addEventListener('click', function () { closeModal('debtMore'); pdfMenu(t('debts'), debtsModel); });
  $('debtClaim').addEventListener('click', async function () { if (await window.CBAsk.ask(t('d_claim_ask'), { yes: 'add' })) { window.__debtsClaim(); renderDebts(); } });
  $('dpBack').addEventListener('click', function () { ui.person = ''; renderDebts(); window.scrollTo(0, 0); });
  $('dpGave').addEventListener('click', function () { editDebt(null, { person: personOf(ui.person), type: 'gave' }); });
  $('dpGot').addEventListener('click', function () { editDebt(null, { person: personOf(ui.person), type: 'got' }); });
  $('dpRemind').addEventListener('click', function () {
    remindPerson(personOf(ui.person));
  });
  $('dpPdf').addEventListener('click', function () {
    var k = ui.person;
    actionSheet(t('d_statement'), [
      { label: t('d_st_debts'), run: function () { pdfMenu(t('d_statement'), function () { return personModel(personOf(k), false); }); } },
      { label: t('d_st_all'), run: function () { pdfMenu(t('d_statement'), function () { return personModel(personOf(k), true); }); } }
    ]);
  });
  function editPerson(p) {
    openForm({ title: t('d_edit_person'), fields: [{ key: 'name', label: t('d_person'), type: 'text', value: p.name, required: true, max: 60 }, { key: 'phone', label: t('phone'), type: 'text', value: p.phone, max: 30 }],
      onSubmit: async function (v) {
        var other = personOf(L.personKey(v.name));
        if (other && other.key !== p.key && !await window.CBAsk.ask(t('d_join', { n: other.name }), { yes: 'join' })) return '\u00a0';
        state.debts.forEach(function (d) {
          if (d.x) return;
          var k = L.personKey(d.person);
          if (k === p.key || (other && k === other.key)) { d.person = v.name; d.phone = v.phone; stampDebt(d); }
        });
        accountsRenamed(p.key, v.name);
        ui.person = L.personKey(v.name);
        save(); renderAll();
        return null;
      } });
  }
  $('dpMenu').addEventListener('click', function () {
    var p = personOf(ui.person);
    actionSheet(p.name, [
      { label: '🏦 ' + t('bk_accounts') + ' (' + bank.of({ name: p.name }).length + ')', run: function () { bank.manage({ name: p.name }); } },
      { label: t('d_edit_person'), run: function () { editPerson(p); } },
      { label: t('d_del_person'), danger: true, run: function () { deleteDebts(p.records.map(function (r) { return r.d; }), t('d_del_all', { n: p.name })); } }
    ]);
  });

  /* ---------- filters ---------- */
  $('q').addEventListener('input', function () { ui.q = this.value; renderEntries(); });
  $('typeFilter').addEventListener('change', function () { ui.type = this.value; renderEntries(); });
  $('fromDate').addEventListener('change', function () { ui.from = this.value; renderEntries(); });
  $('toDate').addEventListener('change', function () { ui.to = this.value; renderEntries(); });
  $('contactFilter').addEventListener('change', function () { ui.contactId = Number(this.value) || 0; renderEntries(); });
  $('modeFilter').addEventListener('change', function () { ui.mode = this.value; renderEntries(); });
  $('byFilter').addEventListener('change', function () { ui.by = this.value; renderEntries(); });
  $('catFilter').addEventListener('change', function () { ui.category = this.value; renderEntries(); });
  $('filterBtn').addEventListener('click', function () { $('filterPanel').hidden = !$('filterPanel').hidden; this.setAttribute('aria-expanded', String(!$('filterPanel').hidden)); });
  $('clearFilters').addEventListener('click', function () {
    ui.mode = ''; ui.by = ''; ui.category = ''; ui.contactId = 0;
    ui.q = ''; ui.type = 'all'; ui.from = ''; ui.to = '';
    $('q').value = ''; $('typeFilter').value = 'all'; $('fromDate').value = ''; $('toDate').value = '';
    renderEntries();
  });

  /* ---------- contacts ---------- */
  function myName() { try { return window.__myName ? window.__myName() : ''; } catch (e) { return ''; } }

  function fillContactSel(current) {
    var sel = $('contactSel');
    sel.textContent = '';
    sel.appendChild(option('', t('no_contact_opt')));
    state.contacts.slice().sort(function (a, c) { return a.name.localeCompare(c.name); }).forEach(function (c) {
      sel.appendChild(option(String(c.id), c.name + (c.phone ? ' · ' + c.phone : '')));
    });
    var users = appUsers().filter(function (u) {
      return !state.contacts.some(function (c) { return u.email && c.email && c.email.toLowerCase() === u.email.toLowerCase(); });
    });
    if (users.length) {
      var og = document.createElement('optgroup');
      og.label = t('app_users');
      users.forEach(function (u) { og.appendChild(option('u:' + u.uid, (u.name || u.email) + (u.name && u.email ? ' · ' + u.email : ''))); });
      sel.appendChild(og);
    }
    if (hasPhoneBook) sel.appendChild(option('__phone', t('phonebook_opt')));
    sel.value = current && byId(state.contacts, current) ? String(current) : '';
    sel._prev = sel.value;
    updateCallLink();
  }
  function updateCallLink() {
    var a = $('contactCall'), c = byId(state.contacts, Number($('contactSel').value) || 0);
    var num = c && c.phone ? c.phone.replace(/[^0-9+]/g, '') : '';
    a.hidden = !num;
    if (num) { a.href = 'tel:' + num; a.textContent = '📞 ' + t('call') + ' ' + c.name + ' · ' + c.phone; }
  }

  /* ---- phone book (Android contact picker; there is none in a plain browser) ---- */
  /* people who share a book with you (filled in by the sync code; remembered for offline use) */
  function appUsers() { try { return window.__appUsers ? window.__appUsers() : []; } catch (e) { return []; } }
  var hasPhoneBook = !!(window.AndroidBridge && typeof window.AndroidBridge.pickContact === 'function');
  var phonePick = null;
  function digits(v) { return String(v || '').replace(/\D/g, ''); }
  function pickFromPhone(done) { phonePick = done; window.AndroidBridge.pickContact(); }
  window.__onPhoneContact = function (name, phone) {
    var cb = phonePick; phonePick = null;
    if (!cb || !name) return;
    var d = digits(phone), found = null;
    if (d.length >= 7) state.contacts.forEach(function (c) { if (!found && digits(c.phone).slice(-9) === d.slice(-9)) found = c; });
    if (!found) {
      found = L.sanitizeContact({ id: L.newId(), name: name, phone: phone, kind: 'other' });
      if (!found) return;
      state.contacts.push(found);
      save(); renderAll();
    }
    cb(found);
  };

  $('modeSel').addEventListener('change', function () { if (entryAcct) entryAcct.fresh(); });
  $('contactSel').addEventListener('change', function () { setTimeout(function () { if (entryAcct) entryAcct.fresh(); }, 0); });
  $('contactSel').addEventListener('change', function () {
    var sel = this;
    if (sel.value === '__phone') {
      sel.value = sel._prev || '';
      pickFromPhone(function (c) { fillContactSel(c.id); });
      return;
    }
    if (sel.value.indexOf('u:') === 0) {
      var uid = sel.value.slice(2), u = appUsers().filter(function (x) { return x.uid === uid; })[0];
      sel.value = sel._prev || '';
      if (!u) return;
      var nc = L.sanitizeContact({ id: L.newId(), name: u.name || u.email, email: u.email, kind: 'other' });
      if (!nc) return;
      state.contacts.push(nc); save();
      fillContactSel(nc.id);
      return;
    }
    sel._prev = sel.value;
    updateCallLink();
    var c = byId(state.contacts, Number(sel.value));
  });

  /* ---------- businesses and staff ---------- */
  function renderBiz() {
    var P = $('bizPanel');
    P.textContent = '';
    P.appendChild(el('h2', null, t('businesses')));
    state.businesses.forEach(function (bz) {
      var card = el('div', 'bizcard');
      card.appendChild(el('h3', null, bz.name));
      var nb = state.books.filter(function (b) { return b.businessId === bz.id; }).length;
      card.appendChild(el('div', 'muted small', t('books') + ': ' + nb));
      if (!bz.staff.length) card.appendChild(el('p', 'muted small', t('no_staff')));
      bz.staff.forEach(function (m) {
        var r = el('button', 'staffrow');
        r.type = 'button';
        r.appendChild(el('span', 'avatar', m.name.charAt(0).toUpperCase()));
        var tx = el('span', 'stext');
        tx.appendChild(el('b', null, m.name));
        tx.appendChild(el('small', 'muted', [t('role_' + m.role), m.phone].filter(Boolean).join(' · ')));
        r.appendChild(tx);
        r.addEventListener('click', function () { editStaff(bz, m); });
        card.appendChild(r);
      });
      var row = el('div', 'btnrow');
      row.appendChild(btn(t('add_staff'), '', function () { editStaff(bz, null); }));
      row.appendChild(btn(t('rename_business'), '', function () { editBusiness(bz); }));
      card.appendChild(row);
      P.appendChild(card);
    });
    P.appendChild(btn(t('add_business'), 'block', function () { editBusiness(null); }));
    P.appendChild(el('p', 'muted small', t('staff_note')));
  }

  function editBusiness(bz) {
    openForm({
      title: bz ? t('rename_business') : t('add_business'),
      fields: [{ key: 'name', label: t('business_name'), type: 'text', value: bz ? bz.name : '', required: true, max: 40 }],
      onSubmit: function (v) {
        if (bz) bz.name = v.name.slice(0, 40);
        else {
          var nb = L.sanitizeBusiness({ id: 'biz' + L.newId(), name: v.name, staff: [] });
          state.businesses.push(nb);
          state.business = nb.id;
          var id = 'b' + L.newId();
          state.books.push({ id: id, name: nb.name, businessId: nb.id, entries: [] });
          state.current = id;
        }
        save(); renderAll();
        return null;
      },
      onDelete: bz ? async function () {
        if (!await window.CBAsk.ask(t('confirm_delete_business'), { yes: 'del', danger: true })) return false;
        state.books.forEach(function (b) { if (b.businessId === bz.id) b.businessId = ''; });
        state.businesses = state.businesses.filter(function (x) { return x.id !== bz.id; });
        if (state.business === bz.id) state.business = '';
        save(); renderAll();
        return true;
      } : null
    });
  }

  function editStaff(bz, m) {
    openForm({
      title: m ? t('edit_staff') : t('add_staff'),
      fields: [
        { key: 'name', label: t('staff_name'), type: 'text', value: m ? m.name : '', required: true },
        { key: 'phone', label: t('staff_phone'), type: 'text', value: m ? m.phone : '', max: 30 },
        { key: 'role', label: t('staff_role'), type: 'select', options: L.STAFF_ROLES.map(function (r) { return { value: r, label: t('role_' + r) }; }), value: m ? m.role : 'cashier' }
      ],
      onSubmit: function (v) {
        var ns = L.sanitizeBusiness({ id: bz.id, name: bz.name, staff: [{ id: m ? m.id : L.newId(), name: v.name, phone: v.phone, role: v.role }] }).staff[0];
        if (!ns) return t('required');
        if (m) Object.keys(ns).forEach(function (k) { m[k] = ns[k]; }); else bz.staff.push(ns);
        save(); renderAll();
        return null;
      },
      onDelete: m ? function () {
        bz.staff = bz.staff.filter(function (x) { return x.id !== m.id; });
        save(); renderAll();
        return true;
      } : null
    });
  }


  /* ---------- report export (Excel / PDF) for a date range ---------- */
  /* what the export panel asks for: period, books, kind of report and filters */
  function readExport() {
    ui.rFrom = L.isDate($('rFrom').value) ? $('rFrom').value : ''; ui.rTo = L.isDate($('rTo').value) ? $('rTo').value : '';
    ui.rScope = $('rScope').value; ui.rKind = $('rKind').value;
    ui.rF = { type: $('rType').value, category: $('rCat').value, mode: $('rMode').value, contactId: Number($('rContact').value) || 0, by: $('rBy').value, q: $('rQ').value.trim() };
    return { from: ui.rFrom, to: ui.rTo, ids: ui.rScope === 'all' ? null : [book().id], kind: ui.rKind, f: ui.rF, filtered: L.isFiltered(ui.rF) };
  }
  function reportEntries(r) { return L.rangeEntries(state, r.from, r.to, r.ids, r.f); }
  /* the filters in words, for the head of the report */
  function filterWords(f) {
    var c = f.contactId ? byId(state.contacts, f.contactId) : null;
    return [f.type === 'in' ? t('cash_in') : f.type === 'out' ? t('cash_out') : '', f.category, f.mode ? t('mode_' + f.mode) : '', c ? c.name : '', f.by, f.q ? '“' + f.q + '”' : ''].filter(Boolean).join(', ');
  }
  function exportPreview() {
    var r = readExport(), list = reportEntries(r), s = L.totals(list), n = (r.filtered ? [1] : []).length;
    $('rPreview').textContent = t('n_entries', { n: list.length }) + ' · +' + money(s.cashIn) + ' · −' + money(s.cashOut);
    $('rFilterText').textContent = n ? filterWords(r.f) : '';
    ['rShare', 'rXlsx', 'rPdf', 'rPrint'].forEach(function (k) { $(k).disabled = !list.length; });
    Array.prototype.forEach.call(document.querySelectorAll('#rPeriods button'), function (b) {
      var p = periodDates(b.getAttribute('data-p')); b.classList.toggle('on', p[0] === r.from && p[1] === r.to);
    });
  }
  function periodDates(p) {
    var today = L.todayStr(), k = cal().parts(today);
    if (p === 'all') return ['', ''];
    if (p === 'week') return [addDays(today, -((new Date(today + 'T00:00:00Z').getUTCDay() + 6) % 7)), today];   // from Monday
    if (p === 'month' && k) return [cal().fromParts(k.y, k.m, 1), today];
    if (p === 'year' && k) return [cal().fromParts(k.y, 1, 1), today];
    return [today, today];
  }
  function fillExportFilters() {
    var f = ui.rF, ids = {}, cats = {}, bys = {};
    (ui.rScope === 'all' ? state.books : [book()]).forEach(function (b) {
      b.entries.forEach(function (e) { if (e.contactId) ids[e.contactId] = 1; if (e.category) cats[e.category] = 1; if (e.by) bys[e.by] = 1; });
    });
    function pairs(o) { return Object.keys(o).sort().map(function (x) { return [x, x]; }); }
    fillSelect($('rCat'), t('all_categories'), pairs(cats), f.category);
    fillSelect($('rMode'), t('all_modes'), L.MODES.map(function (m) { return [m, t('mode_' + m)]; }), f.mode);
    fillSelect($('rContact'), t('all_contacts'), state.contacts.filter(function (c) { return ids[c.id]; }).map(function (c) { return [String(c.id), c.name]; }), f.contactId);
    fillSelect($('rBy'), t('all_members'), pairs(bys), f.by);
    $('rType').value = f.type || 'all'; $('rQ').value = f.q || '';
  }
  function initExportPanel() {
    var sel = $('rScope');
    sel.textContent = '';
    sel.appendChild(option('book', t('this_book') + ': ' + book().name));
    sel.appendChild(option('all', t('all_books_opt')));
    sel.value = ui.rScope;
    var kind = $('rKind');
    kind.textContent = '';
    [['entries', t('r_entries')], ['days', t('day_by_day')], ['cats', t('by_category')]].forEach(function (o) { kind.appendChild(option(o[0], o[1])); });
    kind.value = ui.rKind;
    if (!ui.rInit) { ui.rInit = true; var p = periodDates('month'); ui.rFrom = p[0]; ui.rTo = p[1]; }
    $('rFrom').value = ui.rFrom; $('rTo').value = ui.rTo;
    fillExportFilters();
    exportPreview();
  }
  Array.prototype.forEach.call(document.querySelectorAll('#rPeriods button'), function (b) {
    b.addEventListener('click', function () { var p = periodDates(b.getAttribute('data-p')); $('rFrom').value = p[0]; $('rTo').value = p[1]; enhanceStaticDates(); exportPreview(); });
  });
  $('exportPanel').addEventListener('change', function (ev) { readExport(); if (ev.target.id === 'rScope') fillExportFilters(); exportPreview(); });
  $('rQ').addEventListener('input', exportPreview);
  /* from the entries list: a report with the same filters */
  $('reportThese').addEventListener('click', function () {
    ui.rInit = true; ui.rScope = 'book'; ui.rKind = 'entries'; ui.rFrom = ui.from; ui.rTo = ui.to;
    ui.rF = { type: ui.type, category: ui.category, mode: ui.mode, contactId: ui.contactId, by: ui.by, q: ui.q };
    showView('reports'); renderReports(); enhanceStaticDates();
    if (L.isFiltered(ui.rF)) $('rMore').open = true;
    $('exportPanel').scrollIntoView();
  });

  /* The report as plain data: print.js turns it into a printed page, pdf.js into a PDF file. */
  function reportModel() {
    var r = readExport(), list = reportEntries(r), tot = L.totals(list), many = !r.ids && state.books.length > 1;
    var open = r.filtered ? 0 : L.broughtForward(state, r.from, r.ids), names = {};
    state.contacts.forEach(function (c) { names[c.id] = c.name; });
    var meta = [[t('books'), r.ids ? book().name : t('all_books_opt')], [t('period'), (r.from ? fmtDate(r.from) : '…') + ' – ' + (r.to ? fmtDate(r.to) : fmtDate(L.todayStr()))]];
    if (r.filtered) meta.push([t('filter'), filterWords(r.f)]);
    meta.push([t('prepared'), fmtDate(L.todayStr()) + (myName() ? ' · ' + myName() : '')]);
    var totals = [[t('cash_in'), money(tot.cashIn), 'in'], [t('cash_out'), money(tot.cashOut), 'out']];
    if (r.filtered) totals.push([t('net'), money(tot.balance)]);
    else { totals.unshift([t('opening_balance'), money(open)]); totals.push([t('closing_balance'), money(L.round2(open + tot.balance))]); }
    var last = r.filtered ? [] : [{ h: t('bal_short'), w: 17, n: true }], sec;
    var sum = { bold: true, cells: [t('total'), '', money(tot.cashIn), money(tot.cashOut)].concat(r.filtered ? [] : [money(L.round2(open + tot.balance))]) };
    if (r.kind === 'days') {
      sec = { title: t('day_by_day'), cols: [{ h: t('date'), w: 26 }, { h: t('cash_in'), w: 18, n: true }, { h: t('cash_out'), w: 18, n: true }, { h: r.filtered ? t('net') : t('bal_short'), w: 18, n: true }],
        rows: L.dailySummary(list, open).map(function (d) { return { cells: [fmtDate(d.date), d.cashIn ? money(d.cashIn) : '', d.cashOut ? money(d.cashOut) : '', money(r.filtered ? d.net : d.balance)], color: ['', 'in', 'out', ''] }; }) };
      if (!r.filtered) sec.rows.unshift({ cells: [t('opening_balance'), '', '', money(open)] });
      sec.rows.push({ bold: true, cells: [t('total'), money(tot.cashIn), money(tot.cashOut), money(r.filtered ? tot.balance : L.round2(open + tot.balance))] });
    } else if (r.kind === 'cats') {
      var m = {};
      list.forEach(function (e) { var k = e.category || t('uncategorized'); m[k] = m[k] || { i: 0, o: 0 }; if (e.type === 'in') m[k].i += e.amount; else m[k].o += e.amount; });
      sec = { title: t('by_category'), cols: [{ h: t('category'), w: 30 }, { h: t('cash_in'), w: 18, n: true }, { h: t('cash_out'), w: 18, n: true }, { h: t('net'), w: 18, n: true }],
        rows: Object.keys(m).sort(function (a, b) { return (m[b].i + m[b].o) - (m[a].i + m[a].o); }).map(function (k) { return { cells: [k, m[k].i ? money(L.round2(m[k].i)) : '', m[k].o ? money(L.round2(m[k].o)) : '', money(L.round2(m[k].i - m[k].o))], color: ['', 'in', 'out', ''] }; }) };
      sec.rows.push({ bold: true, cells: [t('total'), money(tot.cashIn), money(tot.cashOut), money(tot.balance)] });
    } else {
      var bal = open;
      sec = { title: t('r_entries'), cols: [{ h: t('date'), w: 19 }, { h: t('details'), w: 32 }, { h: t('cash_in'), w: 17, n: true }, { h: t('cash_out'), w: 17, n: true }].concat(last),
        rows: list.map(function (e) {
          bal = L.round2(bal + (e.type === 'in' ? e.amount : -e.amount));
          var small = [many ? e.book : '', e.contactId ? names[e.contactId] || e.party : e.party, e.mode ? t('mode_' + e.mode) + (e.acc ? ' ' + BK.label(e.acc) : '') : '', e.by, e.note].filter(Boolean).join(' · ');
          return { cells: [{ a: fmtDate(e.date), b: fmtTime(e.time) }, { a: e.category || (e.type === 'in' ? t('cash_in') : t('cash_out')), b: small }, e.type === 'in' ? money(e.amount) : '', e.type === 'out' ? money(e.amount) : ''].concat(r.filtered ? [] : [money(bal)]), color: ['', '', 'in', 'out', ''] };
        }) };
      if (!r.filtered) sec.rows.unshift({ cells: ['', t('opening_balance'), '', '', money(open)] });
      sec.rows.push(sum);
    }
    return { title: t('report_title'), meta: meta, totals: totals, sections: [sec], foot: 'CallaaBook · ' + (r.ids ? book().name : t('all_books_opt')), lang: state.settings.lang,
      file: 'CallaaBook-' + (r.ids ? safeName(book().name) : 'all') + '-' + L.todayStr() };
  }
  var pdfBusy = false;
  function makePdf(done, model) {
    if (pdfBusy) return;
    pdfBusy = true;
    var m = model || reportModel();
    toast(t('making_pdf'));
    setTimeout(function () {
      window.CBPdf.build(m).then(function (bytes) { pdfBusy = false; done(m.file + '.pdf', bytes); }).catch(function () { pdfBusy = false; toast(t('save_failed')); });
    }, 30);
  }
  $('rShare').addEventListener('click', function () { makePdf(function (name, bytes) { shareBinary(name, PDF_MIME, bytes); }); });
  $('rPdf').addEventListener('click', function () { makePdf(function (name, bytes) { saveBinary(name, PDF_MIME, bytes); }); });
  $('rPrint').addEventListener('click', function () { var m = reportModel(); printDoc(m.title, window.CBPrint.reportHtml(m)); });
  $('rXlsx').addEventListener('click', function () {
    var r = readExport();
    saveWorkbook('CallaaBook-' + (r.ids ? safeName(book().name) : 'all'), window.CBExcel.reportWorkbook({ state: state, from: r.from, to: r.to, bookIds: r.ids, filter: r.f, filterText: r.filtered ? filterWords(r.f) : '', title: t('report_title') }));
  });

  /* ---------- reports nav ---------- */
  $('prevMonth').addEventListener('click', function () { ui.month = cal().shiftMonth(ui.month, -1); renderReports(); });
  $('nextMonth').addEventListener('click', function () { ui.month = cal().shiftMonth(ui.month, 1); renderReports(); });

  /* ---------- tabs ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('.tabs button'), function (b) {
    b.addEventListener('click', function () {
      var v = b.getAttribute('data-view');
      buzz();
      if (v === 'entries' && ui.view === 'entries') ui.bookOpen = false;   // tapping Entries again goes back to the list of books
      showView(v);
      if (v === 'reports') renderReports();
      if (v === 'debts') { ui.person = ''; renderDebts(); }
      if (v === 'labour') labour.home();
    });
  });
  $('reportBtn').addEventListener('click', function () { buzz(); if (ui.view === 'reports') { showView(beforeReports); return; } showView('reports'); renderReports(); });

  /* ---------- books ---------- */
  $('bookSelect').addEventListener('change', function () {
    state.current = this.value;
    save();
    renderAll();
  });
  $('bookBtn').addEventListener('click', function () {
    $('bookName').value = '';
    $('deleteBook').hidden = state.books.length < 2;
    fillBookBiz();
    openModal('bookModal');
  });
  function fillBookBiz() {
    var sel = $('bookBiz');
    sel.textContent = '';
    sel.appendChild(option('', t('no_business')));
    state.businesses.forEach(function (x) { sel.appendChild(option(x.id, x.name)); });
    sel.value = book().businessId || state.business || '';
    $('bookBizField').hidden = !state.businesses.length;
  }
  $('bookBiz').addEventListener('change', function () {
    book().businessId = this.value;
    save();
    renderAll();
  });
  $('bizSelect').addEventListener('change', function () {
    state.business = this.value;
    save();
    renderAll();
  });
  $('closeBook').addEventListener('click', function () { closeModal('bookModal'); });

  /* About */
  /* ---------- the bell: news about people and sharing; it is there only while there is something ---------- */
  window.__newsBell = function () {
    var b = $('newsBtn'), n = window.__news ? window.__news.count() : 0, bd = b.querySelector('.badge');
    b.hidden = !(window.__news && window.__news.any()); bd.textContent = String(n); bd.hidden = !n;
  };
  window.__openNews = function () {
    if (!window.__news || document.querySelector('.nwmodal')) return;
    var ov = el('div', 'overlay open sheetov'), m = el('div', 'modal nwmodal'), box = el('div', 'nwbox');
    function close() { if (ov.parentNode) ov.parentNode.removeChild(ov); }
    m.appendChild(el('h2', null, '🔔')); m.appendChild(box); m.appendChild(btn(t('close'), '', close));
    (function draw() { box.textContent = ''; if (!window.__news.rows(box, draw)) box.appendChild(el('p', 'muted', window.CBPeople.tr(state.settings.lang, 'nonews'))); })();
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); }); ov.appendChild(m); document.body.appendChild(ov);
  };
  $('newsBtn').addEventListener('click', function () { window.__openNews(); });

  /* ---------- Android Back button ----------
     The Android wrapper calls window.cbBack() and acts on the answer:
       'handled' = the page used the press, 'exit' = close the app, 'bg' = send the app to the background (PIN screen). */
  document.addEventListener('input', function (ev) { var o = ev.target && ev.target.closest && ev.target.closest('.overlay'); if (o && !o.hasAttribute('data-noguard')) o._dirty = true; }, true);
  document.addEventListener('change', function (ev) { var o = ev.target && ev.target.closest && ev.target.closest('.overlay'); if (o && !o.hasAttribute('data-noguard')) o._dirty = true; }, true);
  var lastBack = 0;
  function backConfirmDiscard(onDiscard) {
    var ov = el('div', 'overlay open sheetov backask'), m = el('div', 'modal');
    ov.setAttribute('data-noguard', '1');
    function close() { if (ov.parentNode) ov.parentNode.removeChild(ov); }
    m.appendChild(el('h2', null, t('back_discard_title')));
    m.appendChild(el('p', null, t('back_discard_text')));
    m.appendChild(btn(t('back_keep'), 'block primary', close));
    m.appendChild(btn(t('back_discard'), 'block danger', function () { close(); onDiscard(); }));
    ov.appendChild(m);
    document.body.appendChild(ov);
  }
  function photosPending() {
    return formStates.some(function (s) { return s.added.length || s.removed.length; }) || entryPhotoSt.added.length > 0 || entryPhotoSt.removed.length > 0;
  }
  /* close a pop-up the way Back does: it asks first when something was typed */
  var CLOSER = { photoView: 'photoClose', formModal: 'formCancel', entryModal: 'cancelEntry', pinModal: 'cancelPin', bookModal: 'closeBook' };
  function dismiss(ov) {
    var id = ov.id, sheet = ov.classList.contains('sheetov');
    var go = function () { if (sheet) { if (ov._close) ov._close(); else if (ov.parentNode) ov.parentNode.removeChild(ov); } else if (CLOSER[id]) $(CLOSER[id]).click(); else ov.classList.remove('open'); };
    var typed = ov._dirty || (ov._photos && (ov._photos.added.length || ov._photos.removed.length)) || ((id === 'formModal' || id === 'entryModal') && photosPending());
    if (!ov.classList.contains('backask') && typed) backConfirmDiscard(go); else go();
  }
  /* swipe down on a pop-up closes it (touch only). Not the PIN and lock screens or the photo viewer. */
  (function () {
    var m = null, ov = null, x0 = 0, y0 = 0, dy = 0, live = false;
    function back() {
      if (!m) return; var n = m, o = ov; m = null; n.style.transition = 'transform .15s'; n.style.transform = '';
      setTimeout(function () { n.style.transition = ''; if (!o.classList.contains('open')) n.style.animation = ''; }, 200);
    }
    document.addEventListener('touchstart', function (e) {
      m = null; if (e.touches.length !== 1 || !e.target.closest) return;
      var box = e.target.closest('.modal'); ov = box && box.parentNode;
      if (!ov || !ov.classList.contains('overlay') || ov.classList.contains('lock') || ov.id === 'pinModal' || ov.id === 'photoView') return;
      if (e.target.closest('input, select, textarea')) return;
      for (var n = e.target; n && n !== ov; n = n.parentNode) if (n.scrollTop > 0) return;   // further down, a swipe scrolls
      m = box; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dy = 0; live = false;
    }, { passive: true });
    document.addEventListener('touchmove', function (e) {
      if (!m) return; var dx = e.touches[0].clientX - x0; dy = e.touches[0].clientY - y0;
      if (!live) { if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return; if (dy <= 0 || Math.abs(dx) > dy) { m = null; return; } live = true; m.style.animation = 'none'; }   // the opening animation would hold the pop-up still
      if (e.cancelable) e.preventDefault();
      m.style.transform = 'translateY(' + Math.max(0, dy) + 'px)';
    }, { passive: false });
    document.addEventListener('touchend', function () {
      if (!m) return; var far = live && dy > Math.min(150, m.offsetHeight / 3), o = ov; if (far) dismiss(o); back();
    });
    document.addEventListener('touchcancel', back);
  })();
  window.cbBack = function () {
    if ($('lock').classList.contains('open')) return 'bg';
    var sheets = document.querySelectorAll('.overlay.sheetov');
    if (sheets.length) { dismiss(sheets[sheets.length - 1]); return 'handled'; }
    var stat = [['photoView', 'photoClose'], ['formModal', 'formCancel'], ['entryModal', 'cancelEntry'], ['pinModal', 'cancelPin'], ['bookModal', 'closeBook'], ['aboutModal', null], ['debtMore', null]];
    for (var i = 0; i < stat.length; i++) {
      var node = $(stat[i][0]);
      if (!node || !node.classList.contains('open')) continue;
      var close = function (n, b) { return function () { if (b) $(b).click(); else n.classList.remove('open'); }; }(node, stat[i][1]);
      var guarded = stat[i][0] === 'formModal' || stat[i][0] === 'entryModal' || stat[i][0] === 'pinModal';
      if (guarded && (node._dirty || photosPending())) backConfirmDiscard(close); else close();
      return 'handled';
    }
    if (ui.view === 'debts' && ui.person) { ui.person = ''; renderDebts(); window.scrollTo(0, 0); return 'handled'; }
    if (ui.view === 'labour' && labour.back()) return 'handled';
    if (ui.view === 'reports' && beforeReports !== 'reports') { showView(beforeReports); return 'handled'; }
    if (ui.view !== 'entries') { showView('entries'); return 'handled'; }
    if (ui.bookOpen && !wide()) { ui.bookOpen = false; renderAll(); window.scrollTo(0, 0); return 'handled'; }
    var now = Date.now();
    if (now - lastBack < 2000) { lastBack = 0; return 'exit'; }
    lastBack = now;
    toast(t('back_exit'));
    return 'handled';
  };

  var APP_VERSION = '3.26.0', APP_BUILD = 90;
  $('aboutBtn').addEventListener('click', function () { $('aboutVersion').textContent = APP_VERSION + ' (build ' + APP_BUILD + ')'; openModal('aboutModal'); });
  $('aboutBackup').addEventListener('click', function () { closeModal('aboutModal'); var b = $('backupBtn'); b.scrollIntoView({ block: 'center' }); b.click(); });
  $('closeAbout').addEventListener('click', function () { closeModal('aboutModal'); });
  $('aboutModal').addEventListener('click', function (e) { if (e.target === this) closeModal('aboutModal'); });
  $('bookModal').addEventListener('click', function (ev) { if (ev.target === this) closeModal('bookModal'); });

  $('newBook').addEventListener('click', function () {
    var name = $('bookName').value.trim().slice(0, 40);
    if (!name) { $('bookName').focus(); return; }
    var id = 'b' + L.newId();
    state.books.push({ id: id, name: name, businessId: $('bookBiz').value || state.business || '', updated: L.todayStr(), entries: [] });
    state.current = id;
    ui.bookOpen = true;
    save();
    closeModal('bookModal');
    renderAll();
  });
  $('renameBook').addEventListener('click', function () {
    var name = $('bookName').value.trim().slice(0, 40);
    if (!name) { $('bookName').focus(); return; }
    book().name = name;
    save();
    closeModal('bookModal');
    renderAll();
  });
  $('deleteBook').addEventListener('click', async function () {
    if (state.books.length < 2) { toast(t('last_book')); return; }
    function proceed() {
      var cur = book().id;
      trashPut('book', book().name, book(), {}, entryPhotoIds(book().entries));
      state.books = state.books.filter(function (b) { return b.id !== cur; });
      state.current = state.books[0].id;
      ui.bookOpen = false;
      save();
      closeModal('bookModal');
      renderAll();
      undoToast();
    }
    if (book().sync && window.__cloudRelease) {          // also removes / leaves the online copy first
      window.__cloudRelease(book()).then(function (ok) { if (ok) proceed(); });
      return;
    }
    if (!await window.CBAsk.ask(t('confirm_delete_book'), { yes: 'del', danger: true })) return;
    proceed();
  });

  /* ---------- settings ---------- */
  $('langSel').addEventListener('change', function () { state.settings.lang = this.value; save(); renderAll(); });
  $('curSel').addEventListener('change', function () { state.settings.currency = this.value; save(); renderAll(); });
  $('themeSel').addEventListener('change', function () { state.settings.theme = this.value; save(); applyTheme(); });
  $('clockSel').addEventListener('change', function () { if (this.value === 'eth') state.settings.clock = 'eth'; else delete state.settings.clock; save(); renderAll(); });
  $('calSel').addEventListener('change', function () {
    state.settings.calendar = L.CALENDARS.indexOf(this.value) >= 0 ? this.value : 'gregorian';
    ui.month = cal().monthKey(L.todayStr());
    save();
    renderAll();
  });

  $('clearBtn').addEventListener('click', async function () {
    if (!canEdit(book())) { toast(rightsNote(book())); return; }
    if (!await window.CBAsk.ask(t('confirm_clear'), { yes: 'clear', danger: true })) return;
    if (book().entries.length) trashPut('book', book().name + ' (' + t('cleared') + ')', book(), {}, entryPhotoIds(book().entries));
    book().entries = [];
    save();
    renderAll();
    undoToast();
  });

  /* ---------- PIN ---------- */
  /* After 5 wrong PINs in a row every next one makes the wait longer: 30 seconds, 1, 2, 4, 8 and at most 15 minutes. Closing the app does not end it. */
  var PINTRY = 'cashbook.pintry.v1', waitTimer = 0;
  function pinTry() { try { return JSON.parse(Store.getItem(PINTRY)) || { n: 0, until: 0 }; } catch (e) { return { n: 0, until: 0 }; } }
  function pinWait() { var p = pinTry(), left = p.until - Date.now(); return left > 0 ? Math.ceil(Math.min(left, 900000) / 1000) : 0; }
  function pinRight(pin) {
    if (pinWait()) return false;
    if (L.hashPin(pin, state.settings.pinSalt) === state.settings.pinHash) { try { Store.removeItem(PINTRY); } catch (e) { /* ignore */ } return true; }
    var n = pinTry().n + 1; try { Store.setItem(PINTRY, JSON.stringify({ n: n, until: n < 5 ? 0 : Date.now() + Math.min(900000, 30000 * Math.pow(2, n - 5)) })); } catch (e) { /* ignore */ }
    return false;
  }
  function pinWaitText() { var s = pinWait(); return t('pin_wait', { t: Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') }); }
  function showWait() {
    clearTimeout(waitTimer); var on = pinWait() > 0; $('pinInput').disabled = on; if (!on) { if ($('lockMsg')._wait) { $('lockMsg').textContent = ''; $('lockMsg')._wait = false; } return; }
    $('lockMsg').textContent = pinWaitText(); $('lockMsg')._wait = true; waitTimer = setTimeout(showWait, 500);
  }
  /* The present PIN before the PIN or the fingerprint is changed: somebody holding the open app must not do it. Not the finger: others may have theirs on this phone.
     -> Promise of true / false; true at once without a PIN. Counts wrong tries together with the lock screen. */
  function checkPin(yes, danger) {
    if (!state.settings.pinHash) return Promise.resolve(true);
    return new Promise(function (done) {
      var ov = el('div', 'overlay open sheetov pincheck'), f = el('form', 'modal'), ic = el('span', 'askic'), i = el('input'), E = el('p', 'err'), row = el('div', 'askrow'), timer = 0, over = false;
      function end(v) { if (over) return; over = true; clearTimeout(timer); i.blur(); ov.remove(); done(v); }
      function wait() { clearTimeout(timer); var on = pinWait() > 0; i.disabled = ok.disabled = on; if (on) { E.textContent = pinWaitText(); timer = setTimeout(wait, 500); } else if (E._wait) E.textContent = ''; E._wait = on; }
      ov.setAttribute('data-noguard', '1'); ov._close = function () { end(false); }; f.setAttribute('role', 'dialog'); f.setAttribute('aria-modal', 'true'); f.setAttribute('aria-label', t('pin_now')); f.autocomplete = 'off';
      ic.setAttribute('aria-hidden', 'true'); ic.innerHTML = '<svg class="lic" viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/></svg>';
      i.type = 'password'; i.inputMode = 'numeric'; i.pattern = '[0-9]*'; i.maxLength = 8; i.autocomplete = 'off'; i.setAttribute('aria-label', t('pin_now')); E.setAttribute('role', 'alert');
      var ok = el('button', danger ? 'risk' : 'primary', yes); ok.type = 'submit'; row.appendChild(btn(t('cancel'), '', function () { end(false); })); row.appendChild(ok);
      [ic, el('h2', null, t('pin_now')), i, E, row].forEach(function (x) { f.appendChild(x); });
      f.addEventListener('submit', function (ev) { ev.preventDefault(); if (!i.value || pinWait()) return; if (pinRight(i.value)) { end(true); return; } i.value = ''; E.textContent = t('wrong_pin'); wait(); if (!i.disabled) i.focus(); });
      ov.addEventListener('click', function (e) { if (e.target === ov) end(false); });
      ov.appendChild(f); document.body.appendChild(ov); wait(); setTimeout(function () { if (!over) i.focus(); }, 50);
    });
  }
  function showLock() {
    if (!state.settings.pinHash) return;
    $('pinInput').value = '';
    $('lockMsg').textContent = ''; showWait();
    $('lock').classList.add('open');
    if (!pinWait() && fingerChanged()) $('lockMsg').textContent = t('fp_changed');      // stays until the PIN was entered, also when the app was closed
    var f = fingerOn(); $('fingerUnlock').hidden = !f;
    if (!f) setTimeout(function () { $('pinInput').focus(); }, 50);      // with a fingerprint the keyboard would only be in the way
  }
  function unlock() { $('lock').classList.remove('open'); $('pinInput').value = ''; $('pinInput').blur(); widgetGo(); }

  /* ---------- fingerprint in place of the PIN (FingerLock.java) ----------
     Kept on this phone only, never in a backup. The PIN stays: it always works, and fingerprint is off without one. */
  var FINGER = !!window.AndroidBridge && typeof window.AndroidBridge.fingerAsk === 'function', FKEY = 'cashbook.finger.v1';
  var fWant = false;                                  // a PIN is being set for the fingerprint: go on with it afterwards
  var fAsking = '', fQuiet = false, fHidden = 0;      // 'on' = being switched on, 'open' = unlocking; quiet = the user chose the PIN
  function fingerState() { try { return window.AndroidBridge.fingerState(); } catch (e) { return 'no'; } }
  function fingerOn() { return FINGER && !!state.settings.pinHash && Store.getItem(FKEY) === '1' && fingerState() === 'ok'; }
  function fingerChanged() { return FINGER && Store.getItem(FKEY) === 'changed'; }
  function fingerOff() { if (!FINGER) return; try { Store.removeItem(FKEY); } catch (e) { /* ignore */ } window.AndroidBridge.fingerForget(); }
  function fingerAsk(what) { fAsking = what; window.AndroidBridge.fingerAsk(what === 'on', t(what === 'on' ? 'fp_title' : 'fp_open'), t(what === 'on' ? 'cancel' : 'fp_pin')); }
  async function fingerSwitchOn() { if (await window.CBAsk.ask(t('fp_how'), { yes: 'on' })) fingerAsk('on'); }
  function fingerOpen() { if (!fAsking && $('lock').classList.contains('open') && fingerOn()) fingerAsk('open'); }
  window.__onFinger = function (r) {
    var what = fAsking; fAsking = '';
    if (what === 'on') {
      if (r === 'ok') { try { Store.setItem(FKEY, '1'); toast(t('fp_done')); } catch (e) { toast(t('save_failed')); } unlock(); }
      else if (r !== 'pin') window.CBAsk.tell(t(r === 'locked' ? 'fp_locked' : r === 'none' ? 'fp_none' : 'fp_err'));
      renderSettings(); return;
    }
    if (what !== 'open') return;
    if (r === 'ok') { unlock(); return; }             // wrong PINs stay counted: a finger must not give new tries at the PIN
    fQuiet = r !== 'err';
    if (r === 'changed') { fingerOff(); try { Store.setItem(FKEY, 'changed'); } catch (e) { /* then only the message is lost */ } $('fingerUnlock').hidden = true; renderSettings(); }
    if (!pinWait() && (r === 'changed' || r === 'locked')) { $('lockMsg').textContent = t(r === 'changed' ? 'fp_changed' : 'fp_locked'); }
    if (r !== 'err') $('pinInput').focus();
  };
  if (FINGER) {
    $('fingerUnlock').addEventListener('click', fingerOpen);
    $('fingerBtn').addEventListener('click', async function () {
      if (fingerOn()) {
        if (await window.CBAsk.ask(t('fp_off_q'), { yes: 'off' }) && await checkPin(t('fp_off_b'))) { fingerOff(); renderSettings(); toast(t('fp_gone')); }
        return;
      }
      if (fingerState() === 'none') { window.CBAsk.tell(t('fp_none')); return; }
      if (!state.settings.pinHash) { if (await window.CBAsk.ask(t('fp_need_pin'), { yes: 'pin' })) { $('setPinBtn').click(); fWant = true; } return; }
      if (await checkPin(t('go_on'))) fingerSwitchOn();
    });
    /* asks by itself when the app comes back. On some phones Android's own window hides the page for a moment: that must not ask again and again. */
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { fHidden = Date.now(); if (!fAsking) fQuiet = false; return; }
      if (!fQuiet && Date.now() - fHidden > 700) setTimeout(fingerOpen, 250);
    });
  }

  $('lockForm').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var pin = $('pinInput').value;
    if (pinRight(pin)) {
      if (fingerChanged()) fingerOff();
      unlock();
    } else {
      $('lockMsg').textContent = t('wrong_pin');
      $('pinInput').value = ''; showWait();
    }
  });

  document.addEventListener('visibilitychange', function () { if (document.hidden) showLock(); });

  $('setPinBtn').addEventListener('click', function () {
    fWant = false; $('pin0').value = ''; $('pin0').hidden = !state.settings.pinHash; $('pin1').value = ''; $('pin2').value = ''; $('pinErr').textContent = '';
    openModal('pinModal');
    if (pinWait()) $('pinErr').textContent = pinWaitText();
    setTimeout(function () { if (!/^pin\d$/.test((document.activeElement || {}).id || '')) $(state.settings.pinHash ? 'pin0' : 'pin1').focus(); }, 50);      // not away from a field already in use
  });
  $('cancelPin').addEventListener('click', function () { closeModal('pinModal'); });
  $('pinForm').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var a = $('pin1').value, b = $('pin2').value;
    if (!L.validPin(a)) { $('pinErr').textContent = t('pin_invalid'); return; }
    if (a !== b) { $('pinErr').textContent = t('pin_mismatch'); return; }
    if (state.settings.pinHash && !pinRight($('pin0').value)) { $('pinErr').textContent = pinWait() ? pinWaitText() : t('wrong_now'); $('pin0').value = ''; $('pin0').focus(); return; }
    if (!state.settings.pinHash) { fingerOff(); widgetSet({ show: 0 }); }      // a first PIN starts without fingerprint, and hides the balance on the widget
    var salt = L.newSalt();
    state.settings.pinSalt = salt;
    state.settings.pinHash = L.hashPin(a, salt);
    save();
    closeModal('pinModal');
    renderSettings();
    if (fWant) { fWant = false; fingerSwitchOn(); }
  });
  $('removePinBtn').addEventListener('click', async function () {
    if (!await window.CBAsk.ask(t('cf_remove_pin'), { yes: 'rem', danger: true }) || !await checkPin(t('remove_pin'), true)) return;
    state.settings.pinHash = '';
    state.settings.pinSalt = '';
    fingerOff();
    widgetSet({ show: 0 });
    save();
    renderSettings();
  });

  /* ---------- home screen widget of the Android app (widget.js, CashWidget.java) ---------- */
  function widgetGet() { return window.CBWidget.clean(Store.getItem(WKEY)); }
  function widgetSet(x) { if (!WIDGET) return; try { Store.setItem(WKEY, JSON.stringify(Object.assign(widgetGet(), x))); } catch (e) { toast(t('save_failed')); } widgetPush(); }
  function widgetPush() {
    if (!WIDGET || paused) return;
    try { var d = window.CBWidget.data(state, widgetGet(), { t: t, money: money, balance: L.bookBalance }); if (d !== widgetWas) { widgetWas = d; window.AndroidBridge.widgetData(d); } } catch (e) { /* the widget is optional */ }
  }
  /* A tap on the widget: after the PIN the book opens, with an empty entry for its buttons. Something half typed is never thrown away. */
  function widgetGo() {
    if (!widgetTap || $('lock').classList.contains('open') || document.querySelector('.guidewin')) return;
    var what = widgetTap, ov; widgetTap = '';
    for (var i = 0; i < 8 && (ov = topWindow()); i++) { if (ov._dirty || photosPending()) { toast(t('wg_busy')); return; } dismiss(ov); }
    if (topWindow()) return;
    var b = window.CBWidget.bookOf(state, widgetGet());
    if (!visibleBooks().some(function (x) { return x.id === b.id; })) state.business = '';
    state.current = b.id; ui.bookOpen = true; save(); showView('entries'); renderAll();
    if (what !== 'open') openEntry(null, what === 'out' ? 'out' : 'in');
  }
  function topWindow() { var l = document.querySelectorAll('.overlay.open:not(.lock)'); return l[l.length - 1]; }
  window.__widgetOpened = function () { if (!WIDGET) return; try { widgetTap = window.AndroidBridge.takeWidgetGo() || widgetTap; } catch (e) { /* ignore */ } widgetGo(); };
  function widgetSheet() {
    var ov = el('div', 'overlay open sheetov widgetwin'), m = el('div', 'modal'), sel = el('select'), f = el('label', 'field'), row = null, s = widgetGet();
    function close() { ov.remove(); renderSettings(); }
    ov.setAttribute('data-noguard', '1'); ov._close = close; m.setAttribute('role', 'dialog'); m.setAttribute('aria-label', t('wg_title'));
    sel.appendChild(option('', t('wg_lastbook'))); state.books.forEach(function (b) { sel.appendChild(option(b.id, b.name)); }); sel.value = bookById(s.b) ? s.b : '';
    sel.addEventListener('change', function () { widgetSet({ b: sel.value }); });
    f.appendChild(el('span', null, t('wg_book'))); f.appendChild(sel);
    m.appendChild(el('h2', null, t('wg_title'))); m.appendChild(el('p', 'dnote', t('wg_what'))); m.appendChild(f);
    if (state.settings.pinHash) {
      row = btn('', 'setrow go', async function () { if (widgetGet().show) widgetSet({ show: 0 }); else if (await checkPin(t('go_on'))) widgetSet({ show: 1 }); draw(); });
      row.setAttribute('role', 'switch'); var x = el('span', 'stx'); x.appendChild(el('b', null, t('wg_show'))); x.appendChild(el('small', null, t('wg_show_sub'))); row.appendChild(x); row.appendChild(el('span', 'sw')); m.appendChild(row);
    }
    function draw() { if (row) row.setAttribute('aria-checked', widgetGet().show ? 'true' : 'false'); }
    var can = false; try { can = window.AndroidBridge.widgetCan(); } catch (e) { /* ignore */ }
    if (can) m.appendChild(btn(t('wg_add'), 'primary block', function () { var ok = false; try { ok = window.AndroidBridge.widgetAdd(); } catch (e) { /* ignore */ } if (!ok) window.CBAsk.tell(t('wg_hand')); }));
    m.appendChild(el('p', 'dnote', t('wg_hand'))); m.appendChild(btn(t('close'), 'block', close));
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    draw(); ov.appendChild(m); document.body.appendChild(ov);
  }
  if (WIDGET) $('widgetBtn').addEventListener('click', widgetSheet);

  /* ---------- files: export, backup, restore ---------- */
  function saveFile(name, mime, content) {
    if (window.AndroidBridge && typeof window.AndroidBridge.saveFile === 'function') {
      var where = window.AndroidBridge.saveFile(name, mime, content);
      toast(where ? t('saved') + ' ' + where : t('save_failed'));
      return !!where;
    }
    var blob = new Blob([content], { type: mime + ';charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    return true;
  }

  /* binary files (.xlsx): Android gets base64, the browser a normal download */
  function toB64(bytes) {
    var bin = '';
    for (var i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
    return btoa(bin);
  }
  /* opens the phone's share list (WhatsApp, Telegram, email ...); a browser without one saves the file instead */
  function shareBinary(name, mime, bytes) {
    if (window.AndroidBridge && typeof window.AndroidBridge.shareFileB64 === 'function') {
      if (!window.AndroidBridge.shareFileB64(name, mime, toB64(bytes))) toast(t('save_failed'));
      return;
    }
    try {
      var file = new File([bytes], name, { type: mime });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title: name }).catch(function () { /* closed by the user */ }); return; }
    } catch (e) { /* no sharing here */ }
    saveBinary(name, mime, bytes);
  }
  function saveBinary(name, mime, bytes) {
    if (window.AndroidBridge && typeof window.AndroidBridge.saveFileB64 === 'function') {
      var where = window.AndroidBridge.saveFileB64(name, mime, toB64(bytes));
      toast(where ? t('saved') + ' ' + where : t('save_failed'));
      return;
    }
    var blob = new Blob([bytes], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    toast(t('saved') + ' ' + name);
  }
  var PDF_MIME = 'application/pdf';
  var XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  function saveWorkbook(base, wb) {
    if (!wb) return;
    saveBinary(base + '-' + L.todayStr() + '.xlsx', XLSX_MIME, window.CBExcel.toBytes(wb));
  }

  $('exportBtn').addEventListener('click', function () {
    saveFile('callaabook-' + safeName(book().name) + '-' + L.todayStr() + '.csv', 'text/csv', L.buildCsv(book().entries));
  });

  /* ---------- backup: one file with all data and photos ---------- */
  var BACKUP_KEY = 'cashbook.backup.v1';   // when the last backup file was saved; never part of a backup
  var PREREST_KEY = 'cashbook.prerestore.v1'; // the data that was on the phone before the last restore
  function localDay(ms) { var d = new Date(ms); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function backupInfo() { try { return JSON.parse(Store.getItem(BACKUP_KEY) || '{}') || {}; } catch (e) { return {}; } }
  function setBackupInfo(o) { try { Store.setItem(BACKUP_KEY, JSON.stringify(o)); } catch (e) { /* ignore */ } }
  function dataCount() {
    var n = 0;
    state.books.forEach(function (b) { n += b.entries.length; });
    return { entries: n, contacts: state.contacts.length, debts: state.debts.filter(function (d) { return !d.x; }).length, labour: labLive(state.labour) };
  }
  function hasData() { var c = dataCount(); return c.entries + c.contacts + c.debts + c.labour > 0; }

  function buildBackup() {
    var copy = JSON.parse(JSON.stringify(state));
    copy.settings.pinHash = '';
    copy.settings.pinSalt = '';
    copy.backupVersion = 2;
    copy.savedAt = new Date().toISOString();
    copy.photos = {};
    var ids = allPhotoIds();
    return Promise.all(ids.map(function (id) {
      return photoData(id).then(function (d) { return [id, d]; }, function () { return [id, null]; });
    })).then(function (pairs) {
      var n = 0;
      pairs.forEach(function (x) { if (x[1]) { copy.photos[x[0]] = x[1]; n++; } });
      return { text: JSON.stringify(copy), photos: n };
    });
  }
  function doBackup() {
    return buildBackup().then(function (r) {
      var ok = saveFile('callaabook-backup-' + L.todayStr() + '.json', 'application/json', r.text);
      if (ok) {
        var c = dataCount();
        setBackupInfo({ last: Date.now(), entries: c.entries, photos: r.photos, snooze: 0 });
        renderBackupState();
      }
      return ok;
    });
  }
  $('backupBtn').addEventListener('click', function () { doBackup(); });

  /* ---------- automatic backup files in a folder of the phone (autobackup.js) ---------- */
  var autoBk = null, autoPhotos = null, autoTimer = 0;
  if (window.AndroidBridge && typeof window.AndroidBridge.backupPick === 'function') {
    autoBk = window.CBAuto.create({
      bridge: window.AndroidBridge, store: Store, now: function () { return Date.now(); },
      build: function () { return buildBackup().then(function (r) { autoPhotos = r.photos; return r.text; }); },
      count: function () { var c = dataCount(); return c.entries + c.contacts + c.debts + c.labour; },
      look: function () { return JSON.stringify(state, function (k, v) { return k === 'sync' ? undefined : v; }); },      // a sync alone is no change
      changed: backedUp
    });
    window.__onAutoBackup = function (err) { autoBk.written(err); };
    window.__onBackupFolder = function (r) {
      if (r === 'ok') { autoBk.set({ last: 0, h: '', n: 0, err: '' }); autoNow(); }
      else if (r === 'folder') window.CBAsk.tell(t('ab_err_folder'));
      renderBackupState();
    };
    $('autoBtn').addEventListener('click', autoMenu);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) autoSoon(); });
    autoSoon();
  }
  function backedUp(ok) {
    if (ok) { var i = backupInfo(); i.last = Date.now(); i.entries = dataCount().entries; if (autoPhotos !== null) i.photos = autoPhotos; i.snooze = 0; setBackupInfo(i); }
    renderBackupState();
  }
  function autoSoon() { clearTimeout(autoTimer); autoTimer = setTimeout(function () { autoBk.auto().then(driveAuto); }, 4000); }      // after the app has opened
  function autoError(r) { return t(r === 'folder' ? 'ab_err_folder' : 'ab_err_write'); }
  function autoNow() { autoBk.run(true).then(function (r) { if (r === 'saved') toast(t('ab_saved', { f: autoBk.folder().folder })); else if (r === 'empty') toast(t('ab_empty')); else if (r !== 'busy') window.CBAsk.tell(autoError(r)); }); }
  async function autoPick() { if (await window.CBAsk.ask(t('ab_how'), { yes: 'folder' })) window.AndroidBridge.backupPick(); }
  function autoMenu() {
    var a = autoBk.get(), on = autoBk.on();
    function every(k) { return { label: (on && a.every === k ? '✓ ' : '') + t(k === 'day' ? 'ab_day' : 'ab_week'), run: function () { autoBk.set({ every: k }); if (on) { renderBackupState(); autoBk.auto(); } else autoPick(); } }; }
    actionSheet(t('ab_title'), (on ? [{ label: t('ab_now'), run: autoNow }] : []).concat([every('day'), every('week')], on ? [{ label: t('ab_other'), run: autoPick }, { label: t('ab_off'), danger: true, run: function () { autoBk.off(); toast(t('ab_off_done')); } }] : []));
  }
  function renderAuto() {
    if (!autoBk) return;
    var a = autoBk.get(), on = autoBk.on(), s = $('autoState'); $('autoBtn').hidden = false;
    s.className = on && a.err ? 'bkwarn' : '';
    s.textContent = !on ? t('ab_is_off') : a.err ? autoError(a.err) : t(a.every === 'week' ? 'ab_week' : 'ab_day') + ' · ' + autoBk.folder().folder + (a.last ? ' · ' + fmtDate(localDay(a.last)) : '');
  }

  /* ---------- backup files in the user's Google Drive (drivebackup.js, same rules as above) ---------- */
  var driveBk = null, drive = null, driveWant = null, driveBusy = false;
  if (autoBk && typeof window.AndroidBridge.driveCall === 'function') {
    var phoneName = ''; try { phoneName = window.AndroidBridge.peopleDevice() || ''; } catch (e) { /* ignore */ }
    drive = window.CBDrive.create({ bridge: window.AndroidBridge, auto: function () { return driveBk; }, device: phoneName });
    driveBk = window.CBAuto.create({
      key: 'cashbook.drive.v1', store: Store, now: function () { return Date.now(); },
      bridge: {
        backupState: function () { var a = driveBk.get(); return JSON.stringify({ set: !!a.every, ok: true, folder: a.mail || 'Google Drive', last: !!(a.mine || []).length }); },
        backupWrite: function (n, text, keepOld) { drive.write(n, text, keepOld).then(driveBk.written); }, backupForget: function () { /* the files stay */ }
      },
      build: function () { return buildBackup().then(function (r) { autoPhotos = r.photos; return r.text; }); },
      count: function () { var c = dataCount(); return c.entries + c.contacts + c.debts + c.labour; },
      look: function () { return JSON.stringify(state, function (k, v) { return k === 'sync' ? undefined : v; }); },
      changed: backedUp
    });
    window.__onDrive = function (id, s) { drive.answer(id, s); };
    window.__onDriveConnect = function (how) {
      var w = driveWant; driveWant = null; if (how === 'cancel' || !w) return;
      if (how !== 'ok') { window.CBAsk.tell(driveError(how)); return; }
      drive.mail().then(function (m) { var a = driveBk.get(); if (m && a.mail && m !== a.mail) driveBk.set({ mine: [], h: '', last: 0 }); if (m) driveBk.set({ mail: m }); }, function () { /* only the name is missing */ }).then(w);      // another account: its files are others
    };
    $('driveBtn').addEventListener('click', driveMenu);
  }
  function driveConnect(then) { driveWant = then; window.AndroidBridge.driveConnect(); }
  function driveError(r) { return t({ auth: 'gd_err_auth', net: 'gd_err_net', full: 'gd_err_full', setup: 'gd_err_setup' }[r] || 'gd_err_write'); }
  function driveWaits() { return driveBk.get().wifi !== false && window.AndroidBridge.metered(); }
  function driveAuto() { if (driveBk && !driveWaits()) return driveBk.auto(); }
  function driveNow(asked) {      // asked === true: the user has just allowed it, so do not ask again and again
    toast(t('gd_sending')); renderBackupState();
    driveBk.run(true).then(function (r) {
      if (r === 'saved') toast(t('gd_saved', { f: driveBk.get().mail || 'Google Drive' })); else if (r === 'empty') toast(t('ab_empty')); else if (r === 'auth' && asked !== true) driveConnect(function () { driveNow(true); }); else if (r !== 'busy') window.CBAsk.tell(driveError(r));
    });
  }
  function driveMenu() {
    var a = driveBk.get(), on = driveBk.on();
    function every(k) { return { label: (on && a.every === k ? '✓ ' : '') + t(k === 'day' ? 'ab_day' : 'ab_week'), run: async function () {
      if (on) { driveBk.set({ every: k }); renderBackupState(); driveAuto(); return; }
      if (await window.CBAsk.ask(t('gd_how'), { yes: 'go' })) driveConnect(function () { driveBk.set({ every: k, last: 0, h: '', n: 0, err: '' }); driveNow(true); });
    } }; }
    actionSheet(t('gd_title'), (on ? [{ label: t('gd_now'), run: driveNow }] : []).concat([every('day'), every('week')],
      on ? [{ label: (a.wifi !== false ? '✓ ' : '') + t('gd_wifi'), run: function () { driveBk.set({ wifi: a.wifi === false }); renderBackupState(); driveAuto(); } }] : [],
      [{ label: t('gd_restore'), run: function () { driveList(false); } }],
      on ? [{ label: t('ab_off'), danger: true, run: function () { driveBk.off(); toast(t('gd_off_done')); } }] : []));
  }
  /* also on a new phone where the backup was never switched on */
  function driveList(asked) {
    if (driveBusy) return; driveBusy = true; toast(t('gd_looking'));
    drive.list().then(function (l) {
      driveBusy = false; if (!l.length) { window.CBAsk.tell(t('gd_none')); return; }
      actionSheet(t('gd_restore'), l.slice(0, 15).map(function (f) { var d = new Date(f.at); return { label: fmtDate(localDay(f.at)) + ', ' + fmtTime(('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2)) + (f.dev ? ' · ' + f.dev : '') + ' · ' + (f.size < 1e6 ? Math.max(1, Math.round(f.size / 1000)) + ' KB' : (f.size / 1e6).toFixed(1) + ' MB'), run: function () { driveRead(f); } }; }));
    }, function (e) { driveBusy = false; if (e.code === 'auth' && !asked) driveConnect(function () { driveList(true); }); else window.CBAsk.tell(driveError(e.code)); });
  }
  function driveRead(f) {
    toast(t('gd_getting'));
    drive.read(f.id).then(function (text) { var p = null; try { p = JSON.parse(text); } catch (e) { /* not a backup */ } if (!p || !Array.isArray(p.books)) { toast(t('restore_fail')); return; } openRestore(p, p.savedAt || f.at); }, function (e) { window.CBAsk.tell(driveError(e.code)); });
  }
  function renderDrive() {
    if (!driveBk) return;
    var a = driveBk.get(), on = driveBk.on(), s = $('driveState'), bad = on && a.err && a.err !== 'net'; $('driveBtn').hidden = false; s.className = bad ? 'bkwarn' : '';
    s.textContent = !on ? t('gd_is_off') : bad ? driveError(a.err) : t(a.every === 'week' ? 'ab_week' : 'ab_day') + (a.mail ? ' · ' + a.mail : '') + (a.last ? ' · ' + fmtDate(localDay(a.last)) : '') + (window.CBAuto.due(a, Date.now()) ? ' · ' + t(a.err === 'net' ? 'gd_wait_net' : driveWaits() ? 'gd_wait_wifi' : 'gd_wait') : '');
  }

  function renderBackupState() {
    renderAuto(); renderDrive();
    var info = backupInfo(), box = $('backupState');
    if (box) {
      box.hidden = WEB && !info.last;
      if (info.last) {
        box.textContent = t('last_backup', { d: fmtDate(localDay(info.last)), e: info.entries || 0 });
        box.className = 'muted small';
      } else {
        box.textContent = t('no_backup_yet');
        box.className = 'small bkwarn';
      }
    }
    var ban = $('backupBanner');
    if (ban) {
      var age = info.last ? (Date.now() - info.last) / 86400000 : 99;
      var cl = 0; try { if (window.__cloudReady && window.__cloudReady()) cl = window.__lastCloudBackup() || 0; } catch (e) { /* signed out */ }
      var show = !(WEB && window.__signedIn && window.__signedIn()) && hasData() && age >= 7 && Date.now() - cl > 7 * 86400000 && !(info.snooze && Date.now() < info.snooze);
      var ae = autoBk && autoBk.on() && autoBk.get().err, de = driveBk && driveBk.on() && driveBk.get().err, quiet = info.snooze && Date.now() < info.snooze; if (de === 'net' || ae) de = '';      // no connection is normal: it tries again
      if (!ae && de) ae = de;
      ban.hidden = !show && !(ae && !quiet);
      if (de && !quiet) {
        ban.textContent = ''; ban.appendChild(el('span', 'bktext', t('gd_title') + ': ' + driveError(de)));
        var dr = el('span', 'bkbtns');
        dr.appendChild(btn(t(de === 'auth' ? 'gd_again' : 'save_retry'), 'primary', de === 'auth' ? function () { driveConnect(function () { driveNow(true); }); } : driveNow));
        dr.appendChild(btn(t('bk_later'), '', function () { var i = backupInfo(); i.snooze = Date.now() + 86400000; setBackupInfo(i); renderBackupState(); }));
        ban.appendChild(dr);
      } else if (ae && !quiet) {                       // the user counts on it, so it must not fail in silence
        ban.textContent = ''; ban.appendChild(el('span', 'bktext', t('ab_title') + ': ' + autoError(ae)));
        var ar = el('span', 'bkbtns');
        ar.appendChild(btn(t(ae === 'folder' ? 'ab_other' : 'save_retry'), 'primary', ae === 'folder' ? autoPick : autoNow));
        ar.appendChild(btn(t('bk_later'), '', function () { var i = backupInfo(); i.snooze = Date.now() + 86400000; setBackupInfo(i); renderBackupState(); }));
        ban.appendChild(ar);
      } else if (show) {
        ban.textContent = '';
        ban.appendChild(el('span', 'bktext', info.last ? t('backup_overdue', { n: Math.floor(age) }) : t('backup_never')));
        var row = el('span', 'bkbtns');
        row.appendChild(btn(t('backup_now'), 'primary', function () { doBackup(); }));
        row.appendChild(btn(t('bk_later'), '', function () { var i = backupInfo(); i.snooze = Date.now() + 86400000; setBackupInfo(i); renderBackupState(); }));
        ban.appendChild(row);
      }
    }
    var pr = $('prerestoreBtn');
    if (pr) { var has = false; try { has = !!Store.getItem(PREREST_KEY); } catch (e) { /* ignore */ } pr.hidden = !has; }
    var tb = $('trashBtn');
    if (tb) $('trashCount').textContent = (state.trash || []).length || '';
  }

  /* put photos from a backup on the phone */
  function putPhotos(parsed) {
    var ids = Object.keys(parsed.photos || {}).filter(function (id) {
      var d = parsed.photos[id];
      return /^\d{1,16}$/.test(id) && typeof d === 'string' && d.indexOf('data:image/') === 0 && d.length < 4000000;
    });
    var n = 0;
    return ids.reduce(function (chain, id) {
      return chain.then(function () {
        return window.CBPhotos.put(id, parsed.photos[id]).then(function () { photoCache[Number(id)] = parsed.photos[id]; n++; }).catch(function () { /* skip */ });
      });
    }, Promise.resolve()).then(function () { return n; });
  }
  function restorePhotos(parsed) {
    putPhotos(parsed).then(function (n) {
      renderAll();
      toast(n ? t('photos_restored', { n: n }) : t('restore_fail'));
    });
  }

  /* Recently deleted */
  function openTrash() {
    var ov = el('div', 'overlay open sheetov'), m = el('div', 'modal');
    function close() { if (ov.parentNode) ov.parentNode.removeChild(ov); }
    function draw() {
      m.textContent = '';
      m.appendChild(el('h2', null, t('recently_deleted')));
      m.appendChild(el('p', 'muted small', t('trash_note')));
      if (!state.trash.length) m.appendChild(el('p', 'muted', t('trash_empty')));
      state.trash.forEach(function (rec) {
        var left = Math.max(0, L.TRASH_DAYS - Math.floor((Date.now() - rec.deletedAt) / 86400000));
        var row = el('div', 'trashrow');
        var tx = el('span', 'stext');
        tx.appendChild(el('b', null, rec.label || '—'));
        tx.appendChild(el('small', 'muted', t('trash_kind_' + rec.kind) + ' · ' + t('trash_days_left', { n: left })));
        row.appendChild(tx);
        row.appendChild(btn(t('restore_item'), 'primary', function () {
          if (trashRestore(rec)) { save(); renderAll(); toast(t('restored_item')); draw(); }
        }));
        row.appendChild(btn('✕', 'danger', async function () {
          if (!await window.CBAsk.ask(t('trash_forever', { name: rec.label || '—' }), { yes: 'del', danger: true })) return;
          trashDrop(rec); save(); renderBackupState(); draw();
        }));
        m.appendChild(row);
      });
      m.appendChild(btn(t('close'), 'block', close));
    }
    draw();
    ov.appendChild(m);
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    document.body.appendChild(ov);
  }
  $('trashBtn').addEventListener('click', openTrash);

  /* undo a restore: the previous data was kept on the phone */
  $('prerestoreBtn').addEventListener('click', async function () {
    var raw = null;
    try { raw = JSON.parse(Store.getItem(PREREST_KEY) || 'null'); } catch (e) { /* ignore */ }
    if (!raw || !Array.isArray(raw.books)) { toast(t('restore_fail')); return; }
    if (!await window.CBAsk.ask(t('prerestore_confirm'), { yes: 'back', danger: true })) return;
    var next = L.sanitizeState(raw, { keepPin: false });
    next.settings.pinHash = state.settings.pinHash;
    next.settings.pinSalt = state.settings.pinSalt;
    restoredDebts(next);
    state = next;
    try { Store.removeItem(PREREST_KEY); } catch (e) { /* ignore */ }
    save(); renderAll();
    toast(t('restored'));
  });

  /* a backup (file or online): choose what comes back, as copies; replacing everything is under Advanced */
  function openRestore(parsed, when) {
    var next, items = [];
    try { next = L.sanitizeState(JSON.parse(JSON.stringify(parsed)), { keepPin: false }); } catch (e) { toast(t('restore_fail')); return; }
    var ph = parsed.photos && typeof parsed.photos === 'object' ? parsed : null, dd = when ? new Date(when) : null;
    function photos() { if (ph) putPhotos(ph).then(function () { renderAll(); }); }
    function freeName(list, name, max) {
      var base = name.slice(0, max - 16), nm = name, i = 2;
      function used(n) { return list.some(function (q) { return q.name === n; }); }
      if (used(nm)) { nm = base + ' (' + t('rst_copy') + ')'; while (used(nm)) nm = base + ' (' + t('rst_copy') + ' ' + i++ + ')'; }
      return nm;
    }
    next.books.forEach(function (b) {
      if (!b.entries.length && !b.opening) return;
      items.push({ name: '📒 ' + b.name, info: t('rst_book_info', { n: b.entries.length }), pick: function () {
        var c = JSON.parse(JSON.stringify(b)); delete c.sync; delete c.nolink; c.id = 'b' + L.newId(); c.name = freeName(state.books, c.name, 40);
        c.entries.forEach(function (e) { e.id = L.newId(); if (e.tr) e.tr = 0; if (e.contactId && !state.contacts.some(function (q) { return q.id === e.contactId; })) { var ct = next.contacts.filter(function (q) { return q.id === e.contactId; })[0]; if (ct) state.contacts.push(ct); else e.contactId = 0; } });
        if (!state.businesses.some(function (q) { return q.id === c.businessId; })) c.businessId = '';
        state.books.push(c);
      } });
    });
    var nc = next.contacts.filter(function (c) { return !state.contacts.some(function (q) { return q.id === c.id || q.name === c.name; }); });
    if (nc.length) items.push({ name: '👤 ' + t('rst_contacts'), info: t('rst_missing', { n: nc.length }), pick: function () { nc.forEach(function (c) { if (!state.contacts.some(function (q) { return q.id === c.id; })) state.contacts.push(c); }); } });
    var nd = next.debts.filter(function (d) { return !d.x && !state.debts.some(function (q) { return q.id === d.id && !q.x; }); });
    if (nd.length) items.push({ name: '🤝 ' + t('rst_debts'), info: t('rst_missing', { n: nd.length }), pick: function () {
      var now = Date.now(); nd.forEach(function (d) { state.debts = state.debts.filter(function (q) { return q.id !== d.id; }); d.u = now; state.debts.push(d); });
    } });
    var empty = !hasData();
    var nl = Object.keys(next.labour.r).filter(function (id) { return !next.labour.r[id].x && (!state.labour.r[id] || state.labour.r[id].x); });
    var na = next.accts.filter(function (d) { return !d.x && !state.accts.some(function (q) { return q.id === d.id && !q.x; }); });
    if (na.length) items.push({ name: '🏦 ' + t('bk_accounts'), info: t('rst_missing', { n: na.length }), pick: function () { na.forEach(function (d) { state.accts = state.accts.filter(function (q) { return q.id !== d.id; }); d.u = Date.now(); state.accts.push(d); }); } });
    if (nl.length) items.push({ name: '👷 ' + t('labour'), info: t('rst_missing', { n: nl.length }), pick: function () { nl.forEach(function (id) { window.CBLab.put(state.labour, id, next.labour.r[id]); }); } });
    window.CBRestore.open({
      lang: state.settings.lang, el: el, btn: btn, date: dd && !isNaN(dd) ? dd.toLocaleString() : '', empty: empty, items: items,
      pinOk: state.settings.pinHash ? function (pin) { var ok = pinRight(pin); if (!ok && pinWait()) toast(pinWaitText()); return ok; } : null,
      done: function (n) { save(); renderAll(); photos(); toast(t('rst_done', { n: n })); },
      all: async function () {
        if (!empty) try { Store.setItem(PREREST_KEY, JSON.stringify(state)); } catch (e2) { if (!await window.CBAsk.ask(t('rst_no_safety'), { yes: 'go', danger: true })) return; }
        next.settings.pinHash = state.settings.pinHash; next.settings.pinSalt = state.settings.pinSalt;
        /* what is online stays online and comes back by itself; the restored ones do not go up as second copies */
        if (!empty) { next.books.forEach(function (nb) { delete nb.sync; nb.nolink = true; }); }
        restoredDebts(next);
        state = next; ui.month = cal().monthKey(L.todayStr());
        save(); renderAll(); photos(); toast(t('restored'));
      }
    });
  }

  $('restoreBtn').addEventListener('click', function () { $('restoreFile').click(); });

  $('restoreFile').addEventListener('change', function () {
    var file = this.files && this.files[0];
    var input = this;
    if (!file) return;
    var reader = new FileReader();
    reader.onerror = function () { toast(t('restore_fail')); input.value = ''; };
    reader.onload = async function () {
      input.value = '';
      var text = String(reader.result || '');
      try {
        if (/^\s*\{/.test(text.replace(/^﻿/, ''))) {
          var parsed = JSON.parse(text);
          if (parsed && parsed.cashbookPhotos) { restorePhotos(parsed); return; }
          if (!parsed || !Array.isArray(parsed.books)) throw new Error('not a backup');
          openRestore(parsed, parsed.savedAt || '');
        } else {
          var res = L.entriesFromCsv(text);
          if (!res.entries.length) throw new Error('no rows');
          if (!await window.CBAsk.ask(t('import_confirm', { n: res.entries.length }), { yes: 'imp' })) return;
          if (!canAdd(book())) { toast(rightsNote(book())); return; }
          var entries = book().entries;
          res.entries.forEach(function (e) { e.id = L.newId(); entries.push(e); });
          save();
          renderAll();
          toast(t('restored') + (res.skipped ? ' (' + res.skipped + ' ' + t('skipped') + ')' : ''));
        }
      } catch (e) {
        toast(t('restore_fail'));
      }
    };
    reader.readAsText(file);
  });

  /* ---------- online sync (all books) and backup ---------- */
  (function () {
    var CS = window.CBSync;
    var CLOUD_KEY = 'cashbook.cloud.v1';   // sign-in and connection settings; never part of backups
    var cloud = CS.createCloud({
      fetch: function () { return window.fetch.apply(window, arguments); },
      store: {
        get: function () { try { return JSON.parse(Store.getItem(CLOUD_KEY) || '{}') || {}; } catch (e) { return {}; } },
        set: function (o) { if (paused) return; try { Store.setItem(CLOUD_KEY, JSON.stringify(o)); } catch (e) { /* ignore */ } }
      },
      now: function () { return Date.now(); },
      defaults: window.CB_CLOUD_DEFAULTS || {}
    });
    var info = {};            // online book id -> { meta, members } from the last sync
    var invite = '';          // last invite text shown
    var busy = false, again = false, syncFailed = false, timer = 0, advanced = false;
    var inviteRole = 'view', status = '', authMode = 'signin';
    var draft = { name: '', phone: '', company: '', role: '' };

    function errText(e) {
      var c = (e && e.code) || 'x';
      var m = { network: 'err_network', permission: 'err_permission', EMAIL_EXISTS: 'err_exists', INVALID_LOGIN_CREDENTIALS: 'err_login',
        INVALID_PASSWORD: 'err_login', EMAIL_NOT_FOUND: 'err_login', WEAK_PASSWORD: 'err_weak', INVALID_EMAIL: 'err_email',
        OPERATION_NOT_ALLOWED: 'err_provider', TOO_MANY_ATTEMPTS_TRY_LATER: 'err_many', API_KEY_INVALID: 'err_key',
        'not-configured': 'need_config', 'not-signed-in': 'need_signin' }[c];
      return m ? t(m) : t('err_generic', { c: c });
    }
    function fail(e) { toast(errText(e)); status = errText(e); syncBad = true; renderCloud(); }
    function ready() { return cloud.signedIn(); }
    /* books linked under another account on this device are left alone until that account signs in again */
    function linkedBooks() { var me = cloud.cfg().uid; return state.books.filter(function (b) { return !!b.sync && (!b.sync.uid || b.sync.uid === me); }); }
    function stamp(ms) { return ms ? new Date(ms).toLocaleString() : t('never'); }
    function roleName(r) { return t(r === 'owner' ? 'role_owner' : r === 'edit' ? 'role_edit' : r === 'add' ? 'role_add' : 'role_view'); }
    function roleOf(data) {
      var me = cloud.cfg().uid;
      if (!data || !data.meta) return null;
      return data.meta.owner === me ? 'owner' : (data.members && data.members[me] && data.members[me].role) || null;
    }
    function others(id) { var i = info[id]; return i ? Object.keys(i.members || {}).length : 0; }
    /* everyone who shares a book with you (members and owners, not you), remembered on this phone for offline use */
    window.__appUsers = function () {
      var me = '', out = {}, cache = [];
      try { me = cloud.cfg().uid || ''; } catch (e) {}
      try { cache = JSON.parse(Store.getItem('cashbook.users.v1') || '[]'); } catch (e) {}
      cache.forEach(function (u) { if (u && u.uid && u.uid !== me) out[u.uid] = u; });
      function add(uid, name, email) { if (uid && uid !== me && (name || email)) out[uid] = { uid: uid, name: String(name || '').slice(0, 60), email: String(email || '').slice(0, 80) }; }
      [info].forEach(function (src) {
        Object.keys(src || {}).forEach(function (id) {
          var d = src[id] || {};
          if (d.meta) add(d.meta.owner, d.meta.ownerName, d.meta.ownerEmail);
          Object.keys(d.members || {}).forEach(function (uid) { var m = d.members[uid] || {}; add(uid, m.name, m.email); });
        });
      });
      var list = Object.keys(out).map(function (k) { return out[k]; }).sort(function (a, b) { return (a.name || a.email).localeCompare(b.name || b.email); });
      try { Store.setItem('cashbook.users.v1', JSON.stringify(list.slice(0, 200))); } catch (e) {}
      return list;
    };

    /* icon in front of the book name: cloud = only mine, people = shared, eye = view only, phone = not synced */
    window.__myName = function () { var c = cloud.cfg(); return (c && c.profile && c.profile.name) || ''; };

    window.__bookIcon = function (b) {
      if (!b.sync) return b.nolink ? '📱 ' : '';
      if (b.sync.role === 'view') return '👁 ';
      if (b.sync.role === 'edit') return '👥 ';
      if (b.sync.role === 'add') return '➕ ';
      return others(b.sync.id) ? '👥 ' : '☁️ ';
    };

    /* ----- linking books to the online copy ----- */
    /* one at a time for the same thing: the share window and a sync may both want it online */
    var linking = {};
    function onceLink(key, f) { if (!linking[key]) linking[key] = f().then(function () { delete linking[key]; }, function (e) { delete linking[key]; throw e; }); return linking[key]; }
    function linkBook(b) { return onceLink(b.id, function () { return linkBook1(b); }); }
    function linkBook1(b) {
      var id = CS.newBookId();
      return cloud.createBook(id, b.name).then(function () {
        delete b.nolink;
        b.sync = { id: id, uid: cloud.cfg().uid, role: 'owner', S: {}, U: {}, D: {}, E: {}, last: 0, ix: false };
        saveRaw();
      });
    }
    function ensureLinked() {
      var chain = Promise.resolve(false);
      state.books.slice().forEach(function (b) {
        if (b.sync || b.nolink || !b.entries.length) return;       // empty books are linked when they get their first entry
        chain = chain.then(function (ch) { return linkBook(b).then(function () { return true; }); });
      });
      return chain;
    }
    function untouchedMain(b) {
      return b.id === 'main' && b.name === 'Main' && !b.sync && !b.nolink && !b.entries.length && !b.opening && !b.businessId && !L.budgetsText(b) &&
        !state.repeats.some(function (r) { return !r.x && r.bk === b.id; }) && state.books.indexOf(b) >= 0;
    }
    /* books of mine (and ones shared with me) that this phone does not have yet */
    function pullIndex() {
      return cloud.indexGet().then(function (idx) {
        idx = idx || {};
        var have = {}, added = false, mine = false, before = state.books.slice();
        state.books.forEach(function (b) { if (b.sync) have[b.sync.id] = 1; });
        var chain = Promise.resolve();
        Object.keys(idx).filter(function (id) { return !have[id]; }).forEach(function (id) {
          chain = chain.then(function () {
            if (window.CBSites.isSite(id)) return window.CBSites.indexPut(cloud, id, { n: String((idx[id] || {}).name || '').slice(0, 40) }).then(function () { return cloud.indexDelete(id); });      // given while this phone had an older version
            return cloud.getBook(id).catch(function (e) { if (e && e.code === 'permission') return null; throw e; }).then(function (data) {
              var role = roleOf(data);
              if (!role) return cloud.indexDelete(id);
              info[id] = { meta: data.meta, members: data.members || {} };
              var nb = { id: 'b' + L.newId(), name: String(data.meta.name || 'Book').slice(0, 40), entries: [],
                         sync: { id: id, role: role, S: {}, U: {}, last: 0, ix: true } };
              state.books.push(nb); added = true; if (role === 'owner') mine = true;
            });
          });
        });
        return chain.then(function () {
          // A brand-new phone starts with one untouched "Main" book: drop it when my own books arrive from my other phone.
          // Never any other book, however empty, and never because somebody shared a book with me.
          if (mine && before.length === 1 && untouchedMain(before[0])) {
            state.books = state.books.filter(function (b) { return b !== before[0]; });
            if (!bookById(state.current)) state.current = state.books[0].id;
          }
          if (added) saveRaw();
          return added;
        });
      });
    }

    /* ----- sync ----- */
    function syncBook(b) {
      var sy = b.sync, startRev = rev;
      return cloud.getBook(sy.id).catch(function (e) {
        if (e && e.code === 'permission') return null;      // removed from the book, or it was deleted online
        throw e;
      }).then(function (data) {
        var role = roleOf(data);
        if (!role) return { gone: true };
        info[sy.id] = { meta: data.meta, members: data.members || {} };
        if (role === 'owner') Object.keys(info[sy.id].members).forEach(function (u) { if (info[sy.id].members[u].code) cloud.dropCode(sy.id, u); });      // left there by an older version
        var r = CS.merge({ local: b.entries, S: sy.S, U: sy.U, D: sy.D, E: sy.E, remote: data.entries || null, role: role, now: Date.now(), sanitize: L.sanitizeEntry });
        var chain = cloud.pushEntries(sy.id, r.push);
        var nameOnline = data.meta.name, renamed = false, adopt = '';
        if (role === 'owner') {
          if (b.name !== sy.nm && nameOnline !== b.name) { chain = chain.then(function () { return cloud.setBookName(sy.id, b.name); }); renamed = true; }   // renamed on this phone
          else if (b.name === sy.nm && nameOnline && nameOnline !== b.name) adopt = nameOnline;                                                        // renamed on my other phone
        } else if (nameOnline && nameOnline !== b.name) adopt = nameOnline;
        // the opening balance follows the same rule as the name: only the owner sets it, everyone else takes it over
        var openOnline = L.money2(data.meta.opening), openHere = b.opening || 0, openTake = null;
        if (role === 'owner' && openHere !== (sy.op || 0)) { if (openOnline !== openHere) chain = chain.then(function () { return cloud.setBookOpening(sy.id, openHere); }); }
        else if (openOnline !== openHere) openTake = openOnline;
        var bgOnline = String(data.meta.budgets || ''), bgHere = L.budgetsText(b), bgTake = null;
        if (role === 'owner' && bgHere !== (sy.bg || '')) { if (bgOnline !== bgHere) chain = chain.then(function () { return cloud.setBookBudgets(sy.id, bgHere); }); }
        else if (bgOnline !== bgHere) bgTake = L.budgetsFrom(bgOnline);
        if (!sy.ix || renamed) chain = chain.then(function () { return cloud.indexPut(sy.id, renamed ? b.name : (adopt || b.name), role); });
        return chain.then(function () {
          if (rev !== startRev) { again = true; return { changed: false }; }   // edited meanwhile: merge again next round
          var changed = r.changed || sy.role !== role;
          b.entries = r.entries; seeEntries(b); sy.E = {}; sy.S = r.S; sy.U = r.U; sy.D = {}; sy.role = role; sy.uid = cloud.cfg().uid; sy.last = Date.now(); sy.ix = true;
          if (adopt) { b.name = adopt; changed = true; }
          if (openTake !== null) { b.opening = openTake; changed = true; }
          if (bgTake) { b.budgets = bgTake; changed = true; }
          sy.bg = L.budgetsText(b);
          sy.op = b.opening || 0;
          sy.nm = b.name;
          return { changed: changed };
        });
      });
    }
    /* The same Firebase database also serves the Construction Project Management app, which keeps its projects under
       projects/, pinvites/ and users/<uid>/projects. This app must never read, change or delete anything there. */
    /* ----- debts ----- */
    var DEBT_UID = 'cashbook.debtuid';     // the account these debts belong to: another account on this phone never gets them by itself
    function debtOwner() { try { return Store.getItem(DEBT_UID) || ''; } catch (e) { return ''; } }
    function setDebtOwner(v) { try { Store.setItem(DEBT_UID, v); } catch (e) { /* ignore */ } }
    window.__debtsForeign = function () { return ready() && !!debtOwner() && debtOwner() !== cloud.cfg().uid && (state.debts.concat(state.repeats, state.accts).some(function (d) { return !d.x; }) || labLive(state.labour) > 0); };
    window.__debtsClaim = function () { setDebtOwner(cloud.cfg().uid); syncAll(true); };
    function syncDebts() {
      if (window.__debtsForeign()) return Promise.resolve(false);
      state.repeats.forEach(function (r) { var b = r.x ? null : bookById(r.bk); if (b && b.sync) { r.bk = b.sync.id; stampDebt(r); } });   // the book got an online id meanwhile
      if (debtOwner() !== cloud.cfg().uid) { if (debtOwner()) { state.debts = []; state.repeats = []; state.accts = []; state.labour = window.CBLab.empty(); } setDebtOwner(cloud.cfg().uid); }   // only deletions of the other account were left
      var any = false;
      function one(kind, clean) {
        return cloud.ownGet(kind).then(function (online) {
          var m = L.mergeDebts(state[kind], online, clean);
          var ph = kind === 'debts' ? entryPhotoIds(state.debts) : [];
          state[kind] = m.list;                                   // no waiting between reading and storing: nothing typed meanwhile is lost
          if (m.changed) { any = true; saveRaw(); }
          if (ph.length) { var used = allPhotoIds(); deletePhotoIds(ph.filter(function (id) { return used.indexOf(id) < 0; })); }      // deleted on another phone
          return cloud.ownPush(kind, m.push);
        });
      }
      return one('debts', L.sanitizeDebt).then(function () { return one('repeats', L.sanitizeRepeat); }).then(function () { return one('accts', BK.sanitize); }).then(syncLabour).then(function (c) { return any || c; });
    }
    function syncLabour() {
      var B = window.CBLab, any = false, lab = state.labour;
      Object.keys(lab.r).forEach(function (id) { var r = lab.r[id], b = r.k === 's' && !r.x ? bookById(r.b) : null; if (b && b.sync && r.b !== b.sync.id) { var c = clone(r); c.b = b.sync.id; B.put(lab, id, c); } });   // as with repeating entries
      return cloud.labVersions().then(function (V) {
        V = V && typeof V === 'object' ? V : {}; var all = {}, chain = Promise.resolve();
        Object.keys(V).concat(B.buckets(state.labour)).forEach(function (b) { if (B.bucketOk(b)) all[b] = 1; });
        Object.keys(all).forEach(function (b) {
          chain = chain.then(function () {
            lab = state.labour;
            if (V[b] && V[b] === lab.v[b] && !Object.keys(lab.q).some(function (id) { return lab.r[id] && B.bucketOf(lab.r[id]) === b; })) return null;
            return cloud.labGet(b).then(function (online) {
              lab = state.labour; var m = B.merge(lab, b, online);                // no waiting between reading and storing
              if (V[b]) lab.v[b] = V[b];
              if (m.changed) any = true;
              saveRaw();
              return cloud.labPush(b, m.push).then(function () { Object.keys(m.push).forEach(function (id) { if (state.labour.r[id] && state.labour.r[id].u === m.push[id].u) delete state.labour.q[id]; }); saveRaw(); });
            });
          });
        });
        return chain;
      }).then(function () { return any; });
    }
    function syncAll(manual) {
      if (!ready()) { if (manual) toast(t('need_signin')); return Promise.resolve(); }
      if (paused || erasing) return Promise.resolve();
      if (busy) { again = true; return Promise.resolve(); }
      busy = true; again = false; dot('busy');
      var changed = false;
      return pullInbox().then(pullIndex).then(function (added) {
        if (added) changed = true;
        return ensureLinked();
      }).then(function (linked) {
        if (linked) changed = true;
        var chain = Promise.resolve();
        linkedBooks().forEach(function (b) {
          chain = chain.then(function () { return syncBook(b); }).then(function (r) {
            if (r.gone) {
              var gid = b.sync.id; changed = true;
              if (b.sync.role === 'owner' && b.sync.uid === cloud.cfg().uid && state.books.length > 1) {      // deleted on another device of mine: to Recently deleted here too
                delete b.sync; trashPut('book', b.name, b, {}, entryPhotoIds(b.entries), true);
                state.books = state.books.filter(function (x) { return x !== b; });
                if (state.current === b.id) state.current = state.books[0].id;
                toast(t('gone_trash', { n: b.name }));
              } else { toast(t('sync_gone', { n: b.name })); delete b.sync; b.nolink = true; }
              cloud.indexDelete(gid).catch(function () { /* ignore */ });
            } else if (r.changed) changed = true;
          });
        });
        return chain;
      }).then(syncDebts).then(function (ch) { if (ch) changed = true; return syncSites(); }).then(function (ch) { if (ch) changed = true; return peopleTick(); }).then(function () {
        busy = false; syncFailed = false; status = t('synced'); syncBad = false; syncedAt = Date.now(); dot('ok');
        saveRaw();
        if (changed) renderAll(); else renderCloud();
        if (manual) toast(t('synced'));
        if (again) { again = false; schedule(300); }
      }, function (e) { busy = false; syncFailed = true; if (manual) fail(e); else { status = errText(e); syncBad = true; renderCloud(); } dot('err'); });
    }
    function schedule(ms) {
      if (!ready()) return;
      clearTimeout(timer);
      timer = setTimeout(function () { syncAll(false); }, ms == null ? 2500 : ms);
    }
    /* ----- people: a shared list for the three apps ----- */
    var people = window.CBPeople.create({ app: 'callaa', cloud: cloud }), news = window.CBPeople.createNews({ people: people, cloud: cloud, app: 'callaa', title: 'CallaaBook', lang: function () { return state.settings.lang; }, el: el, btn: btn, toast: toast,
      fail: function (e) { fail(e); }, users: function () { return window.__appUsers ? window.__appUsers() : knownUsers(); }, ready: function () { return ready(); }, changed: function () { if (window.__newsBell) window.__newsBell(); }, open: function () { if (window.__openNews) window.__openNews(); } });
    window.__news = news; window.__peopleOpened = news.opened;
    function ptr(k, v) { return window.CBPeople.tr(state.settings.lang, k, v); }
    function peopleHost(redraw) { return { people: people, lang: function () { return state.settings.lang; }, el: el, btn: btn, toast: toast, fail: fail, redraw: redraw, news: news }; }
    function pullInbox() {
      return people.pull(function (it) { return window.CBSites.isSite(it.id) ? window.CBSites.indexPut(cloud, it.id, { n: String(it.name || '').slice(0, 40) }) : cloud.indexPut(it.id, it.name, it.role); }).then(function (got) {
        if (got.length) news.fresh();
      }, function (e) { if (e && e.code === 'network') throw e; });
    }

    /* ----- the share window (share.js) and invite links ----- */
    function toSignIn() { authOpen = true; showView('settings'); renderCloud(); var g = $('sgAccount'); if (g) g.scrollIntoView(); }
    function whenIdle() { return new Promise(function (ok) { (function look() { if (busy) setTimeout(look, 150); else ok(); })(); }); }      // a sync may be putting the same thing online
    function shareBase(o) {
      o.app = 'callaa'; o.people = people; o.cloud = cloud; o.lang = function () { return state.settings.lang; }; o.el = el; o.btn = btn; o.toast = toast; o.fail = fail;
      o.ptr = ptr; o.ekey = window.CBPeople.ekey; o.signedIn = ready; o.signIn = toSignIn; return o;
    }
    var joiner = window.CBShare.createJoin({ app: 'callaa', cloud: cloud, lang: function () { return state.settings.lang; }, toast: toast, ready: function () { return ready(); }, signIn: toSignIn,
      join: function (c) { joinBook(c, true); }, locked: function () { return $('lock').classList.contains('open'); } });
    window.__joinLook = joiner.look;
    function giveWish(id, who, r) { if (window.CBSites.isSite(id)) return giveSite(id, who).then(function () { return true; }); return cloud.getBook(id).then(function (d) { return !d || roleOf(d) !== 'owner' ? false : cloud.addMember(id, who, r.role); }); }
    function peopleTick() { if (erasing) return Promise.resolve(); return news.tick().then(function () { return window.CBShare.settle({ people: people, cloud: cloud, lang: function () { return state.settings.lang; }, toast: toast, ekey: window.CBPeople.ekey, give: giveWish }); }).catch(function () { /* next time */ }); }
    /* everyone I already share with */
    function knownUsers() {
      var out = [];
      [info].forEach(function (src) { Object.keys(src).forEach(function (id) { var d = src[id] || {}; if (d.meta && d.meta.owner) out.push({ uid: d.meta.owner, name: d.meta.ownerName, email: d.meta.ownerEmail }); Object.keys(d.members || {}).forEach(function (u) { out.push({ uid: u, name: d.members[u].name, email: d.members[u].email }); }); }); });
      return out;
    }
    window.__cloudReady = ready;
    window.__lastCloudBackup = function () { return cloud.cfg().lastBackup; };
    window.__scheduleSync = function () { schedule(); };
    window.__signedIn = ready;
    window.__syncNow = function () { return syncAll(true); };

    /* deleting a synced book also removes (owner) or leaves (member) the online copy, otherwise it would come back */
    window.__cloudRelease = async function (b) {
      var owner = b.sync.role === 'owner';
      if (!await window.CBAsk.ask(t(owner ? 'confirm_delete_book_online' : 'confirm_leave_delete'), { yes: owner ? 'del' : 'leave', danger: true })) return Promise.resolve(false);
      if (!ready()) { toast(t('need_signin')); return Promise.resolve(false); }
      var id = b.sync.id, me = cloud.cfg().uid;
      return (owner ? cloud.deleteBook(id) : cloud.removeMember(id, me)).then(function () {
        return cloud.indexDelete(id);
      }).then(function () { return true; }, function (e) { fail(e); return false; });
    };

    /* ----- backup of everything ----- */
    function backupText() {
      var copy = JSON.parse(JSON.stringify(state));
      delete copy.settings.pinHash; delete copy.settings.pinSalt;
      copy.repeats.forEach(function (r) { copy.books.forEach(function (b) { if (b.sync && b.sync.id === r.bk) r.bk = b.id; }); });   // the copy has no online ids
      Object.keys(copy.labour.r).forEach(function (id) { var r = copy.labour.r[id]; if (r.k === 's') copy.books.forEach(function (b) { if (b.sync && b.sync.id === r.b) r.b = b.id; }); });
      copy.labour.v = {}; copy.labour.q = {}; Object.keys(copy.labour.r).forEach(function (id) { delete copy.labour.r[id].o; });
      copy.books.forEach(function (b) { delete b.sync; delete b.nolink; });
      return JSON.stringify(copy);
    }
    function backupNow(quiet) {
      if (WEB || erasing) return Promise.resolve();          // the online backup is the phone's
      return cloud.backupPut(backupText()).then(function () {
        cloud.patchCfg({ lastBackup: Date.now() });
        if (!quiet) toast(t('cloud_backup_done'));
        renderCloud();
      }, function (e) { if (!quiet) fail(e); });
    }
    function restoreNow() {
      cloud.backupGet().then(function (b) {
        if (!b || typeof b.data !== 'string') { toast(t('cloud_no_backup')); return; }
        openRestore(JSON.parse(b.data), b.u || 0);
      }).catch(fail);
    }

    /* ----- sites shared with foremen (sitelink.js) ----- */
    var SITES = 'cashbook.sites.v1', siteMem = null, siteUid = '';
    function siteC() {
      var u = cloud.cfg().uid || ''; if (siteMem && siteUid === u) return siteMem;
      var all = {}; try { all = JSON.parse(Store.getItem(SITES)) || {}; } catch (e) { /* nothing yet */ }
      siteUid = u; siteMem = Object.assign(window.CBSites.empty(), u && all[u]); return siteMem;
    }
    function keepSites() { if (!siteUid || paused) return; var all = {}; try { all = JSON.parse(Store.getItem(SITES)) || {}; } catch (e) { /* nothing yet */ } all[siteUid] = siteMem; try { Store.setItem(SITES, JSON.stringify(all)); } catch (e) { /* full */ } }
    function syncSites() {
      if (window.__debtsForeign()) return Promise.resolve(false);
      var C = siteC(), before = JSON.stringify(state.labour.q);
      return window.CBSites.syncAll(cloud, state.labour, C, L.todayStr()).then(function (r) {
        keepSites(); saveRaw(); r.gone.forEach(function (n) { toast(t('fm_gone', { n: n })); });
        if (JSON.stringify(state.labour.q) !== before) again = true;      // what the foremen marked goes to my other phones
        return r.changed;
      }, function (e) { keepSites(); saveRaw(); throw e; });
    }
    function giveSite(id, who) { var m = { role: 'mark', name: String(who.name || '').slice(0, 60), email: String(who.email || '').slice(0, 120) }; return cloud.db('PUT', 'sites/' + id + '/members/' + who.uid, m).then(function () { return m; }); }
    function noRules(e) { if (e && e.code === 'permission') { toast(t('fm_rules')); return; } fail(e); }
    function joinSite(p) {
      var X = window.CBSites, C = siteC();
      if (C.own[p.bookId] || (C.got[p.bookId] && !C.got[p.bookId].gone)) { toast(t('already_joined')); return; }
      X.join(cloud, p.bookId, p.code).then(function () { return cloud.db('GET', 'sites/' + p.bookId + '/meta/name'); }).then(function (n) {
        return X.indexPut(cloud, p.bookId, { n: String(n || '').slice(0, 40) }).then(function () { var g = C.got[p.bookId] = X.given(p.bookId, n); return X.syncGiven(cloud, p.bookId, g, L.todayStr()); });
      }).then(function () { keepSites(); showView('labour'); labour.showGiven(p.bookId); toast(t('fm_joined', { n: C.got[p.bookId].n })); }).catch(fail);
    }
    window.__sites = {
      got: function () { return ready() ? siteC().got : {}; }, notes: function () { return ready() ? siteC().notes : []; }, clearNote: function (i) { siteC().notes.splice(i, 1); keepSites(); },
      marked: function () { keepSites(); schedule(); },
      shared: function (local) { var s = state.labour.r[local], c = s && s.o && ready() && siteC().own[s.o]; return c ? Object.keys(c.members).length : 0; },
      by: function (local, date) { var s = state.labour.r[local], c = s && s.o && ready() && siteC().own[s.o], b = c && c.by[window.CBSites.dayNo(date)]; if (!b) return null; var m = c.members[b.b] || {}, d = new Date(b.at), z = function (n) { return (n < 10 ? '0' : '') + n; }; return { n: m.name || m.email || '', t: z(d.getHours()) + ':' + z(d.getMinutes()) }; },
      leave: function (id) { window.CBSites.leave(cloud, id).then(function () { delete siteC().got[id]; keepSites(); renderAll(); }, fail); },
      share: function (local) {
        var X = window.CBSites; function s() { return state.labour.r[local] || {}; } function c() { var C = siteC(); return C.own[s().o] || (C.own[s().o] = { ver: '', seen: {}, by: {}, members: {} }); } function at(u) { return 'sites/' + s().o + '/members/' + u; } function touch() { c().wages = ''; c().again = true; keepSites(); schedule(0); }
        var host = shareBase({
          name: function () { return s().n; }, id: function () { return s().o || ''; }, auto: true,
          link: function () { return whenIdle().then(function () { return X.link(cloud, state.labour, local); }).then(function () { save(); schedule(0); }); },
          owner: function () { return true; }, ownerName: function () { return ''; }, myRole: function () { return ''; }, leave: function () { /* mine */ },
          roles: [['mark', t('fm_mark')]], role: function () { return 'mark'; }, setRole: function () { /* only one */ }, rights: function () { return { role: 'mark' }; },
          load: function () { return X.link(cloud, state.labour, local).then(function () { return cloud.db('GET', 'sites/' + s().o + '/members'); }).then(function (m) { c().members = m || {}; keepSites(); }); }, members: function () { return s().o ? c().members : {}; },
          give: function (who) { return giveSite(s().o, who).then(function (m) { c().members[who.uid] = m; touch(); }); },
          change: function () { return Promise.resolve(); }, remove: function (u) { return cloud.db('DELETE', 'sinvites/' + s().o).then(function () { return cloud.db('DELETE', at(u)); }).then(function () { delete c().members[u]; touch(); }); },
          confirmRemove: async function (n) { return await window.CBAsk.ask(t('fm_remove_q', { n: n, s: s().n }) + '\n\n' + t('links_too'), { yes: 'rem', danger: true }); },
          invite: function () { return cloud.createSiteInvite(s().o).then(function (k) { return s().o + '.' + k; }); }, revoke: function () { return cloud.db('DELETE', 'sinvites/' + s().o); }, inviteNote: function () { return t('fm_invite'); },
          memberExtra: function (u, m, redraw) {
            var l = el('label', 'check shwage'), i = document.createElement('input'); i.type = 'checkbox'; i.checked = m.w === true; l.appendChild(i); l.appendChild(el('span', null, t('fm_wage_sw')));
            i.addEventListener('change', function () { i.disabled = true; (i.checked ? cloud.db('PUT', at(u) + '/w', true) : cloud.db('DELETE', at(u) + '/w')).then(function () { if (i.checked) m.w = true; else delete m.w; touch(); redraw(); }, function (e) { noRules(e); redraw(); }); });
            return l;
          },
          changed: function () { renderAll(); }
        });
        host.fail = noRules; window.CBShare.open(host);
      }
    };

    /* ----- sharing ----- */
    window.__shareBook = function (b) {
      function inf() { return (b.sync && info[b.sync.id]) || {}; }
      window.CBShare.open(shareBase({
        name: function () { return b.name; }, id: function () { return b.sync ? b.sync.id : ''; }, auto: !b.nolink,
        link: function () { return whenIdle().then(function () { return b.sync ? null : linkBook(b); }).then(function () { schedule(0); renderAll(); }); },
        owner: function () { return b.sync.role === 'owner'; }, ownerName: function () { var m = inf().meta || {}; return m.ownerName || m.ownerEmail || ''; }, myRole: function () { return roleName(b.sync.role); }, leave: function () { leaveBook(b); },
        roles: [['view', t('role_view')], ['add', t('role_add')], ['edit', t('role_edit')]], role: function () { return inviteRole; }, setRole: function (v) { inviteRole = v; }, rights: function () { return { role: inviteRole }; },
        load: function () { return cloud.getBook(b.sync.id).then(function (d) { if (d && d.meta) info[b.sync.id] = { meta: d.meta, members: d.members || {} }; }); }, members: function () { return inf().members; },
        give: function (who, r) { return cloud.addMember(b.sync.id, who, r.role).then(function (m) { if (inf().members) inf().members[who.uid] = m; }); },
        change: function (u, r) { return cloud.revokeInvites(b.sync.id).then(function () { return cloud.setRole(b.sync.id, u, r); }).then(function () { inf().members[u].role = r; toast(t('links_off')); }); }, inviteNote: function () { return t('invite_days'); },      /* open links go first: an old one would give the old rights back */
        remove: function (u) { return cloud.revokeInvites(b.sync.id).then(function () { return cloud.removeMember(b.sync.id, u); }).then(function () { delete inf().members[u]; }); },
        confirmRemove: async function (n) { return await window.CBAsk.ask(t('cf_remove_member', { name: n, book: b.name }) + '\n\n' + t('links_too'), { yes: 'rem', danger: true }); },
        invite: function (r) { return cloud.createInvite(b.sync.id, r.role).then(function (c) { return b.sync.id + '.' + c; }); }, revoke: function () { return cloud.revokeInvites(b.sync.id); },
        changed: function () { renderBooks(); renderCloud(); if (typeof renderBookList === 'function') renderBookList(); }
      }));
    };
    /* a code, a link, or the whole message */
    window.__joinByCode = function () {
      if (!ready()) { toast(t('need_signin')); toSignIn(); return; }
      openForm({ title: t('join'), submitLabel: t('join'), fields: [{ key: 'code', label: t('join_ph'), type: 'text', value: '', required: true, max: 1500 }],
        onSubmit: function (v) { var c = window.CBShare.codeIn(v.code); if (!CS.parseShare(c)) return t('bad_code'); joinBook(c, true); return null; } });
    };
    function joinBook(text, show) {
      var p = CS.parseShare(window.CBShare.codeIn(text));
      if (!p) { toast(t('bad_code')); return; }
      if (!ready()) { toast(t('need_signin')); return; }
      if (p.role === 'mark') { joinSite(p); return; }
      if (p.bookId.indexOf('sp') === 0) { toast(t('bad_code')); return; }
      if (state.books.some(function (b) { return b.sync && b.sync.id === p.bookId; })) { toast(t('already_joined')); return; }
      cloud.join(p.bookId, p.code, p.role).then(function () { return cloud.getBook(p.bookId); }).then(function (data) {
        if (!data || !data.meta) throw { code: 'permission' };
        var nb = { id: 'b' + L.newId(), name: String(data.meta.name || 'Shared').slice(0, 40), entries: [],
                   sync: { id: p.bookId, role: p.role, S: {}, U: {}, last: 0, ix: false } };
        state.books.push(nb); state.current = nb.id;
        if (show) { ui.bookOpen = true; showView('entries'); }
        save(); toast(t('joined', { n: nb.name }));
        return syncAll(false);
      }).then(function () { renderAll(); }).catch(function (e) { fail(e && e.code ? e : { code: 'permission' }); });
    }
    async function leaveBook(b) {
      if (!await window.CBAsk.ask(t('confirm_leave'), { yes: 'leave', danger: true })) return;
      var id = b.sync.id, me = cloud.cfg().uid;
      cloud.removeMember(id, me).then(function () { return cloud.indexDelete(id); }).then(function () {
        delete b.sync; b.nolink = true; save(); renderAll();
      }, fail);
    }

    /* ----- panel ----- */
    function field(label, type, value, id, ph) {
      var l = el('label', 'field'); l.appendChild(el('span', null, label));
      var i = document.createElement('input'); i.type = type; i.id = id; i.value = value || '';
      i.autocomplete = id === 'cMail' ? 'username' : id === 'cPass' ? (authMode === 'signup' ? 'new-password' : 'current-password') : id === 'cPass2' ? 'new-password' : 'off';
      if (/^c(Mail|Pass2?)$/.test(id)) i.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); submitAuth(); } });
      i.setAttribute('autocapitalize', type === 'text' && /Name|Co|Job/.test(id) ? 'words' : 'off'); i.spellcheck = false;
      if (ph) i.placeholder = ph;
      l.appendChild(i); return l;
    }
    function val(id) { var e = $(id); return e ? e.value.trim() : ''; }
    function profileFields(P, p) {
      P.appendChild(field(t('full_name'), 'text', p.name, 'pName'));
      P.appendChild(field(t('phone'), 'tel', p.phone, 'pPhone'));
      P.appendChild(field(t('company'), 'text', p.company, 'pCompany'));
      P.appendChild(field(t('job_role'), 'text', p.role, 'pRole'));
    }
    function readProfile() { return { name: val('pName'), phone: val('pPhone'), company: val('pCompany'), role: val('pRole') }; }

    /* First steps after signing in. The one online backup of the account is not replaced by a phone that has nothing in it yet,
       nor by a computer: contacts, businesses and photos may be only on the phone. */
    function signedInNow() {
      var a = document.activeElement; if (a && a.blur) a.blur();
      var fresh = isEmpty();
      status = '';
      if (WEB) showView('entries');
      renderAll(); syncAll(false); joiner.go(false);
      if (wantDelete) { wantDelete = false; openDelete(); }
      if (fresh) cloud.patchCfg({ lastBackup: Date.now() }); else backupNow(true);
    }
    function isEmpty() { return !state.contacts.length && !state.businesses.length && state.books.every(function (b) { return !b.entries.length; }); }
    async function forgot() {
      var mail = val('cMail');
      if (!mail) { toast(t('forgot_need')); $('cMail').focus(); return; }
      if (!await window.CBAsk.ask(t('forgot_ask', { m: mail }), { yes: 'send' })) return;
      cloud.resetPassword(mail).then(function () { window.CBAsk.tell(t('forgot_sent'), { good: true }); }, fail);
    }
    /* web: signing out also removes the books from this computer, after everything is online */
    async function signOutWeb() {
      if (!await window.CBAsk.ask(t('cf_signout_web'), { yes: 'out', danger: true })) return;
      var tries = 0;
      function finish() {
        if (busy) { setTimeout(finish, 200); return; }
        var r0 = rev;
        syncAll(false).then(async function () {
          if (rev !== r0 && tries++ < 3) { finish(); return; }      // changed meanwhile: once more
          var left = [], n = allPhotoIds().length;
          if (syncFailed) left.push(t('w_left_sync'));
          state.books.forEach(function (b) { if (!b.sync && (b.entries.length || b.opening)) left.push('“' + b.name + '” (' + b.entries.length + ')'); });
          if (n) left.push(t('w_left_photos', { n: n }));
          if (state.contacts.length || state.businesses.length) left.push(t('w_left_biz'));
          if (left.length && !await window.CBAsk.ask(t('w_left') + '\n\n• ' + left.join('\n• ') + '\n\n' + t('w_left_ask'), { yes: 'out', danger: true })) return;
          cloud.signOut(); wipeWeb();
        });
      }
      finish();
    }
    function wipeWeb() {
      var st = state.settings, keep = L.sanitizeState({ settings: { lang: st.lang, currency: st.currency, calendar: st.calendar, theme: st.theme } }, {});
      paused = true;
      Store.wipe();
      try { Store.setItem(STORAGE_KEY, JSON.stringify(keep)); Store.setItem('cashbook.guide.v1', '1'); } catch (e) { /* ignore */ }
      window.CBPhotos.wipe().then(function () { location.reload(); });
    }

    /* deleting the online data or the whole account (account.js) */
    var erasing = false, wantDelete = false;
    function openDelete() {
      window.CBAccount.open({ cloud: cloud, lang: function () { return state.settings.lang; }, el: el, btn: btn, toast: toast, fail: fail, web: WEB, googleClientId: (window.CB_CLOUD_DEFAULTS || {}).googleClientId,
        ids: function () { return state.books.filter(function (b) { return b.sync; }).map(function (b) { return b.sync.id; }); },
        backup: function () { doBackup(); }, hold: function (on) { erasing = on; }, ready: whenIdle,
        forgot: async function () { var m = cloud.cfg().email; if (await window.CBAsk.ask(t('forgot_ask', { m: m }), { yes: 'send' })) cloud.resetPassword(m).then(function () { window.CBAsk.tell(t('forgot_sent'), { good: true }); }, fail); },
        done: function (mode, here) {
          cloud.signOut(); people.reset(); news.reset(); cloud.patchCfg({ profile: null, wishes: null, join: null, lastBackup: 0 });
          if (WEB) { wipeWeb(); return; }
          if (here) { wipePhone(); return; }
          /* the phone keeps its own books, off the internet; what was shared with me goes */
          state.books = state.books.filter(function (b) { return !b.sync || b.sync.role === 'owner'; });
          state.books.forEach(function (b) { if (b.sync) { delete b.sync; b.nolink = true; } });
          if (!state.books.length) state.books = L.sanitizeState({}, {}).books;
          if (!bookById(state.current)) state.current = state.books[0].id;
          info = {}; erasing = false; save(); renderAll();
        } });
    }
    function wipePhone() {
      paused = true;
      try { if (window.AndroidBridge) window.AndroidBridge.setNotifications('[]'); } catch (e) { /* ignore */ }
      deletePhotoIds(allPhotoIds());
      try { localStorage.clear(); } catch (e) { /* ignore */ }       // the app's own storage: nothing else lives in it
      location.reload();
    }
    window.__wantDelete = function () { if (ready()) openDelete(); else { wantDelete = true; toSignIn(); } };

    function submitAuth() {
      var c = cloud.cfg();
      var db = CS.cleanDbUrl($('cDb') ? val('cDb') : c.dbUrl);
      if (!db) { toast(t('bad_db_url')); return; }
      var key = ($('cKey') ? val('cKey') : c.apiKey || '').replace(/["'\s,]/g, '');
      var mail = val('cMail'), pw = $('cPass').value;
      if (!key || !mail || !pw) { toast(t('need_config')); return; }
      var prof = null;
      if (authMode === 'signup') {
        prof = readProfile(); draft = prof;
        if (!prof.name) { toast(t('need_name')); $('pName').focus(); return; }
        if (pw !== $('cPass2').value) { toast(t('pw_mismatch')); return; }
      }
      cloud.patchCfg({ dbUrl: db, apiKey: key, email: mail });
      var p = authMode === 'signup'
        ? cloud.signUp(mail, pw).then(function () { return cloud.profilePut(prof); })
        : cloud.signIn(mail, pw).then(function () { return cloud.profileGet().catch(function () { return null; }); });
      p.then(signedInNow, fail);
    }

    /* one line of the Settings page: icon, name, a short explanation; with `run` it is a button */
    var SIC = {
      trash: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10 11v5M14 11v5"/>',
      cloud: '<path d="M7 18a4 4 0 01-.5-8 6 6 0 0111.5-1A4.5 4.5 0 0117 18z"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 20c1-4 4-6 8-6s7 2 8 6"/>', people: '<circle cx="9" cy="9" r="3"/><path d="M3 19c.6-3 3-5 6-5s5.4 2 6 5M16 6.5a3 3 0 010 5.5M18 14.5c1.7.8 2.7 2.4 3 4.5"/>',
      key: '<circle cx="8" cy="14" r="4"/><path d="M11 11l8-8M16 6l3 3"/>', out: '<path d="M14 4H5v16h9M10 12h11M17 8l4 4-4 4"/>', book: '<path d="M5 4h12a2 2 0 012 2v14H7a2 2 0 01-2-2zM5 18a2 2 0 012-2h12M9 8h6"/>', share: '<circle cx="6" cy="12" r="2.5"/><circle cx="17" cy="6" r="2.5"/><circle cx="17" cy="18" r="2.5"/><path d="M8.3 10.8l6.4-3.6M8.3 13.2l6.4 3.6"/>', back: '<path d="M4 12a8 8 0 108-8 8 8 0 00-6 3M6 3v4h4"/>' };
    var acc = {}, authOpen = !!WEB, syncedAt = 0, syncBad = false;
    function two2(n) { return ('0' + n).slice(-2); }
    function hhmm(ms) { var d = new Date(ms); return two2(d.getHours()) + ':' + two2(d.getMinutes()); }
    function when(ms) { if (!ms) return stamp(ms); var d = new Date(ms); return fmtDate(d.getFullYear() + '-' + two2(d.getMonth() + 1) + '-' + two2(d.getDate())) + ', ' + hhmm(ms); }   // in the chosen calendar
    function setRow(icon, title, sub, run) {
      var r = el(run ? 'button' : 'div', 'setrow' + (run ? ' go' : '')), i = el('span', 'sic'), x = el('span', 'stx');
      if (run) { r.type = 'button'; r.addEventListener('click', run); }
      i.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + SIC[icon] + '</svg>'; r.appendChild(i);
      x.appendChild(el('b', null, title)); if (sub) x.appendChild(el('small', null, sub)); r.appendChild(x);
      if (run) r.appendChild(el('span', 'chev', '›'));
      return r;
    }
    function fold(key, icon, title, sub, badge, fill, at) {
      var P = at || $('cloudPanel'), r = setRow(icon, title, sub, function () { acc[key] = !acc[key]; renderCloud(); });
      r.setAttribute('aria-expanded', acc[key] ? 'true' : 'false');
      if (badge) r.insertBefore(el('span', 'cnt new', badge), r.lastChild);
      P.appendChild(r);
      if (acc[key]) { var B = el('div', 'setbody'); fill(B); P.appendChild(B); }
    }
    /* the online backup sits with the backup file, in the group "Backup and safety" */
    function cloudBackupRows() {
      var B = $('cloudBackup'); B.textContent = ''; if (WEB) return;   // the online backup is the phone's
      if (!ready()) { B.appendChild(setRow('cloud', t('st_online'), t('st_online_out'), function () { authOpen = true; renderCloud(); $('sgAccount').scrollIntoView({ behavior: 'smooth' }); })); return; }
      var r = setRow('cloud', t('st_online'), t('cloud_last_backup', { t: when(cloud.cfg().lastBackup) })), s = el('span', 'sct');
      s.appendChild(btn(t('cloud_backup_now'), '', function () { backupNow(false); })); r.appendChild(s); B.appendChild(r);
      B.appendChild(setRow('back', t('cloud_restore'), t('st_online_restore_sub'), restoreNow));
    }
    /* the group "This book": what it is, and sharing it */
    function bookRows() {
      var K = $('bookPanel'), b = book(); K.textContent = '';
      var on = ready(), sy0 = on && b.sync, n = sy0 && info[sy0.id] ? Object.keys(info[sy0.id].members || {}).length : 0;
      K.appendChild(setRow('book', b.name, !on ? t('st_only') : sy0 ? t('sharing_on', { r: roleName(sy0.role) }) + ' · ' + t('last_sync', { t: when(sy0.last) }) : t(b.nolink ? 'book_local_only' : 'book_syncs_later')));
      if (!on) { K.appendChild(setRow('share', t('st_share'), t('st_share_out'), function () { authOpen = true; renderCloud(); $('sgAccount').scrollIntoView({ behavior: 'smooth' }); })); return; }
      K.appendChild(setRow('share', t('st_share'), n ? t('members') + ': ' + n : t('st_share_sub'), function () { window.__shareBook(b); }));
    }
    function renderCloud() {
      var P = $('cloudPanel');
      if (!P) return;
      if ((P.contains(document.activeElement) || $('bookPanel').contains(document.activeElement)) && document.activeElement.tagName === 'INPUT') return;   // do not disturb typing
      var c = cloud.cfg();
      P.textContent = '';
      cloudBackupRows(); bookRows();

      if (!ready()) {
        var D = window.CB_CLOUD_DEFAULTS || {};
        P.appendChild(setRow('cloud', t('st_safe'), t(WEB ? 'w_welcome' : 'st_safe_sub')));
        var F0 = P; P = el('div', 'setbody'); F0.appendChild(P);
        if (window.AndroidBridge && window.AndroidBridge.googleSignIn && D.googleClientId) {
          var gb = btn('', 'block google', function () { window.AndroidBridge.googleSignIn(D.googleClientId); });
          gb.appendChild(el('b', 'gmark', 'G')); gb.appendChild(document.createTextNode(' ' + t('continue_google')));
          P.appendChild(gb);
          if (authOpen) P.appendChild(el('p', 'muted small center', t('or_email')));
        }
        if (!authOpen) {
          var two = el('div', 'btnrow');
          [['signin', t('st_email')], ['signup', t('sign_up')]].forEach(function (x, k) { two.appendChild(btn(x[1], k || P.children.length ? '' : 'primary', function () { authMode = x[0]; authOpen = true; renderCloud(); if ($('cMail')) $('cMail').focus(); })); });
          P.appendChild(two); return;
        }
        var tabs = el('div', 'seg');
        [['signin', t('sign_in')], ['signup', t('sign_up')]].forEach(function (x) {
          var bt = btn(x[1], authMode === x[0] ? 'on' : '', function () {
            if ($('cMail')) cloud.patchCfg({ email: val('cMail') });
            if ($('pName')) draft = readProfile();
            authMode = x[0]; renderCloud();
          });
          tabs.appendChild(bt);
        });
        P.appendChild(tabs);
        P.appendChild(field(t('email'), 'email', c.email, 'cMail'));
        P.appendChild(field(t('password'), 'password', '', 'cPass'));
        if (authMode === 'signup') {
          P.appendChild(field(t('confirm_password'), 'password', '', 'cPass2'));
          P.appendChild(el('p', 'muted small', t('about_you')));
          profileFields(P, draft);
        }
        P.appendChild(btn(authMode === 'signup' ? t('sign_up') : t('sign_in'), 'primary block', submitAuth));
        if (authMode === 'signin') P.appendChild(btn(t('forgot_pw'), 'block linkbtn', forgot));
        var builtIn = !!(D.dbUrl && D.apiKey);   // the connection is part of the app: nothing to type or change
        if (!builtIn) P.appendChild(btn(t('advanced'), 'block', function () { advanced = !advanced; renderCloud(); }));
        if (!builtIn && advanced) {
          P.appendChild(field(t('db_url'), 'url', c.dbUrl, 'cDb'));
          P.appendChild(field(t('api_key'), 'text', c.apiKey, 'cKey'));
        }
      } else {
        var pr = c.profile || {};
        var who = el('div', 'who setwho'), S0 = people.state(), nReq = Object.keys(S0.reqs || {}).length, nPeople = S0.loaded ? people.list().length : 0;
        who.appendChild(el('div', 'avatar', (pr.name || c.email || '?').trim().charAt(0).toUpperCase()));
        var wt = el('div', 'whotext');
        wt.appendChild(el('strong', null, pr.name || c.email || ''));
        if (pr.name) wt.appendChild(el('span', 'muted small', c.email || ''));
        var bad = syncBad && status;
        var st = el('span', 'small syncline' + (bad ? ' bad' : syncedAt ? ' good' : '')); st.appendChild(el('i')); st.appendChild(document.createTextNode(bad ? status : syncedAt ? t('st_synced', { t: hhmm(syncedAt) }) : t('st_syncing')));
        wt.appendChild(st);
        who.appendChild(wt);
        who.appendChild(btn(t('sync_now'), 'primary', function () { syncAll(true); }));
        who.appendChild(el('span', 'muted small whonote', t('all_books_synced', { n: linkedBooks().length })));
        P.appendChild(who);
        if (!pr.name) acc.profile = true;
        if (nReq && acc.people == null) acc.people = true;
        fold('profile', 'user', t('my_profile'), pr.name ? [pr.role, pr.company, pr.phone].filter(Boolean).join(' · ') : t('complete_profile'), '', function (B) {
          profileFields(B, pr.name ? pr : draft);
          B.appendChild(btn(t('save'), 'primary block', function () {
            var p2 = readProfile();
            if (!p2.name) { toast(t('need_name')); return; }
            cloud.profilePut(p2).then(function () { toast(t('profile_saved')); acc.profile = false; renderCloud(); }, fail);
          }));
        });
        fold('people', 'people', ptr('title'), nPeople ? t('st_people_n', { n: nPeople }) : t('st_people_sub'), nReq ? t('st_req', { n: nReq }) : '', function (B) { B.classList.add('ppbody'); window.CBPeople.panel(B, peopleHost(renderCloud)); });
        var out = setRow('out', t('sign_out'), WEB ? '' : t('st_signout_sub'), async function () { if (WEB) { signOutWeb(); return; } if (!await window.CBAsk.ask(t('cf_signout'), { yes: 'out' })) return; cloud.signOut(); people.reset(); news.reset(); info = {}; invite = ''; status = ''; syncedAt = 0; syncBad = false; acc = {}; authOpen = false; renderAll(); });
        out.classList.add('risk'); P.appendChild(out);
        var dl = setRow('trash', window.CBAccount.tr(state.settings.lang, 'row'), window.CBAccount.tr(state.settings.lang, 'row_sub'), openDelete);
        dl.id = 'delAccount'; dl.classList.add('risk'); P.appendChild(dl);
      }

    }
    /* result of the Android Google account chooser */
    window.__onGoogle = function (token, err) {
      if (err || !token) {
        if (/Cancellation/.test(err || '')) return;
        toast(/NoCredential/.test(err || '') ? t('google_no_account') : t('google_failed', { c: err || '?' }));
        return;
      }
      cloud.signInGoogle(token).then(function (b) {
        return cloud.profileGet().catch(function () { return null; }).then(function (p) {
          if (!p) { draft = { name: b.displayName || '', phone: '', company: '', role: '' }; acc.profile = true; }
          signedInNow();
        });
      }, fail);
    };
    window.__renderCloud = function () { renderCloud(); dot(); };

    /* small status light in the header: green = synced, spinning = working, red = last attempt failed */
    function dot(cls) {
      var d = $('syncDot');
      if (!d) return;
      d.hidden = !ready();
      if (cls) { d.className = 'sync ' + cls; d.setAttribute('title', cls === 'err' ? status : t('synced')); }
      else if (!d.className || d.className === 'sync') d.className = 'sync ok';
    }
    $('syncDot').addEventListener('click', function () { syncAll(true); });

    /* ----- start: sync when the app opens / returns, then every 30 s ----- */
    function auto() { if (!document.hidden || news.desk) syncAll(false); }   // on Windows also while the window is minimized
    document.addEventListener('visibilitychange', function () { auto(); if (!document.hidden) news.opened(); else news.watch(); });
    setTimeout(function () { news.watch(); news.opened(); if (window.__newsBell) window.__newsBell(); }, 1200);
    setTimeout(joiner.look, 400);      // an invite link opened the app
    if (WEB && location.hash === '#delete') { history.replaceState(null, '', location.pathname); setTimeout(window.__wantDelete, 500); }      // from delete-account.html
    setInterval(auto, 30000);
    setTimeout(function () {
      auto();
      var c = cloud.cfg();
      if (ready() && (!c.lastBackup || Date.now() - c.lastBackup > 86400000)) backupNow(true);
    }, 1500);
  })();

  /* ---------- the list of books (home of the Entries tab) ---------- */
  function lastEntryDate(b) {
    var d = '';
    b.entries.forEach(function (e) { if (e.date > d) d = e.date; });
    return d;
  }
  /* big screen: the list of books and the open book side by side */
  var wideQ = window.matchMedia('(min-width: 900px) and (min-height: 480px)');
  function wide() { return wideQ.matches; }
  function onWide() { applyEntriesScreen(); }
  if (wideQ.addEventListener) wideQ.addEventListener('change', onWide); else if (wideQ.addListener) wideQ.addListener(onWide);
  function applyEntriesScreen() {
    var w = wide(), open = w || ui.bookOpen;
    document.body.classList.toggle('wide', w);
    $('booksHome').hidden = !w && ui.bookOpen;
    $('bookScreen').hidden = !open;
    document.body.classList.toggle('books-home', !open);
    if (open) {
      var b = book(), bz = b.businessId ? byId(state.businesses, b.businessId) : null;
      $('bookTitle').textContent = b.name;
      $('deskAdd').hidden = !w || !canAdd(b);
      $('bookSub').textContent = (window.__bookIcon ? window.__bookIcon(b) : '') + (bz ? bz.name : '');
    }
  }

  /* Calculator: type or tap an expression such as 12*350+1500; "Use result" puts the answer in the field. */
  function openCalculator(initial, onUse) {
    var ov = el('div', 'overlay open sheetov'), m = el('div', 'modal calcmodal');
    var expr = initial && isFinite(parseFloat(initial)) ? String(parseFloat(initial)) : '';
    function close() { if (ov.parentNode) ov.parentNode.removeChild(ov); }
    m.appendChild(el('h2', null, t('calculator')));
    var disp = document.createElement('input');
    disp.type = 'text'; disp.className = 'calcdisp'; disp.inputMode = 'none'; disp.value = expr; disp.setAttribute('autocomplete', 'off');
    var res = el('div', 'calcres');
    function show() {
      var v = L.calcEval(expr);
      res.textContent = expr ? (isNaN(v) ? '…' : '= ' + money(v).replace(/^[^\d-]*/, '')) : '';
      res.className = 'calcres' + (isNaN(v) && expr ? ' muted' : '');
    }
    disp.addEventListener('input', function () { expr = disp.value; show(); });
    m.appendChild(disp); m.appendChild(res);
    var keys = ['C', '(', ')', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '0', '.', '%', '⌫'];
    var grid = el('div', 'calcgrid');
    keys.forEach(function (k) {
      grid.appendChild(btn(k, 'calckey' + ('÷×−+'.indexOf(k) >= 0 ? ' op' : ''), function () {
        if (k === 'C') expr = '';
        else if (k === '⌫') expr = expr.slice(0, -1);
        else expr += k;
        disp.value = expr; show();
      }));
    });
    m.appendChild(grid);
    var eq = btn('=', 'block', function () {
      var v = L.calcEval(expr);
      if (!isNaN(v)) { expr = String(v); disp.value = expr; show(); }
    });
    m.appendChild(eq);
    m.appendChild(btn(t('use_result'), 'block primary', function () {
      var v = L.calcEval(expr);
      if (isNaN(v)) { toast(t('calc_bad')); return; }
      close(); onUse(String(v));
    }));
    m.appendChild(btn(t('cancel'), 'block', close));
    ov.appendChild(m);
    document.body.appendChild(ov);
    show();
  }
  $('calcBtn').addEventListener('click', function () { openCalculator($('amount').value, function (v) { $('amount').value = v; }); });

  function actionSheet(title, items, onCancel) {
    var ov = el('div', 'overlay open sheetov'), m = el('div', 'modal');
    function close() { if (ov.parentNode) ov.parentNode.removeChild(ov); }
    m.appendChild(el('h2', null, title));
    items.forEach(function (it) {
      m.appendChild(btn(it.label, 'block' + (it.danger ? ' danger' : ''), function () { close(); it.run(); }));
    });
    function cancel() { close(); if (onCancel) onCancel(); }
    m.appendChild(btn(t('cancel'), 'block', cancel));
    ov.appendChild(m);
    ov.addEventListener('click', function (e) { if (e.target === ov) cancel(); });
    document.body.appendChild(ov);
  }

  function openBookById(id) {
    state.current = id;
    ui.bookOpen = true;
    save();
    renderAll();
    window.scrollTo(0, 0);
  }

  function bookMenu(b) {
    var items = [
      { label: t('m_rename'), run: function () {
        openForm({ title: t('m_rename'), fields: [{ key: 'name', label: t('book_name'), type: 'text', value: b.name, required: true, max: 40 }],
          onSubmit: function (v) { b.name = v.name.slice(0, 40); save(); renderAll(); return null; } });
      } },
      { label: t('opening_balance') + (b.opening ? ': ' + money(b.opening) : ''), run: function () {
        if (b.sync && b.sync.role !== 'owner') { toast(t('opening_owner')); return; }
        openForm({ title: t('opening_balance') + ' – ' + b.name, fields: [{ type: 'note', text: t('opening_note') }, { key: 'o', label: t('opening_balance'), type: 'number', value: b.opening || '' }],
          onSubmit: function (v) { b.opening = L.money2(v.o); save(); renderAll(); return null; } });
      } },
      { label: '⇄ ' + t('tr_menu'), run: function () { editTransfer(null, b); } },
      { label: '🔁 ' + t('rp_title') + ' (' + repeatsOf(b).length + ')', run: function () { repeatList(b); } },
      { label: t('m_export'), run: function () {
        saveFile('callaabook-' + safeName(b.name) + '-' + L.todayStr() + '.csv', 'text/csv', L.buildCsv(b.entries));
      } },
      { label: t('m_share'), run: function () {
        if (window.__shareBook) window.__shareBook(b);
      } }
    ];
    if (state.businesses.length) items.push({ label: t('m_business'), run: function () {
      var opts = [{ value: '', label: t('no_business') }].concat(state.businesses.map(function (x) { return { value: x.id, label: x.name }; }));
      openForm({ title: t('m_business'), fields: [{ key: 'b', label: t('business'), type: 'select', options: opts, value: b.businessId || '' }],
        onSubmit: function (v) { b.businessId = v.b; save(); renderAll(); return null; } });
    } });
    items.push({ label: t('m_delete'), danger: true, run: async function () {
      if (state.books.length < 2) { toast(t('last_book')); return; }
      function proceed() {
        trashPut('book', b.name, b, {}, entryPhotoIds(b.entries));
        state.books = state.books.filter(function (x) { return x.id !== b.id; });
        if (state.current === b.id) state.current = state.books[0].id;
        save(); renderAll(); undoToast();
      }
      if (b.sync && window.__cloudRelease) { window.__cloudRelease(b).then(function (ok) { if (ok) proceed(); }); return; }
      if (await window.CBAsk.ask(t('confirm_delete_book'), { yes: 'del', danger: true })) proceed();
    } });
    actionSheet(b.name, items);
  }

  function renderBookList() {
    var bz = state.business ? byId(state.businesses, state.business) : null;
    $('bizName').textContent = bz ? bz.name : (state.businesses.length ? t('all_businesses') : t('my_books'));
    var sortSel = $('bookSort');
    sortSel.textContent = '';            // rebuilt each time: the language may have changed
    {
      [['updated', t('sort_updated')], ['name', t('sort_name')], ['balance', t('sort_balance')]].forEach(function (o) { sortSel.appendChild(option(o[0], o[1])); });
    }
    sortSel.value = ui.bookSort;
    var q = ui.bookQ.trim().toLowerCase();
    var rows = visibleBooks().filter(function (b) { return !q || b.name.toLowerCase().indexOf(q) >= 0; }).map(function (b) {
      return { b: b, bal: L.bookBalance(b), upd: b.updated || lastEntryDate(b) };
    });
    rows.sort(function (x, y) {
      if (ui.bookSort === 'name') return x.b.name.localeCompare(y.b.name);
      if (ui.bookSort === 'balance') return y.bal - x.bal;
      return (y.upd || '').localeCompare(x.upd || '') || x.b.name.localeCompare(y.b.name);
    });
    var ul = $('bookList');
    ul.textContent = '';
    rows.forEach(function (r) {
      var li = el('li', 'bookrow' + (r.b.id === state.current ? ' cur' : ''));
      li.tabIndex = 0;
      var bi = el('span', 'bicon'); bi.innerHTML = BOOK_SIGN; li.appendChild(bi);
      var mid = el('div', 'bmid');
      mid.appendChild(el('b', 'bname', (window.__bookIcon ? window.__bookIcon(r.b) : '') + r.b.name));
      mid.appendChild(el('span', 'bbal ' + (r.bal < 0 ? 'neg' : 'pos'), money(r.bal)));
      mid.appendChild(el('small', 'bupd', r.upd ? t('updated_on') + ' ' + fmtDate(r.upd) : t('no_entries_short')));
      li.appendChild(mid);
      var mb = btn('⋮', 'bmenu', function (ev) { ev.stopPropagation(); bookMenu(r.b); });
      mb.setAttribute('aria-label', t('books'));
      li.appendChild(mb);
      li.addEventListener('click', function () { openBookById(r.b.id); });
      li.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') openBookById(r.b.id); });
      ul.appendChild(li);
    });
    $('noBooks').hidden = rows.length > 0;
  }

  $('backBooks').addEventListener('click', function () { ui.bookOpen = false; renderAll(); window.scrollTo(0, 0); });
  $('bookSort').addEventListener('change', function () { ui.bookSort = this.value; renderBookList(); });
  $('bookSearchBtn').addEventListener('click', function () {
    var inp = $('bookSearch');
    inp.hidden = !inp.hidden;
    if (inp.hidden) { inp.value = ''; ui.bookQ = ''; renderBookList(); } else inp.focus();
  });
  $('bookSearch').addEventListener('input', function () { ui.bookQ = this.value; renderBookList(); });
  $('addBookCard').addEventListener('click', function () {
    var fields = [{ key: 'name', label: t('book_name'), type: 'text', value: '', required: true, max: 40 }, { key: 'o', label: t('opening_balance') + ' (' + t('optional') + ')', type: 'number', value: '' }];
    openForm({ title: t('add_new_book'), fields: fields, onSubmit: function (v) {
      var id = 'b' + L.newId();
      state.books.push({ id: id, name: v.name.slice(0, 40), opening: L.money2(v.o), businessId: state.business || '', updated: L.todayStr(), entries: [] });
      state.current = id; ui.bookOpen = true;
      save(); renderAll();
      return null;
    } });
  });
  $('bizBar').addEventListener('click', function () {
    if (!state.businesses.length) { editBusiness(null); return; }
    var items = [{ label: t('all_businesses'), run: function () { state.business = ''; save(); renderAll(); } }];
    state.businesses.forEach(function (x) { items.push({ label: x.name, run: function () { state.business = x.id; save(); renderAll(); } }); });
    items.push({ label: '+ ' + t('add_business'), run: function () { editBusiness(null); } });
    actionSheet(t('switch_business'), items);
  });
  $('staffBtn').addEventListener('click', function () {
    var bz = state.business ? byId(state.businesses, state.business) : null;
    if (!bz) { if (!state.businesses.length) editBusiness(null); else toast(t('pick_business_first')); return; }
    editStaff(bz, null);
  });

  /* ---------- first-time guide ---------- */
  function showGuide() {
    var ov = el('div', 'overlay open sheetov guidewin'), m = el('div', 'modal');
    function close() {
      try { Store.setItem('cashbook.guide.v1', '1'); } catch (e) { /* ignore */ }
      if (ov.parentNode) ov.parentNode.removeChild(ov);
    }
    m.appendChild(el('h2', null, t('guide_title')));
    [1, 2, 3, 4].forEach(function (i) { m.appendChild(el('p', null, t('guide_' + i))); });
    m.appendChild(btn(t('guide_ok'), 'primary block', close));
    ov.appendChild(m);
    document.body.appendChild(ov);
  }
  (function () {
    var seen = false;
    try { seen = !!Store.getItem('cashbook.guide.v1'); } catch (e) { seen = true; }
    var empty = state.books.every(function (b) { return !b.entries.length; });
    if (!seen && empty && !navigator.webdriver && !WEB) setTimeout(showGuide, 400);
  })();
  var gb = document.createElement('button');
  gb.type = 'button'; gb.className = 'block'; gb.textContent = t('guide_show');
  gb.addEventListener('click', function () { $('closeAbout').click(); showGuide(); });
  $('aboutBackup').parentNode.insertBefore(gb, $('aboutBackup'));

  /* ---------- start ---------- */
  /* v3: projects were removed. Wipe what is left of them on this phone and switch off the old reminder alarms (once). */
  (function () {
    var K = 'cashbook.v3wipe', done = false;
    try { done = Store.getItem(K) === '1'; } catch (e) { done = true; }
    if (done && !legacyProjects) return;
    ['cashbook.rem.v1', 'cashbook.notif.v1'].forEach(function (k) { try { Store.removeItem(k); } catch (e) { /* ignore */ } });
    try { if (window.AndroidBridge && window.AndroidBridge.setNotifications) window.AndroidBridge.setNotifications('[]'); } catch (e) { /* ignore */ }
    save();                          // state was already cleaned of projects when it was loaded; write that back
    try { Store.setItem(K, '1'); } catch (e) { /* ignore */ }
  })();
  touchBooks();                      // remember how each book looks now, so only later changes count as an update
  showView(WEB && !window.__signedIn() && state.books.every(function (b) { return !b.entries.length; }) ? 'settings' : 'entries');
  purgeExpiredTrashPhotos();
  renderAll();
  alertBar();
  showLock(); if (FINGER) setTimeout(fingerOpen, 300);
  window.__widgetOpened();
  if (WEB) {
    /* two tabs would overwrite each other's data: the newest one works, the others wait */
    if (window.BroadcastChannel) {
      var chan = new BroadcastChannel('callaabook'), me = String(Math.random());
      chan.onmessage = function (ev) {
        if (ev.data === me || paused) return;
        paused = true;
        var ov = el('div', 'overlay open lock tablock'), m = el('div', 'modal');
        m.appendChild(el('h2', null, t('w_other_tab')));
        m.appendChild(el('p', 'muted', t('w_other_text')));
        m.appendChild(btn(t('w_use_here'), 'primary block', function () { location.reload(); }));
        ov.appendChild(m); document.body.appendChild(ov);
      };
      chan.postMessage(me);
    }
    if (navigator.serviceWorker) {
      var had = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.addEventListener('controllerchange', function () {
        if (had && !paused) toast(t('w_new_version'), { label: t('w_reload'), run: function () { location.reload(); } });
        had = true;
      });
      navigator.serviceWorker.register('sw.js').catch(function () { /* works online only */ });
    }
  }
})();
