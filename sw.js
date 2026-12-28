/* ==========================================================================
   Service Worker — Ingeniería de Sistemas UNIOR (Plan 2017)
   Offline App Shell + Runtime Caching for Academic Notes
   ========================================================================== */

const CACHE_NAME = 'unior-sistemas-v1';
const APP_SHELL = [
    '/',
    '/index.html',
    '/manifest.json',
    '/assets/css/style.css',
    '/assets/js/app.js',
    '/assets/js/courses_data.js',
    '/assets/unior_logo.png',
    '/assets/favicon.jpeg',
    '/assets/pwa-192x192.png',
    '/assets/pwa-512x512.png',
    '/assets/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => cache.addAll(APP_SHELL))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(
                keys
                    .filter((key) => key !== CACHE_NAME)
                    .map((key) => caches.delete(key))
            )
        ).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;

    const url = new URL(req.url);

    // Navigation requests: network-first, fallback to cached index.html
    if (req.mode === 'navigate') {
        event.respondWith(
            fetch(req)
                .then((res) => {
                    const clone = res.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', clone));
                    return res;
                })
                .catch(() => caches.match('/index.html'))
        );
        return;
    }

    // Same-origin static assets & CDN fonts/styles/icons: cache-first with background refresh
    const isSameOrigin = url.origin === self.location.origin;
    const isCacheableCdn =
        url.hostname === 'fonts.googleapis.com' ||
        url.hostname === 'fonts.gstatic.com' ||
        url.hostname === 'cdn.jsdelivr.net' ||
        url.hostname === 'unpkg.com';

    if (isSameOrigin || isCacheableCdn) {
        event.respondWith(
            caches.match(req).then((cached) => {
                const fetchPromise = fetch(req)
                    .then((networkRes) => {
                        if (networkRes && (networkRes.status === 200 || networkRes.type === 'opaque')) {
                            const clone = networkRes.clone();
                            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
                        }
                        return networkRes;
                    })
                    .catch(() => cached);

                return cached || fetchPromise;
            })
        );
    }
});
