'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), D = require('../../web/drivebackup.js');
/* a small Drive that answers through the bridge */
function drive() {
  const w = { files: [], n: 0, st: {}, status: null, log: [] }, text = {};
  const done = (id, s, x) => { text[id] = typeof x === 'string' ? x : JSON.stringify(x || {}); setImmediate(() => w.d.answer(id, s)); };
  const b = { driveTake: (id) => text[id], driveUpload: (id, meta, t) => { if (w.status) return done(id, ...w.status); const f = Object.assign(JSON.parse(meta), { id: 'f' + ++w.n, text: t, size: String(t.length), createdTime: new Date(1e12 + w.n * 1000).toISOString() }); w.files.push(f); done(id, 200, { id: f.id, size: f.size }); },
    driveCall: (id, m, p, body) => { w.log.push(m + ' ' + p); if (w.status) return done(id, ...w.status); assert.match(p, /^(files|about)([/?][\x21-\x7e]*)?$/, 'DriveHttp.java would refuse it'); assert.ok(!p.includes('..'));
      const u = new URL('http://x/' + p), q = u.searchParams.get('q'); if (p.startsWith('about')) return done(id, 200, { user: { emailAddress: 'a@example.com' } });
      if (m === 'GET' && q) { const app = /value='([^']+)'/.exec(q)[1]; return done(id, 200, { files: w.files.filter((f) => f.appProperties.app === app).reverse() }); }
      const at = w.files.findIndex((f) => f.id === u.pathname.split('/')[2]); if (m === 'GET') return done(id, 200, w.files[at].text); if (m === 'DELETE') { if (at < 0 || w.stuck) return done(id, w.stuck ? 500 : 404); w.files.splice(at, 1); return done(id, 204, ''); }
      const f = Object.assign(JSON.parse(body), { id: 'dir' + ++w.n }); w.files.push(f); done(id, 200, { id: f.id }); } };
  w.d = D.create({ bridge: b, device: 'Phone', auto: () => ({ get: () => w.st, set: (v) => Object.assign(w.st, v) }) }); w.mine = () => w.files.filter((f) => f.text); return w;
}
test('5 files are kept, one folder is made, files of another phone stay', async () => {
  const w = drive(); w.files.push({ id: 'other', text: '{}', size: '2', appProperties: { app: 'callaabook', dev: 'Old' }, createdTime: '2020-01-01T00:00:00Z' });
  for (let i = 1; i <= 7; i++) assert.equal(await w.d.write('a' + i + '.json', 'text' + i, false), '');
  assert.deepEqual(w.mine().map((f) => f.text), ['{}', 'text3', 'text4', 'text5', 'text6', 'text7']); assert.equal(w.files.filter((f) => f.id.startsWith('dir')).length, 1); assert.equal(w.st.mine.length, 5); assert.equal(w.mine()[1].parents[0], 'dir1');
  const l = await w.d.list(); assert.equal(l.length, 6); assert.equal(l[0].dev, 'Phone'); assert.equal(await w.d.read(l[0].id), 'text7'); assert.equal(await w.d.mail(), 'a@example.com');
});
test('much data gone: the files of before stay; an old file that cannot be deleted goes next time', async () => {
  const w = drive(); for (let i = 1; i <= 5; i++) await w.d.write('a', 't' + i, false); await w.d.write('a', 'small', true); assert.equal(w.mine().length, 6); assert.equal(w.st.mine.length, 1);
  const v = drive(); for (let i = 1; i <= 5; i++) await v.d.write('a', 't' + i, false); v.stuck = true; assert.equal(await v.d.write('a', 't6', false), ''); assert.equal(v.mine().length, 6); v.stuck = false; await v.d.write('a', 't7', false); assert.equal(v.mine().length, 5);
});
test('what an answer means', async () => {
  const w = drive(); for (const [s, t, r] of [[0, '', 'net'], [503, '', 'net'], [429, '', 'net'], [401, '', 'auth'], [-1, '', 'setup'], [403, 'storageQuotaExceeded', 'full'], [403, 'accessNotConfigured', 'setup'], [403, 'userRateLimitExceeded', 'net'], [403, 'insufficientPermissions', 'auth'], [400, '', 'write']]) { w.status = [s, t]; assert.equal(await w.d.write('a', 'b', false), r, s + t); await assert.rejects(w.d.list(), (e) => e.code === r); }
});
