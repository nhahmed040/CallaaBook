/* The home screen widget, with a pretended phone: node tests/browser/widget.js */
'use strict';
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const WEB = path.join(__dirname, '../../web'), T = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml' }, SHOTS = process.env.SHOTS;
(async () => {
  const srv = http.createServer((q, r) => { let f = path.join(WEB, q.url.split('?')[0]); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }); await new Promise((k) => srv.listen(0, k));
  const b = await chromium.launch();
  const open = async (lang, bridge, theme) => {
    const c = await b.newContext({ viewport: { width: 360, height: 740 }, serviceWorkers: 'block', reducedMotion: 'reduce' }), p = await c.newPage(); p.setDefaultTimeout(8000);
    p.on('pageerror', (e) => { console.log('page error', e.message); process.exitCode = 1; }); await p.route((u) => u.hostname !== 'localhost', (r) => r.abort());
    await p.addInitScript(([lang, bridge, theme]) => {
      const d = JSON.stringify({ v: 3, current: 'main', business: 'z1', settings: { lang, currency: 'ETB', theme: theme || 'light' }, businesses: [{ id: 'z1', name: 'Shop' }], contacts: [], books: [{ id: 'main', name: 'Main', businessId: 'z1', entries: [{ id: 1, type: 'in', amount: 1250.5, date: '2026-01-01', u: 1 }] }, { id: 'two', name: 'Second', businessId: '', entries: [] }], debts: [] });
      if (!localStorage.getItem('seeded')) { localStorage.setItem('seeded', '1'); ['', 'callaabook/'].forEach((x) => { localStorage.setItem(x + 'cashbook.data.v2', d); localStorage.setItem(x + 'cashbook.guide.v1', '1'); }); }
      window.sent = []; window.added = 0; window.hide = (v) => { Object.defineProperty(document, 'hidden', { value: v, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); };
      if (bridge) window.AndroidBridge = { photoPut: () => true, photoGet: () => '', photoDelete() {}, widgetData: (s) => window.sent.push(JSON.parse(s)), widgetCan: () => true, widgetAdd: () => { window.added++; return true; }, takeWidgetGo: () => { const s = localStorage.getItem('test.go') || ''; localStorage.removeItem('test.go'); return s; } };
    }, [lang, bridge, theme]);
    await p.goto('http://localhost:' + srv.address().port + '/');
    p.last = () => p.evaluate(() => window.sent[window.sent.length - 1]); p.tap = (w) => p.evaluate((w) => { localStorage.setItem('test.go', w); window.__widgetOpened(); }, w);
    p.entry = () => p.evaluate(() => document.getElementById('entryModal').classList.contains('open') ? document.getElementById('entryForm').elements.type.value : ''); p.book = () => p.evaluate(() => document.getElementById('bookSelect').value);
    p.settings = async () => { await p.click('.tabs [data-view=settings]'); await p.locator('#widgetBtn').scrollIntoViewIfNeeded(); }; p.win = p.locator('.widgetwin'); p.chk = p.locator('.pincheck'); return p;
  };
  const main = async () => {
    const p = await open('en', true); assert.deepEqual(await p.last(), { b: 'main', n: 'Main', a: 'ETB\u00a01,250.50', l: 'Balance', i: 'Cash in', o: 'Cash out' });
    /* a tap opens the empty entry; saved, the balance follows */
    await p.tap('out'); assert.equal(await p.entry(), 'out'); await p.fill('#amount', '50.5'); await p.evaluate(() => document.getElementById('entryForm').requestSubmit()); assert.equal((await p.last()).a, 'ETB\u00a01,200.00'); assert.equal(await p.entry(), '');
    /* half typed: stays, and the tap is told */
    await p.tap('in'); await p.fill('#amount', '7'); await p.tap('out'); assert.equal(await p.entry(), 'in'); assert.equal(await p.inputValue('#amount'), '7'); await p.evaluate(() => window.cbBack()); await p.locator('.backask button.danger').click();
    /* not typed: replaced */
    await p.tap('in'); await p.tap('out'); assert.equal(await p.entry(), 'out'); await p.click('#cancelEntry'); console.log('ok taps');
    /* another book, hidden by the chosen business */
    await p.settings(); await p.click('#widgetBtn'); if (SHOTS) await p.screenshot({ path: SHOTS + '/wg1-en.png' }); assert.equal(await p.win.locator('[role=switch]').count(), 0); await p.win.locator('select').selectOption('two'); assert.equal((await p.last()).n, 'Second'); await p.win.locator('button.primary').click(); assert.equal(await p.evaluate(() => window.added), 1); await p.evaluate(() => window.cbBack()); assert.equal(await p.win.count(), 0); assert.match(await p.locator('#widgetState').innerText(), /Second/);
    await p.tap('in'); assert.equal(await p.book(), 'two'); assert.equal(await p.entry(), 'in'); await p.click('#cancelEntry'); await p.tap('open'); assert.equal(await p.entry(), ''); console.log('ok book');
    /* PIN: hidden at once; shown only with the current PIN */
    await p.settings(); await p.click('#setPinBtn'); await p.fill('#pin1', '2468'); await p.fill('#pin2', '2468'); await p.click('#pinForm button[type=submit]'); const hid = await p.last(); assert.equal(hid.a, ''); assert.equal(hid.l, 'Balance hidden');
    const sw = p.win.locator('[role=switch]'), pin = async (x) => { await p.chk.locator('input').fill(x); await p.chk.locator('button[type=submit]').click(); }; await p.click('#widgetBtn'); await sw.click(); await pin('1111'); assert.equal((await p.last()).a, ''); await p.chk.locator('button[type=button]').click(); assert.equal(await sw.getAttribute('aria-checked'), 'false'); await sw.click(); await pin('2468'); await p.chk.waitFor({ state: 'detached' }); assert.equal(await sw.getAttribute('aria-checked'), 'true'); assert.equal((await p.last()).a, 'ETB\u00a00.00'); if (SHOTS) await p.screenshot({ path: SHOTS + '/wg2-en.png' });
    await sw.click(); assert.equal((await p.last()).a, ''); await p.evaluate(() => window.cbBack());
    /* locked: nothing opens before the PIN, in the running app and after a start */
    await p.evaluate(() => window.hide(true)); await p.evaluate(() => window.hide(false)); await p.tap('out'); assert.equal(await p.entry(), ''); const un = async () => { await p.fill('#pinInput', '2468'); await p.click('#lockForm button[type=submit]'); }; await un(); assert.equal(await p.entry(), 'out'); await p.click('#cancelEntry');
    await p.evaluate(() => localStorage.setItem('test.go', 'in')); await p.reload(); assert.equal(await p.entry(), ''); await un(); assert.equal(await p.entry(), 'in'); await p.click('#cancelEntry'); await p.evaluate(() => window.hide(true)); await p.evaluate(() => window.hide(false)); await un(); assert.equal(await p.entry(), '');
    /* shown, PIN removed, a new PIN: hidden again */
    await p.settings(); await p.click('#widgetBtn'); await sw.click(); await pin('2468'); await p.chk.waitFor({ state: 'detached' }); await p.evaluate(() => window.cbBack()); await p.click('#removePinBtn'); await p.click('.askyes'); await pin('2468'); await p.locator('#removePinBtn').waitFor({ state: 'hidden' }); assert.equal((await p.last()).a, 'ETB\u00a00.00'); await p.click('#setPinBtn'); await p.fill('#pin1', '1357'); await p.fill('#pin2', '1357'); await p.click('#pinForm button[type=submit]'); assert.equal((await p.last()).a, ''); console.log('ok PIN');
  };
  const other = async () => { const p = await open('en', false); await p.click('.tabs [data-view=settings]'); assert.equal(await p.locator('#widgetBtn').isVisible(), false); console.log('ok hidden in the browser'); };
  const words = async (l, th) => { const p = await open(l, true, th); await p.settings(); await p.click('#widgetBtn'); assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true); if (SHOTS) await p.screenshot({ path: SHOTS + '/wg1-' + l + '.png' }); console.log('ok', l); };
  const r = await Promise.allSettled([main(), other(), words('om'), words('am', 'dark')]); r.filter((x) => x.status === 'rejected').forEach((x) => { console.log('FAIL', x.reason.stack.slice(0, 700)); process.exitCode = 1; });
  await b.close(); srv.close();
})().catch((e) => { console.log(e); process.exit(1); });
