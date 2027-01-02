/* answers the questions of web/ask.js with yes, and tells which ones came: await require('./asks.js')(page, (text) => ...) */
'use strict';
module.exports = async (p, seen) => {
  p.on('dialog', (d) => { console.log('FAIL a plain window of the browser:', d.message()); process.exitCode = 1; d.accept(); });
  await p.exposeFunction('__asked', seen);
  await p.addInitScript(() => setInterval(() => { const o = document.querySelector('.askwin'); if (!o || window.__noAnswer) return; window.__asked([...o.querySelectorAll('h2, p')].map((x) => x.textContent).join(' ')); o.querySelector('.askyes').click(); }, 30));
};
