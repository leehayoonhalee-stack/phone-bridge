const C = 'pb-v5';
const SHELL = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))));
  self.skipWaiting();
});
// 같은 주소(github.io)를 쓰는 다른 앱의 캐시는 건드리지 않고, 이 앱(pb-)의 옛 캐시만 지움
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('pb-') && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// stale-while-revalidate: 캐시를 바로 주고, 뒤에서 새로 받아 캐시를 갱신(다음 실행 때 새 버전)
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  const nav = r.mode === 'navigate', k = nav ? './' : r;
  e.respondWith(caches.open(C).then(async c => {
    const hit = await c.match(k, { ignoreSearch: true });
    const net = (hit ? fetch(nav ? new Request(r.url, { cache: 'no-cache', credentials: 'same-origin' }) : new Request(r, { cache: 'no-cache' })) : fetch(r))
      .then(res => { if (res.ok && res.type === 'basic') return c.put(k, res.clone()).then(() => res, () => res); return res; });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net.catch(() => c.match(k, { ignoreSearch: true }));
  }));
});
