const CACHE_NAME = 'sholat-app-v1';

// Daftar file yang akan disimpan di HP pengguna
const urlsToCache = [
    './',
    './index.html',
    './style.css',
    './script.js',
    './manifest.json',
    './adzan.mp3',
    './icon-192.png',
    './icon-512.png'
];

// Proses Install: Menyimpan file ke Cache
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => {
                return cache.addAll(urlsToCache);
            })
    );
});

// Proses Fetch: Mengambil file dari Cache saat Offline
self.addEventListener('fetch', event => {
    event.respondWith(
        caches.match(event.request)
            .then(response => {
                // Jika file ada di cache, gunakan itu. Jika tidak, ambil dari internet.
                return response || fetch(event.request);
            })
    );
});