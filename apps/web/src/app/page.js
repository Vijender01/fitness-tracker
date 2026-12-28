'use client';import {useState,useEffect} from 'react';import {useRouter} from 'next/navigation';
export default function Home(){const r=useRouter();const[mode,setMode]=useState('login');const[f,setF]=useState({name:'',email:'',password:''});const[err,setErr]=useState('');const[google,setGoogle]=useState(false);
 useEffect(()=>{fetch('/api/auth/google?check=1').then(x=>x.json()).then(j=>setGoogle(Boolean(j.google))).catch(()=>{});
  const e=new URLSearchParams(window.location.search).get('error');if(e)setErr(e);},[]);
 async function submit(e){e.preventDefault();setErr('');
  const res=await fetch(`/api/auth/${mode}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(f)});
  const j=await res.json();if(!res.ok)return setErr(j.error||'Failed');
  r.push(j.user.profile?'/dashboard':'/onboarding');}
 return(<div><h1>FitTrack 💪</h1><p className="muted">Personalised workout, food and water tracking — with rest timers that learn from your training.</p>
 <div className="card"><div className="row"><button className={mode==='login'?'':'ghost'} onClick={()=>setMode('login')}>Login</button>
 <button className={mode==='signup'?'':'ghost'} onClick={()=>setMode('signup')}>Sign up</button></div>
 <form onSubmit={submit}>{mode==='signup'&&<input placeholder="Name" value={f.name} onChange={e=>setF({...f,name:e.target.value})} required/>}
 <input placeholder="Email" type="email" value={f.email} onChange={e=>setF({...f,email:e.target.value})} required/>
 <input placeholder="Password" type="password" value={f.password} onChange={e=>setF({...f,password:e.target.value})} required/>
 {err&&<p style={{color:'#f87171'}}>{err}</p>}<button>{mode==='login'?'Login':'Create account'}</button></form>
 {google&&<><p className="muted" style={{textAlign:'center'}}>or</p>
 <a href="/api/auth/google"><button type="button" className="ghost" style={{width:'100%'}}>Continue with Google</button></a></>}
 </div></div>);}
