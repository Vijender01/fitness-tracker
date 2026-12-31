'use client';
import {usePathname} from 'next/navigation';
// Plain <a> full-page navigation on purpose. Client-side RSC navigation
// (next/link, PR #18) crashes on the installed iPhone PWA after deploys:
// the in-memory webpack runtime from the old deploy cannot load chunks
// referenced by the new deploy's RSC payload (deploy skew), and a stale
// service-worker shell makes it repeat on every screen. Full-page loads
// always fetch matching HTML + chunks from the same deploy. This was the
// pre-PR18 behaviour and it worked.
const TOP=[['/dashboard','\U0001f3e0','Home'],['/workout','\U0001f4aa','Workout'],['/program','\U0001f5d3\ufe0f','My Program'],['/food','\U0001f37d\ufe0f','Food'],['/onboarding','\U0001f4cb','Plan'],['/sources','\U0001f6e1\ufe0f','Sources']];
const BOTTOM=[['/dashboard','\U0001f3e0','Home'],['/workout','\U0001f4aa','Workout'],['/program','\U0001f5d3\ufe0f','Program'],['/food','\U0001f37d\ufe0f','Food'],['/onboarding','\U0001f4cb','Plan']];
export function TopNav(){const p=usePathname();return(<nav aria-label="Main">{TOP.map(([h,,l])=><a key={h} href={h} className={p===h?'navactive':''} aria-current={p===h?'page':undefined}>{l==='Home'?'Dashboard':l}</a>)}</nav>);}
export function BottomNav(){const p=usePathname();return(<nav className="bottomnav" aria-label="Main">{BOTTOM.map(([h,i,l])=><a key={h} href={h} className={p===h?'navactive':''} aria-current={p===h?'page':undefined}><b aria-hidden="true">{i}</b>{l}</a>)}</nav>);}
