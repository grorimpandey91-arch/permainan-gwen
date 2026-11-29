const CACHE_NAME = 'belajar-ceria-auto-cache-v1';

// Langsung aktifkan Service Worker baru begitu terdeteksi
self.addEventListener('install', (event) => {
  self.skipWaiting();
});

// Hapus seluruh cache versi lama saat Service Worker baru mengambil alih
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

// Strategi Network-First: Selalu ambil versi terbaru dari GitHub saat online,
// dan gunakan cache sebagai cadangan saat offline
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  // Abaikan request ekstensi browser atau skema non-http
  if (!event.request.url.startsWith('http')) return;

  event.respondWith(
    fetch(event.request, { cache: 'no-store' })
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return networkResponse;
      })
      .catch(() => caches.match(event.request))
  );
});