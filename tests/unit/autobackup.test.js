'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), A = require('../../web/autobackup.js');
const at = (s) => new Date(s).getTime(), KEY = 'cashbook.autobackup.v1';
function phone(o) {
  const mem = {}, w = { files: [], keep: [], text: 'x', n: 20, now: at('2026-05-01T20:00:00'), st: { set: true, ok: true, folder: 'CallaaBook', last: true }, answer: '', seen: [] };
  w.a = A.create({ bridge: { backupState: () => JSON.stringify(w.st), backupForget: () => { w.st = {}; }, backupWrite: (n, t, k) => { if (!w.answer) { w.files.push(n); w.keep.push(k); } setImmediate(() => w.a.written(w.answer)); } },
    store: { getItem: (k) => mem[k], setItem: (k, v) => { mem[k] = v; } }, now: () => w.now, build: () => (w.broken ? Promise.reject(new Error('x')) : Promise.resolve(w.text)), count: () => w.n, look: () => w.text, changed: (ok) => w.seen.push(ok) });
  w.a.set(Object.assign({ every: 'day' }, o)); return w;
}
test('due: by days of the calendar, weekly after 7 days, and after a wrong clock', () => {
  const d = (every, last, now) => A.due({ every, last: last && at(last) }, at(now));
  assert.equal(d('day', 0, '2026-05-01T08:00'), true); assert.equal(d('day', '2026-05-01T07:00', '2026-05-01T23:00'), false); assert.equal(d('day', '2026-05-01T23:50', '2026-05-02T00:10'), true);
  assert.equal(d('week', '2026-05-01T23:00', '2026-05-07T23:30'), false); assert.equal(d('week', '2026-05-01T23:00', '2026-05-08T01:00'), true); assert.equal(d('day', '2030-01-01T00:00', '2026-05-01T08:00'), true); assert.equal(d('', 0, '2026-05-01T08:00'), false);
});
test('one file a day, none when nothing changed, but a new one when the last file is gone', async () => {
  const w = phone(); assert.equal(await w.a.auto(), 'saved'); assert.equal(await w.a.auto(), ''); w.now += 864e5; assert.equal(await w.a.auto(), 'same'); assert.equal(w.files.length, 1);
  w.now += 864e5; w.text = 'y'; assert.equal(await w.a.auto(), 'saved'); w.now += 864e5; w.st.last = false; assert.equal(await w.a.auto(), 'saved'); assert.equal(w.files.length, 3); assert.match(w.files[0], /^callaabook-auto-2026-05-01-200000\.json$/);
});
test('an empty app writes nothing; when most data is gone the older files are kept', async () => {
  const w = phone(); await w.a.auto(); w.now += 864e5; w.n = 0; w.text = ''; assert.equal(await w.a.auto(), 'empty'); w.n = 9; w.text = 'z'; assert.equal(await w.a.auto(), 'saved'); assert.deepEqual(w.keep, [false, true]);
});
test('failures are remembered and tried again', async () => {
  const w = phone(); w.answer = 'write'; assert.equal(await w.a.auto(), 'write'); assert.equal(w.a.get().err, 'write'); assert.ok(!w.a.get().last); w.answer = ''; w.broken = true; assert.equal(await w.a.auto(), 'write'); w.broken = false;
  w.st.ok = false; assert.equal(await w.a.auto(), 'folder'); w.st.ok = true; assert.equal(await w.a.auto(), 'saved'); assert.equal(w.a.get().err, ''); const two = await Promise.all([w.a.run(true), w.a.run(true)]); assert.deepEqual(two, ['saved', 'busy']);
  w.a.off(); assert.equal(w.a.on(), false); assert.equal(await w.a.auto(), ''); w.now += 864e6; assert.equal(await w.a.auto(), '');
});
