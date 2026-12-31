'use client';
import {useEffect,useMemo,useState} from 'react';

function ago(iso){
  if(!iso)return 'Never';
  const s=Math.max(0,(Date.now()-Date.parse(iso))/1000);
  if(s<120)return 'Just now';
  if(s<3600)return Math.floor(s/60)+' min ago';
  if(s<86400)return Math.floor(s/3600)+' hr ago';
  const d=Math.floor(s/86400);
  if(d<30)return d+(d===1?' day ago':' days ago');
  return new Date(iso).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
}
const fmtDate=iso=>iso?new Date(iso).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}):'—';

export default function AdminPage(){
  const [data,setData]=useState(null);
  const [error,setError]=useState('');
  const [query,setQuery]=useState('');
  const [sort,setSort]=useState('lastActive');
  const [busyId,setBusyId]=useState('');

  async function load(){
    try{
      const r=await fetch('/api/admin/users',{cache:'no-store'});
      const j=await r.json();
      if(!r.ok){setError(r.status===403?'This page is only for the admin account. Log in as the admin to view it.':(j.error||'Could not load users'));return;}
      setData(j);
    }catch{setError('Could not load users. Check your connection and refresh.');}
  }
  useEffect(()=>{load();},[]);

  async function toggle(u){
    const verb=u.isActive?'Deactivate':'Activate';
    if(!confirm(`${verb} ${u.name} (${u.email})?${u.isActive?' They will be blocked from logging in. Their data stays safe and you can reactivate anytime.':''}`))return;
    setBusyId(u.id);
    try{
      const r=await fetch('/api/admin/users',{method:'PATCH',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({userId:u.id,isActive:!u.isActive})});
      const j=await r.json();
      if(!r.ok){alert(j.error||'Could not update user');}
      else await load();
    }catch{alert('Could not update user. Check your connection.');}
    setBusyId('');
  }

  const users=useMemo(()=>{
    if(!data)return[];
    const q=query.trim().toLowerCase();
    const list=data.users.filter(u=>!q||u.name.toLowerCase().includes(q)||u.email.toLowerCase().includes(q));
    const by={
      lastActive:(a,b)=>(b.lastActiveAt?Date.parse(b.lastActiveAt):0)-(a.lastActiveAt?Date.parse(a.lastActiveAt):0),
      joined:(a,b)=>Date.parse(b.joinedAt)-Date.parse(a.joinedAt),
      name:(a,b)=>a.name.localeCompare(b.name),
      workouts:(a,b)=>b.workouts-a.workouts,
    };
    return [...list].sort(by[sort]||by.lastActive);
  },[data,query,sort]);

  if(error)return(<div className="card"><h1>Admin</h1><p className="muted">{error}</p>
    <p><a href="/dashboard">← Back to dashboard</a></p></div>);
  if(!data)return(<div><h1>Admin</h1><div className="sk sk-title"/><div className="sk skcard"/><div className="sk skcard"/></div>);

  const s=data.stats;
  const cards=[
    ['Total users',s.totalUsers],['Active today',s.activeToday],
    ['Active · 7 days',s.active7d],['Active · 30 days',s.active30d],
    ['New signups · 7 days',s.newSignups7d],['Deactivated',s.deactivatedUsers],
    ['Total workouts',s.totalWorkouts],['Total food logs',s.totalFoodLogs],
  ];
  return(<div>
    <h1>Admin panel</h1>
    <p className="muted">Who is using FitTrack, when they were last active, and account activation.</p>
    <div className="grid" style={{gridTemplateColumns:'repeat(auto-fit,minmax(140px,1fr))'}}>
      {cards.map(([label,value])=>(
        <div className="card" key={label} style={{padding:16}}>
          <div className="big">{value}</div><div className="muted" style={{fontSize:13,fontWeight:700}}>{label}</div>
        </div>))}
    </div>

    <div className="card">
      <div className="row" style={{justifyContent:'space-between'}}>
        <h2 style={{margin:0}}>Users ({users.length})</h2>
        <button className="ghost" onClick={load}>Refresh</button>
      </div>
      <input placeholder="Search name or email…" value={query} onChange={e=>setQuery(e.target.value)} aria-label="Search users"/>
      <label>Sort by
        <select value={sort} onChange={e=>setSort(e.target.value)}>
          <option value="lastActive">Last active</option>
          <option value="joined">Recently joined</option>
          <option value="name">Name</option>
          <option value="workouts">Most workouts</option>
        </select>
      </label>
      {users.length===0&&<p className="muted">No users match your search.</p>}
      {users.map(u=>(
        <div key={u.id} style={{borderTop:'1px solid var(--border)',padding:'14px 0'}}>
          <div className="row" style={{justifyContent:'space-between',alignItems:'flex-start'}}>
            <div style={{minWidth:0}}>
              <div style={{fontWeight:900}}>{u.name}{u.isAdmin&&<span className="pill" style={{marginLeft:8}}>Admin</span>}
                {!u.isActive&&<span className="pill" style={{marginLeft:8}}>Deactivated</span>}</div>
              <div className="muted" style={{fontSize:14,wordBreak:'break-all'}}>{u.email}</div>
            </div>
            {!u.isAdmin&&(
              <button className={u.isActive?'ghost':''} disabled={busyId===u.id} onClick={()=>toggle(u)}>
                {busyId===u.id?'Saving…':u.isActive?'Deactivate':'Activate'}
              </button>)}
          </div>
          <div className="muted" style={{fontSize:14,marginTop:6}}>
            Last active: <b style={{color:'var(--text)'}}>{ago(u.lastActiveAt)}</b>
            {u.lastActiveSource&&u.lastActiveSource!=='tracked'&&<> ({u.lastActiveSource})</>}
            {' · '}Joined {fmtDate(u.joinedAt)}
            {' · '}{u.workouts} workouts{' · '}{u.foodLogs} food logs
            {u.goal&&<>{' · '}Goal: {u.goal}</>}
            {u.gymDays!=null&&<>{' · '}{u.gymDays} gym days/wk</>}
          </div>
        </div>))}
      <p className="muted" style={{fontSize:13}}>
        Last-active tracking starts from this update; earlier activity is inferred from each user’s latest workout/food/water log and labelled.
        Deactivating blocks login but keeps all data, and can be reversed anytime.
      </p>
    </div>
  </div>);
}
