/* DriveSQ Theory Pack service worker. Built by tools/build_sq_theory.py: do not edit sq-theory/sw.js by hand. */
var V = 'sqtc-__V__', SHELL = __SHELL__, PICS = __PICS__;
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(V).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
/* pictures: the page asks for them after it has loaded, so the first install is quick. Already cached ones are skipped; a failed one never blocks the rest. */
function pics() {
  return caches.open(V).then(function (c) {
    return c.keys().then(function (ks) {
      var have = {}; ks.forEach(function (r) { have[r.url] = 1; });
      var todo = PICS.filter(function (u) { return !have[new URL(u, self.location.href).href]; }), i = 0;
      function worker() { if (i >= todo.length) return Promise.resolve(); var u = todo[i++]; return c.add(u).catch(function () {}).then(worker); }
      return Promise.all([worker(), worker(), worker(), worker(), worker(), worker()]);
    });
  });
}
self.addEventListener('message', function (e) { if (e.data === 'pics') e.waitUntil(pics()); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('sqtc-') === 0 && k !== V; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (r.mode === 'navigate') { e.respondWith(fetch(r).then(function (res) { var cp = res.clone(); caches.open(V).then(function (c) { c.put('./', cp); }); return res; }).catch(function () { return caches.match('./', { cacheName: V }); })); return; }
  e.respondWith(caches.match(r, { cacheName: V, ignoreSearch: true }).then(function (hit) {
    return hit || fetch(r).then(function (res) { if (res.ok && /\/img\/hc\//.test(r.url)) { var cp = res.clone(); caches.open(V).then(function (c) { c.put(r, cp); }); } return res; });
  }));
});
