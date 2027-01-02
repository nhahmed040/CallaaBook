/* The app's own questions and messages, in place of the plain windows of the browser ("The page at file:// says").
   CBAsk.ask(text, { yes, no, danger }) -> Promise of true / false;  CBAsk.tell(text, { ok, good }) -> Promise when it was read.
   yes / no / ok = a key of W below.  The first sentence becomes the title.  Back, a tap beside it, Escape and swiping down mean "no".
   Every use is "await ask(...)" where window.confirm(...) stood: nothing after it runs before the answer. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CBAsk = factory();
})(this, function () {
  'use strict';
  var W = {
    en: { cancel: 'Cancel', ok: 'OK', go: 'Continue', del: 'Delete', rem: 'Remove', clear: 'Delete all', stop: 'Stop', out: 'Sign out', leave: 'Leave', back: 'Go back', imp: 'Import', send: 'Send email', join: 'Join', add: 'Add', save: 'Save anyway', change: 'Change', close: 'Close it', pin: 'Set a PIN', folder: 'Choose folder', on: 'Switch on', off: 'Switch off', delThem: 'Delete them', keep: 'Keep them', all: 'Change all', only: 'Leave them', links: 'Cancel links', no: 'No' },
    om: { cancel: 'Dhiisi', ok: 'Tole', go: 'Itti fufi', del: 'Haqi', rem: 'Balleessi', clear: 'Hunda haqi', stop: 'Dhaabi', out: 'Ba\'i', leave: 'Keessaa ba\'i', back: 'Deebi\'i', imp: 'Galchi', send: 'Email ergi', join: 'Makami', add: 'Dabali', save: 'Haa ta\'u, olkaa\'i', change: 'Jijjiiri', close: 'Cufi', pin: 'PIN qopheessi', folder: 'Galmee fili', on: 'Bani', off: 'Cufi', delThem: 'Haqi', keep: 'Haa turan', all: 'Hunda jijjiiri', only: 'Akkuma jiranitti dhiisi', links: 'Geessituu haqi', no: 'Lakki' },
    am: { cancel: 'ተው', ok: 'እሺ', go: 'ቀጥል', del: 'ሰርዝ', rem: 'አስወግድ', clear: 'ሁሉንም ሰርዝ', stop: 'አቁም', out: 'ውጣ', leave: 'ተው እና ውጣ', back: 'ተመለስ', imp: 'አስገባ', send: 'ኢሜይል ላክ', join: 'ተቀላቀል', add: 'ጨምር', save: 'ቢሆንም አስቀምጥ', change: 'ቀይር', close: 'ዝጋ', pin: 'ፒን አዘጋጅ', folder: 'አቃፊ ምረጥ', on: 'አብራ', off: 'አጥፋ', delThem: 'ሰርዛቸው', keep: 'ይቆዩ', all: 'ሁሉንም ቀይር', only: 'እንዳሉ ተው', links: 'አገናኞቹን ሰርዝ', no: 'አይ' }
  };
  var ICON = {
    danger: '<path d="M4.500 7h15M9.500 7V4.500h5V7M6.500 7l1 13h9l1-13M10 11v5M14 11v5"/>', ask: '<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 114 2c-1 .7-1.500 1.200-1.500 2.300M12 17h.01"/>',
    bad: '<path d="M12 4l9 16H3zM12 10v4.500M12 17.300h.01"/>', good: '<circle cx="12" cy="12" r="9"/><path d="M8 12.500l2.800 2.800L16 9.500"/>'
  };
  /* -> [title, rest]; a long text without an early end of a sentence stays in one piece below */
  function split(text) {
    text = String(text == null ? '' : text).trim();
    var p = /^([^\n]{2,90}?[?!።.])(?:\s+)(\S[\s\S]*)$/.exec(text);
    if (p) return [p[1].replace(/[.።]$/, ''), p[2]];
    return text.length <= 90 && text.indexOf('\n') < 0 ? [text.replace(/[.።]$/, ''), ''] : ['', text];
  }
  function word(k) { var l = document.documentElement.lang; return (W[l] || W.en)[k] || W.en[k]; }
  function show(text, kind, no, yes) {
    return new Promise(function (done) {
      var before = document.activeElement, ov = document.createElement('div'), m = document.createElement('div'), ic = document.createElement('span'), p = split(text), row = document.createElement('div'), over = false;
      function end(v) { if (over) return; over = true; if (ov.parentNode) ov.parentNode.removeChild(ov); if (before && before !== document.body && document.contains(before) && !/INPUT|TEXTAREA/.test(before.tagName)) try { before.focus({ preventScroll: true }); } catch (e) { /* ignore */ } done(v); }
      function add(k, cls, v) { var b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = word(k); b.addEventListener('click', function () { end(v); }); row.appendChild(b); return b; }
      ov.className = 'overlay open sheetov askwin'; ov.setAttribute('data-noguard', '1'); ov._close = function () { end(false); };
      m.className = 'modal ' + kind; m.setAttribute('role', 'alertdialog'); m.setAttribute('aria-modal', 'true');
      ic.className = 'askic'; ic.setAttribute('aria-hidden', 'true'); ic.innerHTML = '<svg class="lic" viewBox="0 0 24 24">' + ICON[kind] + '</svg>'; m.appendChild(ic);
      if (p[0]) { var h = document.createElement('h2'); h.textContent = p[0]; m.appendChild(h); m.setAttribute('aria-label', p[0]); }
      p[1].split(/\n\s*\n/).forEach(function (x) { if (!x.trim()) return; var q = document.createElement('p'); q.textContent = x; m.appendChild(q); });
      row.className = 'askrow'; var a = no && add(no, 'askno', false), b = add(yes, 'askyes ' + (kind === 'danger' ? 'risk' : 'primary'), true); m.appendChild(row);
      ov.addEventListener('click', function (e) { if (e.target === ov) end(false); });
      ov.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') { e.stopPropagation(); end(false); }
        if (e.key === 'Tab') { e.preventDefault(); (document.activeElement === b && a ? a : b).focus(); }
      });
      if (before && /INPUT|TEXTAREA/.test(before.tagName)) before.blur();      // the keyboard would cover the buttons
      ov.appendChild(m); document.body.appendChild(ov); (kind === 'danger' && a ? a : b).focus({ preventScroll: true });
    });
  }
  function ask(text, o) { o = o || {}; return show(text, o.danger ? 'danger' : 'ask', o.no || 'cancel', o.yes || 'go'); }
  function tell(text, o) { o = o || {}; return show(text, o.good ? 'good' : 'bad', '', o.ok || 'ok'); }
  /* for a function that may answer now or later */
  function after(v, f) { return v && typeof v.then === 'function' ? v.then(f) : f(v); }
  return { ask: ask, tell: tell, after: after, split: split, W: W };
});
