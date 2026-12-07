var CACHE_NAME = 'statetty-images-v1';

self.addEventListener('install', function (event) {
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys
          .filter(function (key) { return key !== CACHE_NAME; })
          .map(function (key) { return caches.delete(key); })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  var request = event.request;

  if (request.method !== 'GET') return;
  if (request.destination !== 'image') return;

  var url = new URL(request.url);
  // Tiles OSM: Leaflet los pide con crossorigin (modo 'cors') y el handler
  // devolvía una respuesta opaca -> ERR_FAILED en todo minimapa del PDF.
  if (url.hostname === 'tile.openstreetmap.org' || url.hostname.endsWith('.tile.openstreetmap.org')) return;
  // Tiles via proxy propio (api.statetty.com/api/tiles): mismo motivo — Leaflet
  // puede pedirlas en modo 'cors' y una respuesta opaca las rompería.
  if (url.pathname.startsWith('/api/tiles/')) return;

  event.respondWith(staleWhileRevalidate(request));
});

function staleWhileRevalidate(request) {
  var cachePromise = caches.open(CACHE_NAME);

  return cachePromise.then(function (cache) {
    return cache.match(request).then(function (cachedResponse) {
      var fetchPromise = fetch(request).then(function (networkResponse) {
        if (networkResponse && (networkResponse.status === 200 || networkResponse.type === 'opaque')) {
          cache.put(request, networkResponse.clone());
        }
        return networkResponse;
      });

      if (cachedResponse) {
        fetchPromise.catch(function () {});
        return cachedResponse;
      }

      return fetchPromise;
    });
  });
}
