/* Bank and mobile money accounts of people: saved once for a person, used in entries, debts and wages.
   state.accts = [{ id, u, who: key of the name, w: worker id or '', name, bank, no, own: name on the account, v: { n: name the bank showed, d: date } = checked }], { id, u, x: 1 } = deleted
   who = '*me' are my own accounts.  They are private: synced like debts, never part of a shared book.
   An entry or a debt only keeps  acc = "<bank>|<last 4>|<id>", so members of a shared book see the last 4 digits and nothing more. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CBBanks = factory();
})(this, function () {
  'use strict';
  var TOP = ['Commercial Bank of Ethiopia (CBE)', 'Cooperative Bank of Oromia', 'Awash Bank', 'Dashen Bank', 'Bank of Abyssinia', 'Oromia Bank', 'Siinqee Bank', 'Hibret Bank'];
  var REST = ['Abay Bank', 'Addis International Bank', 'Ahadu Bank', 'Amhara Bank', 'Anbesa Bank (Lion)', 'Berhan Bank', 'Bunna Bank', 'Development Bank of Ethiopia', 'Enat Bank', 'Gadaa Bank', 'Global Bank Ethiopia', 'Goh Betoch Bank', 'Hijra Bank', 'Nib International Bank', 'Omo Bank', 'Rammis Bank', 'Shabelle Bank', 'Sidama Bank', 'Siket Bank', 'Tsedey Bank', 'Tsehay Bank', 'Wegagen Bank', 'ZamZam Bank', 'Zemen Bank'];
  var MOBILE = ['telebirr', 'CBE Birr', 'E-Birr', 'M-PESA'];
  function str(v, n) { return typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : ''; }
  function key(n) { return str(n, 60).toLowerCase(); }
  function cleanNo(v) { return String(v == null ? '' : v).replace(/[^A-Za-z0-9+]/g, '').toUpperCase().slice(0, 34); }
  function bankName(v) { var s = str(v, 40).replace(/\|/g, ' '), l = s.toLowerCase(); return TOP.concat(REST, MOBILE).filter(function (b) { return b.toLowerCase() === l; })[0] || (l === 'cbe' ? TOP[0] : s); }
  function short(b) { return b === TOP[0] ? 'CBE' : b; }
  function isMobile(b) { return MOBILE.indexOf(b) >= 0; }
  function sanitize(a) {
    if (!a || typeof a !== 'object' || typeof a.id !== 'number' || !isFinite(a.id) || a.id <= 0) return null;
    var u = a.u > 0 && isFinite(a.u) ? a.u : 1; if (a.x === 1) return { id: a.id, u: u, x: 1 };
    var no = cleanNo(a.no), bank = bankName(a.bank), who = a.who === '*me' ? '*me' : key(a.name); if (!no || !bank || !who) return null;
    var o = { id: a.id, u: u, who: who, w: typeof a.w === 'string' && /^w[a-z0-9]{4,11}$/.test(a.w) ? a.w : '', name: str(a.name, 60), bank: bank, no: no, own: str(a.own, 60) };
    if (a.v && typeof a.v === 'object' && str(a.v.n, 60) && /^\d{4}-\d{2}-\d{2}$/.test(a.v.d)) o.v = { n: str(a.v.n, 60), d: a.v.d };
    return o;
  }
  /* p = { name, w } or { me: true } */
  function of(list, p) { if (!p) return []; var k = p.me ? '*me' : key(p.name); return list.filter(function (a) { return !a.x && (a.w && p.w ? a.w === p.w : a.who === k); }).sort(function (a, b) { return (b.v ? 1 : 0) - (a.v ? 1 : 0) || a.id - b.id; }); }
  /* the one to offer for a payment mode: a checked one first */
  function best(list, p, mode) { return of(list, p).filter(function (a) { return isMobile(a.bank) === (mode === 'mobile'); })[0] || null; }
  function wrong(list, p, a) { return !!a && !a.v && of(list, p).some(function (x) { return x.v && isMobile(x.bank) === isMobile(a.bank); }); }      // another account of this person was checked, not this one
  function twins(list, a) { return list.filter(function (x) { return !x.x && x.id !== a.id && x.no === a.no && x.bank === a.bank && !(x.who === a.who && (x.w === a.w || !x.w || !a.w)); }); }
  function ref(a) { return a ? short(a.bank).slice(0, 40) + '|' + a.no.slice(-4) + '|' + a.id : ''; }
  function cleanRef(s) { return typeof s === 'string' && /^[^|]{1,40}\|[A-Z0-9+]{1,4}\|\d{1,17}$/.test(s) ? s : ''; }
  function find(list, r) { var id = Number(String(r || '').split('|')[2]) || 0; return id ? list.filter(function (a) { return a.id === id && !a.x; })[0] || null : null; }
  function label(r) { var p = String(r || '').split('|'); return p.length === 3 ? p[0] + ' ····' + p[1] : ''; }
  function pays(mode) { return mode === 'bank' || mode === 'mobile'; }

  var T = {
    en: { bk_accounts: 'Bank accounts', bk_account: 'Bank account', bk_mine: 'My accounts', bk_mine_sub: 'Added to your debt reminders, so people know where to pay', bk_none: 'No account yet', bk_add: 'Add account', bk_edit: 'Edit account', d_search_bank: 'Search a bank', bk_bank: 'Bank', bk_choose_bank: 'Choose the bank', bk_used: 'Used before', bk_top: 'Most used', bk_others: 'Other banks', bk_mobile: 'Mobile money', bk_no: 'Account number', bk_phone_no: 'Phone number of the account', bk_holder: 'Name on the account', bk_person: 'Whose account', bk_choose: 'Choose account', bk_no_acc: 'No account', bk_all: 'All people',
      bk_ok: 'Verified', bk_not: 'Not verified', bk_ok_by: '{n}, {d}', bk_mark: 'Mark as verified', bk_mark_note: 'Type this number in your bank app and look at the name it shows. Mark it only if it is the right person.', bk_shown: 'Name the bank showed', bk_unmark: 'Remove the mark', bk_change_q: 'This account is verified. If you change the bank or the number, the mark is removed and you must verify again. Change it?', bk_dup: 'This account is already saved for {n}. Save it for {p} too?', bk_wrong: 'This is not the verified account of {n}', bk_copy: 'Copy', bk_copied: 'Number copied', bk_need_bank: 'Choose the bank', bk_need_no: 'Type the account number', bk_need_who: 'Type whose account it is', bk_need_name: 'Type the name that the bank showed', bk_del_q: 'Delete this account?', bk_pay_to: 'Pay to: {b}, {a}, {n}', bk_warn: 'Not verified: {n}. Check the number in your bank app first. Save anyway?', bk_warn_none: 'No account: {n}', bk_list: 'List for the bank', bk_mode: 'Paid by', about_new_bank: 'Bank and mobile money accounts of your people, with a mark for the ones you verified' },
    om: { bk_accounts: 'Herregoota baankii', bk_account: 'Herrega baankii', bk_mine: 'Herregoota koo', bk_mine_sub: 'Yaadachiisa idaa irratti ni dabalama, akka namni eessatti akka kaffalu beekuuf', bk_none: 'Herregni ammaaf hin jiru', bk_add: 'Herrega dabali', bk_edit: 'Herrega gulaali', d_search_bank: 'Baankii barbaadi', bk_bank: 'Baankii', bk_choose_bank: 'Baankii filadhu', bk_used: 'Kan dura fayyadamte', bk_top: 'Baay\'ee kan fayyadan', bk_others: 'Baankota biroo', bk_mobile: 'Maallaqa bilbilaa', bk_no: 'Lakkoofsa herregaa', bk_phone_no: 'Lakkoofsa bilbilaa herregichaa', bk_holder: 'Maqaa herregicha irra jiru', bk_person: 'Herrega eenyuu', bk_choose: 'Herrega filadhu', bk_no_acc: 'Herrega malee', bk_all: 'Namoota hunda',
      bk_ok: 'Mirkanaa\'e', bk_not: 'Hin mirkanoofne', bk_ok_by: '{n}, {d}', bk_mark: 'Mirkanaa\'eera jedhii mallatteessi', bk_mark_note: 'Lakkoofsa kana appii baankii kee keessatti barreessii maqaa inni agarsiisu ilaali. Yoo nama sirrii ta\'e qofa mallatteessi.', bk_shown: 'Maqaa baankichi agarsiise', bk_unmark: 'Mallattoo kaasi', bk_change_q: 'Herregni kun mirkanaa\'eera. Baankii ykn lakkoofsa yoo jijjiirte mallattoon ni ka\'a, irra deebitee mirkaneessuu qabda. Haa jijjiiramuu?', bk_dup: 'Herregni kun duraan {n} f galmaa\'eera. {p} fis haa galmaa\'uu?', bk_wrong: 'Kun herrega {n} isa mirkanaa\'e miti', bk_copy: 'Garagalchi', bk_copied: 'Lakkoofsi garagalfameera', bk_need_bank: 'Baankii filadhu', bk_need_no: 'Lakkoofsa herregaa barreessi', bk_need_who: 'Herrega eenyuu akka ta\'e barreessi', bk_need_name: 'Maqaa baankichi agarsiise barreessi', bk_del_q: 'Herregni kun haa haqamuu?', bk_pay_to: 'Asitti kaffali: {b}, {a}, {n}', bk_warn: 'Hin mirkanoofne: {n}. Dura lakkoofsa appii baankii kee keessatti ilaali. Haa olkaa\'amuu?', bk_warn_none: 'Herrega hin qaban: {n}', bk_list: 'Tarree baankiif', bk_mode: 'Akkaataa kaffaltii', about_new_bank: 'Herregoota baankii fi maallaqa bilbilaa namoota keetii, kan mirkaneessiteef mallattoo waliin' },
    am: { bk_accounts: 'የባንክ ሂሳቦች', bk_account: 'የባንክ ሂሳብ', bk_mine: 'የእኔ ሂሳቦች', bk_mine_sub: 'ሰዎች የት እንደሚከፍሉ እንዲያውቁ በዕዳ ማስታወሻ ላይ ይጨመራል', bk_none: 'እስካሁን ሂሳብ የለም', bk_add: 'ሂሳብ ጨምር', bk_edit: 'ሂሳብ አስተካክል', d_search_bank: 'ባንክ ፈልግ', bk_bank: 'ባንክ', bk_choose_bank: 'ባንክ ይምረጡ', bk_used: 'ከዚህ በፊት የተጠቀሙት', bk_top: 'በብዛት የሚጠቀሙት', bk_others: 'ሌሎች ባንኮች', bk_mobile: 'ሞባይል ገንዘብ', bk_no: 'የሂሳብ ቁጥር', bk_phone_no: 'የሂሳቡ ስልክ ቁጥር', bk_holder: 'በሂሳቡ ላይ ያለው ስም', bk_person: 'የማን ሂሳብ', bk_choose: 'ሂሳብ ይምረጡ', bk_no_acc: 'ያለ ሂሳብ', bk_all: 'ሁሉም ሰዎች',
      bk_ok: 'የተረጋገጠ', bk_not: 'ያልተረጋገጠ', bk_ok_by: '{n}፣ {d}', bk_mark: 'እንደተረጋገጠ ምልክት አድርግ', bk_mark_note: 'ይህን ቁጥር በባንክ መተግበሪያዎ ይጻፉና የሚያሳየውን ስም ይመልከቱ። ትክክለኛው ሰው ከሆነ ብቻ ምልክት ያድርጉ።', bk_shown: 'ባንኩ ያሳየው ስም', bk_unmark: 'ምልክቱን አንሳ', bk_change_q: 'ይህ ሂሳብ ተረጋግጧል። ባንኩን ወይም ቁጥሩን ከቀየሩ ምልክቱ ይነሳል፣ እንደገና ማረጋገጥ አለብዎት። ይቀየር?', bk_dup: 'ይህ ሂሳብ አስቀድሞ ለ{n} ተመዝግቧል። ለ{p}ም ይመዝገብ?', bk_wrong: 'ይህ የ{n} የተረጋገጠው ሂሳብ አይደለም', bk_copy: 'ቅዳ', bk_copied: 'ቁጥሩ ተቀድቷል', bk_need_bank: 'ባንኩን ይምረጡ', bk_need_no: 'የሂሳብ ቁጥሩን ይጻፉ', bk_need_who: 'የማን ሂሳብ እንደሆነ ይጻፉ', bk_need_name: 'ባንኩ ያሳየውን ስም ይጻፉ', bk_del_q: 'ይህ ሂሳብ ይሰረዝ?', bk_pay_to: 'እዚህ ይክፈሉ፦ {b}፣ {a}፣ {n}', bk_warn: 'ያልተረጋገጠ፦ {n}። መጀመሪያ ቁጥሩን በባንክ መተግበሪያዎ ያረጋግጡ። ይቀመጥ?', bk_warn_none: 'ሂሳብ የላቸውም፦ {n}', bk_list: 'ለባንክ ዝርዝር', bk_mode: 'የተከፈለበት መንገድ', about_new_bank: 'የሰዎችዎ የባንክና የሞባይል ገንዘብ ሂሳቦች፣ ላረጋገጧቸው ምልክት ጋር' }
  };
  function texts(all) { Object.keys(T).forEach(function (l) { var d = all[l] || (all[l] = {}); Object.keys(T[l]).forEach(function (k) { d[k] = T[l][k]; }); }); }

  /* h = { el, btn, t, toast, list(), put(account) , drop(account), newId(), today(), fmtDate, dismiss(ov) } */
  function ui(h) {
    var el = h.el, btn = h.btn, t = h.t;
    function sheet(title, cls) {
      var ov = el('div', 'overlay open sheetov ' + (cls || '')), m = el('div', 'modal'), hd = el('div', 'shhead'); hd.appendChild(el('h2', null, title)); ov._shut = function () { if (ov.parentNode) ov.parentNode.removeChild(ov); };
      var x = btn('✕', 'icon', function () { h.dismiss(ov); }); x.setAttribute('aria-label', t('cancel')); hd.appendChild(x); m.appendChild(hd); ov.addEventListener('click', function (e) { if (e.target === ov) h.dismiss(ov); }); ov.appendChild(m); document.body.appendChild(ov); ov._m = m; return ov;
    }
    function copy(a) {
      function ok() { h.toast(t('bk_copied')); }
      function old() { var i = el('textarea'); i.value = a.no; i.style.position = 'fixed'; i.style.opacity = '0'; document.body.appendChild(i); i.select(); var k = false; try { k = document.execCommand('copy'); } catch (e) { /* shown below */ } document.body.removeChild(i); if (k) ok(); else window.CBAsk.tell(t('bk_no') + ': ' + a.no, { good: true }); }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(a.no).then(ok, old); else old();
    }
    function state(a) { var s = el('span', 'bkst ' + (a.v ? 'ok' : 'no'), (a.v ? '✓ ' : '⚠ ') + t(a.v ? 'bk_ok' : 'bk_not')); return s; }
    function line(a, person) { var x = el('span', 'catn', short(a.bank) + ' · ' + a.no), s = el('small', 'muted', [person ? a.name : '', a.own && a.own !== a.name ? a.own : ''].filter(Boolean).join(' · ')); if (s.textContent) x.appendChild(s); x.appendChild(state(a)); return x; }

    function pickBank(value, done) {
      var ov = sheet(t('bk_choose_bank'), 'catwin bankwin'), m = ov._m, q = el('input', 'catq'), list = el('div', 'catlist'), foot = el('div', 'catfoot'); ov.setAttribute('data-noguard', '1');
      q.type = 'search'; q.placeholder = t('d_search_bank'); q.setAttribute('aria-label', q.placeholder); q.autocomplete = 'off'; q.maxLength = 40; q.addEventListener('input', draw); m.appendChild(q); m.appendChild(list); m.appendChild(foot);
      function take(b) { ov._shut(); done(bankName(b)); }
      function draw() {
        var f = q.value.trim().toLowerCase(), seen = {}, exact = false, n = 0, cnt = {}; list.textContent = ''; foot.textContent = '';
        h.list().forEach(function (a) { if (!a.x) cnt[a.bank] = (cnt[a.bank] || 0) + 1; });
        [[t('bk_used'), Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a] || a.localeCompare(b); })], [t('bk_top'), TOP], [t('bk_mobile'), MOBILE], [t('bk_others'), REST]].forEach(function (g) {
          var a = g[1].filter(function (b) { if (seen[b]) return false; seen[b] = 1; if (b.toLowerCase() === f) exact = true; return !f || b.toLowerCase().indexOf(f) >= 0; }); if (!a.length) return; list.appendChild(el('h3', null, g[0]));
          a.forEach(function (b) { n++; var r = btn('', 'catrow' + (b === value ? ' on' : ''), function () { take(b); }); r.appendChild(el('span', 'catn', b)); list.appendChild(r); });
        });
        if (!n) list.appendChild(el('p', 'muted', t('d_none_here')));
        foot.appendChild(btn('+ ' + (f && !exact ? t('d_add_this', { n: q.value.trim() }) : t('d_add_p')), 'primary block catadd', function () { if (f && !exact) { take(q.value); return; } q.value = ''; q.placeholder = t('bk_bank'); q.focus(); }));
      }
      draw();
    }
    /* p = person or null (then the name is asked); a = account or null; kind 'mobile' starts with mobile money */
    function edit(p, a, kind, done) {
      var ov = sheet(t(a ? 'bk_edit' : 'bk_add') + (p && p.name && !p.me ? ' – ' + p.name : ''), 'debtwin bankedit'), m = ov._m, f = el('form'), bank = a ? a.bank : kind === 'mobile' ? MOBILE[0] : '', E = el('p', 'err'); E.setAttribute('role', 'alert'); f.noValidate = true; f.autocomplete = 'off';
      function box(type, v, max, ph) { var i = el('input'); i.type = type; i.value = v || ''; i.maxLength = max; i.placeholder = ph; i.setAttribute('aria-label', ph); i.autocomplete = 'off'; f.appendChild(i); return i; }
      var W = p ? null : box('text', '', 60, t('bk_person')), B = btn('', 'catbtn', function () { pickBank(bank, function (b) { bank = b; ov._dirty = true; look(); N.focus(); }); }); f.appendChild(B);
      var N = box('text', a && a.no, 40, ''), O = box('text', a && a.own, 60, t('bk_holder') + ' (' + t('optional') + ')'); N.inputMode = 'numeric'; N.className = 'bkno';
      function look() { B.textContent = bank || t('bk_choose_bank'); B.classList.toggle('noval', !bank); N.placeholder = t(isMobile(bank) ? 'bk_phone_no' : 'bk_no'); N.setAttribute('aria-label', N.placeholder); } look();
      f.appendChild(E); if (a) f.appendChild(btn(t('delete'), 'danger block', async function () { if (!await window.CBAsk.ask(t('bk_del_q'), { yes: 'del', danger: true })) return; h.drop(a); ov._shut(); done(null); }));
      var ft = el('div', 'row entryfoot'), sv = el('button', 'primary', t('save')); sv.type = 'submit'; ft.appendChild(btn(t('cancel'), '', function () { ov._shut(); })); ft.appendChild(sv); f.appendChild(ft); m.appendChild(f);
      f.addEventListener('submit', async function (ev) {
        ev.preventDefault(); var name = p ? (p.me ? '' : p.name) : str(W.value, 60), no = cleanNo(N.value);
        function bad(k, i) { E.textContent = t(k); if (i) i.focus(); }
        if (!p && !name) { bad('bk_need_who', W); return; } if (!bank) { bad('bk_need_bank'); return; } if (!no) { bad('bk_need_no', N); return; }
        var r = sanitize({ id: a ? a.id : h.newId(), u: a ? a.u : 1, who: p && p.me ? '*me' : '', w: a ? a.w : p && p.w || '', name: a ? a.name : name, bank: bank, no: no, own: O.value, v: a && a.v }); if (!r) { bad('bk_need_no', N); return; }
        if (a && a.v && (a.no !== r.no || a.bank !== r.bank)) { if (!await window.CBAsk.ask(t('bk_change_q'), { yes: 'change' })) return; delete r.v; }
        var tw = twins(h.list(), r)[0]; if (tw && (!a || a.no !== r.no || a.bank !== r.bank) && !await window.CBAsk.ask(t('bk_dup', { n: tw.who === '*me' ? t('bk_mine') : tw.name, p: p && p.me ? t('bk_mine') : r.name }), { yes: 'save' })) return;
        h.put(r); ov._shut(); done(r);
      });
      setTimeout(function () { if (W) W.focus(); else if (!a && !bank) B.focus(); }, 50);
    }
    function verify(a, done) {
      var ov = sheet(t('bk_mark'), 'debtwin bankedit'), m = ov._m, f = el('form'), E = el('p', 'err'), i = el('input'), c = el('div', 'bkbig'); f.noValidate = true;
      c.appendChild(el('span', 'muted', a.bank)); c.appendChild(el('b', null, a.no)); c.appendChild(btn('⧉ ' + t('bk_copy'), '', function () { copy(a); })); f.appendChild(c); f.appendChild(el('p', 'dnote', t('bk_mark_note')));
      i.type = 'text'; i.maxLength = 60; i.placeholder = t('bk_shown'); i.setAttribute('aria-label', t('bk_shown')); i.autocomplete = 'off'; f.appendChild(i); f.appendChild(E);
      var ft = el('div', 'row entryfoot'), sv = el('button', 'primary', '✓ ' + t('bk_ok')); sv.type = 'submit'; ft.appendChild(btn(t('cancel'), '', function () { ov._shut(); })); ft.appendChild(sv); f.appendChild(ft); m.appendChild(f);
      f.addEventListener('submit', function (ev) { ev.preventDefault(); var n = str(i.value, 60); if (!n) { E.textContent = t('bk_need_name'); i.focus(); return; } var r = JSON.parse(JSON.stringify(a)); r.v = { n: n, d: h.today() }; if (!r.own) r.own = n; h.put(r); ov._shut(); done(r); });
    }
    /* all accounts of a person: copy, verify, change, add.  changed() after every change */
    function manage(p, changed) {
      var ov = sheet(p.me ? t('bk_mine') : t('bk_accounts') + ' – ' + p.name, 'bankman'), box = el('div'); ov.setAttribute('data-noguard', '1'); ov._m.appendChild(box);
      function again() { if (changed) changed(); draw(); }
      function draw() {
        box.textContent = ''; var l = of(h.list(), p); if (!l.length) box.appendChild(el('p', 'muted', t('bk_none')));
        l.forEach(function (a) {
          var c = el('div', 'bkcard'), r = el('div', 'bkacts'); c.appendChild(line(a)); if (a.v) c.appendChild(el('small', 'muted', t('bk_ok_by', { n: a.v.n, d: h.fmtDate(a.v.d) })));
          r.appendChild(btn('⧉ ' + t('bk_copy'), '', function () { copy(a); })); if (!p.me) r.appendChild(a.v ? btn(t('bk_unmark'), '', function () { var n = JSON.parse(JSON.stringify(a)); delete n.v; h.put(n); again(); }) : btn('✓ ' + t('bk_mark'), 'primary', function () { verify(a, again); })); r.appendChild(btn('✏️ ' + t('d_edit'), '', function () { edit(p, a, '', again); })); c.appendChild(r); box.appendChild(c);
        });
        box.appendChild(btn('+ ' + t('bk_add'), 'block' + (l.length ? '' : ' primary'), function () { edit(p, null, '', again); }));
      }
      draw();
    }
    /* choose one for a payment; p may be null: then everybody's accounts are offered */
    function choose(p, mode, cur, done) {
      var ov = sheet(t('bk_choose') + (p && p.name ? ' – ' + p.name : ''), 'catwin bankpick'), list = el('div', 'catlist'), foot = el('div', 'catfoot'); ov.setAttribute('data-noguard', '1'); ov._m.appendChild(list); ov._m.appendChild(foot);
      function take(a) { ov._shut(); done(a); }
      var l = p ? of(h.list(), p) : h.list().filter(function (a) { return !a.x && a.who !== '*me'; }).sort(function (a, b) { return a.name.localeCompare(b.name); }), mob = mode === 'mobile'; l = l.slice().sort(function (a, b) { return (isMobile(b.bank) === mob ? 1 : 0) - (isMobile(a.bank) === mob ? 1 : 0); });
      if (!l.length) list.appendChild(el('p', 'muted', t('bk_none')));
      l.forEach(function (a) { var r = btn('', 'catrow' + (cur && cur.id === a.id ? ' on' : ''), function () { take(a); }); r.appendChild(line(a, !p)); list.appendChild(r); });
      if (cur) foot.appendChild(btn(t('bk_no_acc'), 'block', function () { take(null); })); foot.appendChild(btn('+ ' + t('bk_add'), 'primary block', function () { edit(p, null, mode, function (a) { if (a) take(a); }); }));
    }
    /* a line for a form: shows the chosen account; who() gives the person (or null), mode() the payment mode, pick(a) tells the form */
    function field(o) {
      var node = el('div', 'bkfield'), cur = o.ref ? find(h.list(), o.ref) : null, lost = o.ref && !cur ? o.ref : '', touched = !!o.keep;      // lost: an account that only another member of the book knows
      function draw() {
        node.textContent = ''; node.hidden = !pays(o.mode()); if (node.hidden) return; var p = o.who();
        if (!touched) { cur = best(h.list(), p, o.mode()); lost = ''; } else if (cur) cur = h.list().filter(function (a) { return a.id === cur.id && !a.x; })[0] || null;
        var b = btn('', 'catbtn' + (cur ? '' : ' noval'), function () { choose(p, o.mode(), cur, function (a) { cur = a; lost = ''; touched = true; if (o.pick) o.pick(a); draw(); }); });
        if (cur) b.appendChild(line(cur, !p || (!p.me && cur.who !== key(p.name)))); else b.textContent = '🏦 ' + (lost ? label(lost) : t('bk_account')); node.appendChild(b);
        if (!cur) return; var r = el('div', 'bkacts'); r.appendChild(btn('⧉ ' + t('bk_copy'), '', function () { copy(cur); })); if (!cur.v && cur.who !== '*me') r.appendChild(btn('✓ ' + t('bk_mark'), '', function () { verify(cur, function (a) { cur = a; touched = true; draw(); }); })); node.appendChild(r);
        if (p && wrong(h.list(), p, cur)) node.appendChild(el('p', 'dwarn', '⚠ ' + t('bk_wrong', { n: p.name })));
      }
      draw(); return { node: node, draw: draw, value: function () { return pays(o.mode()) ? cur : null; }, ref: function () { return !pays(o.mode()) ? '' : cur ? ref(cur) : lost; }, fresh: function () { touched = false; draw(); } };
    }
    return { manage: manage, choose: choose, edit: edit, verify: verify, field: field, copy: copy, state: state, line: line };
  }
  return { TOP: TOP, REST: REST, MOBILE: MOBILE, sanitize: sanitize, key: key, cleanNo: cleanNo, bankName: bankName, short: short, isMobile: isMobile, of: of, best: best, wrong: wrong, twins: twins, ref: ref, cleanRef: cleanRef, find: find, label: label, pays: pays, texts: texts, ui: ui };
});
