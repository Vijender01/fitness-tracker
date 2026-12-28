'use client';import {useState,useEffect} from 'react';import {useRouter} from 'next/navigation';
export default function Home(){const r=useRouter();const[mode,setMode]=useState('login');const[f,setF]=useState({name:'',email:'',password:''});const[err,setErr]=useState('');const[google,setGoogle]=useState(false);const[info,setInfo]=useState('');const[canReset,setCanReset]=useState(false);
 useEffect(()=>{fetch('/api/auth/google?check=1').then(x=>x.json()).then(j=>setGoogle(Boolean(j.google))).catch(()=>{});
  fetch('/api/auth/forgot-password').then(x=>x.json()).then(j=>setCanReset(Boolean(j.available))).catch(()=>{});
  const e=new URLSearchParams(window.location.search).get('error');if(e)setErr(e);},[]);
 async function submit(e){e.preventDefault();setErr('');setInfo('');
  const res=await fetch(`/api/auth/${mode}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(f)});
  const j=await res.json();if(!res.ok)return setErr(j.error||'Failed');
  if(j.needsVerification){setInfo(j.message);setMode('login');return;}
  r.push(j.user.profile?'/dashboard':'/onboarding');}
 return(<div><div className="card hero"><span className="pill" style={{background:"rgba(255,255,255,.22)",color:"#fff"}}>Your AI fitness coach</span><h1>FitTrack 💪</h1><p className="muted">Personalised workout, food and water tracking — guided sets, smart rest timers and weight recommendations that learn from your training.</p></div>
 <div className="card"><div className="row"><button className={mode==='login'?'':'ghost'} onClick={()=>setMode('login')}>Login</button>
 <button className={mode==='signup'?'':'ghost'} onClick={()=>setMode('signup')}>Sign up</button></div>
 <form onSubmit={submit}>{mode==='signup'&&<input placeholder="Name" value={f.name} onChange={e=>setF({...f,name:e.target.value})} required/>}
 <input placeholder="Email" type="email" value={f.email} onChange={e=>setF({...f,email:e.target.value})} required/>
 <input placeholder="Password" type="password" value={f.password} onChange={e=>setF({...f,password:e.target.value})} required/>
 {info&&<p role="status" style={{color:'#4ade80'}}>{info}</p>}{err&&<p style={{color:'#f87171'}}>{err}</p>}<button>{mode==='login'?'Login':'Create account'}</button></form>
 {canReset&&mode==='login'&&<p><a href="/forgot-password">Forgot password?</a></p>}
 {google&&<><p className="muted" style={{textAlign:'center'}}>or</p>
 <a href="/api/auth/google"><button type="button" className="ghost" style={{width:'100%'}}>Continue with Google</button></a></>}
 </div></div>);}
