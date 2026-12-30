// Keeps the app's own files on the phone, so it opens without internet.
// Files come from the network first and from the saved copy when offline. Your pages are not handled here: store.js keeps them, locked.
const CACHE = 'diary';
const FILES = []; // the build fills in every file of the site

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)));
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(e.request);
      if (res.ok) {
        // Each build adds a new ?v= to the file names, so drop the copy from the build before.
        await cache.delete(e.request, { ignoreSearch: true });
        await cache.put(e.request, res.clone());
      }
      return res;
    } catch (err) {
      const saved = await cache.match(e.request, { ignoreSearch: true });
      if (saved) return saved;
      throw err;
    }
  })());
});
