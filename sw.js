// 手冊離線開啟：有網路時一律拿最新版並留一份；沒網路或太慢（4 秒）時用留下來的那份
// 聯賽頁需要連線，不經過這裡；同網域的工具箱有自己的快取，這裡只清手冊自己的舊快取
const CACHE = 'handbook-v1';
const FILES = ['./', 'manifest.webmanifest', 'favicon.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith('handbook-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  const home = new URL('./', self.registration.scope).href;
  if (e.request.method !== 'GET' || !url.href.startsWith(home)) return;
  if (url.pathname.endsWith('/league.html') || url.pathname.endsWith('/sw.js')) return;
  const isPage = e.request.mode === 'navigate' || url.pathname.endsWith('/index.html');
  const key = isPage ? home : url.origin + url.pathname;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const old = await cache.match(key);
    const fresh = fetch(e.request).then((r) => { if (r.ok) cache.put(key, r.clone()); return r; });
    if (!old) return fresh;
    const late = new Promise((ok) => setTimeout(() => ok(old), 4000));
    return Promise.race([fresh.then((r) => (r.ok ? r : old), () => old), late]);
  })());
});
