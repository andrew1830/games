// Offline cache: network-first for pages, cache-first for built assets and fonts.
const CACHE = 'hb-mxh6bwpt';
const PRECACHE = ["./","./assets/index-C2HL14xm.css","./assets/index-D2g3fymm.js","./assets/viewer-0mKhDKuT.js","./icon-192.png","./icon-512.png","./index.html","./manifest.webmanifest"];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('hb-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  const isFont = u.host.includes('fonts.googleapis.com') || u.host.includes('fonts.gstatic.com');
  if (u.origin === location.origin || isFont) {
    if (e.request.mode === 'navigate') {
      e.respondWith(fetch(e.request, { cache: 'no-store' }).then((r) => { const cl = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, cl)); return r; }).catch(() => caches.match(e.request).then((r) => r || caches.match('./index.html'))));
      return;
    }
    e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => { if (r.ok || r.type === 'opaque') { const cl = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, cl)); } return r; })));
  }
});
