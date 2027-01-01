/* Die Zahlenkumpels – Service Worker für Offline-Betrieb.
   Bei jeder Änderung an Dateien VERSION erhöhen, damit Geräte neu laden. */
const VERSION = "zk-v49";
const DATEIEN = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./spiele/index.html",
  "./spiele/obstkorb.html",
  "./spiele/plusminus.html",
  "./spiele/markt.html",
  "./spiele/laufen.html",
  "./spiele/zug.html",
  "./spiele/gerade.html",
  "./spiele/landen.html",
  "./spiele/gaerten.html",
  "./spiele/zehnerfreunde.html",
  "./spiele/turmuhr.html",
  "./css/turmuhr.css",
  "./js/turmuhr-szenen.js",
  "./js/turmuhr.js",
  "./hintergruende/dorf-ohne-himmel.webp",
  "./spiele/kisten.html",
  "./spiele/passiert.html",
  "./css/passiert.css",
  "./js/passiert.js",
  "./spiele/waage.html",
  "./css/waage.css",
  "./js/waage.js",
  "./spiele/ueberzehn.html",
  "./css/basis.css",
  "./css/ueberzehn.css",
  "./js/ueberzehn.js",
  "./spiele/bobo.html",
  "./css/bobo.css",
  "./js/bobo.js",
  "./css/obstkorb.css",
  "./css/plusminus.css",
  "./css/markt.css",
  "./css/laufen.css",
  "./css/spiel.css",
  "./css/auswahl.css",
  "./css/zug.css",
  "./css/zehnerfreunde.css",
  "./css/kisten.css",
  "./css/gerade.css",
  "./css/landen.css",
  "./js/landen.js",
  "./css/gaerten.css",
  "./js/zug.js",
  "./js/gerade.js",
  "./js/gaerten.js",
  "./js/zehnerfreunde.js",
  "./js/kisten.js",
  "./js/kumpels.js",
  "./js/obstkorb.js",
  "./js/plusminus.js",
  "./js/markt.js",
  "./js/laufen.js",
  "./js/spielhelfer.js",
  "./js/lernweg.js",
  "./js/auswahl.js",
  "./lang/de.json",
  "./schrift/LilitaOne.woff2",
  "./bilder/icon-192.png",
  "./bilder/icon-512.png",
  "./bilder/logo.png",
  "./bilder/lucas-icon.png",
  "./bilder/figuren/bobo.png",
  "./bilder/figuren/bobo-mutig.png",
  "./bilder/figuren/bruno.png",
  "./bilder/figuren/lucas.png",
  "./bilder/figuren/lucas-film.png",
  "./bilder/figuren/lucas-laeuft.webp",
  "./video/lucas/lucas-ruhe.mp4",
  "./bilder/figuren/zahl-0.png",
  "./bilder/figuren/zahl-1.png",
  "./bilder/figuren/zahl-2.png",
  "./bilder/figuren/zahl-3.png",
  "./bilder/figuren/zahl-4.png",
  "./bilder/figuren/zahl-5.png",
  "./bilder/figuren/zahl-6.png",
  "./bilder/figuren/zahl-7.png",
  "./bilder/figuren/zahl-8.png",
  "./bilder/figuren/zahl-9.png",
  "./bilder/figuren/zahl-0-stern.png",
  "./bilder/figuren/zahl-1-stern.png",
  "./bilder/figuren/zahl-2-ohne.png",
  "./bilder/figuren/zahl-3-ohne.png",
  "./bilder/figuren/zahl-4-stern.png",
  "./bilder/figuren/zahl-5-ohne.png",
  "./bilder/figuren/zahl-6-stern.png",
  "./bilder/figuren/zahl-7-ohne.png",
  "./bilder/figuren/zahl-8-stern.png",
  "./bilder/figuren/zahl-9-stern.png",
  "./bilder/figuren/zahl-1-klatsch.png",
  "./bilder/figuren/zahl-2-klatsch.png",
  "./bilder/figuren/zahl-3-klatsch.png",
  "./bilder/figuren/zahl-4-klatsch.png",
  "./bilder/figuren/zahl-5-klatsch.png",
  "./bilder/figuren/zahl-6-klatsch.png",
  "./bilder/figuren/zahl-7-klatsch.png",
  "./bilder/figuren/zahl-8-klatsch.png",
  "./bilder/figuren/zahl-9-klatsch.png",
  "./bilder/figuren/ziggy.png",
  "./hintergruende/dorf.jpg",
  "./hintergruende/dorfweg.jpg",
  "./hintergruende/haus-0.jpg",
  "./hintergruende/haus-1.jpg",
  "./hintergruende/haus-2.jpg",
  "./hintergruende/haus-3.jpg",
  "./hintergruende/haus-4.jpg",
  "./hintergruende/haus-5.jpg",
  "./hintergruende/haus-6.jpg",
  "./hintergruende/haus-7.jpg",
  "./hintergruende/haus-8.jpg",
  "./hintergruende/haus-9.jpg",
  "./video/feier-bild.jpg",
  "./video/zug-geschafft.jpg",
  "./video/intro-bild.jpg"
];
// Töne werden mitgespeichert, sobald sie einmal abgespielt wurden. Das Intro-Video wird nicht vorab geladen.

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(DATEIEN); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (namen) {
    return Promise.all(namen.filter(function (n) { return n !== VERSION; }).map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (treffer) {
    return treffer || fetch(e.request).then(function (antwort) {
      if (antwort.ok && antwort.status === 200) {
        const kopie = antwort.clone();
        caches.open(VERSION).then(function (c) { c.put(e.request, kopie); });
      }
      return antwort;
    });
  }));
});
