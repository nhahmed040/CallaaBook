'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const L = require('../../web/logic.js'), S = require('../../web/sync.js');

const many = (n) => Array.from({ length: n }, (_, i) => L.sanitizeEntry({ id: i + 1, type: 'in', amount: 1, date: '2026-01-01', note: 'n' + i }));
const entry = (o) => L.sanitizeEntry(Object.assign({ id: 5, type: 'in', amount: 10, date: '2026-01-01' }, o));
const merge = (o) => S.merge(Object.assign({ S: {}, U: {}, D: {}, role: 'owner', now: 9000, sanitize: L.sanitizeEntry }, o));

test('nothing is cut when the data is read', () => {
  const es = many(25000), sync = { id: 'sbabcdefgh', role: 'owner', S: {}, U: {}, D: { 7: 1 } };
  es.forEach((e) => { sync.S[e.id] = S.sig(e); sync.U[e.id] = 1; });
  const books = [{ id: 'main', name: 'M', entries: es, sync }];
  for (let i = 0; i < 60; i++) books.push({ id: 'b' + i, name: 'B' + i, entries: [] });
  const contacts = Array.from({ length: 2100 }, (_, i) => ({ id: i + 1, name: 'c' + i }));
  const businesses = Array.from({ length: 25 }, (_, i) => ({ id: 'z' + i, name: 'z' + i }));
  const st = L.sanitizeState({ books, contacts, businesses }, {});
  assert.equal(st.books.length, 61); assert.equal(st.books[0].entries.length, 25000);
  assert.equal(Object.keys(st.books[0].sync.S).length, 25000); assert.deepEqual(st.books[0].sync.D, { 7: 1 });
  assert.equal(st.contacts.length, 2100); assert.equal(st.businesses.length, 25);
});

test('entries missing here without being deleted come back and are not deleted online', () => {
  const all = many(5200), first = merge({ local: all, remote: null });
  const m = merge({ local: all.slice(0, 5000), S: first.S, U: first.U, remote: first.push });
  assert.equal(m.entries.length, 5200); assert.deepEqual(m.push, {}); assert.equal(m.changed, true);
});

test('an entry the user deleted is deleted online, and stays deleted', () => {
  const e = entry(), r = { 5: S.pack(e, 1000) };
  const m = merge({ local: [], S: { 5: S.sig(e) }, U: { 5: 1000 }, D: { 5: 1 }, remote: r });
  assert.equal(m.push[5].del, true); assert.equal(m.entries.length, 0);
  const again = merge({ local: [], S: m.S, U: m.U, remote: m.push });
  assert.equal(again.entries.length, 0); assert.deepEqual(again.push, {});
});

test('deleted and put back (Undo) before the sync: kept', () => {
  const e = entry(), m = merge({ local: [e], S: { 5: S.sig(e) }, U: { 5: 1000 }, D: { 5: 1 }, remote: { 5: S.pack(e, 1000) } });
  assert.equal(m.entries.length, 1); assert.deepEqual(m.push, {});
});

/* answers: what the server says, one after the other */
function cloud(answers, exp) {
  let c = { dbUrl: 'https://x-default-rtdb.firebaseio.com', apiKey: 'k', uid: 'u', refresh: 'r', idToken: 'i', exp: exp || 0 };
  const calls = [];
  const cl = S.createCloud({ now: () => 1000, store: { get: () => Object.assign({}, c), set: (o) => { c = o; } },
    fetch: async (url) => { const [status, body] = answers[calls.length]; calls.push(url); return { status, ok: status < 300, text: async () => body }; } });
  return { cl, calls };
}
const code = (p) => p.then(() => 'ok', (e) => e.code);
const TOKEN = [200, '{"id_token":"new","refresh_token":"r","expires_in":"3600"}'];

test('a busy server or a Wi-Fi login page does not sign out', async () => {
  for (const [a, want] of [[[503, ''], 'server-503'], [[429, '{}'], 'server-429'], [[200, '<html>'], 'network'], [[200, ''], 'network']]) {
    const { cl } = cloud([a]); assert.equal(await code(cl.token()), want); assert.equal(cl.signedIn(), true);
  }
});
test('a sign-in that is no longer valid signs out', async () => {
  const { cl } = cloud([[400, '{"error":{"message":"TOKEN_EXPIRED"}}']]);
  assert.equal(await code(cl.token()), 'not-signed-in'); assert.equal(cl.signedIn(), false);
});
test('only a real refusal counts as no permission', async () => {
  assert.equal(await code(cloud([[401, '{"error":"Permission denied"}']], 1e9).cl.getBook('b')), 'permission');
  const old = [401, '{"error":"Auth token is expired"}'], a = cloud([old, TOKEN, [200, '{"meta":{"name":"x"}}']], 1e9);
  assert.equal((await a.cl.getBook('b')).meta.name, 'x'); assert.match(a.calls[2], /auth=new/);
  assert.equal(await code(cloud([old, TOKEN, old], 1e9).cl.getBook('b')), 'server-401');
  assert.equal(await code(cloud([[200, '<html>']], 1e9).cl.getBook('b')), 'network');
});
