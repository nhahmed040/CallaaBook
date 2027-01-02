/* What the home screen widget of the Android app shows (CashWidget.java draws it).
   Kept on this phone only: cashbook.widget.v1 = { b: book id, '' = the book opened last; show: 1 = the balance is shown though there is a PIN }.
   With a PIN and without "show" the amount is not even handed to Android. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CBWidget = factory();
})(this, function () {
  'use strict';
  function clean(text) { var o; try { o = JSON.parse(text || '{}') || {}; } catch (e) { o = {}; } return { b: typeof o.b === 'string' ? o.b : '', show: o.show === 1 ? 1 : 0 }; }
  function bookOf(state, set) { function by(id) { return state.books.filter(function (b) { return b.id === id; })[0]; } return (set.b && by(set.b)) || by(state.current) || state.books[0]; }
  function hidden(state, set) { return !!state.settings.pinHash && !set.show; }
  /* h: { t, money, balance(book) } -> text for Android */
  function data(state, set, h) {
    var b = bookOf(state, set), no = hidden(state, set);
    return JSON.stringify({ b: b.id, n: b.name, a: no ? '' : h.money(h.balance(b)), l: h.t(no ? 'wg_hidden' : b.sync ? 'wg_last' : 'wg_balance'), i: h.t('cash_in'), o: h.t('cash_out') });
  }
  return { clean: clean, bookOf: bookOf, hidden: hidden, data: data };
});
