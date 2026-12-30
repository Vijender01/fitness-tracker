// FitTrack service worker: offline shell, network-first for API/auth.
const CACHE = 'fittrack-v2';
const SHELL = ['/', '/dashboard', '/workout', '/food', '/sources','/program','/onboarding', '/manifest.webmanifest'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL).catch(() => {})).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // API/auth: network-first, never serve stale account data.
  if (url.pathname.startsWith('/api/')) {
    e.respondWith(fetch(e.request).catch(() => new Response(JSON.stringify({ error: 'Offline' }), { status: 503, headers: { 'Content-Type': 'application/json' } })));
    return;
  }
  // Immutable Next static chunks: cache-first (instant repeat navigation).
  if (url.pathname.startsWith('/_next/static/')) {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {}); }
      return res;
    })));
    return;
  }
  // Pages: stale-while-revalidate shell, fresh copy cached for next time.
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(e.request);
    const net = fetch(e.request).then(res => { if (res.ok && url.origin === location.origin) c.put(e.request, res.clone()).catch(() => {}); return res; }).catch(() => hit || c.match('/dashboard'));
    return hit || net;
  }));
});
