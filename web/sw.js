/* Service worker of the web version: keeps the app's own files, so it opens without internet.
   It never touches Firebase requests. BUILD is replaced when the site is published. */
var BUILD = 'dev', NAME = 'callaabook-' + BUILD;
var FILES = ['./', 'index.html', 'style.css', 'icon.svg', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest', 'store.js', 'cats.js', 'debts.js', 'banks.js', 'lablogic.js', 'sitelink.js', 'piece.js', 'tax.js', 'labour.js', 'logic.js', 'i18n.js', 'i18n-more.js',
  'i18n-contacts.js', 'i18n-om.js', 'i18n-am.js', 'i18n-web.js', 'print.js', 'pdf.js', 'xlsx.js', 'excel.js', 'photos.js', 'calendar.js', 'sync.js', 'people.js', 'share.js', 'account.js', 'join.html', 'privacy.html', 'delete-account.html', 'restore.js', 'i18n-share.js', 'cloud-config.js', 'ask.js', 'widget.js', 'autobackup.js', 'drivebackup.js', 'app.js'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(NAME).then(function (c) {
    return c.addAll(FILES.map(function (f) { return new Request(f, { cache: 'reload' }); }));   // all files of one version, or none
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('callaabook-') === 0 && k !== NAME; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.href.indexOf(self.registration.scope) !== 0) return;
  e.respondWith(caches.open(NAME).then(function (c) { return c.match(e.request, { ignoreSearch: true }); }).then(function (r) { return r || fetch(e.request); }));
});
