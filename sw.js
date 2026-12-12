/* Service worker Platform Perjalanan Terlahir Manusia.
   Cache app shell agar bisa dipasang (PWA) dan dibuka offline.
   Data pengguna tidak di-cache di sini (localStorage / Supabase). */
var CACHE = "perjalanan-tm-v3";
var APP_SHELL = [
  "./",
  "./index.html",
  "./aturan-komunitas.html",
  "./privasi.html",
  "./manifest.webmanifest",
  "./assets/app.css",
  "./assets/data.js",
  "./assets/moderasi.js",
  "./assets/supabase-client.js",
  "./assets/app.js",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/hero-pendaki.webp",
  "./assets/pilar-perencanaan.webp",
  "./assets/pilar-investasi.webp",
  "./assets/pilar-keuangan.webp",
  "./assets/pilar-komunitas.webp",
  "./assets/seedling.webp",
  "./assets/cta.webp"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      /* addAll gagal total bila satu file 404 (mis. config.js belum ada);
         pakai allSettled agar app shell tetap ter-cache sebagian besar. */
      return Promise.allSettled(APP_SHELL.map(function (url) { return cache.add(url); }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  /* Jangan cache panggilan API Supabase / CDN SDK: selalu jaringan. */
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    fetch(req).then(function (res) {
      var salinan = res.clone();
      caches.open(CACHE).then(function (cache) { cache.put(req, salinan); });
      return res;
    }).catch(function () {
      return caches.match(req).then(function (cached) {
        return cached || caches.match("./index.html");
      });
    })
  );
});
