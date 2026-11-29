/* Popitchy portál – service worker. Ukládá jen samotnou aplikaci (soubory), nikdy data ani odpovědi serveru. */
var VERSION = 'popitchy-portal-v12';
var FILES = ['./', 'index.html', 'styles.css?v=12', 'config.js?v=12', 'js/core.js?v=12', 'js/store.js?v=12', 'js/app.js?v=12', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-180.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (keys) { return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return; // data ze Supabase jdou vždy přímo ze sítě
  e.respondWith(fetch(e.request).then(function (res) { if (res.ok) { var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(e.request, copy); }); } return res; }).catch(function () { return caches.match(e.request).then(function (r) { return r || caches.match('index.html'); }); }));
});
