// Bump on shell changes. All paths are relative to the GitHub Pages project.
const CACHE = 'retro-hoops-shell-q371-380-emergency-zero-v2';
const SHELL = ['./','./index.html','./style.css','./src/game.js','./src/controls.js','./src/teams.js','./assets/courts/custom-court.webp','./assets/hoops/retro-hoop.png','./manifest.webmanifest','./assets/icons/icon-192.png','./assets/icons/icon-512.png'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('retro-hoops-shell-') && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || !url.href.startsWith(self.registration.scope)) return;
  const network = fetch(request);
  // Caching is best-effort. Do not make a working online load wait for storage.
  event.waitUntil(network.then(async response => {
    if (!response.ok) return;
    const copy = response.clone();
    const cache = await caches.open(CACHE);
    await cache.put(request, copy);
  }).catch(() => {}));
  event.respondWith((async () => {
    const response = await network.catch(() => null);
    if (response?.ok) return response;
    try {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(request);
      if (cached) return cached;
      if (!response && request.mode === 'navigate') {
        const shell = await cache.match('./index.html');
        if (shell) return shell;
      }
    } catch {
      // Unavailable storage must not hide a usable network response.
    }
    return response || Response.error();
  })());
});
