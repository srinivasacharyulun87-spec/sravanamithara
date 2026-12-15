// Offline support. Online: always fetch the newest file. Offline: use the saved copy.
importScripts('version.js');
const PREFIX = 'sravanamithara-';
const CACHE_NAME = PREFIX + self.APP_VERSION;
const FILES = ['./', 'index.html', 'style.css', 'version.js', 'translations.js', 'info.js', 'cities.js',
  'festivals.js', 'book.js', 'panchangam.js', 'script.js', 'manifest.json', 'icon-192.png.png', 'icon-512.png.png'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME)
    .then(cache => cache.addAll(FILES.map(file => new Request(file, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE_NAME).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const ownFile = url.origin === self.location.origin;
  const font = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (!ownFile && !font) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const response = await fetch(request, ownFile ? { cache: 'no-cache' } : undefined);
      if (response.ok || response.type === 'opaque') await cache.put(request, response.clone());
      return response;
    } catch (error) {
      const saved = await cache.match(request, { ignoreSearch: ownFile })
        || (request.mode === 'navigate' ? await cache.match('index.html') : null);
      return saved || Response.error();
    }
  })());
});
