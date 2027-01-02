'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), A = require('../../web/ask.js');
test('the first sentence is the title', () => {
  assert.deepEqual(A.split('Delete this entry?'), ['Delete this entry?', '']); assert.deepEqual(A.split('Set a PIN first. You need it.'), ['Set a PIN first', 'You need it.']); assert.deepEqual(A.split('Wages of ETB 1,250.50 are not paid. Close it?'), ['Wages of ETB 1,250.50 are not paid', 'Close it?']);
  assert.deepEqual(A.split('No account: Abebe'), ['No account: Abebe', '']); assert.deepEqual(A.split('Not verified: Abebe. Check it. Save anyway?'), ['Not verified: Abebe', 'Check it. Save anyway?']);
  assert.deepEqual(A.split('ይሰረዝ? መመለስ አይቻልም።'), ['ይሰረዝ?', 'መመለስ አይቻልም።']); assert.equal(A.split('x'.repeat(120) + ' y')[0], ''); assert.deepEqual(A.split('Remove A?\n\nLinks stop.'), ['Remove A?', 'Links stop.']);
});
test('every button has a word in each language', () => { for (const l of ['om', 'am']) assert.deepEqual(Object.keys(A.W[l]).sort(), Object.keys(A.W.en).sort()); });
test('now or later', async () => { assert.equal(A.after(1, (x) => x + 1), 2); assert.equal(await A.after(Promise.resolve(1), (x) => x + 1), 2); });
test('no plain window of the browser is left, and every button name exists', () => {
  const fs = require('fs'), d = __dirname + '/../../web/'; for (const f of fs.readdirSync(d).filter((x) => /\.js$/.test(x) && x !== 'ask.js')) { const s = fs.readFileSync(d + f, 'utf8'); assert.doesNotMatch(s, /window\.(confirm|alert|prompt)\(/, f); assert.doesNotMatch(s, /(?<!await )(?<!return )window\.CBAsk\.ask\(/, f + ': a question without await'); for (const m of s.matchAll(/\{ (?:yes|ok): '(\w+)'(?:, danger: true)?(?:, no: '(\w+)')? \}/g)) [m[1], m[2]].filter(Boolean).forEach((k) => assert.ok(A.W.en[k], f + ' ' + k)); }
});
