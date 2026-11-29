/* Popitchy portál – service worker. Ukládá jen samotnou aplikaci (soubory), nikdy data ani odpovědi serveru.
   Soubory si vždy ověřuje u serveru, takže nová verze se projeví hned; uložená kopie slouží jen bez připojení. */
var VERSION = 'popitchy-portal-v17';
self.addEventListener('install', function (e) { e.waitUntil(self.skipWaiting()); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (keys) { return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return; // data ze Supabase jdou vždy přímo ze sítě
  if (url.pathname.slice(-12) === 'version.json') return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(function (res) { if (res.ok) { var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(e.request, copy); }); } return res; }).catch(function () { return caches.match(e.request).then(function (r) { return r || caches.match('index.html'); }); }));
});
