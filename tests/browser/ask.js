/* The app's own questions and the Debts menu: node tests/browser/ask.js */
'use strict';
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const WEB = path.join(__dirname, '../../web'), T = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml' }, SHOTS = process.env.SHOTS;
(async () => {
  const srv = http.createServer((q, r) => { let f = path.join(WEB, q.url.split('?')[0]); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }); await new Promise((k) => srv.listen(0, k));
  const b = await chromium.launch();
  const open = async (lang, theme, size) => {
    const c = await b.newContext({ viewport: size || { width: 360, height: 740 }, serviceWorkers: 'block', reducedMotion: 'reduce' }), p = await c.newPage(); p.setDefaultTimeout(8000);
    p.on('dialog', (d) => { console.log('FAIL a plain window:', d.message()); process.exitCode = 1; d.accept(); }); p.on('pageerror', (e) => { console.log('page error', e.message); process.exitCode = 1; }); await p.route((u) => u.hostname !== 'localhost', (r) => r.abort());
    await p.addInitScript(([lang, theme]) => {
      const d = JSON.stringify({ v: 3, current: 'main', settings: { lang, currency: 'ETB', theme }, businesses: [{ id: 'z1', name: 'Shop' }], contacts: [], books: [{ id: 'main', name: 'Main', entries: [{ id: 1, type: 'in', amount: 100, date: '2026-01-01', u: 1 }, { id: 2, type: 'out', amount: 30, category: 'Fuel', date: '2026-01-02', u: 1 }] }, { id: 'two', name: 'Second', entries: [] }], debts: [{ id: 11, u: 5, dir: 'gave', person: 'Ekram', phone: '', amount: 500, date: '2026-01-01' }, { id: 12, u: 5, dir: 'gave', person: 'Abdi', phone: '', amount: 200, date: '2026-01-01' }] });
      if (!localStorage.getItem('seeded')) { localStorage.setItem('seeded', '1'); ['', 'callaabook/'].forEach((x) => { localStorage.setItem(x + 'cashbook.data.v2', d); localStorage.setItem(x + 'cashbook.guide.v1', '1'); }); }
      window.AndroidBridge = { photoPut: () => true, photoGet: () => '', photoDelete() {}, requestNotificationPermission() {}, notificationsAllowed: () => true, setNotifications() {} };
    }, [lang, theme || 'light']);
    await p.goto('http://localhost:' + srv.address().port + '/');
    p.data = () => p.evaluate(() => JSON.parse(localStorage.getItem('cashbook.data.v2'))); p.ask = p.locator('.askwin'); p.shot = async (n) => { if (SHOTS) await p.screenshot({ path: SHOTS + '/' + n + '.png' }); }; p.gone = () => p.ask.waitFor({ state: 'detached' });
    p.entry = async () => { await p.locator('#bookList').getByText('Main').first().click(); await p.locator('#list').getByText('Fuel').first().click(); await p.locator('#deleteEntry').waitFor(); }; return p;
  };
  const main = async () => {
    const p = await open('en'); await p.entry();
    /* every way of saying no keeps the entry and the form: button, Back, Escape, a tap beside it */
    for (const no of [() => p.click('.askno'), () => p.evaluate(() => window.cbBack()), () => p.keyboard.press('Escape'), () => p.mouse.click(180, 20)]) { await p.click('#deleteEntry'); await p.ask.waitFor(); await no(); await p.gone(); assert.equal((await p.data()).books[0].entries.length, 2); assert.equal(await p.locator('#entryModal').evaluate((e) => e.classList.contains('open')), true); }
    await p.click('#deleteEntry'); assert.equal(await p.ask.locator('h2').innerText(), 'Delete this entry?'); assert.equal(await p.locator('.askyes').innerText(), 'Delete'); assert.equal(await p.evaluate(() => document.activeElement.className), 'askno'); await p.shot('ask1-en');
    await p.click('.askyes'); await p.gone(); assert.equal((await p.data()).books[0].entries.length, 1); assert.equal(await p.locator('#entryModal').evaluate((e) => e.classList.contains('open')), false);
    /* clear a book: no, then yes */
    await p.click('.tabs [data-view=settings]'); await p.locator('#clearBtn').click(); await p.click('.askno'); await p.gone(); assert.equal((await p.data()).books[0].entries.length, 1); await p.locator('#clearBtn').click(); assert.match(await p.ask.innerText(), /cannot be undone/); await p.click('.askyes'); await p.gone(); assert.equal((await p.data()).books[0].entries.length, 0);
    console.log('ok entry, clear');
  };
  const debts = async () => {
    const p = await open('en'); await p.click('.tabs [data-view=debts]'); assert.equal(await p.locator('#debtSharePdf').isVisible(), false); assert.equal(await p.locator('#debtNotifOn').isVisible(), false); await p.shot('debt1');
    await p.click('#debtMoreBtn'); await p.locator('#debtNotifOn').check(); assert.equal(await p.evaluate(() => localStorage.getItem('cashbook.debtnotif.v1')), '1'); await p.shot('debt2'); assert.equal(await p.evaluate(() => window.cbBack()), 'handled'); assert.equal(await p.locator('#debtMore').isVisible(), false);
    await p.click('#debtMoreBtn'); await p.click('#debtSharePdf'); assert.equal(await p.locator('#debtMore').isVisible(), false); await p.locator('.sheetov').waitFor(); await p.evaluate(() => window.cbBack());
    await p.locator('#debtList li').filter({ hasText: 'Ekram' }).click(); assert.equal(await p.locator('#debtMoreBtn').isVisible(), false);
    /* delete a record from its form: no keeps the form */
    await p.click('#dpMenu'); await p.locator('.sheetov button.danger').click(); await p.click('.askno'); await p.gone(); assert.equal((await p.data()).debts.filter((d) => !d.x).length, 2); await p.click('#dpMenu'); await p.locator('.sheetov button.danger').click(); await p.click('.askyes'); await p.gone(); assert.equal((await p.data()).debts.filter((d) => !d.x).length, 1);
    await p.click('.tabs [data-view=entries]'); assert.equal(await p.locator('#debtMoreBtn').isVisible(), false); console.log('ok debts');
  };
  const person = async () => {
    const p = await open('en'); await p.click('.tabs [data-view=debts]'); await p.locator('#debtList li').filter({ hasText: 'Abdi' }).click(); await p.click('#dpMenu'); await p.locator('.sheetov button').filter({ hasText: /Edit|name/i }).first().click(); const n = p.locator('#formBody input').first(); await n.fill('Ekram'); await p.click('#formSubmit'); assert.match(await p.ask.innerText(), /Join the two/); await p.click('.askno'); await p.gone(); assert.equal(await p.locator('#formModal').evaluate((e) => e.classList.contains('open')), true); assert.deepEqual((await p.data()).debts.map((d) => d.person).sort(), ['Abdi', 'Ekram']);
    await p.click('#formSubmit'); await p.click('.askyes'); await p.gone(); await p.waitForFunction(() => !document.getElementById('formModal').classList.contains('open')); assert.deepEqual((await p.data()).debts.map((d) => d.person), ['Ekram', 'Ekram']); console.log('ok a form that asks');
  };
  /* money: no = nothing is paid and the form stays; yes = paid once, even after two taps on Save */
  const pay = async () => {
    const B = require('../../web/lablogic.js'), site = B.newId('s'), w = B.newId('w'), labour = { r: { [site]: { k: 's', u: 1, n: 'House', b: 'main' }, [w]: { k: 'w', u: 1, n: 'Abebe', ph: '', j: '', s: [site], rt: [{ d: '2026-01-01', r: 500, o: 0 }] } }, v: {}, q: {} };
    const p = await open('en'); await p.evaluate((l) => { ['', 'callaabook/'].forEach((x) => { const k = x + 'cashbook.data.v2', d = JSON.parse(localStorage.getItem(k)); d.labour = l; localStorage.setItem(k, JSON.stringify(d)); }); }, labour); await p.reload();
    const paid = async () => { const d = await p.data(); return [Object.values(d.labour.r).filter((r) => r.k === 'p' && !r.x).length, d.books[0].entries.filter((e) => e.amount === 700).length]; };
    await p.click('.tabs [data-view=labour]'); await p.locator('#view-labour').getByText('House').first().click(); await p.locator('#view-labour button').filter({ hasText: 'Advance' }).first().click();
    const m = p.locator('.lbwin form'); await m.locator('select').first().selectOption({ label: 'Abebe' }); await m.locator('input[type=number]').first().fill('700'); await m.locator('select').filter({ has: p.locator('option[value=bank]') }).selectOption('bank');
    await m.locator('button[type=submit]').click(); assert.match(await p.ask.innerText(), /No account: Abebe/); await p.shot('ask4-en'); await p.click('.askno'); await p.gone(); assert.deepEqual(await paid(), [0, 0]); assert.equal(await m.isVisible(), true);
    await m.evaluate((f) => { f.requestSubmit(); f.requestSubmit(); }); assert.equal(await p.ask.count(), 1); await p.click('.askyes'); await m.waitFor({ state: 'detached' }); assert.deepEqual(await paid(), [1, 1]); console.log('ok a payment');
  };
  const looks = async (l, th, size, n) => { const p = await open(l, th, size); await p.evaluate(() => { window.CBAsk.tell(document.documentElement.lang === 'en' ? 'Set a PIN first. You need it when the fingerprint does not work.' : window.CBAsk.W[document.documentElement.lang].cancel + '. ' + window.CBAsk.W[document.documentElement.lang].save); }); await p.shot('ask2-' + n); await p.click('.askyes'); await p.entry(); await p.click('#deleteEntry'); await p.ask.waitFor(); assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true); await p.shot('ask3-' + n); console.log('ok', n); };
  const r = await Promise.allSettled([main(), debts(), person(), pay(), looks('om', 'light', { width: 320, height: 568 }, 'om'), looks('am', 'dark', null, 'am')]); r.filter((x) => x.status === 'rejected').forEach((x) => { console.log('FAIL', x.reason.stack.slice(0, 700)); process.exitCode = 1; });
  await b.close(); srv.close();
})().catch((e) => { console.log(e); process.exit(1); });
