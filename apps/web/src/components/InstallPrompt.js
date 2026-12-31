'use client';
import { useEffect, useState } from 'react';

// PWA install: Android/Chrome beforeinstallprompt + iOS Safari instructions.
export default function InstallPrompt() {
  const [deferred, setDeferred] = useState(null);
  const [show, setShow] = useState(false);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      const hadController = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.register('/sw.js').then(reg => {
        try { reg.update(); } catch {}
        // Re-check for updates when the app comes back to the foreground,
        // so a deploy is picked up cleanly instead of mid-navigation.
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') { try { reg.update(); } catch {} }
        });
      }).catch(() => {});
      // New service worker took over (app updated): reload so page and JS
      // chunks always come from the same version. Time-based guard (not
      // once-per-session): after many deploys in one session the old guard
      // was already consumed and later updates never reloaded, leaving a
      // stale shell that crashed on navigation.
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        try {
          const last = +sessionStorage.getItem('ft-sw-reloaded-at') || 0;
          if (hadController && Date.now() - last > 120000) {
            sessionStorage.setItem('ft-sw-reloaded-at', String(Date.now()));
            location.reload();
          }
        } catch {}
      });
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
