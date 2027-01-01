/* Service Worker - Il Negozietto degli Euro (Offline-First PWA) */
const CACHE_NAME = 'negozietto-euro-pwa-v7';

const PRECACHE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './favicon.ico',
  './assets/icons/favicon-64.png',
  './assets/icons/apple-touch-icon.png',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-512.png',
  './assets/euro/euro_5.webp',
  './assets/euro/euro_10.webp',
  './assets/euro/euro_20.webp',
  './assets/euro/euro_50.webp',
  './assets/euro/euro_100.webp',
  './assets/euro/euro_200.webp',
  './assets/euro/euro_500.webp',
  './assets/euro/euro_1000.webp',
  './assets/euro/euro_2000.webp',
  './assets/euro/euro_5000.webp',
  './assets/story/oggy_1.webp',
  './assets/story/oggy_2.webp',
  './assets/story/oggy_3.webp',
  './assets/story/oggy_4.webp',
  './assets/story/zig_1.webp',
  './assets/story/zig_2.webp',
  './assets/story/zig_3.webp',
  './assets/story/zig_4.webp'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return Promise.all(
        PRECACHE_ASSETS.map(function (url) {
          return cache.add(url).catch(function () {
            // Non blocca l'installazione se un asset opzionale non e' raggiungibile
            return null;
          });
        })
      );
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (key) {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
          return null;
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;

  var url = new URL(req.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  // Navigazioni HTML: network-first con fallback immediato alla cache offline
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(function (res) {
        if (res && res.status === 200) {
          var copy = res.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put('./index.html', copy);
          });
        }
        return res;
      }).catch(function () {
        return caches.match(req).then(function (cached) {
          return cached || caches.match('./index.html') || caches.match('./');
        });
      })
    );
    return;
  }

  // Asset statici e CDN (Tailwind, font, immagini): stale-while-revalidate
  event.respondWith(
    caches.match(req).then(function (cached) {
      var networkFetch = fetch(req).then(function (res) {
        if (res && (res.status === 200 || res.type === 'opaque')) {
          var copy = res.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(req, copy);
          });
        }
        return res;
      }).catch(function () {
        return cached;
      });
      return cached || networkFetch;
    })
  );
});
