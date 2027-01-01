'use client';import {useState} from 'react';import useLinkToken from '@/components/useLinkToken';
export default function ResetPassword(){
  const token=useLinkToken();
  const[pw,setPw]=useState('');const[again,setAgain]=useState('');const[err,setErr]=useState('');const[busy,setBusy]=useState(false);
  async function submit(e){e.preventDefault();setErr('');
    if(pw!==again)return setErr('The passwords do not match.');
    setBusy(true);
    try{const r=await fetch('/api/auth/reset-password',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token,password:pw})});
      const j=await r.json();if(r.ok){location.href=j.user.profile?'/dashboard':'/onboarding';return;}setErr(j.error);}
    catch{setErr('Could not reach the server.');}
    setBusy(false);}
  if(token===null)return null;
  return(<div><h1>Choose a new password</h1><div className="card">
  {!token?<p>This link is incomplete. Open the link in your email again.</p>:<form onSubmit={submit}>
    <label htmlFor="pw">New password (6 or more characters)</label><input id="pw" type="password" autoComplete="new-password" minLength={6} value={pw} onChange={e=>setPw(e.target.value)} required/>
    <label htmlFor="again">Repeat new password</label><input id="again" type="password" autoComplete="new-password" value={again} onChange={e=>setAgain(e.target.value)} required/>
    <p className="muted">This signs you out on all other devices.</p><button disabled={busy}>{busy?'Saving…':'Save password'}</button></form>}
  {err&&<p role="alert" style={{color:'var(--err)'}}>{err}</p>}
  <p><a href="/forgot-password">Send a new link</a></p></div></div>);
}
