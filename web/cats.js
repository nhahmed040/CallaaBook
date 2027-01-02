/* Choosing a category: the ones used in this book, my own, and a starter list (different for cash in and cash out).
   An entry keeps the category as plain text. What is stored here is only the list:
     cats = { add: [{ n: name, k: 'in' | 'out' }], hide: [key] }     key = 'out|food' for a name, 'out#food' for one of the starters */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CBCats = factory();
})(this, function () {
  'use strict';
  var START = {
    out: [['labour', 'Labour', 'Humna namaa', 'የጉልበት ሥራ'], ['salary', 'Salary', 'Mindaa', 'ደመወዝ'], ['materials', 'Materials', 'Meeshaalee', 'ቁሳቁስ'], ['transport', 'Transport', 'Geejjiba', 'ትራንስፖርት'], ['fuel', 'Fuel', 'Boba\'aa', 'ነዳጅ'],
      ['food', 'Food', 'Nyaata', 'ምግብ'], ['rent', 'Rent', 'Kiraa', 'ኪራይ'], ['bills', 'Bills', 'Kaffaltii tajaajilaa', 'የአገልግሎት ክፍያ'], ['phone', 'Phone and internet', 'Bilbilaa fi interneetii', 'ስልክና ኢንተርኔት'], ['repair', 'Maintenance', 'Suphaa', 'ጥገና'],
      ['hire', 'Equipment hire', 'Kiraa maashinii', 'የመሣሪያ ኪራይ'], ['tax', 'Tax', 'Gibira', 'ግብር'], ['other', 'Other', 'Kan biraa', 'ሌላ']],
    in: [['sales', 'Sales', 'Gurgurtaa', 'ሽያጭ'], ['payment', 'Payment received', 'Kaffaltii argame', 'የተቀበለ ክፍያ'], ['advance', 'Advance payment', 'Kaffaltii duraa', 'ቅድመ ክፍያ'], ['salary', 'Salary', 'Mindaa', 'ደመወዝ'],
      ['deposit', 'Deposit', 'Kuusaa', 'ተቀማጭ'], ['loan', 'Loan', 'Liqii', 'ብድር'], ['other', 'Other', 'Kan biraa', 'ሌላ']]
  };
  var LI = { en: 1, om: 2, am: 3 };
  var T = {
    en: { title: 'Choose category', search: 'Search', none: 'No category', used: 'In this book', mine: 'My list', start: 'Starter list', add: 'Add new', name: 'Name of the category', ok: 'OK', cancel: 'Cancel', edit: 'Edit list', done: 'Done', close: 'Close', nothing: 'Nothing found', rename: 'Rename', remove: 'Remove from the list',
      edit_note: 'Removing a category only takes it off this list. Your entries keep it.', back: 'Show removed categories again', also: 'Also change it in {n} old entries?', add_this: 'Add “{n}”', exists: 'That name is already in the list' },
    om: { title: 'Ramaddii filadhu', search: 'Barbaadi', none: 'Ramaddii malee', used: 'Kitaaba kana keessa', mine: 'Tarree koo', start: 'Tarree jalqabaa', add: 'Haaraa dabali', name: 'Maqaa ramaddii', ok: 'Tole', cancel: 'Dhiisi', edit: 'Tarree gulaali', done: 'Xumurameera', close: 'Cufi', nothing: 'Homtuu hin argamne', rename: 'Maqaa jijjiiri', remove: 'Tarree irraa haqi',
      edit_note: 'Ramaddii haquun tarree kana qofa irraa kaasa. Galmeen kee akkuma jirutti hafa.', back: 'Ramaddii haqaman deebisii agarsiisi', also: 'Galmee durii {n} keessattis jijjiiramuu?', add_this: '“{n}” dabali', exists: 'Maqaan sun duraan tarree keessa jira' },
    am: { title: 'ምድብ ይምረጡ', search: 'ፈልግ', none: 'ያለ ምድብ', used: 'በዚህ ደብተር ያሉ', mine: 'የእኔ ዝርዝር', start: 'የመጀመሪያ ዝርዝር', add: 'አዲስ ጨምር', name: 'የምድቡ ስም', ok: 'እሺ', cancel: 'ሰርዝ', edit: 'ዝርዝሩን አስተካክል', done: 'ጨርሻለሁ', close: 'ዝጋ', nothing: 'ምንም አልተገኘም', rename: 'ስም ቀይር', remove: 'ከዝርዝሩ አስወግድ',
      edit_note: 'ምድብ ማስወገድ ከዚህ ዝርዝር ብቻ ያወጣዋል። መዝገቦችዎ እንደነበሩ ይቆያሉ።', back: 'የተወገዱትን እንደገና አሳይ', also: 'በ{n} የቆዩ መዝገቦችም ይቀየር?', add_this: '“{n}” ጨምር', exists: 'ያ ስም አስቀድሞ በዝርዝሩ አለ' }
  };
  function tr(lang, k, v) { var s = (T[lang] && T[lang][k]) || T.en[k] || k; Object.keys(v || {}).forEach(function (x) { s = s.split('{' + x + '}').join(v[x]); }); return s; }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, 40); }
  function low(s) { return clean(s).toLowerCase(); }
  function sanitize(c) {
    var o = { add: [], hide: [] }, seen = {}; if (!c || typeof c !== 'object') return o;
    (Array.isArray(c.add) ? c.add : []).slice(0, 300).forEach(function (a) { var n = a && clean(a.n), k = a && a.k === 'in' ? 'in' : 'out'; if (n && !seen[k + low(n)]) { seen[k + low(n)] = 1; o.add.push({ n: n, k: k }); } });
    (Array.isArray(c.hide) ? c.hide : []).slice(0, 600).forEach(function (h) { if (typeof h === 'string' && /^(in|out)[|#]/.test(h) && h.length < 60 && o.hide.indexOf(h) < 0) o.hide.push(h); });
    return o;
  }
  /* what to show: { used, mine, start }, each [{ n, key }]; a name appears once, the first place wins.  used / others: names, most used first */
  function lists(cats, type, lang, used, others) {
    var seen = {}, hid = {}; cats.hide.forEach(function (h) { hid[h] = 1; });
    function take(n, key) { var l = low(n); if (!l || seen[l] || hid[key]) return null; seen[l] = 1; return { n: n, key: key }; }
    function names(a) { return a.map(function (n) { return take(n, type + '|' + low(n)); }).filter(Boolean); }
    return { used: names(used), mine: names(cats.add.filter(function (a) { return a.k === type; }).map(function (a) { return a.n; }).concat(others)),
      start: START[type].map(function (s) { return take(s[LI[lang] || 1], type + '#' + s[0]); }).filter(Boolean) };
  }
  function add(cats, type, name) {
    var n = clean(name), l = low(n);
    cats.hide = cats.hide.filter(function (h) { return h !== type + '|' + l; });
    if (!cats.add.some(function (a) { return a.k === type && low(a.n) === l; })) cats.add.push({ n: n, k: type });
  }
  function remove(cats, type, item) {
    cats.add = cats.add.filter(function (a) { return !(a.k === type && low(a.n) === low(item.n)); });
    var same = START[type].filter(function (x) { return x.slice(1).some(function (n) { return low(n) === low(item.n); }); }).map(function (x) { return type + '#' + x[0]; });      // a starter with that name must not come back in its place
    [item.key, type + '|' + low(item.n)].concat(same).forEach(function (k) { if (cats.hide.indexOf(k) < 0) cats.hide.push(k); });
  }

  /* h = { lang, el, btn, toast, type, value, used, others, cats, save(), pick(name), count(name) -> old entries that may be changed, rename(old, new), current(name) (the chosen one was renamed) } */
  function open(h) {
    var el = h.el, ov = el('div', 'overlay open sheetov catwin'), m = el('div', 'modal'), list = el('div', 'catlist'), foot = el('div', 'catfoot'), edit = false, adding = false, ren = null, val = clean(h.value);
    ov.setAttribute('data-noguard', '1');
    function t(k, v) { return tr(h.lang, k, v); }
    function close() { if (ov.parentNode) ov.parentNode.removeChild(ov); }
    function choose(n) { close(); h.pick(n); }
    var hd = el('div', 'shhead'); hd.appendChild(el('h2', null, t('title')));
    var eb = h.btn('⚙', 'icon', function () { edit = !edit; ren = null; adding = false; draw(); }); hd.appendChild(eb);
    var xb = h.btn('✕', 'icon', close); xb.setAttribute('aria-label', t('close')); hd.appendChild(xb); m.appendChild(hd);
    var q = el('input', 'catq'); q.type = 'search'; q.placeholder = t('search'); q.setAttribute('aria-label', t('search')); q.autocomplete = 'off'; q.maxLength = 40; q.addEventListener('input', draw);
    q.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); var r = list.querySelectorAll('.catrow:not(.none)'); if (r.length === 1) r[0].click(); } });
    m.appendChild(q); m.appendChild(list); m.appendChild(foot);

    function nameBox(value, done) {
      var w = el('div', 'catname'), i = el('input'), go = function () { var n = clean(i.value); if (!n) { i.focus(); return; } done(n); };
      i.type = 'text'; i.maxLength = 40; i.value = value; i.placeholder = t('name'); i.setAttribute('aria-label', t('name')); i.autocomplete = 'off';
      i.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(); } });
      w.appendChild(i); w.appendChild(h.btn(t('ok'), 'primary', go)); w.appendChild(h.btn(t('cancel'), '', function () { ren = null; adding = false; draw(); }));
      setTimeout(function () { i.focus(); i.select(); }, 30); return w;
    }
    function known(n) { var L = lists(h.cats, h.type, h.lang, h.used, h.others), f = L.used.concat(L.mine, L.start).filter(function (x) { return low(x.n) === low(n); })[0]; return f; }
    function addName(n) { var k = known(n); if (!k) { add(h.cats, h.type, n); h.save(); } choose(k ? k.n : n); }
    async function rename(item, n) {
      if (n === item.n) { ren = null; draw(); return; }
      var k = known(n); if (k && low(n) !== low(item.n)) { h.toast(t('exists')); return; }
      var c = h.count(item.n), all = c > 0 && await window.CBAsk.ask(t('also', { n: c }), { yes: 'all', no: 'only' });
      if (all) h.rename(item.n, n);
      remove(h.cats, h.type, item);
      if (low(n) === low(item.n)) h.cats.hide = h.cats.hide.filter(function (x) { return x !== h.type + '|' + low(n); });
      add(h.cats, h.type, n); h.save();
      if (all) { h.used = h.used.map(function (x) { return low(x) === low(item.n) ? n : x; }); h.others = h.others.map(function (x) { return low(x) === low(item.n) ? n : x; }); }
      if (low(val) === low(item.n)) { val = n; h.current(n); }
      ren = null; draw();
    }
    function row(item) {
      if (ren === item.key) return nameBox(item.n, function (n) { rename(item, n); });
      var on = item.key === '' ? !val : low(item.n) === low(val);
      if (edit && item.key) {
        var e = el('div', 'catrow edit'); e.appendChild(el('span', 'catn', item.n));
        var a = h.btn('✎', 'icon', function () { ren = item.key; draw(); }), b = h.btn('🗑', 'icon', function () { remove(h.cats, h.type, item); h.save(); draw(); });
        a.setAttribute('aria-label', t('rename') + ': ' + item.n); b.setAttribute('aria-label', t('remove') + ': ' + item.n); e.appendChild(a); e.appendChild(b); return e;
      }
      var r = h.btn('', 'catrow' + (on ? ' on' : '') + (item.key ? '' : ' none'), function () { choose(item.key ? item.n : ''); });
      r.setAttribute('aria-pressed', on ? 'true' : 'false'); r.appendChild(el('span', 'dot')); r.appendChild(el('span', 'catn', item.n)); return r;
    }
    function draw() {
      var f = low(q.value), L = lists(h.cats, h.type, h.lang, h.used, h.others), n = 0, exact = false, top = list.scrollTop;
      list.textContent = ''; foot.textContent = '';
      eb.textContent = edit ? '✓' : '⚙'; eb.setAttribute('aria-label', t(edit ? 'done' : 'edit')); eb.title = t(edit ? 'done' : 'edit'); eb.classList.toggle('on', edit);
      if (edit) list.appendChild(el('p', 'muted small', t('edit_note')));
      if (!f && !edit) list.appendChild(row({ n: t('none'), key: '' }));
      [['used', L.used], ['mine', L.mine], ['start', L.start]].forEach(function (g) {
        var a = g[1].filter(function (x) { if (low(x.n) === f) exact = true; return !f || low(x.n).indexOf(f) >= 0; }); if (!a.length) return;
        list.appendChild(el('h3', null, t(g[0]))); a.forEach(function (x) { n++; list.appendChild(row(x)); });
      });
      if (f && !n) list.appendChild(el('p', 'muted', t('nothing')));
      if (edit && h.cats.hide.some(function (k) { return k.indexOf(h.type) === 0; })) list.appendChild(h.btn(t('back'), 'block', function () { h.cats.hide = h.cats.hide.filter(function (k) { return k.indexOf(h.type) !== 0; }); h.save(); draw(); }));
      list.scrollTop = top;
      if (adding) foot.appendChild(nameBox('', addName));
      else if (f && !exact) foot.appendChild(h.btn('+ ' + t('add_this', { n: clean(q.value) }), 'primary block catadd', function () { addName(clean(q.value)); }));
      else foot.appendChild(h.btn('+ ' + t('add'), 'primary block catadd', function () { adding = true; ren = null; draw(); }));
    }
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    ov.appendChild(m); document.body.appendChild(ov); draw();
    return { close: close };
  }
  return { open: open, sanitize: sanitize, lists: lists, add: add, remove: remove, START: START, tr: tr };
});
