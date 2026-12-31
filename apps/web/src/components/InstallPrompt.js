'use client';
import { useEffect, useState } from 'react';

// PWA install: Android/Chrome beforeinstallprompt + iOS Safari instructions.
export default function InstallPrompt() {
  const [deferred, setDeferred] = useState(null);
  const [show, setShow] = useState(false);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    // Service worker removed (kill switch in /sw.js): unregister any
    // existing worker and clear caches so no stale shell/chunks remain.
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then(regs => regs.forEach(reg => reg.unregister())).catch(() => {});
      if ('caches' in window) caches.keys().then(ks => ks.forEach(k => caches.delete(k))).catch(() => {});
    }
    const standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
    if (standalone) return;
    try { if (localStorage.getItem('ft-install-dismissed') === '1') return; } catch {}
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const isSafari = /safari/i.test(navigator.userAgent) && !/crios|fxios/i.test(navigator.userAgent);
    if (isIos && isSafari) { setIos(true); setShow(true); }
    const onPrompt = e => { e.preventDefault(); setDeferred(e); setShow(true); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);

  if (!show) return null;
  const dismiss = () => { setShow(false); try { localStorage.setItem('ft-install-dismissed', '1'); } catch {} };
  const install = async () => {
    if (!deferred) return;
    deferred.prompt();
    const choice = await deferred.userChoice.catch(() => null);
    if (choice && choice.outcome === 'accepted') setShow(false); else dismiss();
    setDeferred(null);
  };
  return (
    <div className="card" role="dialog" aria-label="Install FitTrack" style={{ position: 'sticky', bottom: 12, zIndex: 50 }}>
      <p><b>📲 Install FitTrack</b> — add it alongside your other apps for one-tap access, full-screen, no browser bar.</p>
      {ios
        ? <p className="muted">On iPhone: tap <b>Share</b> ⬆️ in Safari, then <b>Add to Home Screen</b>, then <b>Add</b>.</p>
        : <button className="bigbtn" onClick={install}>Install app</button>}
      <button className="ghost bigbtn" onClick={dismiss}>Not now</button>
    </div>
  );
}
