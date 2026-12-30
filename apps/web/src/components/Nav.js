'use client';
import {usePathname} from 'next/navigation';
const TOP=[['/dashboard','🏠','Home'],['/workout','💪','Workout'],['/program','🗓️','My Program'],['/food','🍽️','Food'],['/onboarding','📋','Plan'],['/sources','🛡️','Sources']];
const BOTTOM=[['/dashboard','🏠','Home'],['/workout','💪','Workout'],['/program','🗓️','Program'],['/food','🍽️','Food'],['/onboarding','📋','Plan']];
export function TopNav(){const p=usePathname();return(<nav aria-label="Main">{TOP.map(([h,,l])=><a key={h} href={h} className={p===h?'navactive':''} aria-current={p===h?'page':undefined}>{l==='Home'?'Dashboard':l}</a>)}</nav>);}
export function BottomNav(){const p=usePathname();return(<nav className="bottomnav" aria-label="Main">{BOTTOM.map(([h,i,l])=><a key={h} href={h} className={p===h?'navactive':''} aria-current={p===h?'page':undefined}><b aria-hidden="true">{i}</b>{l}</a>)}</nav>);}
