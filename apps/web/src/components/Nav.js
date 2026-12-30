'use client';
import {usePathname} from 'next/navigation';
const LINKS=[['/dashboard','🏠','Home'],['/workout','💪','Workout'],['/food','🍽️','Food'],['/onboarding','📋','Plan'],['/sources','🛡️','Sources']];
export function TopNav(){const p=usePathname();return(<nav aria-label="Main">{LINKS.map(([h,,l])=><a key={h} href={h} className={p===h?'navactive':''} aria-current={p===h?'page':undefined}>{l==='Home'?'Dashboard':l}</a>)}</nav>);}
export function BottomNav(){const p=usePathname();return(<nav className="bottomnav" aria-label="Main">{LINKS.map(([h,i,l])=><a key={h} href={h} className={p===h?'navactive':''} aria-current={p===h?'page':undefined}><b aria-hidden="true">{i}</b>{l}</a>)}</nav>);}
