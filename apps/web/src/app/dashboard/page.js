'use client';import {useEffect,useState} from 'react';
export default function Dashboard(){const[d,setD]=useState(null);const[w,setW]=useState('');const[review,setReview]=useState(null);const[busy,setBusy]=useState(false);
 useEffect(()=>{fetch('/api/dashboard').then(r=>r.json()).then(j=>{if(j.error)location.href='/';else setD(j);});},[]);
 if(!d)return <p>Loading…</p>;const p=d.profile;
 if(!p)return <div className="card"><h2>Welcome!</h2><p><a href="/onboarding">Set up your personalised plan →</a></p></div>;
 const day=p.plan.workout[new Date().getDay()%p.plan.workout.length];
 const pct=(v,t)=>Math.min(100,Math.round(v/t*100));
 async function addWater(ml){const r=await fetch('/api/water',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ml})});const j=await r.json();setD({...d,waterMl:j.waterMl});}
 async function weekly(){setBusy(true);const r=await fetch('/api/ai/weekly-review',{method:'POST'});const j=await r.json();setReview(j);setD({...d,ai:j.ai||d.ai});setBusy(false);}
 async function addWeight(){await fetch('/api/weight',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({weightKg:w})});location.reload();}
 const goalPct=Math.round((pct(d.calories,p.calories)+pct(d.protein,p.proteinG)+pct(d.waterMl,p.waterMl))/3);
 return(<div><p className="muted" style={{marginBottom:0}}>Hello 👋</p><h1 style={{marginTop:2}}>Today's progress</h1>
 <div className="card"><div className="ringwrap"><div className="ring" style={{background:`conic-gradient(var(--accent) ${goalPct}%, var(--ring-track) 0)`}}><div className="ringinner">{goalPct}%</div></div>
 <div><span className="pill">Daily goal</span><p className="muted">Calories, protein and water combined.<br/>Keep going — small steps daily 💪</p></div></div></div>
 <div className="grid">
  <div className="card"><div className="muted">Calories</div><div className="big">{d.calories} / {p.calories}</div><div className="bar"><div style={{width:pct(d.calories,p.calories)+'%'}}/></div></div>
  <div className="card"><div className="muted">Protein</div><div className="big">{d.protein}g / {p.proteinG}g</div><div className="bar"><div style={{width:pct(d.protein,p.proteinG)+'%'}}/></div></div>
  <div className="card"><div className="muted">Water</div><div className="big">{(d.waterMl/1000).toFixed(2)}L / {(p.waterMl/1000).toFixed(1)}L</div><div className="bar"><div style={{width:pct(d.waterMl,p.waterMl)+'%'}}/></div>
  <div className="row"><button onClick={()=>addWater(250)}>+250ml</button><button className="ghost" onClick={()=>addWater(500)}>+500ml</button></div></div>
 </div>
 <div className="card hero"><span className="pill" style={{background:"rgba(255,255,255,.22)",color:"#fff"}}>Today's workout</span><h2> {day.title} <span className="muted">({p.workoutTime})</span></h2>
 {day.exercises.map(e=><p key={e.name}>{e.name} — {e.sets} × {e.reps} · rest {e.restSec}s{d.recommendations?.[e.name]?` · 🎯 ${d.recommendations[e.name].weightKg} kg`:''}</p>)}
 <a href="/workout"><button className="bigbtn" style={{background:"#fff",color:"#221c35"}}>▶ Start Workout</button></a></div>
 <div className="card"><h2>🧠 AI Coach <span className="muted">({d.ai?.connected?d.ai.provider+' · '+d.ai.model:'rule-based fallback'})</span></h2>
 <p><a href="/settings">{d.ai?.own?'Change model':'Use your own AI account'}</a></p>
 {d.ai?.lastError&&<p style={{color:'#f87171'}}>{d.ai.lastError} <a href="/settings">Fix in Settings</a></p>}
 {d.latestInsight?<p>{d.latestInsight}</p>:<p className="muted">Finish a workout and your coach insight will appear here.</p>}
 <p className="muted">Vector memory: {d.memoryCount||0} memories · embeddings: {d.ai?.embeddings}</p>
 <button className="ghost" disabled={busy} onClick={weekly}>{busy?'Thinking…':'Weekly review'}</button>
 {review&&<p>{review.review} <span className="muted">({review.source})</span></p>}</div>
 <div className="card"><h2>Food plan</h2>{p.plan.meals.map(m=><p key={m.meal}><b>{m.meal}</b> <span className="muted">{m.time}</span> — {m.items}</p>)}
 <p className="muted">{p.plan.notes}</p><a href="/food"><button className="ghost">Log food</button></a></div>
 <div className="grid"><div className="card"><h2>Weight trend</h2>
 {d.weights.slice(-8).map(x=><p key={x.id}>{x.date}: {x.weightKg} kg</p>)}
 <div className="row"><input style={{width:140}} type="number" step="0.1" placeholder="kg" value={w} onChange={e=>setW(e.target.value)}/><button onClick={addWeight}>Log weight</button></div></div>
 <div className="card"><h2>Recent workouts & PRs</h2>
 {d.sessions.slice(0,5).map(s=><p key={s.id}>{new Date(s.date).toLocaleDateString()} — {s.title} ({s.sets.length} sets)</p>)}
 {Object.entries(d.prs).slice(0,6).map(([k,v])=><p key={k}>🏆 {k}: {v} kg</p>)}</div></div></div>);}
