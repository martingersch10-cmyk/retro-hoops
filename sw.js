// Bump on shell changes. All paths are relative to the GitHub Pages project.
const CACHE = 'retro-hoops-shell-q331-340-v2';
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
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      if (response.ok) return response;
      return await cache.match(request) || response;
    } catch (error) {
      const cached = await cache.match(request);
      if (cached) return cached;
      if (request.mode === 'navigate') return await cache.match('./index.html');
      return Response.error();
    }
  })());
});
