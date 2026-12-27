const CACHE = 'goalmax-personal-v10-7';
const APP_FILES = ['./', './index.html', './manifest.webmanifest', './icon.svg','./icon-192.png','./icon-512.png'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(APP_FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  // Only delete our own old caches, never other apps' caches on this origin.
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('goalmax-personal-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return; // API data is cached by the app itself (localStorage, marked stale)
  if (event.request.mode === 'navigate') {
    // Only cache navigations to the app shell itself (no cache poisoning from other same-origin pages).
    const shell = new URL('./index.html', self.registration.scope).pathname;
    const root = new URL('./', self.registration.scope).pathname;
    const isShell = url.pathname === shell || url.pathname === root;
    event.respondWith(fetch(event.request).then(response => {
      if (isShell && response.ok) { const copy = response.clone(); caches.open(CACHE).then(cache => cache.put('./index.html', copy)); }
      return response;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  const appPaths = APP_FILES.map(f => new URL(f, self.registration.scope).pathname);
  if (!appPaths.includes(url.pathname)) return; // never cache other same-origin paths
  event.respondWith(caches.match(event.request, {ignoreSearch: true}).then(cached => cached || fetch(event.request).then(response => {
    if (response.ok) { const copy = response.clone(); caches.open(CACHE).then(cache => cache.put(url.pathname, copy)); }
    return response;
  })));
});
