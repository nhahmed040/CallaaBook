'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), C = require('../../web/calendar.js');
test('months are shown by name in both calendars and all languages', () => {
  assert.equal(C.gregorian.monthLabel('2027-01', 'en'), 'January 2027'); assert.equal(C.gregorian.monthLabel('2027-12', 'om'), 'Muddee 2027'); assert.equal(C.gregorian.shortLabel('2027-01', 'en'), 'Jan');
  for (const l of ['en', 'om', 'am']) for (const c of [C.gregorian, C.ethiopian]) { const s = new Set(), n = new Set(); for (let m = 1; m <= c.monthsInYear; m++) { const k = '2019-' + String(m).padStart(2, '0'); n.add(c.monthLabel(k, l)); s.add(c.shortLabel(k, l)); } assert.equal(n.size, c.monthsInYear); assert.equal(s.size, c.monthsInYear, l + ' ' + c.id + ' short names must differ'); }
  assert.equal(C.gregorian.monthLabel('2027-01', 'xx'), 'January 2027');
});
