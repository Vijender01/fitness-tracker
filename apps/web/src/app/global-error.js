'use client';
import { useEffect } from 'react';
import { isChunkError, recoverFromChunkError } from '../lib/chunkError';
// Root-layout error boundary. Previously this only showed a manual
// "needs a refresh" screen with no recovery, so a stale-chunk crash
// after a deploy left the user stuck there while navigating.
export default function GlobalError({ error }) {
  const chunk = isChunkError(error);
  useEffect(() => {
    console.error('FitTrack global error:', error);
    if (chunk) recoverFromChunkError();
  }, [error, chunk]);
  return (
    <html lang="en"><body style={{ fontFamily: 'system-ui', padding: 32, textAlign: 'center' }}>
      <h2>{chunk ? 'Updating FitTrack…' : 'Something hiccuped'}</h2>
      <p>{chunk
        ? 'A newer version was released and this copy is out of date. Reloading for you — your data is safe.'
        : 'Something went wrong on this screen. Your data is safe — reload to continue.'}</p>
      <button onClick={() => location.reload()} style={{ padding: '14px 28px', fontSize: 17, borderRadius: 14 }}>Reload FitTrack</button>
    </body></html>
  );
}
