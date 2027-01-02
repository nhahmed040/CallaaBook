/* The debt form, choosing a person, and the texts of the Debts tab (merged into window.CB_I18N).
   The counting is in logic.js (debtPeople), the lists and the saving are in app.js. */
(function (root) {
  'use strict';
  var T = {
    en: { d_in_parts: 'In parts', d_how_many: 'How many parts', d_how_often: 'How often', d_first: 'First part', d_equal: 'Divide equally', d_parts_ok: 'Total {a}', d_parts_less: '{a} still missing', d_parts_over: '{a} too much', d_parts_sum: 'The parts must add up to {a}', d_parts_paid: '{a} of {b} parts paid', d_parts_more: '+ {n} more parts', d_part_n: 'Part {a} of {b}', d_state: 'Status', d_next_part: 'Next part', d_everything: 'Everything', d_only_this: 'Move only this part', d_and_after: 'Move this part and all after it', about_new_parts: 'Debts in parts: weekly or monthly, with a reminder for each part',
      d_all: 'All', d_late1: '1 day late', d_late_n: '{n} days late', d_today: 'Due today', d_tomorrow: 'Due tomorrow', d_in: 'In {n} days', d_sort: 'Sort', d_sort_due: 'Pay-back date', d_sort_amount: 'Amount', d_sort_name: 'Name', d_sort_new: 'Newest first',
      d_paid_back: 'Paid back', d_i_paid: 'I paid back', d_paid_of: '{a} of {b} paid', d_paid_full: 'Paid', d_still: '{a} still open', d_more_time: 'More time', d_set_due: 'Set date', d_more_time_q: 'New pay-back date', d_moved: 'Pay-back date: {d}', d_w1: '1 week', d_w2: '2 weeks', d_m1: '1 month', d_no_date: 'No date', d_other_date: 'Other date',
      d_choose: 'Choose person', d_choose_first: 'Choose the person', d_need_amt: 'Type the amount', d_with: 'With a balance', d_contacts: 'Contacts', d_add_p: 'Add new', d_add_this: 'Add “{n}”', d_phonebook: 'From the phone book', d_name: 'Name', d_edit: 'Edit',
      d_dont_add: 'Don’t add to a book', d_add_book: 'Add to a book', d_hint_in: 'Cash in: the balance of {b} goes up by {a}.', d_hint_out: 'Cash out: the balance of {b} goes down by {a}.', d_hint_no: 'Only the debt changes. Your books stay the same.',
      d_over_they: '{a} more than what is open. After this, you owe {n} {a}.', d_over_me: '{a} more than what is open. After this, {n} owes you {a}.',
      d_warn_gave: 'The {a} you gave is not in any book. If it was money, {b} will show money coming in that never went out.', d_warn_got: 'The {a} you got is not in any book. If it was money, {b} will show money going out that never came in.', d_fix_gave: 'It was money: also add {a} cash out on its day', d_fix_got: 'It was money: also add {a} cash in on its day', d_warn_goods: 'For goods or work on credit this is fine.',
      d_share: 'Share', d_add_phone: 'Add the phone number', about_new_deb: 'Debts: faster form, paid back in one tap, days late, more time, and photos' },
    om: { d_in_parts: 'Kutaadhaan', d_how_many: 'Kutaa meeqa', d_how_often: 'Yeroo meeqa', d_first: 'Kutaa jalqabaa', d_equal: 'Wal qixa qoodi', d_parts_ok: 'Waliigala {a}', d_parts_less: '{a} hir\'ata', d_parts_over: '{a} caala', d_parts_sum: 'Kutaaleen walitti {a} ta\'uu qabu', d_parts_paid: 'Kutaa {b} keessaa {a} kaffalame', d_parts_more: '+ kutaa {n} biraa', d_part_n: 'Kutaa {a}/{b}', d_state: 'Haala', d_next_part: 'Kutaa itti aanu', d_everything: 'Hunda', d_only_this: 'Kutaa kana qofa dabarsi', d_and_after: 'Kutaa kanaa fi isa booda hunda dabarsi', about_new_parts: 'Idaa kutaadhaan: torbaniin ykn ji\'aan, kutaa hundaaf yaadachiisa waliin',
      d_all: 'Hunda', d_late1: 'Guyyaa 1 darbe', d_late_n: 'Guyyaa {n} darbe', d_today: 'Har\'a kaffalama', d_tomorrow: 'Boru kaffalama', d_in: 'Guyyaa {n} booda', d_sort: 'Tartiiba', d_sort_due: 'Guyyaa deebii', d_sort_amount: 'Hamma', d_sort_name: 'Maqaa', d_sort_new: 'Haaraa dura',
      d_paid_back: 'Naaf deebise', d_i_paid: 'Ani deebiseera', d_paid_of: '{b} keessaa {a} kaffalame', d_paid_full: 'Kaffalame', d_still: '{a} hafe', d_more_time: 'Yeroo dabali', d_set_due: 'Guyyaa kaa\'i', d_more_time_q: 'Guyyaa deebii haaraa', d_moved: 'Guyyaa deebii: {d}', d_w1: 'Torban 1', d_w2: 'Torban 2', d_m1: 'Ji\'a 1', d_no_date: 'Guyyaa malee', d_other_date: 'Guyyaa biraa',
      d_choose: 'Nama filadhu', d_choose_first: 'Nama filadhu', d_need_amt: 'Hamma barreessi', d_with: 'Haftee qabu', d_contacts: 'Quunnamtii', d_add_p: 'Haaraa dabali', d_add_this: '“{n}” dabali', d_phonebook: 'Bilbila keessaa filadhu', d_name: 'Maqaa', d_edit: 'Gulaali',
      d_dont_add: 'Kitaabatti hin dabalin', d_add_book: 'Kitaabatti dabali', d_hint_in: 'Callaa seene: hafteen {b} {a} dabala.', d_hint_out: 'Callaa bahe: hafteen {b} {a} hir\'ata.', d_hint_no: 'Idaa qofatu jijjiirama. Kitaabni kee akkuma jirutti hafa.',
      d_over_they: 'Kan hafe caalaa {a} dabalata. Kana booda {n} f {a} kaffalta.', d_over_me: 'Kan hafe caalaa {a} dabalata. Kana booda {n} {a} siif kenna.',
      d_warn_gave: '{a} ati kennite kitaaba kamiyyuu keessa hin jiru. Yoo maallaqa ta\'e, {b} maallaqa hin bahin kan seene agarsiisa.', d_warn_got: '{a} ati fudhatte kitaaba kamiyyuu keessa hin jiru. Yoo maallaqa ta\'e, {b} maallaqa hin seenin kan bahe agarsiisa.', d_fix_gave: 'Maallaqa ture: {a} callaa bahe guyyaa isaatiin dabali', d_fix_got: 'Maallaqa ture: {a} callaa seene guyyaa isaatiin dabali', d_warn_goods: 'Meeshaa ykn hojii idaan kenname yoo ta\'e rakkoo hin qabu.',
      d_share: 'Qoodi', d_add_phone: 'Lakkoofsa bilbilaa dabali', about_new_deb: 'Idaa: unka saffisaa, tuqaatii tokkoon deebisuu, guyyoota darban, yeroo dabaluu fi suuraa' },
    am: { d_in_parts: 'በክፍል', d_how_many: 'ስንት ክፍል', d_how_often: 'በየስንት ጊዜ', d_first: 'የመጀመሪያ ክፍል', d_equal: 'እኩል ክፈል', d_parts_ok: 'ድምር {a}', d_parts_less: '{a} ይጎድላል', d_parts_over: '{a} ይበልጣል', d_parts_sum: 'የክፍሎቹ ድምር {a} መሆን አለበት', d_parts_paid: 'ከ{b} ክፍል {a} ተከፍሏል', d_parts_more: '+ {n} ተጨማሪ ክፍሎች', d_part_n: 'ክፍል {a} ከ{b}', d_state: 'ሁኔታ', d_next_part: 'ቀጣይ ክፍል', d_everything: 'ሁሉም', d_only_this: 'ይህን ክፍል ብቻ አዛውር', d_and_after: 'ይህንና ከዚህ በኋላ ያሉትን ሁሉ አዛውር', about_new_parts: 'ዕዳ በክፍል፦ በየሳምንቱ ወይም በየወሩ፣ ለእያንዳንዱ ክፍል ማስታወሻ',
      d_all: 'ሁሉም', d_late1: '1 ቀን አልፏል', d_late_n: '{n} ቀን አልፏል', d_today: 'ዛሬ ይከፈላል', d_tomorrow: 'ነገ ይከፈላል', d_in: 'ከ{n} ቀን በኋላ', d_sort: 'ደርድር', d_sort_due: 'የመመለሻ ቀን', d_sort_amount: 'መጠን', d_sort_name: 'ስም', d_sort_new: 'አዲሱ መጀመሪያ',
      d_paid_back: 'ተመለሰልኝ', d_i_paid: 'መልሼ ከፈልኩ', d_paid_of: 'ከ{b} {a} ተከፍሏል', d_paid_full: 'ተከፍሏል', d_still: '{a} ይቀራል', d_more_time: 'ጊዜ ጨምር', d_set_due: 'ቀን ቁረጥ', d_more_time_q: 'አዲስ የመመለሻ ቀን', d_moved: 'የመመለሻ ቀን፦ {d}', d_w1: '1 ሳምንት', d_w2: '2 ሳምንት', d_m1: '1 ወር', d_no_date: 'ቀን የለም', d_other_date: 'ሌላ ቀን',
      d_choose: 'ሰው ይምረጡ', d_choose_first: 'ሰውየውን ይምረጡ', d_need_amt: 'መጠኑን ይጻፉ', d_with: 'ቀሪ ሂሳብ ያላቸው', d_contacts: 'እውቂያዎች', d_add_p: 'አዲስ ጨምር', d_add_this: '“{n}” ጨምር', d_phonebook: 'ከስልክ ማውጫ', d_name: 'ስም', d_edit: 'አስተካክል',
      d_dont_add: 'ወደ ደብተር አትጨምር', d_add_book: 'ወደ ደብተር ጨምር', d_hint_in: 'ገቢ፦ የ{b} ቀሪ በ{a} ይጨምራል።', d_hint_out: 'ወጪ፦ የ{b} ቀሪ በ{a} ይቀንሳል።', d_hint_no: 'ዕዳው ብቻ ይቀየራል። ደብተሮችዎ እንዳሉ ይቆያሉ።',
      d_over_they: 'ከቀረው በ{a} ይበልጣል። ከዚህ በኋላ ለ{n} {a} ይከፍላሉ።', d_over_me: 'ከቀረው በ{a} ይበልጣል። ከዚህ በኋላ {n} {a} ይከፍልዎታል።',
      d_warn_gave: 'የሰጡት {a} በማንኛውም ደብተር ውስጥ የለም። ገንዘብ ከነበረ፣ {b} ያልወጣ ገንዘብ እንደገባ ያሳያል።', d_warn_got: 'የተቀበሉት {a} በማንኛውም ደብተር ውስጥ የለም። ገንዘብ ከነበረ፣ {b} ያልገባ ገንዘብ እንደወጣ ያሳያል።', d_fix_gave: 'ገንዘብ ነበር፦ {a} ወጪ በቀኑ ጨምር', d_fix_got: 'ገንዘብ ነበር፦ {a} ገቢ በቀኑ ጨምር', d_warn_goods: 'በዱቤ ለተሰጠ ዕቃ ወይም ሥራ ከሆነ ችግር የለውም።',
      d_share: 'አጋራ', d_add_phone: 'ስልክ ቁጥር ጨምር', about_new_deb: 'ዕዳ፦ ፈጣን ቅጽ፣ በአንድ ንክኪ መመለስ፣ ያለፉ ቀናት፣ ጊዜ መጨመር እና ፎቶ' }
  };
  Object.keys(T).forEach(function (l) { var d = root.CB_I18N[l] || (root.CB_I18N[l] = {}); Object.keys(T[l]).forEach(function (k) { d[k] = T[l][k]; }); });

  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, 60); }

  /* choose a person.  h.groups() -> [[title, [{ name, phone, info, cls }]]], h.phoneBook = null | function (done) */
  function choose(h, value, pick) {
    var el = h.el, t = h.t, ov = el('div', 'overlay open sheetov catwin personwin'), m = el('div', 'modal'), list = el('div', 'catlist'), foot = el('div', 'catfoot'), adding = false;
    ov.setAttribute('data-noguard', '1');
    function close() { if (ov.parentNode) ov.parentNode.removeChild(ov); }
    function take(n, ph) { close(); pick(n, ph || ''); }
    var hd = el('div', 'shhead'); hd.appendChild(el('h2', null, t('d_choose')));
    var xb = h.btn('✕', 'icon', close); xb.setAttribute('aria-label', t('cancel')); hd.appendChild(xb); m.appendChild(hd);
    var q = el('input', 'catq'); q.type = 'search'; q.placeholder = t('d_search'); q.setAttribute('aria-label', t('d_search')); q.autocomplete = 'off'; q.maxLength = 60; q.addEventListener('input', draw);
    q.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); var r = list.querySelectorAll('.catrow'); if (r.length === 1) r[0].click(); } });
    m.appendChild(q); m.appendChild(list); m.appendChild(foot);
    function addBox(name) {
      var w = el('div', 'personadd'), i = el('input'), p = el('input'), r = el('div', 'row');
      function go() { var n = clean(i.value); if (!n) { i.focus(); return; } take(n, p.value.trim().slice(0, 30)); }
      i.type = 'text'; i.maxLength = 60; i.value = name; i.placeholder = t('d_name'); p.type = 'tel'; p.maxLength = 30; p.placeholder = t('phone') + ' (' + t('optional') + ')';
      [i, p].forEach(function (x) { x.autocomplete = 'off'; x.setAttribute('aria-label', x.placeholder); x.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(); } }); w.appendChild(x); });
      r.appendChild(h.btn(t('cancel'), '', function () { adding = false; draw(); })); r.appendChild(h.btn(t('ok_btn'), 'primary', go)); w.appendChild(r);
      setTimeout(function () { (name ? p : i).focus(); }, 30); return w;
    }
    function draw() {
      var f = clean(q.value).toLowerCase(), exact = false, n = 0;
      list.textContent = ''; foot.textContent = '';
      h.groups().forEach(function (g) {
        var a = g[1].filter(function (x) { if (x.name.toLowerCase() === f) exact = true; return !f || (x.name + ' ' + x.phone).toLowerCase().indexOf(f) >= 0; }); if (!a.length) return;
        list.appendChild(el('h3', null, g[0]));
        a.forEach(function (x) {
          n++;
          var on = x.name === value, r = h.btn('', 'catrow' + (on ? ' on' : ''), function () { take(x.name, x.phone); }), tx = el('span', 'catn', x.name);
          r.setAttribute('aria-pressed', on ? 'true' : 'false'); if (x.phone) tx.appendChild(el('small', 'muted', x.phone));
          r.appendChild(el('span', 'ico ' + (x.cls || ''), x.name.charAt(0).toUpperCase())); r.appendChild(tx); if (x.info) r.appendChild(el('span', 'amt ' + (x.cls || ''), x.info)); list.appendChild(r);
        });
      });
      if (!n) list.appendChild(el('p', 'muted', t('d_none_here')));
      if (adding) { foot.appendChild(addBox(exact ? '' : clean(q.value))); return; }
      if (h.phoneBook) foot.appendChild(h.btn('📱 ' + t('d_phonebook'), 'block', function () { h.phoneBook(function (c) { take(c.name, c.phone); }); }));
      foot.appendChild(h.btn('+ ' + (f && !exact ? t('d_add_this', { n: clean(q.value) }) : t('d_add_p')), 'primary block catadd', function () { adding = true; draw(); }));
    }
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    ov.appendChild(m); document.body.appendChild(ov); draw();
  }

  /* o = { rec: record to change | null, person: account | null, type, pay: true = "paid back" }
     h.save(values) -> error text | null */
  function form(h, o) {
    var L = h.L, el = h.el, t = h.t, rec = o.rec || null, link = rec ? h.entry(rec.entryId) : null, today = L.todayStr();
    var others = h.debts.filter(function (d) { return !rec || (!d.x && d.id !== rec.id && L.byWhen(d, rec) < 0); }), all = L.debtPeople(others, today);
    var s = { type: rec ? rec.type : o.type || 'gave', name: rec ? rec.person : o.person ? o.person.name : '', phone: rec ? rec.phone : o.person ? o.person.phone : '', due: rec ? rec.due : '', kind: '', touched: false };
    var ph = { ids: ((rec && rec.photos) || []).slice(), added: [], removed: [] };
    var piece = o.pay && o.person ? o.person.open[0] : null, next = piece ? piece.part === undefined ? Math.abs(o.person.net) : piece.left : 0;      // "paid back" starts with the next part
    var ov = el('div', 'overlay open sheetov debtwin'), m = el('form', 'modal');
    m.autocomplete = 'off'; m.noValidate = true; m.setAttribute('role', 'dialog');
    function close() { if (ov.parentNode) ov.parentNode.removeChild(ov); }
    function cancel() { h.rollback(ph); close(); }
    ov._close = cancel; ov._photos = ph;
    function dirty() { ov._dirty = true; }
    function acct() { var k = L.personKey(s.name); return all.filter(function (p) { return p.key === k; })[0] || null; }
    function amt() { return L.round2(parseFloat(A.input.value)) || 0; }
    /* does this lower what is open? */
    function paying() { var p = acct(); return p && ((s.type === 'got' && p.net > 0) || (s.type === 'gave' && p.net < 0)) ? p : null; }

    m.appendChild(el('h2', null, o.pay ? t(s.type === 'got' ? 'd_paid_back' : 'd_i_paid') + ' – ' + s.name : t(rec ? 'd_edit' : 'd_new')));
    if (!o.pay) {
      var tg = el('div', 'toggle'); tg.setAttribute('role', 'radiogroup');
      [['gave', 'out', '↑ '], ['got', 'in', '↓ ']].forEach(function (x) {
        var l = el('label'), i = el('input'); i.type = 'radio'; i.name = 'dtype'; i.value = x[1]; i.checked = s.type === x[0];
        i.addEventListener('change', function () { s.type = x[0]; draw(); });
        l.appendChild(i); l.appendChild(el('span', null, x[2] + t('d_' + x[0]))); tg.appendChild(l);
      });
      m.appendChild(tg);
    }
    var W = h.when(rec ? rec.date : today, rec ? rec.time : L.nowTime(), function () { dirty(); if (s.kind) setDue(s.kind); draw(); }); m.appendChild(W.node);
    var A = h.amount(rec ? rec.amount : o.pay && o.person ? next : '', function () { draw(); }); m.appendChild(A.node);
    var quick = null;
    if (o.pay && next !== Math.abs(o.person.net)) {
      quick = el('div', 'chips dquick');
      [['d_next_part', next], ['d_everything', Math.abs(o.person.net)]].forEach(function (x) { var b = h.btn(t(x[0]) + ' · ' + h.money(x[1]), '', function () { A.input.value = x[1]; dirty(); draw(); }); b._v = x[1]; quick.appendChild(b); });
      m.appendChild(quick);
    }
    var over = el('p', 'dnote'); m.appendChild(over);
    var P = h.btn('', 'catbtn personbtn', function () { choose(h, s.name, function (n, phone) { var p; s.name = n; p = acct(); if (p) s.name = p.name; s.phone = phone || (p ? p.phone : ''); BK.fresh(); dirty(); err(''); draw(); }); });
    if (!o.pay && !o.person) m.appendChild(P);

    /* pay-back date */
    var D = el('div', 'dduebox'), chips = el('div', 'chips'), dl = el('span', 'photolabel', t('d_due')); D.appendChild(dl); D.appendChild(chips); m.appendChild(D);
    function setDue(k) { if (k === 'p') { s.kind = 'p'; return; } s.kind = k === 'x' ? '' : k; s.due = k === 'w1' ? L.addDaysStr(W.date(), 7) : k === 'w2' ? L.addDaysStr(W.date(), 14) : k === 'm1' ? h.nextMonth(W.date()) : ''; }
    [['x', 'd_no_date'], ['w1', 'd_w1'], ['w2', 'd_w2'], ['m1', 'd_m1'], ['p', 'd_in_parts']].forEach(function (c) { var b = h.btn(t(c[1]), '', function () { setDue(c[0]); if (c[0] === 'p' && !parts.length) divide(); dirty(); draw(); }); b.setAttribute('data-k', c[0]); chips.appendChild(b); });
    var db = h.btn('', '', function () { h.pickDate(t('d_due'), s.due || L.addDaysStr(W.date(), 7), function (v) { s.kind = ''; s.due = v; dirty(); draw(); }); }); db.setAttribute('data-k', 'd'); chips.appendChild(db);

    /* in parts */
    var parts = ((rec && rec.parts) || []).map(function (x) { return { d: x.d, a: x.a }; }), own = parts.length > 0, G = el('div', 'dparts'), pn = el('input'), pe = el('select'), pf = h.btn('', 'whenbtn', function () { h.pickDate(t('d_first'), first1, function (v) { first1 = v; redate(); }); });
    var first1 = parts.length ? parts[0].d : h.nextMonth(W.date()), plist = el('div', 'dplist'), psum = el('p', 'dpsum'), peq = h.btn(t('d_equal'), '', function () { own = false; divide(); dirty(); draw(); });
    if (parts.length) s.kind = 'p';
    pn.type = 'number'; pn.inputMode = 'numeric'; pn.min = 2; pn.max = 60; pn.step = 1; pn.value = parts.length || 3; pn.className = 'dpn';
    [['month', 'rp_month'], ['week', 'rp_week']].forEach(function (x) { var e = el('option', null, t(x[1])); e.value = x[0]; pe.appendChild(e); });
    if (parts.length && parts[1].d === L.addDaysStr(parts[0].d, 7)) pe.value = 'week';
    function count() { return Math.max(2, Math.min(60, Math.floor(+pn.value) || 0)); }
    function dateOf(k) { return L.repeatDate({ every: pe.value, start: first1 }, k, h.cal()); }
    function divide() { var n = count(), a = amt(), each = a > 0 ? L.splitAmount(a, n) : []; parts = []; for (var i = 0; i < n; i++) parts.push({ d: dateOf(i), a: each[i] || 0 }); rows(); }
    function redate() { parts.forEach(function (x, i) { x.d = dateOf(i); }); dirty(); rows(); draw(); }
    function rows() {
      plist.textContent = '';
      parts.forEach(function (x, i) {
        var r = el('div', 'dprow'), a = el('input'), b = h.btn(h.fmtDate(x.d), 'whenbtn', function () { h.pickDate(t('d_part_n', { a: i + 1, b: parts.length }), x.d, function (v) { x.d = v; b.textContent = h.fmtDate(v); dirty(); }); });
        a.type = 'number'; a.step = '0.01'; a.min = '0.01'; a.inputMode = 'decimal'; a.value = x.a || ''; a.setAttribute('aria-label', t('d_part_n', { a: i + 1, b: parts.length })); a.addEventListener('input', function () { x.a = L.round2(parseFloat(a.value)) || 0; own = true; sumUp(); });
        r.appendChild(el('span', 'dpi', String(i + 1))); r.appendChild(b); r.appendChild(a); plist.appendChild(r);
      });
    }
    function missing() { return L.round2(amt() - parts.reduce(function (z, x) { return z + x.a; }, 0)); }
    function sumUp() { var d = missing(); psum.className = 'dpsum' + (d ? ' bad' : ''); psum.textContent = d ? t(d > 0 ? 'd_parts_less' : 'd_parts_over', { a: h.money(Math.abs(d)) }) : '✓ ' + t('d_parts_ok', { a: h.money(amt()) }); peq.hidden = !d && !own; }
    pn.addEventListener('input', function () { if (+pn.value >= 2) { own = false; divide(); draw(); } }); pn.addEventListener('blur', function () { if (String(count()) !== pn.value) { pn.value = count(); divide(); draw(); } });
    pe.addEventListener('change', redate);
    [[pn, 'd_how_many'], [pe, 'd_how_often'], [pf, 'd_first']].forEach(function (x) { var l = el(x[0] === pf ? 'div' : 'label', 'field'); l.appendChild(el('span', null, t(x[1]))); l.appendChild(x[0]); G.appendChild(l); });
    var pfoot = el('div', 'dpfoot'); pfoot.appendChild(psum); pfoot.appendChild(peq); G.appendChild(plist); G.appendChild(pfoot); D.appendChild(G); rows();


    var N = el('input'); N.type = 'text'; N.maxLength = 80; N.value = rec ? rec.note : ''; N.placeholder = t('d_note') + ' (' + t('optional') + ')'; N.setAttribute('aria-label', t('d_note')); N.className = 'dnotebox'; m.appendChild(N);

    /* the cash book */
    var B = null, bl = null, first = null, hint = el('p', 'dnote'), warn = el('div', 'dwarn'), fix = null, fixIds = [];
    if (link) m.appendChild(el('p', 'note', t('d_linked', { b: link.b.name })));
    else {
      bl = el('label', 'field'); var cap = el('span'); bl.appendChild(cap); bl._cap = cap;
      B = el('select', 'dbook'); first = el('option'); first.value = ''; B.appendChild(first);
      h.books.forEach(function (b) { var x = el('option', null, b.name); x.value = b.id; B.appendChild(x); });
      B.addEventListener('change', function () { s.touched = true; draw(); });
      bl.appendChild(B); m.appendChild(bl); m.appendChild(hint); m.appendChild(warn);
    }
    var MD = el('select', 'dmode'), md0 = link ? link.e.mode : rec ? rec.mode : 'cash'; [''].concat(L.MODES).forEach(function (k) { if (!k && md0) return; var x = el('option', null, t(k ? 'mode_' + k : 'mode_none')); x.value = k; MD.appendChild(x); }); MD.value = md0; MD.setAttribute('aria-label', t('payment_mode')); m.appendChild(MD);
    var BK = h.bank.field({ who: function () { return s.name ? { name: s.name } : null; }, mode: function () { return MD.value; }, ref: link ? link.e.acc : rec ? rec.acc : '', keep: !!rec, pick: function (a) { dirty(); if (a && !s.name && a.who !== '*me') { s.name = a.name; draw(); } } }); m.appendChild(BK.node);
    MD.addEventListener('change', BK.fresh);
    var pb = el('div'); h.photos(pb, ph); m.appendChild(pb);
    var E = el('p', 'err'); E.setAttribute('role', 'alert'); m.appendChild(E);
    function err(x) { E.textContent = x || ''; if (x) E.scrollIntoView({ block: 'nearest' }); }
    if (rec) m.appendChild(h.btn(t('delete'), 'danger block', function () { window.CBAsk.after(h.remove(rec), function (r) { if (r !== false) { h.rollback(ph); close(); } }); }));
    var ft = el('div', 'row entryfoot'), sv = el('button', 'primary', t('save')); sv.type = 'submit'; ft.appendChild(h.btn(t('cancel'), '', cancel)); ft.appendChild(sv); m.appendChild(ft);

    function draw() {
      var p = acct(), pay = paying(), a = amt(), open = pay ? Math.abs(pay.net) : 0, more = pay ? L.round2(a - open) : 0;
      P.textContent = s.name || t('d_choose'); P.classList.toggle('noval', !s.name);
      if (!rec && s.name && p && p.net) P.appendChild(el('small', p.net > 0 ? 'in' : 'out', ' · ' + h.owes(p) + ' ' + h.money(Math.abs(p.net))));
      over.hidden = !(more > 0); if (more > 0) over.textContent = t(s.type === 'got' ? 'd_over_they' : 'd_over_me', { a: h.money(more), n: pay.name });
      D.hidden = !!pay && !(more > 0) && !(rec && rec.due);                       // a payment has no pay-back date
      var on = s.kind || (s.due ? 'd' : 'x');
      Array.prototype.forEach.call(chips.children, function (b) { b.classList.toggle('on', b.getAttribute('data-k') === on); });
      G.hidden = on !== 'p'; if (on === 'p') { if (!own && missing()) divide(); pf.textContent = h.fmtDate(first1); sumUp(); }
      if (quick) Array.prototype.forEach.call(quick.children, function (b) { b.classList.toggle('on', b._v === a); });
      dl.textContent = t('d_due') + (s.due && on !== 'p' ? ': ' + h.fmtDate(s.due) : ''); db.textContent = '📅 ' + t('d_other_date');
      if (!B) return;
      bl._cap.textContent = t(pay ? 'd_add_book' : 'd_cash'); first.textContent = t(pay ? 'd_dont_add' : 'd_no_cash');
      if (!s.touched) B.value = pay && !rec && h.book ? h.book : '';
      var bn = B.value ? B.options[B.selectedIndex].textContent : '';
      hint.hidden = !pay && !bn; hint.textContent = bn ? t(s.type === 'got' ? 'd_hint_in' : 'd_hint_out', { a: h.money(a), b: bn }) : t('d_hint_no');
      warnings(pay, a, bn);
    }
    /* paid into a book, but the debt itself was never written in one: fine for goods, wrong for money */
    function warnings(pay, a, bn) {
      var keep = fix && fix.checked, rest = a, sum = 0, side = s.type === 'got' ? 'gave' : 'got'; fixIds = []; fix = null; warn.textContent = '';
      if (pay && bn) pay.open.forEach(function (x) {
        if (rest <= 0) return; rest = L.round2(rest - x.left);
        var d = others.filter(function (y) { return y.id === x.id; })[0];
        if (!d.entryId && fixIds.indexOf(d.id) < 0) { fixIds.push(d.id); sum = L.round2(sum + d.amount); }
      });
      warn.hidden = !sum; if (!sum) return;
      warn.appendChild(el('p', null, '⚠ ' + t('d_warn_' + side, { a: h.money(sum), b: bn }) + ' ' + t('d_warn_goods')));
      if (pay.records.some(function (r) { return r.d.type === s.type && !r.d.entryId; })) { fixIds = []; return; }       // earlier payments are not in a book either: adding only this side would be wrong
      var l = el('label', 'check'); fix = el('input'); fix.type = 'checkbox'; fix.checked = !!keep; l.appendChild(fix); l.appendChild(el('span', null, t('d_fix_' + side, { a: h.money(sum) }))); warn.appendChild(l);
    }
    m.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (!(amt() > 0)) { err(t('d_need_amt')); A.input.focus(); return; }
      if (!s.name) { err(t('d_choose_first')); P.click(); return; }
      if (D.hidden && !rec) { s.due = ''; s.kind = ''; }
      var inParts = s.kind === 'p';
      if (inParts && (missing() || parts.some(function (x) { return !(x.a > 0); }))) { err(t('d_parts_sum', { a: h.money(amt()) })); return; }
      var e = h.save({ rec: rec, type: s.type, person: s.name, phone: s.phone, amount: amt(), date: W.date(), time: W.time(), due: inParts ? '' : s.due, parts: inParts ? parts : [], note: N.value, mode: MD.value, acc: BK.ref(), photos: ph.ids, book: B ? B.value : '', fix: fix && fix.checked ? fixIds : [] });
      if (e) { err(e); return; }
      h.commit(ph); close();
    });
    ov.addEventListener('click', function (e) { if (e.target === ov) h.dismiss(ov); });
    ov.appendChild(m); document.body.appendChild(ov); draw();
    if (!rec && !o.pay) setTimeout(function () { if (!m.contains(document.activeElement) && ov.parentNode === document.body && document.body.lastElementChild === ov) A.input.focus(); }, 60);
  }
  root.CBDebts = { form: form, choose: choose };
})(window);
