// Naikkan versi ini hanya jika Anda ingin membersihkan seluruh cache lama.
// Untuk perbaikan kode biasa TIDAK perlu diubah: halaman selalu diambil
// terbaru dari GitHub setiap aplikasi dibuka.
const CACHE_NAME = 'belajar-ceria-v7';

// Batas tunggu internet sebelum memakai salinan cache (milidetik)
const NETWORK_TIMEOUT = 3000;

// File yang disimpan saat instalasi agar aplikasi tetap bisa dibuka offline
const APP_SHELL = [
  './index.html',
  './manifest.json',
  './membaca.html',
  './menulis.html',
  './berhitung.html',
  './angka-inggris.html',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.all(APP_SHELL.map((url) =>
        // cache: 'reload' = abaikan cache browser, ambil langsung dari server
        cache.add(new Request(url, { cache: 'reload' })).catch(() => {})
      )))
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

  // Request ke domain lain (Tailwind, Google Fonts, suara) dibiarkan apa adanya
  if (new URL(req.url).origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    // Halaman HTML: internet dulu, cache hanya cadangan
    event.respondWith(networkFirst(event));
  } else {
    // Ikon & manifest: tampilkan dari cache, perbarui di latar belakang
    event.respondWith(staleWhileRevalidate(event));
  }
});

async function networkFirst(event) {
  const req = event.request;
  const cache = await caches.open(CACHE_NAME);

  // cache: 'no-cache' melewati cache bawaan GitHub Pages (10 menit),
  // jadi perbaikan yang baru diunggah langsung terambil.
  const network = fetch(req, { cache: 'no-cache' })
    .then((res) => {
      if (res && res.ok && !res.redirected) cache.put(req, res.clone());
      return res;
    })
    .catch(() => null);
  event.waitUntil(network);

  const timeout = new Promise((resolve) => setTimeout(() => resolve(null), NETWORK_TIMEOUT));
  const fast = await Promise.race([network, timeout]);
  if (fast) return fast;

  // Internet lambat atau mati: pakai salinan terakhir
  const cached = await cache.match(req, { ignoreSearch: true });
  if (cached) return cached;

  const late = await network;
  if (late) return late;

  const fallback = await cache.match('./index.html');
  return fallback || Response.error();
}

async function staleWhileRevalidate(event) {
  const req = event.request;
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(req);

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
  return (await network) || Response.error();
}
