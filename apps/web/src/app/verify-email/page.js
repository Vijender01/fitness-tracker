'use client';import {useState} from 'react';import useLinkToken from '@/components/useLinkToken';
export default function VerifyEmail(){
  const token=useLinkToken();const[pw,setPw]=useState('');const[err,setErr]=useState('');const[busy,setBusy]=useState(false);
  async function submit(e){e.preventDefault();setErr('');setBusy(true);
    try{const r=await fetch('/api/auth/verify-email',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token,password:pw})});
      const j=await r.json();if(r.ok){location.href=j.user.profile?'/dashboard':'/onboarding';return;}setErr(j.error);}
    catch{setErr('Could not reach the server.');}
    setBusy(false);}
  if(token===null)return null;
  return(<div><h1>Confirm your email</h1><div className="card">
  {!token?<p>This link is incomplete. Open the link in your email again.</p>:<form onSubmit={submit}>
    <label htmlFor="pw">Enter your FitTrack password to finish</label><input id="pw" type="password" autoComplete="current-password" value={pw} onChange={e=>setPw(e.target.value)} required/>
    <button disabled={busy}>{busy?'Confirming…':'Confirm and log in'}</button></form>}
  {err&&<p role="alert" style={{color:'var(--err)'}}>{err}</p>}
  <p><a href="/forgot-password">Forgot password?</a> · <a href="/">Back to login</a></p></div></div>);
}
