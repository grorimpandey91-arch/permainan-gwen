const CACHE_NAME = 'game-anak-v1';
const ASSETS = [
  './',
  './index.html',
  './membaca.html',
  './berhitung.html',
  './angka-inggris.html',
  './manifest.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((response) => response || fetch(event.request))
  );
});