'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), W = require('../../web/widget.js'), L = require('../../web/logic.js');
const h = { t: (k) => k, money: (n) => 'ETB ' + n, balance: L.bookBalance }, E = (type, amount) => ({ type, amount });
const state = (pin) => ({ current: 'b', settings: { pinHash: pin || '' }, books: [{ id: 'a', name: 'Shop', opening: 10, entries: [E('in', 100), E('out', 30.5)] }, { id: 'b', name: 'Home', entries: [], sync: {} }] });
const data = (s, set) => JSON.parse(W.data(s, W.clean(JSON.stringify(set)), h));
test('chosen book, or the one opened last', () => {
  assert.deepEqual(data(state(), { b: 'a' }), { b: 'a', n: 'Shop', a: 'ETB 79.5', l: 'wg_balance', i: 'cash_in', o: 'cash_out' });
  assert.equal(data(state(), {}).n, 'Home'); assert.equal(data(state(), {}).l, 'wg_last'); assert.equal(data(state(), { b: 'deleted' }).n, 'Home');
});
test('with a PIN the amount does not leave the page', () => {
  const s = W.data(state('x'), W.clean('{"b":"a"}'), h); assert.doesNotMatch(s, /79/); assert.equal(JSON.parse(s).a, ''); assert.equal(data(state('x'), { b: 'a', show: 1 }).a, 'ETB 79.5');
});
test('a broken setting is the safe one', () => { assert.deepEqual(W.clean('{x'), { b: '', show: 0 }); assert.deepEqual(W.clean('{"b":5,"show":"1"}'), { b: '', show: 0 }); });
