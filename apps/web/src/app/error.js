'use client';
import { useEffect } from 'react';
import { isChunkError, recoverFromChunkError, reportClientError } from '../lib/chunkError';
export default function ErrorPage({ error, reset }) {
  const chunk = isChunkError(error);
  useEffect(() => {
    console.error('FitTrack page error:', error);
    reportClientError(error, 'error-boundary');
    if (chunk) recoverFromChunkError();
  }, [error, chunk]);
  return (
    <div className="card" style={{ textAlign: 'center', padding: 28 }}>
      <h2>{chunk ? 'Updating FitTrack\u2026' : 'Something hiccuped'}</h2>
      <p className="muted">{chunk
        ? 'A newer version was released and this copy is out of date. Reloading for you \u2014 your data is safe.'
        : 'Something went wrong on this screen. Your data is safe \u2014 try again, or reload if it keeps happening.'}</p>
      <button className="bigbtn" onClick={() => recoverFromChunkError() || location.reload()}>Reload FitTrack</button>
      {!chunk && <button className="ghost bigbtn" onClick={() => reset && reset()}>Try again without reloading</button>}
    </div>
  );
}
