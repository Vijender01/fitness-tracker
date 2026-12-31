// FitTrack service worker v4.
// IMPORTANT: never cache HTML pages or Next.js RSC payloads. Serving a stale
// page shell after a deploy makes it reference JS chunks that no longer exist,
// which crashes React with "a client-side exception has occurred".
// Only immutable static assets are cached; everything else is network-first.
const CACHE = 'fittrack-v4';
self.addEventListener('install', e => { e.waitUntil(self.skipWaiting()); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.startsWith('/api/')) {
    e.respondWith(fetch(e.request).catch(() => new Response(JSON.stringify({ error: 'Offline' }), { status: 503, headers: { 'Content-Type': 'application/json' } })));
    return;
  }
  if (url.pathname.startsWith('/_next/static/')) {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).catch(() => fetch(e.request)).then(res => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {}); }
      return res;
    })));
    return;
  }
  // Navigations, RSC payloads, everything else: network-first, never cached.
  e.respondWith(fetch(e.request).catch(() => {
    if (e.request.mode === 'navigate') {
      return new Response('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font-family:system-ui;padding:32px;text-align:center"><h2>FitTrack</h2><p>You appear to be offline. Reconnect and tap below.</p><button onclick="location.reload()" style="padding:14px 28px;font-size:17px;border-radius:14px">Reload</button></body>', { headers: { 'Content-Type': 'text/html' } });
    }
    return new Response('', { status: 503 });
  }));
});
