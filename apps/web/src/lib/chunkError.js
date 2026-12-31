// Precise chunk-load failure detection + one-shot auto recovery.
// A chunk error means this tab's JS references hashed files from an older
// deploy that no longer exist (stale shell after an update). Only THAT
// auto-reloads; ordinary render/API errors must not claim "app updated".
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
// Reload at most once per 2 minutes. The old guard was once per SESSION:
// after many deploys in one evening it was already consumed, so later
// crashes never recovered and the user was stuck on the error screen.
export function recoverFromChunkError() {
  try {
    const last = +sessionStorage.getItem('ft-chunk-reloaded-at') || 0;
    if (Date.now() - last < 120000) return false;
    sessionStorage.setItem('ft-chunk-reloaded-at', String(Date.now()));
  } catch {}
  const reload = () => location.reload();
  if ('caches' in window) {
    caches.keys()
      .then(ks => Promise.all(ks.map(k => caches.delete(k))))
      .catch(() => {})
      .finally(reload);
  } else reload();
  return true;
}
