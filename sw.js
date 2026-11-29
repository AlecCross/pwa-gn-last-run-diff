// Змінюйте версію, коли оновлюєте файли застосунку
const CACHE = 'gn-rundiff-v5';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(FILES.map(u => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;

  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const net = fetch(r).then(res => {
      if (res && res.ok) cache.put(r, res.clone()).catch(() => {});
      return res;
    }).catch(() => null);

    // Сторінка: спочатку мережа (завжди свіжа версія), без мережі — кеш
    if (r.mode === 'navigate') {
      const res = await net;
      if (res) return res;
      return (await cache.match(r, { ignoreSearch: true })) || (await cache.match('./index.html')) || new Response('', { status: 504 });
    }
    // Решта файлів: кеш одразу, оновлення у фоні
    const hit = await cache.match(r, { ignoreSearch: true });
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || new Response('', { status: 504 });
  })());
});
