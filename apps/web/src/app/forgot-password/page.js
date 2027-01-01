'use client';import {useState} from 'react';
export default function ForgotPassword(){
  const[email,setEmail]=useState('');const[res,setRes]=useState(null);const[busy,setBusy]=useState(false);
  async function submit(e){e.preventDefault();setBusy(true);setRes(null);
    try{const r=await fetch('/api/auth/forgot-password',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email})});setRes(await r.json());}
    catch{setRes({error:'Could not reach the server.'});}
    setBusy(false);}
  return(<div><h1>Forgot password</h1><div className="card"><p className="muted">Enter your email and we will send you a link to choose a new password.</p>
  <form onSubmit={submit}><label htmlFor="email">Email</label><input id="email" type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} required/>
  <button disabled={busy}>{busy?'Sending…':'Send reset link'}</button></form>
  {res&&<p role="status" style={{color:res.error?'var(--err)':'var(--ok)'}}>{res.error||res.message}</p>}
  <p><a href="/">Back to login</a></p></div></div>);
}
