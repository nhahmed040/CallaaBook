/* Deleting an account and its online data (needed by Google Play, and right anyway).
   One login serves CallaaBook, Construction PM and TruckBook, so there are two choices:
     app   what CallaaBook keeps online; the login and the other apps stay
     all   the login and everything of it in the three apps
   The password (or Google) is asked again first: that proves who it is, and Firebase only deletes a login that has just signed in.
   Every step can be repeated: after a lost connection, simply do it again. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CBAccount = factory();
})(this, function () {
  'use strict';
  function create(cloud) {
    var db = cloud.db;
    function me() { return cloud.cfg().uid; }
    /* refused = not mine or not there any more; anything else (no connection) stops the work */
    function soft(p) { return p.then(null, function (e) { if (e && e.code === 'permission') return null; throw e; }); }
    function each(list, f) { return list.reduce(function (ch, x) { return ch.then(function () { return f(x); }); }, Promise.resolve()); }
    function keys(o) { return Object.keys(o || {}); }

    function verified(b) {
      if (b.localId !== me()) { var e = new Error('other'); e.code = 'other-account'; throw e; }
      cloud.patchCfg({ idToken: b.idToken, refresh: b.refreshToken, exp: Date.now() + (Number(b.expiresIn) || 3600) * 1000 - 60000 });
    }
    function password(pw) { return cloud.authCall('signInWithPassword', { email: cloud.cfg().email, password: pw, returnSecureToken: true }).then(verified); }
    function google(idToken) {
      return cloud.authCall('signInWithIdp', { postBody: 'id_token=' + encodeURIComponent(idToken) + '&providerId=google.com', requestUri: 'http://localhost', returnIdpCredential: true, returnSecureToken: true }).then(verified);
    }

    /* the lists of what there is: { callaa: [ids], cpm, tbooks, truck } */
    var LISTS = { callaa: ['', 'books'], cpm: ['', 'projects'], tbooks: ['truckbook/', 'books'], truck: ['truckbook/', 'projects'] };
    function look(extra) {
      var out = {};
      return each(keys(LISTS), function (k) {
        return soft(db('GET', LISTS[k][0] + 'users/' + me() + '/' + LISTS[k][1])).then(function (m) {
          out[k] = keys(m); if (k === 'callaa') (extra || []).forEach(function (id) { if (out[k].indexOf(id) < 0) out[k].push(id); });
        });
      }).then(function () { return out; });
    }
    /* one book, project or fleet: mine goes for everybody; from another person's I only take myself out */
    function thing(root, kind, id) {
      var at = root + kind + '/' + id, inv = root + (kind === 'books' ? 'invites/' : 'pinvites/') + id;
      return soft(db('GET', at + '/meta/owner')).then(function (o) {
        if (o === me()) {
          return soft(db('DELETE', inv)).then(function () {
            if (root || kind !== 'projects') return;
            return soft(db('GET', 'plog/' + id)).then(function (m) {        // the activity log can only be removed line by line
              var k = keys(m), parts = []; while (k.length) parts.push(k.splice(0, 300));
              return each(parts, function (p) { var u = {}; p.forEach(function (x) { u[x] = null; }); return db('PATCH', 'plog/' + id, u); });
            });
          }).then(function () { return db('DELETE', at); });
        }
        return soft(db('DELETE', at + '/members/' + me()));
      });
    }
    function del(path) { return db('DELETE', path); }

    /* sites: mine go for everybody, from others I take myself out */
    function eraseSites(step) {
      return soft(db('GET', 'users/' + me() + '/callaabook/sites')).then(function (m) { return each(keys(m), function (id) {
        step(); return soft(db('GET', 'sites/' + id + '/meta/owner')).then(function (o) { return o === me() ? soft(db('DELETE', 'sinvites/' + id)).then(function () { return db('DELETE', 'sites/' + id); }) : soft(db('DELETE', 'sites/' + id + '/members/' + me())); });
      }); });
    }
    function eraseApp(ids, step) {
      return each(ids, function (id) { step(); return thing('', 'books', id); })
        .then(function () { return eraseSites(step); })
        .then(function () { return del('users/' + me() + '/books'); })
        .then(function () { return del('users/' + me() + '/callaabook'); })
        .then(function () { return del('backups/' + me() + '/cashbook'); });
    }
    function eraseAll(found, step) {
      var U = me(), mail = String(cloud.cfg().email || '').trim().toLowerCase().replace(/\./g, ',');
      return eraseApp(found.callaa, step)
        .then(function () { return each(found.cpm, function (id) { step(); return thing('', 'projects', id); }); })
        .then(function () { return each(found.tbooks, function (id) { step(); return thing('truckbook/', 'books', id); }); })
        .then(function () { return each(found.truck, function (id) { step(); return thing('truckbook/', 'projects', id); }); })
        /* people: my card on their lists, my messages to them, requests from and to me */
        .then(function () { return soft(db('GET', 'people/' + U)); })
        .then(function (P) { return each(keys(P), function (o) { var k = String(P[o].email || '').trim().toLowerCase().replace(/\./g, ','); return (/^[^\/#$\[\]]+$/.test(k) ? soft(del('preq/' + k + '/' + U)) : Promise.resolve()).then(function () { return soft(del('inbox/' + o + '/' + U)); }).then(function () { return soft(del('people/' + o + '/' + U)); }).then(function () { return soft(del('people/' + U + '/' + o)); }); }); })
        .then(function () { return soft(db('GET', 'users/' + U + '/asked')); })
        .then(function (A) { return each(keys(A), function (k) { return soft(del('preq/' + k + '/' + U)); }); })
        .then(function () { return mail ? soft(db('GET', 'preq/' + mail)) : null; })
        .then(function (R) { return each(keys(R), function (f) { return soft(del('preq/' + mail + '/' + f)); }); })
        .then(function () { return soft(del('inbox/' + U)); })
        .then(function () { return del('users/' + U); }).then(function () { return del('backups/' + U); })
        .then(function () { return del('truckbook/users/' + U); }).then(function () { return del('truckbook/backups/' + U); })
        .then(function () { return cloud.token(); })
        .then(function (tk) { return cloud.authCall('delete', { idToken: tk }); });
    }
    return { password: password, google: google, look: look, eraseApp: eraseApp, eraseAll: eraseAll };
  }

  var T = {
    en: { title: 'Delete account and data', row: 'Delete account and data', row_sub: 'Remove your online data or your whole account', what: 'What do you want to delete?',
      app: 'Only my CallaaBook data', app_sub: 'Your books, debts, labour and the online backup. The login stays for the other apps.', all: 'My whole account, in all three apps', all_sub: 'The login and everything in CallaaBook, Construction PM and TruckBook.',
      found: 'Online now:', f_callaa: 'CallaaBook books: {n}', f_cpm: 'Construction projects: {n}', f_truck: 'TruckBook books and fleets: {n}',
      note: 'This cannot be undone. Books and projects you own disappear for everybody you shared them with. What others own stays with them, with the entries you made in it.', backup: 'Save a backup file first',
      local: 'Also erase everything on this phone', local_no: 'Without the tick, your own books stay on this phone, not online.', pw: 'Your password, to be sure it is you', nopw: 'Signed in with Google only?', setpw: 'Choose a password by email', google: 'Confirm with Google',
      go: 'Delete for ever', sure_app: 'Delete your CallaaBook data online for ever?', sure_all: 'Delete your account and everything in CallaaBook, Construction PM and TruckBook for ever?', need_pw: 'Type your password first', other: 'That is another account. Use {e}.',
      work: 'Deleting… Do not close the app.', done_app: 'Your CallaaBook data is deleted online, and you are signed out.', done_all: 'Your account and its data are deleted.', fail: 'It stopped before the end. Nothing is wrong: do it again to finish the rest.', close: 'Close', privacy: 'Privacy policy' },
    om: { title: 'Herregaa fi daataa haqi', row: 'Herregaa fi daataa haqi', row_sub: 'Daataa online ykn herrega guutuu haqi', what: 'Maal haquu barbaadda?',
      app: 'Daataa CallaaBook koo qofa', app_sub: 'Kitaabota, idaa, hojjattootaa fi baakaappii online. Seensi appiiwwan biraatiif ni hafa.', all: 'Herrega koo guutuu, appiiwwan sadan keessatti', all_sub: 'Seensa fi waan CallaaBook, Construction PM fi TruckBook keessa jiru hunda.',
      found: 'Amma online:', f_callaa: 'Kitaabota CallaaBook: {n}', f_cpm: 'Pirojektoota ijaarsaa: {n}', f_truck: 'Kitaabotaa fi konkolaattota TruckBook: {n}',
      note: 'Kun deebi’uu hin danda’u. Kitaabonni fi pirojektoonni kan kee nama ati qoodde hunda duraa ni badu. Kan namoota biraa isaan bira ni hafa, galmee ati galchite wajjin.', backup: 'Dura faayila baakaappii olkaa’i',
      local: 'Bilbila kana irraas hunda haqi', local_no: 'Mallattoo malee, kitaabonni kee bilbila kana irra ni hafu, online miti.', pw: 'Jecha darbii kee, ati ta’uu kee mirkaneessuuf', nopw: 'Google qofaan seentee?', setpw: 'Email’n jecha darbii filadhu', google: 'Google’n mirkaneessi',
      go: 'Bara baraan haqi', sure_app: 'Daataa CallaaBook kee online jiru bara baraan haqnaa?', sure_all: 'Herrega kee fi waan CallaaBook, Construction PM fi TruckBook keessa jiru hunda bara baraan haqnaa?', need_pw: 'Dura jecha darbii kee barreessi', other: 'Sun herrega biraati. {e} fayyadami.',
      work: 'Haqaa jira… Appii hin cufin.', done_app: 'Daataan CallaaBook kee online irraa haqameera, atis baateetta.', done_all: 'Herregni kee fi daataan isaa haqameera.', fail: 'Dhuma dura dhaabbate. Rakkoon hin jiru: isa hafe xumuruuf irra deebi’i.', close: 'Cufi', privacy: 'Imaammata dhuunfaa' },
    am: { title: 'መለያና መረጃ ሰርዝ', row: 'መለያና መረጃ ሰርዝ', row_sub: 'የኦንላይን መረጃዎን ወይም ሙሉ መለያዎን ያጥፉ', what: 'ምን መሰረዝ ይፈልጋሉ?',
      app: 'የCallaaBook መረጃዬን ብቻ', app_sub: 'ደብተሮች፣ ዕዳዎች፣ ሠራተኞችና የኦንላይን ምትኬ። መግቢያው ለሌሎቹ መተግበሪያዎች ይቆያል።', all: 'ሙሉ መለያዬን፣ በሦስቱም መተግበሪያዎች', all_sub: 'መግቢያውንና በCallaaBook፣ Construction PM እና TruckBook ያለውን ሁሉ።',
      found: 'አሁን ኦንላይን ያለ፦', f_callaa: 'የCallaaBook ደብተሮች፦ {n}', f_cpm: 'የግንባታ ፕሮጀክቶች፦ {n}', f_truck: 'የTruckBook ደብተሮችና ተሽከርካሪዎች፦ {n}',
      note: 'ይህ ሊመለስ አይችልም። የእርስዎ ደብተሮችና ፕሮጀክቶች ያጋሯቸው ሰዎች ሁሉ ዘንድ ይጠፋሉ። የሌሎች ሰዎች የሆነው እርስዎ ካስገቡት መዝገብ ጋር በእነሱ ዘንድ ይቆያል።', backup: 'መጀመሪያ የምትኬ ፋይል አስቀምጥ',
      local: 'በዚህ ስልክ ላይ ያለውንም ሁሉ አጥፋ', local_no: 'ካልመረጡት የራስዎ ደብተሮች በዚህ ስልክ ላይ ይቆያሉ፣ ኦንላይን አይደሉም።', pw: 'እርስዎ መሆንዎን ለማረጋገጥ የይለፍ ቃልዎ', nopw: 'በGoogle ብቻ ነው የገቡት?', setpw: 'በኢሜይል የይለፍ ቃል ይምረጡ', google: 'በGoogle አረጋግጥ',
      go: 'ለዘላለም ሰርዝ', sure_app: 'የCallaaBook የኦንላይን መረጃዎ ለዘላለም ይሰረዝ?', sure_all: 'መለያዎና በCallaaBook፣ Construction PM እና TruckBook ያለው ሁሉ ለዘላለም ይሰረዝ?', need_pw: 'መጀመሪያ የይለፍ ቃልዎን ይጻፉ', other: 'ያ ሌላ መለያ ነው። {e} ይጠቀሙ።',
      work: 'በመሰረዝ ላይ… መተግበሪያውን አይዝጉ።', done_app: 'የCallaaBook መረጃዎ ከኦንላይን ተሰርዟል፣ ከመለያዎም ወጥተዋል።', done_all: 'መለያዎና መረጃው ተሰርዘዋል።', fail: 'ከመጨረሱ በፊት ቆሟል። ችግር የለም፦ የቀረውን ለመጨረስ እንደገና ያድርጉት።', close: 'ዝጋ', privacy: 'የግላዊነት ፖሊሲ' }
  };
  function tr(lang, k, v) { var s = (T[lang] && T[lang][k]) || T.en[k] || k; Object.keys(v || {}).forEach(function (x) { s = s.split('{' + x + '}').join(v[x]); }); return s; }

  /* h = { cloud, lang(), el, btn, toast, fail, web, ids() -> books linked on this device, backup(), googleClientId, forgot(), hold(on) (stops every sync), done(mode, eraseHere) } */
  function open(h) {
    var A = create(h.cloud), el = h.el, mode = 'app', found = null, local = !!h.web, busy = false, pwText = '', oldGoogle = null;
    var ov = el('div', 'overlay open sheetov delwin'), m = el('div', 'modal'), box = el('div', 'sharebody');
    function t(k, v) { return tr(h.lang(), k, v); }
    function close() { if (busy) return; if (oldGoogle) { window.__onGoogle = oldGoogle; oldGoogle = null; } if (ov.parentNode) ov.parentNode.removeChild(ov); }
    function err(e) { if (e && e.code === 'other-account') h.toast(t('other', { e: h.cloud.cfg().email })); else h.fail(e); }
    function run(prove) {
      if (busy) return;
      busy = true; draw();
      var started = false;
      prove().then(async function () {
        busy = false;
        if (!await window.CBAsk.ask(t(mode === 'all' ? 'sure_all' : 'sure_app'), { yes: 'del', danger: true })) { draw(); return; }
        busy = true; started = true; h.hold(true);
        var n = 0, bar = box.querySelector('.delstep'), step = function () { n++; if (bar) bar.textContent = '· ' + n; };
        return h.ready().then(function () { return A.look(h.ids()); }).then(function (f) { return mode === 'all' ? A.eraseAll(f, step) : A.eraseApp(f.callaa, step); })
          .then(function () { return window.CBAsk.tell(t(mode === 'all' ? 'done_all' : 'done_app'), { good: true }); }).then(function () { busy = false; close(); h.done(mode, local); });
      }).then(null, function (e) { busy = false; if (started) { h.hold(false); window.CBAsk.tell(t('fail')); } err(e); draw(); });
    }
    function pick(v, k) {
      var l = el('label', 'delpick' + (mode === v ? ' on' : '')), i = el('input'), x = el('span'); i.type = 'radio'; i.name = 'delmode'; i.value = v; i.checked = mode === v; i.addEventListener('change', function () { mode = v; draw(); });
      x.appendChild(el('b', null, t(k))); x.appendChild(el('small', null, t(k + '_sub'))); l.appendChild(i); l.appendChild(x); return l;
    }
    function draw() {
      box.textContent = '';
      if (busy) { var w = el('p', null, t('work') + ' '); w.appendChild(el('span', 'delstep')); w.setAttribute('role', 'status'); box.appendChild(w); return; }
      box.appendChild(el('p', 'muted', h.cloud.cfg().email)); box.appendChild(el('h3', null, t('what'))); box.appendChild(pick('app', 'app')); box.appendChild(pick('all', 'all'));
      if (found) {
        var L = [['f_callaa', found.callaa.length]]; if (mode === 'all') L.push(['f_cpm', found.cpm.length], ['f_truck', found.truck.length + found.tbooks.length]);
        box.appendChild(el('p', 'muted small', t('found') + ' ' + L.map(function (x) { return t(x[0], { n: x[1] }); }).join(' · ')));
      }
      box.appendChild(el('p', 'warn small', t('note')));
      box.appendChild(h.btn(t('backup'), 'block', function () { h.backup(); }));
      if (!h.web) {
        var c = el('label', 'check'), i = el('input'); i.type = 'checkbox'; i.checked = local; i.addEventListener('change', function () { local = i.checked; }); c.appendChild(i); c.appendChild(el('span', null, t('local'))); box.appendChild(c);
        box.appendChild(el('p', 'muted small', t('local_no')));
      }
      var f = el('label', 'field'), p = el('input'); p.type = 'password'; p.id = 'delPw'; p.autocomplete = 'current-password'; p.value = pwText; p.addEventListener('input', function () { pwText = p.value; });
      f.appendChild(el('span', null, t('pw'))); f.appendChild(p); box.appendChild(f);
      box.appendChild(h.btn(t('go'), 'block danger', function () { if (!pwText) { h.toast(t('need_pw')); p.focus(); return; } var w = pwText; run(function () { return A.password(w); }); }));
      box.appendChild(el('p', 'muted small', t('nopw')));
      if (window.AndroidBridge && window.AndroidBridge.googleSignIn && h.googleClientId) box.appendChild(h.btn(t('google'), 'block', function () {
        if (!oldGoogle) oldGoogle = window.__onGoogle;
        window.__onGoogle = function (token, e) { var o = oldGoogle; window.__onGoogle = o; oldGoogle = null; if (e || !token) { o('', e); return; } run(function () { return A.google(token); }); };
        window.AndroidBridge.googleSignIn(h.googleClientId);
      }));
      else box.appendChild(h.btn(t('setpw'), 'block linkbtn', h.forgot));
    }
    var hd = el('div', 'shhead'); hd.appendChild(el('h2', null, t('title'))); var xb = h.btn('✕', 'icon', close); xb.setAttribute('aria-label', t('close')); hd.appendChild(xb);
    m.appendChild(hd); m.appendChild(box); ov.appendChild(m); document.body.appendChild(ov); draw();
    A.look(h.ids()).then(function (f) { found = f; if (!busy) draw(); }, function () { /* no connection: the counts are only information */ });
  }
  return { create: create, open: open, tr: tr };
});
