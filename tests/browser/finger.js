/* Fingerprint in place of the PIN, in the real page with a pretended Android: node tests/browser/finger.js */
'use strict';
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const WEB = path.join(__dirname, '../../web'), T = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml' }, SHOTS = process.env.SHOTS;
(async () => {
  const srv = http.createServer((q, r) => { let f = path.join(WEB, q.url.split('?')[0]); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }); await new Promise((k) => srv.listen(0, k));
  const b = await chromium.launch();
  const open = async (lang, bridge) => {
    const c = await b.newContext({ viewport: { width: 360, height: 740 }, serviceWorkers: 'block', reducedMotion: 'reduce' }), p = await c.newPage(); p.said = []; p.setDefaultTimeout(8000); await require('./asks.js')(p, (m) => { p.said.push(m); });
    p.on('pageerror', (e) => { console.log('page error', e.message); process.exitCode = 1; }); await p.route((u) => u.hostname !== 'localhost', (r) => r.abort());
    await p.addInitScript(([lang, bridge]) => {
      if (!localStorage.getItem('seeded')) { localStorage.setItem('seeded', '1'); const d = JSON.stringify({ v: 3, current: 'main', settings: { lang, currency: 'ETB', theme: 'light' }, books: [{ id: 'main', name: 'Main', entries: [{ id: 1, type: 'in', amount: 100, date: '2026-01-01' }] }] }); ['', 'callaabook/'].forEach((x) => { localStorage.setItem(x + 'cashbook.data.v2', d); localStorage.setItem(x + 'cashbook.guide.v1', '1'); }); }
      window.asks = []; let hidden = false; Object.defineProperty(document, 'hidden', { get: () => hidden }); window.hide = (v) => { hidden = v; document.dispatchEvent(new Event('visibilitychange')); };
      if (bridge) window.AndroidBridge = { photoPut: () => true, photoGet: () => '', photoDelete() {}, fingerState: () => localStorage.getItem('test.state') || 'ok', fingerAsk: (first) => window.asks.push(first), fingerForget: () => localStorage.setItem('test.forgot', '1') };
    }, [lang, bridge]);
    await p.goto('http://localhost:' + srv.address().port + '/');
    p.asks = () => p.evaluate(() => window.asks.length); p.answer = (r) => p.evaluate((r) => window.__onFinger(r), r); p.locked = () => p.evaluate(() => document.getElementById('lock').classList.contains('open')); p.hide = (v) => p.evaluate((v) => window.hide(v), v);
    p.away = async (ms) => { await p.hide(true); await p.waitForTimeout(ms); await p.hide(false); await p.waitForTimeout(450); }; p.settings = async () => { await p.click('.tabs [data-view=settings]'); await p.locator('#fingerBtn').scrollIntoViewIfNeeded(); };
    p.chk = p.locator('.pincheck'); p.now = async (x) => { await p.chk.locator('input').fill(x); await p.chk.locator('button[type=submit]').click(); }; p.tapOn = async () => { const n = await p.asks(); await p.click('#fingerBtn'); await p.now('2468'); await p.waitForFunction((n) => window.asks.length > n, n); }; p.pin = async (x) => { await p.fill('#pinInput', x); await p.click('#lockForm button[type=submit]'); }; return p;
  };
  const on = async (p) => { await p.settings(); await p.click('#fingerBtn'); await p.fill('#pin1', '2468'); await p.fill('#pin2', '2468'); await p.click('#pinForm button[type=submit]'); await p.waitForFunction(() => window.asks.length); assert.deepEqual(await p.evaluate(() => window.asks), [true]); };
  const main = async () => {
    const p = await open('en', true); await on(p); assert.match(p.said[0], /Set a PIN first/); assert.match(p.said[1], /Everyone whose fingerprint/);
    await p.answer('pin'); assert.match(await p.locator('#fingerState').innerText(), /^Off/); await p.tapOn(); await p.answer('ok'); assert.match(await p.locator('#fingerState').innerText(), /^On/); if (SHOTS) await p.screenshot({ path: SHOTS + '/fp1-en.png' });
    /* opens with the finger; an answer nobody asked for opens nothing */
    await p.reload(); await p.evaluate(() => window.__onFinger('ok')); assert.equal(await p.locked(), true); await p.waitForTimeout(500); assert.equal(await p.asks(), 1); await p.answer('ok'); assert.equal(await p.locked(), false); await p.evaluate(() => window.__onFinger('ok')); await p.hide(true); await p.evaluate(() => window.__onFinger('ok')); assert.equal(await p.locked(), true); await p.hide(false);
    /* away and back: asks once; the PIN chosen: Android's window hiding the page does not bring it back */
    await p.away(800); assert.equal(await p.asks(), 2); await p.hide(true); await p.answer('pin'); await p.waitForTimeout(800); await p.hide(false); await p.waitForTimeout(450); assert.equal(await p.asks(), 2); assert.equal(await p.locked(), true); if (SHOTS) await p.screenshot({ path: SHOTS + '/fp2-en.png' });
    await p.pin('1111'); assert.equal(await p.locked(), true); await p.click('#fingerUnlock'); assert.equal(await p.asks(), 3); await p.answer('locked'); assert.match(await p.locator('#lockMsg').innerText(), /Too many tries/); await p.pin('2468'); assert.equal(await p.locked(), false);
    /* a finger was added: PIN needed, switched off */
    await p.away(800); await p.answer('changed'); assert.equal(await p.locked(), true); assert.match(await p.locator('#lockMsg').innerText(), /were changed/); assert.equal(await p.locator('#fingerUnlock').isVisible(), false); await p.away(800); assert.equal(await p.asks(), 4);
    await p.reload(); await p.waitForTimeout(500); assert.equal(await p.asks(), 0); assert.match(await p.locator('#lockMsg').innerText(), /were changed/); await p.pin('2468'); assert.equal(await p.locked(), false); await p.away(800); assert.equal(await p.locator('#lockMsg').innerText(), ''); await p.pin('2468'); await p.settings(); assert.match(await p.locator('#fingerState').innerText(), /^Off/);
    /* the PIN is removed: no lock, and a new PIN starts without fingerprint */
    await p.tapOn(); await p.answer('ok'); await p.click('#removePinBtn'); await p.now('1111'); assert.match(await p.chk.innerText(), /Wrong PIN/); await p.now('2468'); await p.locator('#removePinBtn').waitFor({ state: 'hidden' }); await p.reload(); await p.waitForTimeout(500); assert.equal(await p.locked(), false); assert.equal(await p.evaluate(() => Object.keys(localStorage).some((k) => k.endsWith('cashbook.finger.v1'))), false); console.log('ok fingerprint');
  };
  const none = async () => {
    const p = await open('en', true); await on(p); await p.answer('ok'); await p.evaluate(() => localStorage.setItem('test.state', 'none')); await p.reload(); await p.waitForTimeout(500); assert.equal(await p.asks(), 0); await p.pin('2468'); assert.equal(await p.locked(), false);
    await p.evaluate(() => localStorage.setItem('test.state', 'no')); await p.reload(); await p.pin('2468'); await p.click('.tabs [data-view=settings]'); assert.equal(await p.locator('#fingerBtn').isVisible(), false);
    const q = await open('en', false); await q.click('.tabs [data-view=settings]'); assert.equal(await q.locator('#fingerBtn').isVisible(), false); console.log('ok phones without fingerprint, and the browser');
  };
  /* somebody holds the open app and does not know the PIN */
  const thief = async () => {
    const p = await open('en', true); await on(p); await p.answer('ok'); const sw = () => p.getAttribute('#fingerBtn', 'aria-checked'), hash = () => p.evaluate(() => { const k = Object.keys(localStorage).find((x) => x.endsWith('cashbook.data.v2')); return JSON.parse(localStorage.getItem(k)).settings.pinHash; }), h = await hash();
    await p.click('#fingerBtn'); await p.chk.waitFor(); assert.match(p.said[p.said.length - 1], /Switch off the fingerprint/); assert.equal(await sw(), 'true'); if (SHOTS) await p.screenshot({ path: SHOTS + '/pin1-en.png' });
    await p.evaluate(() => window.cbBack()); await p.chk.waitFor({ state: 'detached' }); assert.equal(await sw(), 'true');                        // Back = no
    await p.click('#removePinBtn'); await p.now('1111'); await p.chk.locator('button[type=button]').click(); assert.equal(await hash(), h);                 // 1st wrong PIN
    const change = async (now, a, b) => { await p.fill('#pin0', now); await p.fill('#pin1', a); await p.fill('#pin2', b); await p.click('#pinForm button[type=submit]'); return p.locator('#pinErr').innerText(); };
    await p.click('#setPinBtn'); if (SHOTS) await p.screenshot({ path: SHOTS + '/pin2-en.png' }); assert.match(await change('', '9999', '9999'), /current PIN is wrong/); assert.match(await change('1234', '9999', '9999'), /current PIN is wrong/); assert.match(await change('2468', '9999', '8888'), /\w/); assert.equal(await hash(), h);      // 2nd, 3rd
    await p.click('#cancelPin'); await p.away(800); await p.answer('ok'); assert.equal(await p.locked(), false);                                             // opening with a finger gives no new tries
    await p.click('#removePinBtn'); await p.now('1'); await p.now('2'); assert.match(await p.chk.innerText(), /Too many wrong PINs/); assert.equal(await p.chk.locator('input').isDisabled(), true); if (SHOTS) await p.screenshot({ path: SHOTS + '/pin3-en.png' });
    await p.chk.locator('button[type=button]').click(); await p.click('#setPinBtn'); assert.match(await change('2468', '9999', '9999'), /Too many wrong PINs/); assert.equal(await hash(), h); await p.click('#cancelPin');      // waits everywhere, even with the right one
    /* the owner, after the wait */
    await p.evaluate(() => Object.keys(localStorage).filter((k) => k.endsWith('cashbook.pintry.v1')).forEach((k) => localStorage.removeItem(k)));
    await p.click('#setPinBtn'); assert.equal(await change('2468', '9999', '9999'), ''); assert.notEqual(await hash(), h); assert.equal(await sw(), 'true'); assert.equal(await p.locator('#pinModal').isVisible(), false);
    await p.click('#fingerBtn'); await p.now('9999'); await p.chk.waitFor({ state: 'detached' }); assert.equal(await sw(), 'false'); console.log('ok nothing changes without the PIN');
  };
  const words = async (l) => { const p = await open(l, true); await on(p); await p.answer('ok'); await p.waitForTimeout(200); if (SHOTS) await p.screenshot({ path: SHOTS + '/fp1-' + l + '.png' }); await p.click('#removePinBtn'); await p.chk.waitFor(); if (SHOTS) await p.screenshot({ path: SHOTS + '/pin1-' + l + '.png' }); await p.evaluate(() => window.cbBack()); await p.click('#setPinBtn'); if (SHOTS) await p.screenshot({ path: SHOTS + '/pin2-' + l + '.png' }); await p.click('#cancelPin'); await p.away(800); await p.answer('changed'); if (SHOTS) await p.screenshot({ path: SHOTS + '/fp2-' + l + '.png' }); console.log('ok', l); };
  const r = await Promise.allSettled([main(), none(), words('om'), words('am'), thief()]); r.filter((x) => x.status === 'rejected').forEach((x) => { console.log('FAIL', x.reason.stack.slice(0, 600)); process.exitCode = 1; });
  await b.close(); srv.close();
})().catch((e) => { console.log(e); process.exit(1); });
