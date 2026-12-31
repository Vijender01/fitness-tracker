'use client';
import { useEffect } from 'react';
// Friendly recovery instead of the raw "client-side exception" screen.
// Chunk-load errors (stale cache after a deploy) auto-reload once.
export default function ErrorPage({ error, reset }) {
  useEffect(() => {
    const msg = String((error && (error.message || error.name)) || '');
    const chunk = /chunk|loading.*(script|module)|dynamically imported|failed to fetch/i.test(msg);
    try {
      if (chunk && !sessionStorage.getItem('ft-chunk-reloaded')) {
        sessionStorage.setItem('ft-chunk-reloaded', '1');
        if ('caches' in window) caches.keys().then(ks => Promise.all(ks.map(k => caches.delete(k)))).finally(() => location.reload());
        else location.reload();
      }
    } catch {}
  }, [error]);
  return (
    <div className="card" style={{ textAlign: 'center', padding: 28 }}>
      <h2>Something hiccuped</h2>
      <p className="muted">This is usually an old cached version after an update. Your data is safe.</p>
      <button className="bigbtn" onClick={() => { try { sessionStorage.removeItem('ft-chunk-reloaded'); } catch {} location.reload(); }}>Reload FitTrack</button>
      <button className="ghost bigbtn" onClick={() => reset && reset()}>Try again without reloading</button>
    </div>
  );
}
