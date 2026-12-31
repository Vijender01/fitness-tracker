'use client';import {useEffect,useState} from 'react';import {usePathname} from 'next/navigation';
// Header button: Login when signed out, Logout when signed in.
export default function AuthButton(){
  const path=usePathname();
  const[user,setUser]=useState(undefined);const[busy,setBusy]=useState(false);
  // Re-check on navigation: logging in moves to another page without a full reload.
  useEffect(()=>{let current=true;
    fetch('/api/auth/me',{cache:'no-store'}).then(r=>r.json()).then(j=>{if(current)setUser(j.user);}).catch(()=>{});
    return()=>{current=false;};
  },[path]);
  async function logout(){
    setBusy(true);
    try{const r=await fetch('/api/auth/logout',{method:'POST'});if(r.ok){location.href='/';return;}}catch{}
    setBusy(false);
  }
  if(user===undefined)return null;
  if(!user)return <a href="/" className="authbtn">Login</a>;
  return <>{user.isAdmin&&<a href="/admin" className="authbtn" style={{marginRight:8}}>Admin</a>}<button className="authbtn" title={`Signed in as ${user.email}`} disabled={busy} onClick={logout}>{busy?'Logging out…':'Logout'}</button></>;
}
