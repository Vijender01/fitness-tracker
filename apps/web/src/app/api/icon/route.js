import { ImageResponse } from 'next/og';

// Original FitTrack app icon (dumbbell on Soft Modern gradient), generated
// as real PNG at 180/192/512 for PWA install + apple-touch-icon.
export function GET(req) {
  const size = [180, 192, 512].includes(+new URL(req.url).searchParams.get('size'))
    ? +new URL(req.url).searchParams.get('size') : 512;
  const u = size / 512;
  const plate = (w, h) => ({
    width: w * u, height: h * u, borderRadius: 16 * u,
    background: '#ff5c8a', border: `${Math.max(2, 6 * u)}px solid #fff`,
  });
  return new ImageResponse(
    (
      <div style={{
        width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'linear-gradient(135deg,#7c4dff,#ff5c8a)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <div style={plate(42, 170)} />
          <div style={plate(36, 120)} />
          <div style={{ width: 190 * u, height: 36 * u, borderRadius: 18 * u, background: '#fff' }} />
          <div style={plate(36, 120)} />
          <div style={plate(42, 170)} />
        </div>
      </div>
    ),
    { width: size, height: size, headers: { 'Cache-Control': 'public, max-age=31536000, immutable' } }
  );
}
