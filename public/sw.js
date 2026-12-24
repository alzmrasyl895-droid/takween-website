// TAKWEEN service worker v2: fast repeat visits, offline shell,
// videos/posters cached after first view, HTML always fresh online.
const C = 'takween-v4';
const CORE = ['/', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png', '/favicon.svg'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(C).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== C).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin !== location.origin) return;
  // Page navigations: network first (fresh), cache fallback (offline).
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request)
        .then((r) => {
          // Only cache a successful page; never store an error page offline.
          if (r.ok) {
            const copy = r.clone();
            caches.open(C).then((c) => c.put('/', copy));
          }
          return r;
        })
        .catch(() => caches.match('/'))
    );
    return;
  }
  // Hashed assets + icons: cache first (immutable by name).
  if (u.pathname.startsWith('/assets/') || u.pathname.startsWith('/icon')) {
    e.respondWith(
      caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => {
        if (r.ok) { const copy = r.clone(); caches.open(C).then((c) => c.put(e.request, copy)); }
        return r;
      }))
    );
    return;
  }
  // Videos/posters: stale-while-revalidate so repeat views are instant.
  if (u.pathname.startsWith('/videos/')) {
    e.respondWith(
      caches.match(e.request).then((hit) => {
        const net = fetch(e.request).then((r) => {
          if (r.ok || r.status === 206) {
            const copy = r.clone();
            if (r.ok) caches.open(C).then((c) => c.put(e.request, copy));
          }
          return r;
        }).catch(() => hit);
        return hit || net;
      })
    );
  }
});
