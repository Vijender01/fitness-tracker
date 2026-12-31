'use client';
export default function GlobalError({ error }) {
  return (
    <html lang="en"><body style={{ fontFamily: 'system-ui', padding: 32, textAlign: 'center' }}>
      <h2>FitTrack needs a refresh</h2>
      <p>An updated version was just released and this copy is out of date. Your data is safe.</p>
      <button onClick={() => location.reload()} style={{ padding: '14px 28px', fontSize: 17, borderRadius: 14 }}>Reload FitTrack</button>
    </body></html>
  );
}
