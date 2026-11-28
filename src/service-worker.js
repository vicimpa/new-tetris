const root = self.registration.scope;
const prefix = 'new-tetris:' + root;
const cacheName = prefix + '__BUILD_VERSION__';
const urls = __BUILD_FILES__.map(path => new URL(path, root).href);
const cached = new Set(urls);
const index = new URL('index.html', root).href;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(urls.map(url =>
    new Request(url, { cache: 'reload' })
  ))));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const old = (await caches.keys()).filter(key => key.startsWith(prefix) && key !== cacheName);
    await Promise.all(old.map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const scope = new URL(root);
  const isIndex = request.mode === 'navigate' && url.origin === scope.origin &&
    (url.pathname === scope.pathname || url.pathname === scope.pathname + 'index.html');
  if (!isIndex && !cached.has(url.href)) return;

  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return (await cache.match(isIndex ? index : request)) ?? fetch(request);
  })());
});
