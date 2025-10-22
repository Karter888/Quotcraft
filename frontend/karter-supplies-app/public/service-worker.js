const CACHE_NAME = 'karter-supplies-cache-v1';
const urlsToCache = [
  '/',
  '/index.html',
  '/style.css',
  '/main.js', // Or the equivalent bundle file
  // Add other essential static assets
];
// 
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('Opened cache');
        return cache.addAll(urlsToCache);
      })
  );
});

self.addEventListener('fetch', (event) => {
  // In development you can skip intercepting API calls, or at least catch failures
  const url = new URL(event.request.url);
  // let network handle API calls to backend to avoid service worker interfering
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(
      fetch(event.request).catch(() => {
        return new Response(JSON.stringify({ error: 'Network unavailable' }), {
          status: 503,
          headers: { 'Content-Type': 'application/json' },
        });
      })
    );
    return;
  }

  // existing fetch handler for other assets
  event.respondWith(
    caches.match(event.request).then((cached) => {
      return cached || fetch(event.request).catch(() => {
        // return fallback or a minimal response instead of throwing
        return new Response('Offline', { status: 503 });
      });
    })
  );
});