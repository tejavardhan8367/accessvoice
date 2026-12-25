/* Generated at build time by vite.config.js. */
importScripts('/precache-manifest.js');
const CACHE = 'accessvoice-' + self.ACCESSVOICE_BUILD;
const ASSETS = self.ACCESSVOICE_ASSETS;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await Promise.all((await caches.keys()).filter(key => key.startsWith('accessvoice-') && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  // Never store AI requests, user messages or cross-origin resources.
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/') || request.headers.has('range')) return;
  if (request.mode === 'navigate') {
    // Serve the internally consistent cached app shell until a new worker activates.
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      return await cache.match('/index.html') || await fetch(request).catch(() => cache.match('/offline.html'));
    })());
    return;
  }
  if (ASSETS.includes(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      return await cache.match(url.pathname) || await fetch(request);
    })());
  }
});
