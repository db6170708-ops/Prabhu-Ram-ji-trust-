// Service Worker for Prabhu Ram Ji Trust PWA
const CACHE_NAME = 'prt-pwa-v9-network-first';
const STATIC_ASSETS = [
  '/manifest.json',
  '/site.webmanifest',
  '/logo.png',
  '/logo.svg',
  '/logo-maskable.svg',
  '/pwa-1024x1024.png',
  '/pwa-512x512.png',
  '/pwa-192x192.png',
  '/pwa-maskable-1024x1024.png',
  '/pwa-maskable-512x512.png',
  '/pwa-maskable-192x192.png',
  '/apple-touch-icon.png',
  '/splash-screen.png',
  '/splash-1170x2532.png',
  '/favicon.ico',
  '/favicon.png',
  '/favicon-32x32.png',
  '/favicon-48x48.png',
  '/favicon-96x96.png',
  '/favicon-192x192.png',
  '/favicon-512x512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return Promise.all(
        STATIC_ASSETS.map((asset) => cache.add(asset).catch(() => undefined))
      );
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

function isViteOrDevRequest(url) {
  const p = url.pathname;
  return (
    p.startsWith('/src/') ||
    p.startsWith('/@') ||
    p.startsWith('/node_modules/') ||
    p.endsWith('.tsx') ||
    p.endsWith('.ts') ||
    p.endsWith('.jsx') ||
    p.endsWith('.map') ||
    url.searchParams.has('v') ||
    url.searchParams.has('t') ||
    url.searchParams.has('import')
  );
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;
  if (isViteOrDevRequest(url)) return;

  // Always bypass HTTP cache for sw.js itself
  if (url.pathname === '/sw.js') return;

  // Network-First (bypassing browser HTTP cache) for HTML navigation so app updates open immediately
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request, { cache: 'no-store' })
        .then((networkResponse) => {
          if (networkResponse && networkResponse.ok && networkResponse.type === 'basic') {
            const ct = networkResponse.headers.get('content-type') || '';
            if (ct.includes('text/html')) {
              const responseToCache = networkResponse.clone();
              caches.open(CACHE_NAME).then((cache) => {
                cache.put(request, responseToCache);
              });
            }
          }
          return networkResponse;
        })
        .catch(() => caches.match(request).then((res) => res || caches.match('/')))
    );
    return;
  }

  // Network-First for compiled JS/CSS bundles, manifest, and icons (never cache HTML fallback as JS/CSS)
  if (
    url.pathname.startsWith('/assets/') ||
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.mjs') ||
    url.pathname.endsWith('.css') ||
    url.pathname.endsWith('.json') ||
    url.pathname.endsWith('.webmanifest') ||
    url.pathname.startsWith('/pwa-') ||
    url.pathname.startsWith('/splash-') ||
    url.pathname === '/apple-touch-icon.png' ||
    url.pathname === '/logo.png'
  ) {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.ok && networkResponse.type === 'basic') {
            const ct = (networkResponse.headers.get('content-type') || '').toLowerCase();
            const isCodeFile = url.pathname.endsWith('.js') || url.pathname.endsWith('.mjs') || url.pathname.endsWith('.css');
            const isHtmlPoison = isCodeFile && ct.includes('text/html');
            if (!isHtmlPoison) {
              const responseToCache = networkResponse.clone();
              caches.open(CACHE_NAME).then((cache) => {
                cache.put(request, responseToCache);
              });
            }
          }
          return networkResponse;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // Stale-while-revalidate for verified image/font static assets
  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      const fetchPromise = fetch(request).then((networkResponse) => {
        if (networkResponse && networkResponse.ok && networkResponse.type === 'basic') {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(request, responseToCache);
          });
        }
        return networkResponse;
      }).catch(() => cachedResponse);

      return cachedResponse || fetchPromise;
    })
  );
});
