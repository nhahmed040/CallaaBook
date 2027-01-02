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
    const c = await b.newContext({ viewport: { width: 360, height: 740 }, serviceWorkers: 'block' }), p = await c.newPage(); p.setDefaultTimeout(5000); p.on('dialog', (d) => d.accept());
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
    await p.locator('#bookList').getByText(/Main/).first().click(); await p.locator('#list').first().getByText('C1').click(); await p.locator('#deleteEntry').first().click();
    await p.evaluate(() => window.__syncNow()); assert.equal(sent.length, 1); assert.equal(sent[0]['entries/1'].del, true); assert.deepEqual(Object.keys(sent[0]), ['entries/1']); assert.deepEqual(await ids(), [[true, '2,3']]);
    old = true; await p.evaluate(() => window.__syncNow()); assert.deepEqual(await ids(), [[true, '2,3']]); console.log('ok deleting, missing entries, old token');
  }
  const r = await Promise.allSettled([full(), damaged(), deleting()]); r.forEach((x) => { if (x.reason) { console.log('FAIL', x.reason); process.exitCode = 1; } });
  await b.close(); srv.close();
})();
