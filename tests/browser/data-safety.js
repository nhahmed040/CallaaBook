/* The real page in a browser with a pretended server: full storage, unreadable data, deleting.  Needs Playwright: node tests/browser/data-safety.js */
'use strict';
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const WEB = path.join(__dirname, '../../web'), KEY = 'callaabook/cashbook.data.v2', TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml' };
const SHOTS = process.env.SHOTS;
const es = [1, 2, 3].map((i) => ({ id: i, type: 'in', amount: i * 100, date: '2026-01-0' + i, category: 'C' + i, note: '' }));
const state = (o) => JSON.stringify({ v: 3, current: 'main', settings: { lang: 'en', currency: 'ETB', theme: 'light', calendar: 'gregorian' }, books: [Object.assign({ id: 'main', name: 'Main', entries: es }, o)] });
(async () => {
  const srv = http.createServer((q, r) => { let f = path.join(WEB, q.url.split('?')[0]); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
  await new Promise((ok) => srv.listen(0, ok));
  const b = await chromium.launch();
  async function page(data, extra) {
    const c = await b.newContext({ viewport: { width: 360, height: 740 }, serviceWorkers: 'block' }), p = await c.newPage(); p.setDefaultTimeout(5000); await require('./asks.js')(p, () => {});
    p.on('pageerror', (e) => { console.log('page error', e.message); process.exitCode = 1; });
    await p.route((u) => u.hostname !== 'localhost', (r) => (extra && extra.route ? extra.route(r) : r.abort()));
    await p.addInitScript(([k, d, more]) => { if (!localStorage.getItem('seeded')) { localStorage.setItem('seeded', '1'); localStorage.setItem(k, d); localStorage.setItem('callaabook/cashbook.guide.v1', '1'); Object.keys(more).forEach((m) => localStorage.setItem(m, more[m])); } }, [KEY, data, (extra && extra.more) || {}]);
    await p.goto('http://localhost:' + srv.address().port + '/'); return p;
  }
  async function full() {
    const p = await page(state());
    assert.equal(await p.locator('#alertBar').isVisible(), false);
    await p.evaluate(() => { const P = Storage.prototype, o = P.setItem; window.room = false; P.setItem = function (k, v) { if (!window.room && k.includes('data.v2')) throw new DOMException('full', 'QuotaExceededError'); return o.call(this, k, v); }; });
    await p.locator('#bookList').getByText('Main', { exact: true }).click(); await p.locator('#fab').click(); await p.fill('#amount', '777'); await p.evaluate(() => document.getElementById('entryForm').requestSubmit());
    await p.locator('#alertBar').waitFor(); assert.match(await p.locator('#alertBar').innerText(), /NOT SAVED/); if (SHOTS) await p.screenshot({ path: SHOTS + '/full.png' });
    await p.evaluate(() => { window.room = true; }); await p.getByRole('button', { name: 'Try again' }).click();
    await p.locator('#alertBar').waitFor({ state: 'hidden' }); assert.match(await p.evaluate((k) => localStorage.getItem(k), KEY), /777/); console.log('ok full storage');
  }
  async function damaged() {
    const raw = state().slice(0, -20), p = await page(raw); await p.locator('#alertBar').waitFor(); if (SHOTS) await p.screenshot({ path: SHOTS + '/damaged.png' });
    const kept = () => p.evaluate(() => Object.keys(localStorage).filter((k) => k.includes('damaged')).map((k) => localStorage.getItem(k)));
    assert.deepEqual(await kept(), [raw]); await p.reload(); await p.locator('#alertBar').waitFor(); assert.deepEqual(await kept(), [raw]);
    const [d] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Save as a file' }).click()]);
    assert.equal(fs.readFileSync(await d.path(), 'utf8').replace(/^\uFEFF/, ''), raw); await p.locator('#alertBar').waitFor({ state: 'hidden' }); console.log('ok unreadable data');
  }
  async function deleting() {
    const S = require('../../web/sync.js'), L = require('../../web/logic.js'), entries = {}, sync = { id: 'sbabcdefgh12', uid: 'me', role: 'owner', S: {}, U: {}, last: 1, ix: true, nm: 'Main' };
    es.map(L.sanitizeEntry).forEach((e) => { entries[e.id] = S.pack(e, 1000); sync.S[e.id] = S.sig(e); sync.U[e.id] = 1000; });
    const sent = []; let old = false;
    const route = (r) => {
      const q = r.request(), u = new URL(q.url()), ok = (x, s) => r.fulfill({ status: s || 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(x === undefined ? null : x) });
      if (q.method() === 'OPTIONS') return r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'access-control-allow-methods': '*', 'access-control-allow-headers': '*' } });
      if (u.hostname.includes('securetoken')) return ok({ id_token: 'new', refresh_token: 'r', expires_in: '3600' });
      if (!u.hostname.includes('firebaseio')) return r.abort();
      if (old) return ok({ error: 'Auth token is expired' }, 401);
      if (u.pathname === '/books/sbabcdefgh12.json') { if (q.method() === 'PATCH') { const m = q.postDataJSON(); sent.push(m); Object.keys(m).forEach((k) => { entries[k.slice(8)] = m[k]; }); return ok(m); } return ok({ meta: { owner: 'me', name: 'Main' }, entries }); }
      return ok(null);
    };
    const cfg = JSON.stringify({ uid: 'me', email: 'a@example.com', refresh: 'r', idToken: 'i', exp: Date.now() + 1e8 });
    /* the phone lost entry 3 without the user deleting it; entry 1 is deleted by the user */
    const p = await page(state({ entries: es.slice(0, 2), sync }), { route, more: { 'callaabook/cashbook.cloud.v1': cfg } });
    const ids = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)).books.map((x) => [!!x.sync, x.entries.map((e) => e.id).sort().join()]), KEY);
    await p.evaluate(() => window.__syncNow()); assert.deepEqual(await ids(), [[true, '1,2,3']]); assert.deepEqual(sent, []);
    await p.locator('#bookList').getByText(/Main/).first().click(); await p.locator('#list').first().getByText('C1').click(); await p.locator('#deleteEntry').first().click(); await p.locator('#deleteEntry').waitFor({ state: 'hidden' });
    await p.evaluate(() => window.__syncNow()); for (let i = 0; i < 50 && !sent.length; i++) await p.waitForTimeout(100);      // while another sync runs it is queued, and sent afterwards
    assert.equal(sent.length, 1); assert.equal(sent[0]['entries/1'].del, true); assert.deepEqual(Object.keys(sent[0]), ['entries/1']); assert.deepEqual(await ids(), [[true, '2,3']]);
    old = true; await p.evaluate(() => window.__syncNow()); assert.deepEqual(await ids(), [[true, '2,3']]); console.log('ok deleting, missing entries, old token');
  }
  async function pin() {
    const L = require('../../web/logic.js'), d = JSON.parse(state()); d.settings.pinSalt = 'abc'; d.settings.pinHash = L.hashPin('1234', 'abc');
    const p = await page(JSON.stringify(d)), tryIt = async (x) => { await p.fill('#pinInput', x); await p.evaluate(() => document.getElementById('lockForm').requestSubmit()); };
    for (let i = 0; i < 4; i++) { await tryIt('0000'); assert.match(await p.locator('#lockMsg').innerText(), /Wrong/); }
    await tryIt('0000'); assert.match(await p.locator('#lockMsg').innerText(), /Wait 0:(30|29)/); assert.equal(await p.locator('#pinInput').isDisabled(), true); if (SHOTS) await p.screenshot({ path: SHOTS + '/pin.png' });
    await p.reload(); assert.equal(await p.locator('#pinInput').isDisabled(), true);      // closing the app does not help
    await p.evaluate(() => { const k = 'callaabook/cashbook.pintry.v1', o = JSON.parse(localStorage.getItem(k)); o.until = Date.now() - 1; localStorage.setItem(k, JSON.stringify(o)); });
    await p.waitForFunction(() => !document.getElementById('pinInput').disabled); await tryIt('1234'); assert.equal(await p.locator('#lock').isVisible(), false); console.log('ok PIN');
  }
  /* the page notes when an entry was changed, also over a restart */
  async function changing() {
    const S = require('../../web/sync.js'), L = require('../../web/logic.js'), sync = { id: 'sbabcdefgh12', uid: 'me', role: 'owner', S: {}, U: {}, last: 1, ix: true, nm: 'Main' };
    es.map(L.sanitizeEntry).forEach((e) => { sync.S[e.id] = S.sig(e); sync.U[e.id] = 1000; });
    const p = await page(state({ sync })), got = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)).books[0].sync, KEY), t0 = Date.now();
    await p.locator('#bookList').getByText(/Main/).first().click(); await p.locator('#list').getByText('C2').click(); await p.fill('#amount', '555'); await p.evaluate(() => document.getElementById('entryForm').requestSubmit());
    await p.locator('#list').getByText('C3').click(); await p.locator('#deleteEntry').click(); await p.waitForTimeout(200);
    let y = await got(); assert.deepEqual(Object.keys(y.E), ['2']); assert.ok(y.E[2] >= t0); assert.deepEqual(Object.keys(y.D), ['3']); assert.ok(y.D[3] >= t0);
    const was = JSON.stringify([y.E, y.D]); await p.reload(); await p.waitForTimeout(300); await p.evaluate(() => document.querySelector('[data-view="settings"]').click()); y = await got(); assert.equal(JSON.stringify([y.E, y.D]), was); console.log('ok times of changes');
  }
  const r = await Promise.allSettled([full(), damaged(), deleting(), pin(), changing()]); r.forEach((x) => { if (x.reason) { console.log('FAIL', x.reason); process.exitCode = 1; } });
  await b.close(); srv.close();
})();
