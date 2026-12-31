'use client';
import { useEffect } from 'react';
import { isChunkError, recoverFromChunkError } from '../lib/chunkError';
// Friendly recovery instead of the raw "client-side exception" screen.
// Only true chunk-load errors (stale cache after a deploy) auto-reload;
// other errors get an honest retry without claiming an update happened.
export default function ErrorPage({ error, reset }) {
  const chunk = isChunkError(error);
  useEffect(() => {
    console.error('FitTrack page error:', error);
    if (chunk) recoverFromChunkError();
  }, [error, chunk]);
  return (
    <div className="card" style={{ textAlign: 'center', padding: 28 }}>
      <h2>{chunk ? 'Updating FitTrack…' : 'Something hiccuped'}</h2>
      <p className="muted">{chunk
        ? 'A newer version was released and this copy is out of date. Reloading for you — your data is safe.'
        : 'Something went wrong on this screen. Your data is safe — try again, or reload if it keeps happening.'}</p>
      <button className="bigbtn" onClick={() => location.reload()}>Reload FitTrack</button>
      {!chunk && <button className="ghost bigbtn" onClick={() => reset && reset()}>Try again without reloading</button>}
    </div>
  );
}
