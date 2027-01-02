/* Automatic backup in the real page with a pretended Android part: node tests/browser/autobackup.js */
'use strict';
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const WEB = path.join(__dirname, '../../web'), T = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml' }, SHOTS = process.env.SHOTS;
(async () => {
  const srv = http.createServer((q, r) => { let f = path.join(WEB, q.url.split('?')[0]); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }); await new Promise((k) => srv.listen(0, k));
  const b = await chromium.launch();
  const one = async (lang) => {
    const c = await b.newContext({ viewport: { width: 360, height: 740 }, serviceWorkers: 'block', reducedMotion: 'reduce' }), p = await c.newPage(), said = []; p.setDefaultTimeout(8000); p.on('dialog', (d) => { said.push(d.message()); d.accept(); });
    p.on('pageerror', (e) => { console.log('page error', e.message); process.exitCode = 1; }); await p.route((u) => u.hostname !== 'localhost', (r) => r.abort());
    await p.addInitScript((lang) => {
      const S = 'test.', get = (k, d) => JSON.parse(localStorage.getItem(S + k) || d), set = (k, v) => localStorage.setItem(S + k, JSON.stringify(v));
      if (!localStorage.getItem('seeded')) { localStorage.setItem('seeded', '1'); const d = JSON.stringify({ v: 3, current: 'main', settings: { lang, currency: 'ETB', theme: 'light', calendar: 'gregorian', pinHash: '', pinSalt: '' }, books: [{ id: 'main', name: 'Main', entries: [{ id: 1, type: 'in', amount: 100, date: '2026-01-01' }] }] }); ['', 'callaabook/'].forEach((x) => { localStorage.setItem(x + 'cashbook.data.v2', d); localStorage.setItem(x + 'cashbook.guide.v1', '1'); }); }
      window.AndroidBridge = { backupState: () => JSON.stringify(get('st', '{}')), backupForget: () => set('st', {}), photoPut: () => true, photoGet: () => '', photoDelete() {},
        backupPick: () => { set('st', { set: true, ok: true, folder: 'CallaaBook', last: false }); setTimeout(() => window.__onBackupFolder('ok'), 50); },
        backupWrite: (n, t) => { const f = get('files', '[]'); f.push([n, t]); set('files', f); const s = get('st', '{}'); s.last = true; set('st', s); setTimeout(() => window.__onAutoBackup(''), 20); } };
    }, lang);
    const files = () => p.evaluate(() => JSON.parse(localStorage.getItem('test.files') || '[]')), open = async () => { await p.click('.tabs [data-view=settings]'); await p.locator('#autoBtn').click(); };
    await p.goto('http://localhost:' + srv.address().port + '/'); await open(); if (SHOTS) await p.screenshot({ path: SHOTS + '/auto1-' + lang + '.png' });
    await p.locator('.sheetov button').first().click(); await p.waitForFunction(() => localStorage.getItem('test.files')); assert.equal(said.length, 1); assert.match(said[0], /Documents/);
    let f = await files(); assert.equal(f.length, 1); assert.equal(JSON.parse(f[0][1]).books[0].entries[0].amount, 100); assert.match(await p.locator('#autoState').innerText(), /CallaaBook/);
    await p.locator('#autoBtn').scrollIntoViewIfNeeded(); if (SHOTS) await p.screenshot({ path: SHOTS + '/auto2-' + lang + '.png' });
    if (lang === 'en') {
      /* next day, something changed: by itself after opening; a manual backup file must not switch it off */
      await p.evaluate(() => Object.keys(localStorage).filter((k) => k.endsWith('cashbook.autobackup.v1')).forEach((k) => { const a = JSON.parse(localStorage.getItem(k)); a.last -= 864e5; a.h = 'old'; localStorage.setItem(k, JSON.stringify(a)); }));
      await p.reload(); await p.waitForFunction(() => JSON.parse(localStorage.getItem('test.files')).length === 2); await p.waitForTimeout(300);      // the page still has to note it
      await p.reload(); await p.waitForTimeout(5000); assert.equal((await files()).length, 2);
      await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('test.st')); s.ok = false; localStorage.setItem('test.st', JSON.stringify(s)); }); await open(); await p.getByRole('button', { name: 'Back up now into the folder' }).click();
      await p.waitForFunction(() => /cannot be used/.test(document.getElementById('autoState').textContent)); await p.click('.tabs [data-view=entries]'); await p.locator('#backupBanner').getByText(/cannot be used/).waitFor(); if (SHOTS) await p.screenshot({ path: SHOTS + '/auto3.png' });
      await p.locator('#backupBanner').getByRole('button', { name: 'Choose the folder' }).click(); await p.waitForFunction(() => JSON.parse(localStorage.getItem('test.files')).length === 3); await p.locator('#backupBanner').waitFor({ state: 'hidden' });
      await open(); await p.getByRole('button', { name: 'Switch off' }).click(); assert.match(await p.locator('#autoState').innerText(), /Off/);
    }
    console.log('ok automatic backup', lang);
  };
  const r = await Promise.allSettled([one('en'), one('om'), one('am')]); r.filter((x) => x.status === 'rejected').forEach((x) => { console.log('FAIL', x.reason.message); process.exitCode = 1; });
  /* in a browser there is no folder on the phone: the row stays away */
  const q = await (await b.newContext({ serviceWorkers: 'block' })).newPage(); await q.goto('http://localhost:' + srv.address().port + '/'); assert.equal(await q.locator('#autoBtn').getAttribute('hidden'), ''); console.log('ok hidden in the browser');
  await b.close(); srv.close();
})().catch((e) => { console.log(e); process.exit(1); });
