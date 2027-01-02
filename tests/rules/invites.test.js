/* Who may join a book, against the real rules in the Firebase emulator (needs Java and firebase-tools):
   firebase emulators:exec --only database --project demo-cb "node --test tests/rules/invites.test.js"   (with a firebase.json that names firebase-rules.json) */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), S = require('../../web/sync.js');
const HOST = 'http://' + process.env.FIREBASE_DATABASE_EMULATOR_HOST, NS = process.env.NS || 'demo-cb-default-rtdb', OLD = process.env.OLD_RULES === '1';
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const token = (uid) => b64({ alg: 'none', typ: 'JWT' }) + '.' + b64({ sub: uid, user_id: uid, uid, iat: 1, exp: 9e9, aud: 'demo-cb', iss: 'https://securetoken.google.com/demo-cb', firebase: { sign_in_provider: 'password' } }) + '.';
/* the app's own network code, sent to the emulator */
function user(uid) {
  let c = { dbUrl: 'https://x-default-rtdb.firebaseio.com', apiKey: 'k', uid, email: uid + '@example.com', refresh: 'r', idToken: token(uid), exp: 9e15 };
  return S.createCloud({ store: { get: () => Object.assign({}, c), set: (o) => { c = o; } }, fetch: (u, o) => (u.startsWith('https://securetoken') ? Promise.resolve(new Response(JSON.stringify({ id_token: token(uid), refresh_token: 'r', expires_in: '3600' }))) : fetch(u.replace('https://x-default-rtdb.firebaseio.com', HOST) + '&ns=' + NS, o)) });
}
const admin = (m, p, v) => fetch(HOST + '/' + p + '.json?ns=' + NS, { method: m, headers: { Authorization: 'Bearer owner' }, body: v === undefined ? undefined : JSON.stringify(v) }).then(async (r) => { assert.ok(r.ok, await r.clone().text()); return r.json(); });
const no = (p) => p.then(() => assert.fail('was allowed'), (e) => assert.equal(e.code, 'permission'));
let n = 0;
async function book() { const id = 'sbbook' + Date.now().toString(36) + n++, o = user('owner'); await o.createBook(id, 'Shop'); return { id, o }; }

test('a new link works, and its code is not left where members can read it', async () => {
  const { id, o } = await book(), code = await o.createInvite(id, 'edit'), a = user('ann'); await a.join(id, code, 'edit');
  const seen = await admin('GET', 'books/' + id + '/members/ann'); assert.equal(seen.role, 'edit');
  if (!OLD) assert.equal(seen.code, undefined); else { await o.dropCode(id, 'ann'); assert.equal((await admin('GET', 'books/' + id + '/members/ann')).code, undefined); }
  await no(user('bob').join(id, code, 'view'));      // another role than the link gives
  await no(a.setRole(id, 'bob', 'edit')); await no(user('bob').getBook(id));
});
test('a link older than 7 days is refused; one from an older version still works', { skip: OLD }, async () => {
  const { id, o } = await book(), code = await o.createInvite(id, 'view');
  await admin('PUT', 'invites/' + id + '/at/' + code, Date.now() - 6.9 * 864e5); await user('ann').join(id, code, 'view');
  await admin('PUT', 'invites/' + id + '/at/' + code, Date.now() - 7.1 * 864e5); await no(user('bob').join(id, code, 'view'));
  await admin('PUT', 'invites/' + id + '/VOLDCODE', 'view'); await user('bob').join(id, 'VOLDCODE', 'view');
});
test('after the links are cancelled a removed person cannot come back', async () => {
  const { id, o } = await book(), code = await o.createInvite(id, 'edit'), a = user('ann'); await a.join(id, code, 'edit');
  await o.revokeInvites(id); await o.removeMember(id, 'ann'); await no(a.getBook(id)); await no(a.join(id, code, 'edit'));
});
test('tricks: the list of times is not a code, nobody raises their own rights', { skip: OLD }, async () => {
  const { id, o } = await book(), code = await o.createInvite(id, 'view'), a = user('ann'), me = 'books/' + id + '/members/ann';
  for (const c of ['at', 'at/' + code, '', code + '/x', null]) await no(a.db('PUT', me, { role: 'view', code: c }));
  await a.join(id, code, 'view'); for (const r of ['edit', 'add']) await no(a.db('PUT', me + '/role', r)); await no(a.db('PUT', me + '/code', 'EABC')); await no(a.db('DELETE', me + '/role')); await no(a.db('GET', 'invites/' + id)); await no(a.pushEntries(id, { 1: { u: 1 } }));
});
