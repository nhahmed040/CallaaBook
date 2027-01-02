/* Google Drive backup in the real page with a pretended Drive: node tests/browser/drivebackup.js */
'use strict';
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const WEB = path.join(__dirname, '../../web'), T = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml' }, SHOTS = process.env.SHOTS;
(async () => {
  const srv = http.createServer((q, r) => { let f = path.join(WEB, q.url.split('?')[0]); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }); await new Promise((k) => srv.listen(0, k));
  const b = await chromium.launch();
  const open = async (lang, entries) => {
    const c = await b.newContext({ viewport: { width: 360, height: 740 }, serviceWorkers: 'block', reducedMotion: 'reduce' }), p = await c.newPage(); p.said = []; p.setDefaultTimeout(8000); p.on('dialog', (d) => { p.said.push(d.message()); d.accept(); });
    p.on('pageerror', (e) => { console.log('page error', e.message); process.exitCode = 1; }); await p.route((u) => u.hostname !== 'localhost', (r) => r.abort());
    await p.addInitScript(([lang, entries]) => {
      const get = (k, d) => JSON.parse(localStorage.getItem('test.' + k) || d), set = (k, v) => localStorage.setItem('test.' + k, JSON.stringify(v)), text = {};
      if (!localStorage.getItem('seeded')) { localStorage.setItem('seeded', '1'); const d = JSON.stringify({ v: 3, current: 'main', settings: { lang, currency: 'ETB', theme: 'light', calendar: 'gregorian' }, books: [{ id: 'main', name: 'Main', entries }] }); ['', 'callaabook/'].forEach((x) => { localStorage.setItem(x + 'cashbook.data.v2', d); localStorage.setItem(x + 'cashbook.guide.v1', '1'); }); }
      const done = (id, s, x) => { text[id] = typeof x === 'string' ? x : JSON.stringify(x || {}); setTimeout(() => window.__onDrive(id, s), 10); }, ok = (id) => { const s = get('status', '200'); if (s !== 200) { done(id, s, get('why', '""')); return false; } if (!get('allowed', '0')) { done(id, 401); return false; } return true; };
      window.AndroidBridge = { backupState: () => '{}', backupPick() {}, backupForget() {}, backupWrite() {}, photoPut: () => true, photoGet: () => '', photoDelete() {}, peopleDevice: () => 'Test phone', metered: () => get('metered', 'false'), driveTake: (id) => { const x = text[id]; delete text[id]; return x; },
        driveConnect: () => { set('asked', get('asked', '0') + 1); set('allowed', 1); setTimeout(() => window.__onDriveConnect('ok'), 20); },
        driveUpload: (id, m, t) => { if (!ok(id)) return; const f = get('files', '[]'); f.push({ id: 'f' + (f.length + 1), size: String(t.length), createdTime: new Date().toISOString(), appProperties: JSON.parse(m).appProperties, text: t }); set('files', f); done(id, 200, { id: 'f' + f.length }); },
        driveCall: (id, m, p) => { if (!ok(id)) return; const f = get('files', '[]'); if (p.startsWith('about')) return done(id, 200, { user: { emailAddress: 'shop@example.com' } }); if (/folder/.test(p)) return done(id, 200, { files: [{ id: 'dir' }] }); if (p.startsWith('files?')) return done(id, 200, { files: f.slice().reverse() }); done(id, 200, f.find((x) => p.includes('/' + x.id)).text); } };
    }, [lang, entries]);
    await p.goto('http://localhost:' + srv.address().port + '/');
    p.files = () => p.evaluate(() => JSON.parse(localStorage.getItem('test.files') || '[]')); p.menu = async () => { await p.click('.tabs [data-view=settings]'); await p.locator('#driveBtn').click(); }; p.put = (k, v) => p.evaluate(([k, v]) => localStorage.setItem('test.' + k, JSON.stringify(v)), [k, v]); p.state = () => p.locator('#driveState').innerText();
    p.nextDay = () => p.evaluate(() => Object.keys(localStorage).filter((k) => k.endsWith('cashbook.drive.v1')).forEach((k) => { const a = JSON.parse(localStorage.getItem(k)); a.last -= 864e5; a.h = 'old'; localStorage.setItem(k, JSON.stringify(a)); })); p.has = (n) => p.waitForFunction((n) => JSON.parse(localStorage.getItem('test.files') || '[]').length === n, n).then(() => p.waitForTimeout(300)); /* the page still has to note it */ return p;
  };
  const es = [{ id: 1, type: 'in', amount: 100, date: '2026-01-01' }];
  const main = async () => {
    const p = await open('en', es); await p.menu(); await p.getByRole('button', { name: 'Every day' }).click(); await p.has(1); assert.match(p.said[0], /own Google Drive/); await p.waitForFunction(() => /shop@example/.test(document.getElementById('driveState').textContent)); await p.locator('#driveBtn').scrollIntoViewIfNeeded(); if (SHOTS) await p.screenshot({ path: SHOTS + '/gd1-en.png' });
    /* mobile data: waits; Wi-Fi: sends by itself */
    await p.put('metered', true); await p.nextDay(); await p.reload(); await p.waitForTimeout(4700); assert.equal((await p.files()).length, 1); await p.click('.tabs [data-view=settings]'); assert.match(await p.state(), /waiting for Wi-Fi/);
    await p.put('metered', false); await p.reload(); await p.has(2);
    /* no connection: no alarm on the first screen; Drive full: an alarm, and it can be tried again */
    await p.nextDay(); await p.put('status', 0); await p.reload(); await p.waitForTimeout(4700); await p.click('.tabs [data-view=settings]'); assert.match(await p.state(), /no connection/); await p.click('.tabs [data-view=entries]'); assert.equal(await p.locator('#backupBanner').isVisible(), false);
    await p.put('status', 403); await p.put('why', 'storageQuotaExceeded'); await p.reload(); await p.locator('#backupBanner').getByText(/Drive is full/).waitFor(); if (SHOTS) await p.screenshot({ path: SHOTS + '/gd2.png' });
    await p.put('status', 200); await p.locator('#backupBanner').getByRole('button', { name: 'Try again' }).click(); await p.has(3); await p.locator('#backupBanner').waitFor({ state: 'hidden' });
    /* allowed, but Drive still refuses: asked once, then a message */
    await p.put('status', 401); await p.put('asked', 0); p.said.length = 0; await p.menu(); await p.getByRole('button', { name: 'Back up now to Drive' }).click(); await p.waitForTimeout(1500); assert.equal(await p.evaluate(() => localStorage.getItem('test.asked')), '1'); assert.match(p.said.join(), /permission again/); assert.equal(p.said.length, 1); await p.put('status', 200);
    await p.menu(); if (SHOTS) await p.screenshot({ path: SHOTS + '/gd3.png' }); await p.getByRole('button', { name: 'Switch off' }).click(); assert.match(await p.state(), /Off/); console.log('ok Drive backup');
  };
  /* a new phone: nothing switched on, allow, choose, everything is back */
  const fresh = async () => {
    const p = await open('en', []); await p.put('files', [{ id: 'f1', size: '400', createdTime: '2026-05-01T10:00:00Z', appProperties: { dev: 'Old phone' }, text: JSON.stringify({ v: 3, savedAt: '2026-05-01T10:00:00Z', current: 'main', settings: {}, books: [{ id: 'main', name: 'Old shop', entries: es }] }) }]);
    await p.menu(); await p.getByRole('button', { name: 'Restore from Google Drive' }).click(); await p.getByRole('button', { name: /Old phone/ }).click(); await p.getByRole('button', { name: 'Restore everything' }).click(); await p.click('.tabs [data-view=entries]'); await p.locator('#bookList').getByText('Old shop').waitFor(); assert.equal(await p.evaluate(() => localStorage.getItem('test.asked')), '1'); console.log('ok restore on a new phone');
  };
  const words = async (l) => { const p = await open(l, es); await p.menu(); await p.locator('.sheetov button').first().click(); await p.has(1); await p.waitForFunction(() => /shop@/.test(document.getElementById('driveState').textContent)); await p.locator('#driveBtn').scrollIntoViewIfNeeded(); if (SHOTS) await p.screenshot({ path: SHOTS + '/gd1-' + l + '.png' }); console.log('ok', l); };
  const r = await Promise.allSettled([main(), fresh(), words('om'), words('am')]); r.filter((x) => x.status === 'rejected').forEach((x) => { console.log('FAIL', x.reason.stack.slice(0, 700)); process.exitCode = 1; });
  await b.close(); srv.close();
})().catch((e) => { console.log(e); process.exit(1); });
