// FitTrack service worker KILL SWITCH.
// Repeated stale-chunk crashes on iPhone PWA after deploys: caching is
// removed entirely. On activate: clear ALL caches, unregister, reload
// clients once so they run with no service worker at all.
self.addEventListener('install', e => { e.waitUntil(self.skipWaiting()); });
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    try { const ks = await caches.keys(); await Promise.all(ks.map(k => caches.delete(k))); } catch {}
    try { await self.registration.unregister(); } catch {}
    const clients = await self.clients.matchAll({ type: 'window' });
    clients.forEach(c => { try { c.navigate(c.url); } catch {} });
  })());
});
// No fetch handler: every request goes straight to the network.
