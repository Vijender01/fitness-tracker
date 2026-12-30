'use client';
import { useState } from 'react';
// Small "Why?" button + bottom sheet. Nothing is expanded by default;
// the explanation (calculation + plain trainer reasoning) opens on tap.
export default function Why({ content, label = 'Why?' }) {
  const [open, setOpen] = useState(false);
  if (!content) return null;
  return (<>
    <button type="button" className={label.length>10?"warnline":"whybtn"} aria-label={content.title || label}
      onClick={e => { e.preventDefault(); e.stopPropagation(); setOpen(true); }}>{label}</button>
    {open && (<div className="sheetwrap" role="dialog" aria-modal="true" aria-label={content.title}
      onClick={() => setOpen(false)}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="sheetgrab" />
        <h3 style={{ margin: '4px 0 10px' }}>{content.title}</h3>
        {(content.lines || []).map((l, i) => <p key={i} style={{ margin: '8px 0' }}>{l}</p>)}
        <p className="muted" style={{ fontSize: 13 }}>Rule-based from your numbers — <a href="/sources">sources &amp; evidence bounds</a>. General fitness guidance, not medical advice.</p>
        <button type="button" className="bigbtn" onClick={() => setOpen(false)}>Got it</button>
      </div>
    </div>)}
  </>);
}
