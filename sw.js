// Naikkan versi ini setiap kali Anda mengubah file aplikasi
const CACHE_NAME = 'belajar-ceria-v4';

// File inti yang disimpan saat instalasi, supaya aplikasi bisa langsung terbuka
// walaupun jaringan lambat atau offline.
const APP_SHELL = [
  './index.html',
  './manifest.json',
  './membaca.html',
  './berhitung.html',
  './angka-inggris.html',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      // Satu file gagal tidak membatalkan seluruh instalasi
      .then((cache) => Promise.all(APP_SHELL.map((url) => cache.add(url).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith('http')) return;

  // Request ke domain lain (CDN, dsb.) dibiarkan lewat apa adanya
  if (new URL(req.url).origin !== self.location.origin) return;

  // Stale-while-revalidate: tampilkan versi cache seketika,
  // lalu perbarui cache di latar belakang untuk pembukaan berikutnya.
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const isPage = req.mode === 'navigate';
    const cached = await cache.match(req, { ignoreSearch: isPage });

    const network = fetch(req)
      .then((res) => {
        if (res && res.ok && !res.redirected) cache.put(req, res.clone());
        return res;
      })
      .catch(() => null);

    if (cached) {
      event.waitUntil(network);
      return cached;
    }

    const res = await network;
    if (res) return res;
    if (isPage) {
      const fallback = await cache.match('./index.html');
      if (fallback) return fallback;
    }
    return Response.error();
  })());
});
