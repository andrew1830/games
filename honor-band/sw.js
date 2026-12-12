// Offline cache: network-first for pages, cache-first for built assets and fonts.
const CACHE = 'hb-mxjovaff';
const PRECACHE = ["./","./assets/index-0dStiv14.css","./assets/index-cK-TZtyF.js","./assets/viewer-uKKynt9N.js","./assets3d/SchoolChair_01.glb","./assets3d/clad_d.jpg","./assets3d/clad_n.jpg","./assets3d/ground_detail.jpg","./assets3d/ground_normal.jpg","./assets3d/outdoor_table_chair_set_01.glb","./assets3d/plaster_d.jpg","./assets3d/plaster_n.jpg","./assets3d/sky.jpg","./assets3d/stucco_d.jpg","./assets3d/stucco_n.jpg","./assets3d/vct_d.jpg","./assets3d/vct_n.jpg","./assets3d/wall_detail.jpg","./icon-192.png","./icon-512.png","./index.html","./manifest.webmanifest"];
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
