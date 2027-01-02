/* Labour paid by piece: units, kinds of work with their price, teams, and the form for one piece of work.
   Counting is in lablogic.js (records j, i, g).  CBPiece(c) gets its tools from labour.js. */
(function (root) {
  'use strict';
  var T = {
    en: { pc_plus: 'Add', pk: 'Paid by', pk_d: 'Day', pk_m: 'Month', pk_p: 'Piece', pk_salary: 'Salary for a month', pk_per_m: '{a} a month', pk_absent: 'An absent day takes off', pk_q: 'salary ÷ {n}', pk_home: 'Project that pays the salary', pk_since: 'Works since', pk_from: 'From', pk_p_note: 'You write the work done each day, with its quantity and price.', pk_m_note: 'A day without a mark counts as worked. Mark only absent days.', pk_need_sal: 'Type the salary for a month', pk_need_home: 'Choose the project that pays the salary', pk_sal: 'Salary', pk_close_m: 'Paid by month here: {n}. Their salary stops today.', pk_none: 'No pay at the moment',
      pc_work: 'Work by piece', pc_add: 'Add work by piece', pc_edit: 'Edit work', pc_who: 'Who did it', pc_team: 'Team', pc_teams: 'Teams', pc_new_team: 'New team', pc_edit_team: 'Edit team', pc_team_name: 'Name of the team', pc_leader: 'Team leader', pc_members: 'Workers of the team', pc_kind: 'Kind of work', pc_choose_kind: 'Choose the kind of work', pc_new_kind: 'New kind of work', pc_kind_name: 'For example: plastering', pc_unit: 'Unit', pc_choose_unit: 'Choose the unit', pc_search_unit: 'Search a unit', pc_used: 'Used before', pc_fits: 'For this kind of project', pc_qty: 'Quantity', pc_price: 'Price for one {u}', pc_price0: 'Price', pc_total: 'Total', pc_divide: 'Divide', pc_eq: 'Equally', pc_ty: 'As I type it', pc_each: '{a} each', pc_left: '{a} still to divide', pc_over: '{a} too much', pc_need_who: 'Choose who did it', pc_need_kind: 'Choose the kind of work', pc_need_qty: 'Type the quantity', pc_need_sum: 'The shares must add up to {a}', pc_need_m: 'Choose at least one worker', pc_wait_p: 'No price yet', pc_wait_s: 'Shares not typed yet', pc_wait_n: 'Work that needs a price or shares: {n}', pc_del_q: 'Delete this work?', pc_del_team: 'Delete the team “{n}”? The workers and their work stay.', pc_no_price: 'The owner adds the price.', pc_to: 'Who receives the money', pc_to_each: 'Each worker', pc_to_leader: '{n}, for “{g}”', pc_to_note: '{g}, received by {n}', pc_kinds: 'Kinds of work', about_new_piece: 'Labour: pay by month or by piece, with units and teams',
      ug_count: 'Count', ug_length: 'Length', ug_area: 'Area', ug_volume: 'Volume', ug_weight: 'Weight', ug_load: 'Packing', ug_carry: 'Carrying', ug_work: 'Work', un_pair: 'pair', un_dozen: 'dozen', un_set: 'set', un_hectare: 'hectare', un_timad: 'timad', un_litre: 'litre', un_barrel: 'barrel', un_jerrycan: 'jerrycan', un_quintal: 'quintal', un_ton: 'ton', un_sack: 'sack', un_bag: 'bag', un_box: 'box', un_bundle: 'bundle', un_crate: 'crate', un_trip: 'trip', un_truck: 'truck load', un_cart: 'cart load', un_barrow: 'wheelbarrow', un_hour: 'hour', un_shift: 'shift', un_job: 'job (lump sum)', un_room: 'room', un_floor: 'floor', un_hole: 'hole', un_tree: 'tree', un_row: 'row' },
    om: { pc_plus: 'Dabali', pk: 'Akkaataa mindaa', pk_d: 'Guyyaan', pk_m: 'Ji\'aan', pk_p: 'Hojii hojjetameen', pk_salary: 'Mindaa ji\'aa', pk_per_m: 'Ji\'atti {a}', pk_absent: 'Guyyaan hafe kan hir\'isu', pk_q: 'mindaa ÷ {n}', pk_home: 'Pirojektii mindaa kaffalu', pk_since: 'Kan hojjachuu jalqabe', pk_from: 'Irraa eegalee', pk_p_note: 'Hojii guyyaa guyyaan hojjetame hamma fi gatii isaa waliin barreessita.', pk_m_note: 'Guyyaan hin mallattoofne akka hojjetetti lakkaa\'ama. Guyyaa hafe qofa mallatteessi.', pk_need_sal: 'Mindaa ji\'aa barreessi', pk_need_home: 'Pirojektii mindaa kaffalu filadhu', pk_sal: 'Mindaa ji\'aa', pk_close_m: 'Asitti ji\'aan kan kaffalaman: {n}. Mindaan isaanii har\'a dhaabbata.', pk_none: 'Yeroo ammaa mindaa hin qabu',
      pc_work: 'Hojii hammaan', pc_add: 'Hojii hammaan dabali', pc_edit: 'Hojii gulaali', pc_who: 'Eenyutu hojjete', pc_team: 'Garee', pc_teams: 'Gareewwan', pc_new_team: 'Garee haaraa', pc_edit_team: 'Garee gulaali', pc_team_name: 'Maqaa garee', pc_leader: 'Hoggana garee', pc_members: 'Hojjattoota garee', pc_kind: 'Gosa hojii', pc_choose_kind: 'Gosa hojii filadhu', pc_new_kind: 'Gosa hojii haaraa', pc_kind_name: 'Fakkeenyaaf: maraguu', pc_unit: 'Safartuu', pc_choose_unit: 'Safartuu filadhu', pc_search_unit: 'Safartuu barbaadi', pc_used: 'Kan dura fayyadamte', pc_fits: 'Gosa pirojektii kanaaf', pc_qty: 'Hamma', pc_price: 'Gatii {u} tokkoo', pc_price0: 'Gatii', pc_total: 'Waliigala', pc_divide: 'Qoodi', pc_eq: 'Wal qixa', pc_ty: 'Akkan barreessutti', pc_each: 'Tokkoon tokkoon {a}', pc_left: '{a} hin qoodamne', pc_over: '{a} caala', pc_need_who: 'Eenyu akka hojjete filadhu', pc_need_kind: 'Gosa hojii filadhu', pc_need_qty: 'Hamma barreessi', pc_need_sum: 'Qoodni walitti {a} ta\'uu qaba', pc_need_m: 'Yoo xiqqaate hojjataa tokko filadhu', pc_wait_p: 'Gatiin hin galmoofne', pc_wait_s: 'Qoodni hin galmoofne', pc_wait_n: 'Hojii gatii ykn qooda barbaadu: {n}', pc_del_q: 'Hojiin kun haa haqamuu?', pc_del_team: 'Gareen “{n}” haa haqamuu? Hojjattoonni fi hojiin isaanii ni hafu.', pc_no_price: 'Gatii isaa abbaan hojii dabala.', pc_to: 'Eenyutu maallaqa fudhata', pc_to_each: 'Hojjataa tokkoon tokkoo', pc_to_leader: '{n}, garee “{g}” bakka bu\'ee', pc_to_note: '{g}, kan fudhate {n}', pc_kinds: 'Gosoota hojii', about_new_piece: 'Hojjattoota: mindaa ji\'aan ykn hojii hojjetameen, safartuu fi garee waliin',
      ug_count: 'Lakkoofsa', ug_length: 'Dheerina', ug_area: 'Bal\'ina', ug_volume: 'Qabee', ug_weight: 'Ulfaatina', ug_load: 'Saamsa', ug_carry: 'Geejjiba', ug_work: 'Hojii', un_pair: 'cimdii', un_dozen: 'darzina', un_set: 'seetii', un_hectare: 'hektaara', un_timad: 'qarxii', un_litre: 'liitira', un_barrel: 'baarmeela', un_jerrycan: 'jarikaana', un_quintal: 'kuntaala', un_ton: 'toonii', un_sack: 'keeshaa', un_bag: 'korojoo', un_box: 'saanduqa', un_bundle: 'hidhaa', un_crate: 'saanduqa mukaa', un_trip: 'deddeebii', un_truck: 'fe\'iisa konkolaataa', un_cart: 'fe\'iisa gaarii', un_barrow: 'gaarii harkaa', un_hour: 'sa\'aatii', un_shift: 'dabaree', un_job: 'hojii guutuu', un_room: 'kutaa', un_floor: 'darbii', un_hole: 'boolla', un_tree: 'muka', un_row: 'toora' },
    am: { pc_plus: 'ጨምር', pk: 'የደመወዝ ዓይነት', pk_d: 'በቀን', pk_m: 'በወር', pk_p: 'በሥራ መጠን', pk_salary: 'የወር ደመወዝ', pk_per_m: 'በወር {a}', pk_absent: 'የቀረበት ቀን የሚቀንሰው', pk_q: 'ደመወዝ ÷ {n}', pk_home: 'ደመወዙን የሚከፍለው ፕሮጀክት', pk_since: 'ሥራ የጀመረበት', pk_from: 'ከዚህ ቀን ጀምሮ', pk_p_note: 'በየቀኑ የተሠራውን ሥራ ከመጠኑና ከዋጋው ጋር ይጽፋሉ።', pk_m_note: 'ምልክት የሌለው ቀን እንደተሠራ ይቆጠራል። የቀረበትን ቀን ብቻ ምልክት ያድርጉ።', pk_need_sal: 'የወር ደመወዙን ይጻፉ', pk_need_home: 'ደመወዙን የሚከፍለውን ፕሮጀክት ይምረጡ', pk_sal: 'የወር ደመወዝ', pk_close_m: 'እዚህ በወር የሚከፈላቸው፦ {n}። ደመወዛቸው ዛሬ ይቆማል።', pk_none: 'በአሁኑ ጊዜ ደመወዝ የለም',
      pc_work: 'በመጠን የተሠራ ሥራ', pc_add: 'በመጠን የተሠራ ሥራ ጨምር', pc_edit: 'ሥራ አስተካክል', pc_who: 'ማን ሠራው', pc_team: 'ቡድን', pc_teams: 'ቡድኖች', pc_new_team: 'አዲስ ቡድን', pc_edit_team: 'ቡድን አስተካክል', pc_team_name: 'የቡድኑ ስም', pc_leader: 'የቡድን መሪ', pc_members: 'የቡድኑ ሠራተኞች', pc_kind: 'የሥራ ዓይነት', pc_choose_kind: 'የሥራ ዓይነት ይምረጡ', pc_new_kind: 'አዲስ የሥራ ዓይነት', pc_kind_name: 'ለምሳሌ፦ ልስን', pc_unit: 'መለኪያ', pc_choose_unit: 'መለኪያ ይምረጡ', pc_search_unit: 'መለኪያ ፈልግ', pc_used: 'ከዚህ በፊት የተጠቀሙት', pc_fits: 'ለዚህ የፕሮጀክት ዓይነት', pc_qty: 'መጠን', pc_price: 'የአንድ {u} ዋጋ', pc_price0: 'ዋጋ', pc_total: 'ድምር', pc_divide: 'አከፋፈል', pc_eq: 'እኩል', pc_ty: 'እኔ እንደምጽፈው', pc_each: 'ለእያንዳንዱ {a}', pc_left: '{a} አልተከፋፈለም', pc_over: '{a} ይበልጣል', pc_need_who: 'ማን እንደሠራው ይምረጡ', pc_need_kind: 'የሥራውን ዓይነት ይምረጡ', pc_need_qty: 'መጠኑን ይጻፉ', pc_need_sum: 'የድርሻዎቹ ድምር {a} መሆን አለበት', pc_need_m: 'ቢያንስ አንድ ሠራተኛ ይምረጡ', pc_wait_p: 'ዋጋ አልተሞላም', pc_wait_s: 'ድርሻ አልተሞላም', pc_wait_n: 'ዋጋ ወይም ድርሻ የሚያስፈልገው ሥራ፦ {n}', pc_del_q: 'ይህ ሥራ ይሰረዝ?', pc_del_team: '“{n}” ቡድን ይሰረዝ? ሠራተኞቹና ሥራቸው ይቆያሉ።', pc_no_price: 'ዋጋውን ባለቤቱ ይሞላል።', pc_to: 'ገንዘቡን ማን ይቀበላል', pc_to_each: 'እያንዳንዱ ሠራተኛ', pc_to_leader: '{n}፣ ለ“{g}”', pc_to_note: '{g}፣ የተቀበለው {n}', pc_kinds: 'የሥራ ዓይነቶች', about_new_piece: 'ሠራተኞች፦ በወር ወይም በሥራ መጠን ክፍያ፣ ከመለኪያዎችና ከቡድኖች ጋር',
      ug_count: 'ቁጥር', ug_length: 'ርዝመት', ug_area: 'ስፋት', ug_volume: 'ይዘት', ug_weight: 'ክብደት', ug_load: 'ማሸጊያ', ug_carry: 'ማጓጓዝ', ug_work: 'ሥራ', un_pair: 'ጥንድ', un_dozen: 'ደርዘን', un_set: 'ስብስብ', un_hectare: 'ሄክታር', un_timad: 'ጥማድ', un_litre: 'ሊትር', un_barrel: 'በርሜል', un_jerrycan: 'ጀሪካን', un_quintal: 'ኩንታል', un_ton: 'ቶን', un_sack: 'ጆንያ', un_bag: 'ከረጢት', un_box: 'ሳጥን', un_bundle: 'እስር', un_crate: 'የእንጨት ሳጥን', un_trip: 'ምልልስ', un_truck: 'የመኪና ጭነት', un_cart: 'የጋሪ ጭነት', un_barrow: 'የእጅ ጋሪ', un_hour: 'ሰዓት', un_shift: 'ፈረቃ', un_job: 'ሙሉ ሥራ', un_room: 'ክፍል', un_floor: 'ፎቅ', un_hole: 'ጉድጓድ', un_tree: 'ዛፍ', un_row: 'ረድፍ' }
  };
  Object.keys(T).forEach(function (l) { var d = root.CB_I18N[l] || (root.CB_I18N[l] = {}); Object.keys(T[l]).forEach(function (k) { d[k] = T[l][k]; }); });
  var UNITS = [['count', ['PCS', 'Nº', 'pair', 'dozen', 'set']], ['length', ['M', 'KM']], ['area', ['M²', 'hectare', 'timad']], ['volume', ['M³', 'litre', 'barrel', 'jerrycan']], ['weight', ['KG', 'quintal', 'ton']], ['load', ['sack', 'bag', 'box', 'bundle', 'crate']], ['carry', ['trip', 'truck', 'cart', 'barrow']], ['work', ['hour', 'shift', 'job', 'room', 'floor', 'hole', 'tree', 'row']]];
  var FIT = { con: ['M²', 'M³', 'M', 'KG', 'PCS', 'Nº', 'trip', 'job'], farm: ['quintal', 'sack', 'KG', 'hectare', 'timad', 'tree', 'row'], shop: ['PCS', 'box', 'bag', 'job'], hotel: ['room', 'PCS', 'shift', 'job'], fact: ['PCS', 'dozen', 'set', 'KG', 'M', 'box'], tran: ['trip', 'truck', 'KM', 'ton', 'quintal', 'sack'], other: ['PCS', 'Nº', 'job', 'hour'] };

  root.CBPiece = function (c) {
    var h = c.h, B = c.B, el = h.el, btn = h.btn, t = h.t, money = h.money, L = h.L;
    function lab() { return h.state().labour; }
    function unitName(u) { var k = 'un_' + u, s = t(k); return s === k ? u : s; }
    function qtyText(j) { return (Math.round(j.q * 1000) / 1000) + ' ' + unitName(j.un); }

    function picker(title, ph, groups, add) {
      var ov = el('div', 'overlay open sheetov catwin piecewin'), m = el('div', 'modal'), hd = el('div', 'shhead'), q = el('input', 'catq'), list = el('div', 'catlist'), foot = el('div', 'catfoot'); ov.setAttribute('data-noguard', '1');
      function close() { if (ov.parentNode) ov.parentNode.removeChild(ov); }
      hd.appendChild(el('h2', null, title)); var x = btn('✕', 'icon', close); x.setAttribute('aria-label', t('cancel')); hd.appendChild(x); m.appendChild(hd); q.type = 'search'; q.maxLength = 40; q.placeholder = ph; q.setAttribute('aria-label', ph); q.autocomplete = 'off'; q.addEventListener('input', draw); m.appendChild(q); m.appendChild(list); m.appendChild(foot);
      function draw() {
        var f = q.value.trim().toLowerCase(), n = 0, exact = false; list.textContent = ''; foot.textContent = '';
        groups().forEach(function (g) { var a = g[1].filter(function (i) { if (i.label.toLowerCase() === f) exact = true; return !f || (i.label + ' ' + (i.more || '')).toLowerCase().indexOf(f) >= 0; }); if (!a.length) return; if (g[0]) list.appendChild(el('h3', null, g[0])); a.forEach(function (i) { n++; var r = btn('', 'catrow', function () { close(); i.run(); }), s = el('span', 'catn', i.label); if (i.more) s.appendChild(el('small', 'muted', i.more)); r.appendChild(s); list.appendChild(r); }); });
        if (!n) list.appendChild(el('p', 'muted', t('d_none_here')));
        foot.appendChild(btn('+ ' + (f && !exact ? t('d_add_this', { n: q.value.trim() }) : add.label), 'primary block catadd', function () { if (add.needText && !f) { q.focus(); return; } close(); add.run(exact ? '' : q.value.trim()); }));
      }
      ov.addEventListener('click', function (e) { if (e.target === ov) close(); }); ov.appendChild(m); document.body.appendChild(ov); draw();
    }
    function pickUnit(type, done) {
      function it(u) { return { label: unitName(u), more: unitName(u) === u ? '' : '', run: function () { done(u); } }; }
      picker(t('pc_choose_unit'), t('pc_search_unit'), function () {
        var seen = {}, used = {}; B.list(lab(), 'i').forEach(function (x) { used[x.r.un] = 1; }); function once(l) { return l.filter(function (u) { if (seen[u]) return false; seen[u] = 1; return true; }).map(it); }
        return [[t('pc_used'), once(Object.keys(used))], [t('pc_fits'), once(FIT[type] || FIT.other)]].concat(UNITS.map(function (g) { return [t('ug_' + g[0]), once(g[1])]; }));
      }, { label: t('d_add_p'), needText: true, run: function (v) { done(B.unit(v)); } });
    }
    /* kinds = [{ n, un, p }]; done({ n, un, p }) */
    function pickKind(kinds, type, priced, done) {
      picker(t('pc_choose_kind'), t('pc_choose_kind'), function () { return [['', kinds.slice().sort(function (a, b) { return a.n.localeCompare(b.n); }).map(function (k) { return { label: k.n, more: unitName(k.un) + (priced && k.p ? ' · ' + money(k.p) : ''), run: function () { done(k); } }; })]]; },
        { label: t('pc_new_kind'), run: function (v) {
          c.form(t('pc_new_kind'), '', function (m, sv, dirty) {
            var n = c.text(v, 40, t('pc_kind_name')), un = '', ub = btn('', 'catbtn noval', function () { pickUnit(type, function (u) { un = u; dirty(); look(); }); }), p = c.number('', ''), pf; c.field(m, t('pc_kind'), n); c.field(m, t('pc_unit'), ub); if (priced) pf = c.field(m, t('pc_price0'), p);
            function look() { ub.textContent = un ? unitName(un) : t('pc_choose_unit'); ub.classList.toggle('noval', !un); if (pf) pf.firstChild.textContent = un ? t('pc_price', { u: unitName(un) }) : t('pc_price0'); } look(); setTimeout(function () { if (!v) n.focus(); }, 60);
            return function () { if (!n.value.trim()) { n.focus(); return t('required'); } if (!un) return t('pc_choose_unit'); done({ n: n.value.trim().slice(0, 40), un: un, p: B.r2(parseFloat(p.value) || 0) }); return null; };
          });
        } });
    }

    /* crew = [{ id, n }] */
    function teamForm(id, site, done) {
      var g = id ? lab().r[id] : null, all = B.workers(lab()).filter(function (w) { return !w.r.z && (w.r.s.indexOf(site) >= 0 || (g && g.m.indexOf(w.id) >= 0)); }), on = {}; (g ? g.m : []).forEach(function (w) { on[w] = 1; });
      c.form(t(id ? 'pc_edit_team' : 'pc_new_team'), '', function (m, sv, dirty) {
        var n = c.text(g && g.n, 40, t('pc_team_name')), box = el('div', 'pcmem'), lw = el('div'), leader = g ? g.l : ''; c.field(m, t('pc_team_name'), n); c.field(m, t('pc_members'), box); m.appendChild(lw);
        all.forEach(function (w) { var l = el('label', 'check'), i = el('input'); i.type = 'checkbox'; i.checked = !!on[w.id]; i.addEventListener('change', function () { if (i.checked) on[w.id] = 1; else delete on[w.id]; look(); }); l.appendChild(i); l.appendChild(el('span', null, w.r.n + (w.r.j ? ' · ' + w.r.j : ''))); box.appendChild(l); });
        function look() { lw.textContent = ''; var ms = all.filter(function (w) { return on[w.id]; }); if (!ms.length) return; if (!on[leader]) leader = ms[0].id; var s = c.select(ms.map(function (w) { return [w.id, w.r.n]; }), leader); s.addEventListener('change', function () { leader = s.value; }); c.field(lw, t('pc_leader'), s); } look(); if (!all.length) box.appendChild(el('p', 'muted', t('lb_no_crew'))); if (!id) setTimeout(function () { n.focus(); }, 60);
        if (id) m.appendChild(btn(t('delete'), 'danger block', async function () { if (!await window.CBAsk.ask(t('pc_del_team', { n: g.n }), { yes: 'del', danger: true })) return; B.drop(lab(), id); var ov = m.parentNode; if (ov && ov.parentNode) ov.parentNode.removeChild(ov); c.done(); if (done) done(''); }));
        return function () { var ids = all.filter(function (w) { return on[w.id]; }).map(function (w) { return w.id; }); if (!n.value.trim()) { n.focus(); return t('required'); } if (!ids.length) return t('pc_need_m'); var k = id || B.newId('g'); B.put(lab(), k, B.clean({ k: 'g', n: n.value, m: ids, l: leader, h: g ? g.h : 'eq', s: site })); c.done(); if (done) done(k); return null; };
      });
    }

    /* one piece of work.
       o = { site, date, type, crew: [{ id, n }], teams: { id: { n, m, h } }, kinds: [{ n, un, p }], job: { id, r } | null, worker: first choice, priced: false for a supervisor,
             save(r, id), remove(id), newTeam(done) | null } */
    function jobForm(o) {
      var r = o.job && o.job.r, who = r ? r.g && o.teams[r.g] ? 'g:' + r.g : Object.keys(r.w).length > 1 ? 'm:' : 'w:' + Object.keys(r.w)[0] : o.worker ? 'w:' + o.worker : '', kind = r ? { n: r.n, un: r.un, p: r.p } : null, on = {}, sh = {}, mode = r ? r.h : 'eq', ps = false;
      if (r) Object.keys(r.w).forEach(function (w) { on[w] = 1; sh[w] = r.w[w]; });
      c.form(t(r ? 'pc_edit' : 'pc_add'), '', function (m, sv, dirty) {
        var ww = el('div', 'pcwho'), kb = btn('', 'catbtn', function () { pickKind(o.kinds, o.type, o.priced, function (k) { kind = k; if (k.p) P.value = k.p; dirty(); look(); if (!Q.value) Q.focus(); }); }), Q = c.number(r && r.q, ''), P = c.number(kind && kind.p, ''), two = el('div', 'lbtwo'), qf, pf, tot = el('p', 'lbtotal'), mem = el('div'), ms, E2 = el('p', 'dnote');
        Q.step = '0.001'; m.appendChild(ww); c.field(m, t('pc_kind'), kb); qf = c.field(two, t('pc_qty'), Q); if (o.priced) pf = c.field(two, t('pc_price0'), P); else two.classList.add('one'); m.appendChild(two); m.appendChild(tot); m.appendChild(mem); m.appendChild(E2); Q.addEventListener('input', look); P.addEventListener('input', function () { ps = true; look(); });
        function whoBox() {
          ww.textContent = ''; var opt = [['', t('pc_need_who')]].concat(Object.keys(o.teams).map(function (g) { return ['g:' + g, '👥 ' + o.teams[g].n]; }), r && Object.keys(r.w).length > 1 && !(r.g && o.teams[r.g]) ? [['m:', t('pc_team')]] : [], o.crew.map(function (w) { return ['w:' + w.id, w.n]; }), o.newTeam ? [['+', '+ ' + t('pc_new_team')]] : []);
          ms = c.select(opt, who); ms.addEventListener('change', function () { if (ms.value === '+') { ms.value = who; o.newTeam(function (g, team) { if (g) { o.teams[g] = team; pick('g:' + g); } whoBox(); look(); }); return; } pick(ms.value); look(); }); c.field(ww, t('pc_who'), ms);
        }
        function pick(v) { who = v; on = {}; sh = {}; if (v === 'm:') { if (r) Object.keys(r.w).forEach(function (w) { on[w] = 1; sh[w] = r.w[w]; }); mode = r ? r.h : 'eq'; } else if (v.charAt(0) === 'g') { var g = o.teams[v.slice(2)]; g.m.forEach(function (w) { if (name(w)) on[w] = 1; }); mode = g.h || 'eq'; } else if (v) { on[v.slice(2)] = 1; mode = 'eq'; } }
        function name(w) { var x = o.crew.filter(function (k) { return k.id === w; })[0]; return x ? x.n : lab().r[w] && lab().r[w].n || ''; }
        function total() { return B.r2((parseFloat(Q.value) || 0) * (parseFloat(P.value) || 0)); }
        function ids() { return Object.keys(on); }
        var last = '';
        function look() {
          kb.textContent = kind ? kind.n + ' · ' + unitName(kind.un) : t('pc_choose_kind'); kb.classList.toggle('noval', !kind); if (pf) pf.firstChild.textContent = kind ? t('pc_price', { u: unitName(kind.un) }) : t('pc_price0'); qf.firstChild.textContent = t('pc_qty') + (kind ? ' (' + unitName(kind.un) + ')' : '');
          tot.hidden = !o.priced || !total(); tot.textContent = t('pc_total') + ': ' + money(total()); E2.textContent = o.priced ? '' : t('pc_no_price');
          var team = who.charAt(0) === 'g' || who === 'm:', key = who + mode; if (key !== last) { last = key; members(team); } if (team) shares();
        }
        var boxes = {}, info = el('p', 'dpsum');
        function members(team) {
          mem.textContent = ''; boxes = {}; if (!team) return; var list = who === 'm:' ? ids() : o.teams[who.slice(2)].m.filter(name), d = el('div', 'pcmem');
          if (o.priced) { var ch = el('div', 'chips'); [['eq', 'pc_eq'], ['ty', 'pc_ty']].forEach(function (x) { ch.appendChild(btn(t(x[1]), mode === x[0] ? 'on' : '', function () { if (x[0] === 'ty' && mode === 'eq') sh = B.share(total(), ids()); mode = x[0]; dirty(); look(); })); }); c.field(mem, t('pc_divide'), ch); }
          list.forEach(function (w) {
            var l = el('div', 'pcm'), lb = el('label', 'check'), i = el('input'), a = c.number(sh[w], '0'); i.type = 'checkbox'; i.checked = !!on[w]; lb.appendChild(i); lb.appendChild(el('span', null, name(w))); l.appendChild(lb); a.setAttribute('aria-label', name(w)); if (o.priced && mode === 'ty') l.appendChild(a); boxes[w] = { i: i, a: a }; d.appendChild(l);
            i.addEventListener('change', function () { if (i.checked) on[w] = 1; else { delete on[w]; delete sh[w]; a.value = ''; } shares(); }); a.addEventListener('input', function () { sh[w] = B.r2(parseFloat(a.value) || 0); shares(); });
          }); mem.appendChild(d); if (o.priced) mem.appendChild(info);
        }
        function sum() { return B.r2(ids().reduce(function (z, w) { return z + (sh[w] || 0); }, 0)); }
        function shares() {
          Object.keys(boxes).forEach(function (w) { boxes[w].a.disabled = !on[w]; }); if (!o.priced) return; var n = ids().length, x = total(), left = B.r2(x - sum()); info.className = 'dpsum' + (mode === 'ty' && left ? ' bad' : '');
          info.textContent = !x || !n ? '' : mode === 'eq' ? t('pc_each', { a: money(B.r2(Math.floor(x / n * 100) / 100)) }) : left ? t(left > 0 ? 'pc_left' : 'pc_over', { a: money(Math.abs(left)) }) : '✓ ' + t('d_parts_ok', { a: money(x) });
        }
        whoBox(); look(); var N = null;
        if (r) m.appendChild(btn(t('delete'), 'danger block', async function () { if (!await window.CBAsk.ask(t('pc_del_q'), { yes: 'del', danger: true })) return; o.remove(o.job.id); var ov = m.parentNode; if (ov && ov.parentNode) ov.parentNode.removeChild(ov); }));
        return function () {
          var l = ids(), q = Math.round((parseFloat(Q.value) || 0) * 1000) / 1000, p = B.r2(parseFloat(P.value) || 0), x = { k: 'j', s: o.site, d: o.date, n: kind && kind.n, un: kind && kind.un, q: q, p: p, h: l.length > 1 ? mode : 'eq', w: {} };
          if (!who || !l.length) return t(who ? 'pc_need_m' : 'pc_need_who'); if (!kind) return t('pc_need_kind'); if (!(q > 0)) { Q.focus(); return t('pc_need_qty'); } if (o.priced && !(p > 0)) { P.focus(); return t('d_need_amt'); }
          if (x.h === 'ty' && o.priced && Math.abs(sum() - total()) > 0.004) return t('pc_need_sum', { a: money(total()) });
          x.w = x.h === 'ty' ? l.reduce(function (z, w) { z[w] = sh[w] || 0; return z; }, {}) : B.share(B.r2(q * p), l); if (who.charAt(0) === 'g') x.g = who.slice(2); x.a = r && l.indexOf(r.a) >= 0 ? r.a : l[0];
          return o.save(x, o.job && o.job.id) || null;
        };
      });
    }

    /* ----- for my own projects ----- */
    function kinds() { return B.list(lab(), 'i').map(function (x) { return { n: x.r.n, un: x.r.un, p: x.r.p }; }); }
    function teams(site) { var o = {}; B.list(lab(), 'g').forEach(function (g) { if (!g.r.s || g.r.s === site || g.r.m.some(function (w) { return lab().r[w] && (lab().r[w].s || []).indexOf(site) >= 0; })) o[g.id] = g.r; }); return o; }
    function open(site, date, id, worker) {
      var s = lab().r[site], j = id ? lab().r[id] : null;
      jobForm({ site: site, date: date, type: c.typeOf(s), priced: true, worker: worker, job: j ? { id: id, r: j } : null, teams: teams(site), kinds: kinds(),
        crew: B.workers(lab()).filter(function (w) { return (!w.r.z && w.r.s.indexOf(site) >= 0) || (j && j.w[w.id] !== undefined); }).map(function (w) { return { id: w.id, n: w.r.n }; }),
        newTeam: function (done) { teamForm('', site, function (g) { done(g, g && lab().r[g]); }); }, remove: function (k) { B.drop(lab(), k); c.done(); },
        save: function (x, k) {
          var old = B.kindOf(lab(), x.n, x.un); if (!old || old.r.p !== x.p) B.put(lab(), old ? old.id : B.newId('i'), B.clean({ k: 'i', n: old ? old.r.n : x.n, un: x.un, p: x.p }));      // the price is remembered for the next time
          var g = x.g && lab().r[x.g]; if (g && Object.keys(x.w).length > 1 && g.h !== x.h) { var ng = JSON.parse(JSON.stringify(g)); ng.h = x.h; B.put(lab(), x.g, B.clean(ng)); }
          B.put(lab(), k || B.newId('j'), B.clean(x)); c.done();
        } });
    }
    function whoText(j) { var l = Object.keys(j.w), g = j.g && lab().r[j.g]; return (g && !g.x ? '👥 ' + g.n + ': ' : '') + l.map(function (w) { return lab().r[w] && lab().r[w].n || '–'; }).join(', '); }
    function line(x, worker) {
      var j = x.r, w = B.pending(j), a = worker ? j.w[worker] : B.jobTotal(j);
      return c.press(c.item('📦', '', j.n + ' · ' + qtyText(j), [j.p ? qtyText(j) + ' × ' + money(j.p) : '', worker && Object.keys(j.w).length === 1 ? '' : whoText(j), w ? el('div', 'detail late', '⚠ ' + t(j.p ? 'pc_wait_s' : 'pc_wait_p')) : ''], w ? '' : money(a)), function () { open(j.s, j.d, x.id); });
    }
    /* under the attendance of a day */
    function day(p, site, date) {
      var l = B.jobs(lab(), site, date), ul = el('ul', 'list pclist'); if (l.length) { p.appendChild(el('h3', 'lbh', t('pc_work'))); l.forEach(function (x) { ul.appendChild(line(x)); }); p.appendChild(ul); }
    }
    function waiting() { return B.list(lab(), 'j').filter(function (x) { return B.pending(x.r); }).sort(function (a, b) { return a.r.d < b.r.d ? -1 : 1; }); }
    function manageTeams(site) { var T1 = teams(site), k = Object.keys(T1); if (!k.length) { teamForm('', site); return; } h.actionSheet(t('pc_teams'), k.map(function (g) { return { label: '👥 ' + T1[g].n + ' (' + T1[g].m.length + ')', run: function () { teamForm(g, site); } }; }).concat([{ label: '+ ' + t('pc_new_team'), run: function () { teamForm('', site); } }])); }

    /* ----- for a project that was given to me: no prices.  Gives the function that adds work, or null ----- */
    function givenDay(p, id, g, date, can, X, marked) {
      var crew = X.crewGiven(g), nm = {}; crew.forEach(function (w) { nm[w.id] = w.n; }); var l = X.jobsGiven(g, date), ul = el('ul', 'list pclist'), n = X.dayNo(date);
      function edit(x) {
        var j = x && x.j, w = {}; if (j) j.m.forEach(function (k) { w[k] = 0; });
        jobForm({ site: id, date: date, type: c.typeOf(g), priced: false, job: j ? { id: j.i, r: { n: j.n, un: j.un, q: j.q, p: 0, h: 'eq', g: j.g, a: x.w, w: w } } : null, teams: JSON.parse(JSON.stringify(g.teams || {})), kinds: g.kinds || [], crew: crew,
          remove: function (k) { X.setJob(g, date, x.w, k, null); marked(); },
          save: function (v, k) { var i = k || B.newId('j'), o = { i: i, n: v.n, un: v.un, q: v.q, m: Object.keys(v.w) }; if (v.g) o.g = v.g; var a = o.m.filter(function (q) { return !X.ownerSet(g, n, q); }), at = x && a.indexOf(x.w) >= 0 ? x.w : a[0]; if (x && x.w !== at) X.setJob(g, date, x.w, i, null); if (!at || !X.setJob(g, date, at, i, o)) { return '🔒 ' + t('fm_owner', { n: g.by || '–' }); } marked(); } });
      }
      if (l.length) { p.appendChild(el('h3', 'lbh', t('pc_work'))); l.forEach(function (x) { var own = X.ownerSet(g, n, x.w), i = c.item('📦', '', x.j.n + ' · ' + qtyText(x.j), [(x.j.g && g.teams && g.teams[x.j.g] ? '👥 ' + g.teams[x.j.g].n + ': ' : '') + x.j.m.map(function (w) { return nm[w] || '–'; }).join(', '), own ? '🔒 ' + t('fm_owner', { n: g.by || '–' }) : ''], ''); ul.appendChild(can && !own ? c.press(i, function () { edit(x); }) : i); }); p.appendChild(ul); }
      if (can && crew.some(function (w) { return !X.ownerSet(g, n, w.id); })) return function () { edit(null); }; return null;
    }
    return { open: open, day: day, line: line, waiting: waiting, teams: teams, manageTeams: manageTeams, givenDay: givenDay, unitName: unitName, qtyText: qtyText, whoText: whoText };
  };
})(window);
