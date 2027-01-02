/* Where the app keeps its data.
   In the Android app (and a page opened from a file): plain localStorage, names unchanged.
   On the web: the same, with "callaabook/" in front of every name, because all pages of one github.io account share one
   storage and the other apps (Construction, TruckBook) must never read or overwrite each other's data. */
(function () {
  'use strict';
  var WEB = /^https?:$/.test(location.protocol) && !window.AndroidBridge;
  var P = WEB ? 'callaabook/' : '';
  window.CB_WEB = WEB;
  window.CBStore = {
    getItem: function (k) { return localStorage.getItem(P + k); },
    setItem: function (k, v) { localStorage.setItem(P + k, v); },
    removeItem: function (k) { localStorage.removeItem(P + k); },
    keys: function () { return Object.keys(localStorage).filter(function (k) { return k.indexOf(P) === 0; }).map(function (k) { return k.slice(P.length); }); },
    /* web only: everything of this app, nothing of another one */
    wipe: function () {
      if (!P) return;
      Object.keys(localStorage).forEach(function (k) { if (k.indexOf(P) === 0) localStorage.removeItem(k); });
    }
  };
})();
