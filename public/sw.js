// Intel IoT Club — Service Worker Engine
// Offline-first PWA caching, stale-while-revalidate for content, and emergency fallback

const CACHE_VERSION = 'intel-iot-v1';
const PRECACHE_NAME = `${CACHE_VERSION}-shell`;
const CONTENT_CACHE_NAME = `${CACHE_VERSION}-content`;
const STATIC_CACHE_NAME = `${CACHE_VERSION}-static`;

const PRECACHE_URLS = [
  '/',
  '/offline',
  '/lab',
  '/wings',
  '/projects',
  '/programme',
  '/team',
  '/join',
  '/contact',
  '/manifest.webmanifest',
  '/logo.jpeg',
];

// Install: pre-cache core application shell
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(PRECACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

// Activate: purge obsolete caches and claim clients immediately
self.addEventListener('activate', (event) => {
  const allowedCaches = new Set([
    PRECACHE_NAME,
    CONTENT_CACHE_NAME,
    STATIC_CACHE_NAME,
  ]);

  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames.map((name) => {
            if (!allowedCaches.has(name)) {
              return caches.delete(name);
            }
            return undefined;
          })
        )
      )
      .then(() => self.clients.claim())
  );
});

// Fetch dispatcher
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Ignore non-GET and cross-origin requests
  if (request.method !== 'GET' || url.origin !== self.location.origin) {
    return;
  }

  // 1. Navigation requests (HTML pages)
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(PRECACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) {
            return cached;
          }
          const offlineFallback = await caches.match('/offline');
          return (
            offlineFallback ||
            new Response(
              '<!DOCTYPE html><html><head><title>Offline</title></head><body><h1>Offline</h1><p>Please check your connection.</p></body></html>',
              { headers: { 'Content-Type': 'text/html' } }
            )
          );
        })
    );
    return;
  }

  // 2. Content JSON endpoints (Stale-While-Revalidate)
  if (url.pathname.includes('/content/') || url.pathname.endsWith('.json')) {
    event.respondWith(
      caches.open(CONTENT_CACHE_NAME).then(async (cache) => {
        const cachedResponse = await cache.match(request);
        const networkFetch = fetch(request)
          .then((networkResponse) => {
            if (networkResponse.ok) {
              cache.put(request, networkResponse.clone());
            }
            return networkResponse;
          })
          .catch(() => cachedResponse);

        return cachedResponse || networkFetch;
      })
    );
    return;
  }

  // 3. Static assets, fonts, icons, SVGs (Cache-First)
  if (
    url.pathname.match(/\.(svg|png|jpg|jpeg|webp|gif|woff2?|ttf|eot|ico)$/) ||
    url.pathname.startsWith('/_next/static/')
  ) {
    event.respondWith(
      caches.open(STATIC_CACHE_NAME).then(async (cache) => {
        const cachedResponse = await cache.match(request);
        if (cachedResponse) {
          return cachedResponse;
        }
        return fetch(request).then((networkResponse) => {
          if (networkResponse.ok) {
            cache.put(request, networkResponse.clone());
          }
          return networkResponse;
        });
      })
    );
    return;
  }

  // Default network fetch with graceful cache fallback
  event.respondWith(
    fetch(request).catch(() => caches.match(request))
  );
});
