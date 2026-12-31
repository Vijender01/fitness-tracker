// Precise chunk-load failure detection, client-error reporting and
// one-shot auto recovery. A chunk error means this tab's JS references
// hashed files from an older deploy that no longer exist (deploy skew /
// stale shell after an update).
export function isChunkError(error) {
  if (!error) return false;
  const name = String(error.name || '');
  const msg = String(error.message || error || '');
  return name === 'ChunkLoadError'
    || /loading chunk .+ failed/i.test(msg)
    || /failed to load chunk/i.test(msg)
    || /error loading dynamically imported module/i.test(msg)
    || /importing a module script failed/i.test(msg);
}
// Send the real error to the server log so crashes are diagnosable
// instead of guessed at. Fire-and-forget, never throws.
export function reportClientError(error, where) {
  try {
    const body = JSON.stringify({
      where: where || '',
      name: String((error && error.name) || ''),
      message: String((error && error.message) || error || '').slice(0, 500),
      stack: String((error && error.stack) || '').slice(0, 1500),
      digest: String((error && error.digest) || ''),
      path: location.pathname,
      ua: navigator.userAgent.slice(0, 300),
      standalone: !!(window.matchMedia && window.matchMedia('(display-mode: standalone)').matches),
      swController: !!('serviceWorker' in navigator && navigator.serviceWorker.controller),
    });
    if (navigator.sendBeacon) navigator.sendBeacon('/api/client-error', new Blob([body], { type: 'application/json' }));
    else fetch('/api/client-error', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {});
  } catch {}
}
// Reload at most once per 30s. Unregister service workers and clear
// caches first so the reload cannot be served the same stale shell.
export function recoverFromChunkError() {
  try {
    const last = +sessionStorage.getItem('ft-chunk-reloaded-at') || 0;
    if (Date.now() - last < 30000) return false;
    sessionStorage.setItem('ft-chunk-reloaded-at', String(Date.now()));
  } catch {}
  const reload = () => location.reload();
  const jobs = [];
  try {
    if ('serviceWorker' in navigator) jobs.push(navigator.serviceWorker.getRegistrations().then(rs => Promise.all(rs.map(r => r.unregister()))).catch(() => {}));
    if ('caches' in window) jobs.push(caches.keys().then(ks => Promise.all(ks.map(k => caches.delete(k)))).catch(() => {}));
  } catch {}
  Promise.all(jobs).catch(() => {}).finally(reload);
  setTimeout(reload, 1500);
  return true;
}
