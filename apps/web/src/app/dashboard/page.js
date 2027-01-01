'use client';import {useEffect,useState} from 'react';
import Why from '../../components/Why';
import MarkdownText from '../../components/MarkdownText';
import Skeleton from '../../components/Skeleton';
import {cachedJson,invalidate} from '../../lib/clientCache';
import {displayTargets,whyProtein,whyCalories,whyCarbs,whyWater,foodWarnings,waterWarning} from '../../lib/nutrition';
export default function Dashboard(){const[d,setD]=useState(null);const[w,setW]=useState('');const[review,setReview]=useState(null);const[busy,setBusy]=useState(false);const[waterBusy,setWaterBusy]=useState(false);const[waterMsg,setWaterMsg]=useState('');
 useEffect(()=>{cachedJson('/api/dashboard',{onData:j=>{if(j.error)location.href='/';else setD(j);}}).catch(()=>{});},[]);
 if(!d)return <Skeleton title="Today's progress"/>;const p=d.profile;
 if(!p)return <div className="card"><h2>Welcome!</h2><p><a href="/onboarding">Set up your personalised plan →</a></p></div>;
 const weekday=((new Date().getDay()+6)%7)+1;
 const customDay=(d.customProgram?.days||[]).find(x=>x.weekday===weekday);
 const isCustom=!!(d.customProgram&&customDay&&!customDay.isRest&&(customDay.exercises||[]).length);
 const isCustomRest=!!(d.customProgram&&customDay&&customDay.isRest);
 const day=isCustom?{title:customDay.title||d.customProgram.name,exercises:customDay.exercises}:p.plan.workout[new Date().getDay()%p.plan.workout.length];
 const pct=(v,t)=>Math.min(100,Math.round(v/t*100));
 async function addWater(ml,confirm=false){if(waterBusy)return;setWaterBusy(true);setWaterMsg('');
  try{const r=await fetch('/api/water',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ml,confirm})});const j=await r.json();
  if(j.needsConfirm){setWaterBusy(false);if(window.confirm(j.message))return addWater(ml,true);setWaterMsg('Not logged — good call. Sip to thirst.');return;}
  if(!r.ok){setWaterMsg(j.error||'Could not log water.');if(j.waterMl!=null)setD(x=>({...x,waterMl:j.waterMl}));return;}
  invalidate('/api/dashboard');setD(x=>({...x,waterMl:j.waterMl}));if(j.warning)setWaterMsg(j.warning.text);
  }catch{setWaterMsg('Could not log water — check connection and try once.');}finally{setWaterBusy(false);}}
 async function weekly(){setBusy(true);const r=await fetch('/api/ai/weekly-review',{method:'POST'});const j=await r.json();setReview(j);setD({...d,ai:j.ai||d.ai});setBusy(false);}
 async function addWeight(){await fetch('/api/weight',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({weightKg:w})});location.reload();}
 const t=displayTargets(p);const warnings=foodWarnings({protein:d.protein,carbs:d.carbs??null},p);
 const goalPct=Math.round((pct(d.calories,p.calories)+pct(d.protein,t.proteinG)+pct(d.waterMl,p.waterMl))/3);
 return(<div><p className="eyebrow" style={{marginBottom:0}}>Hello 👋 · Today</p><h1 style={{marginTop:4}}>Today's <em>progress</em></h1>
 <div className="card"><div className="ringwrap"><div className="ring" style={{background:`conic-gradient(var(--accent) ${goalPct}%, var(--ring-track) 0)`}}><div className="ringinner">{goalPct}%</div></div>
 <div><span className="pill">Daily goal</span><p className="muted">Calories, protein and water combined.<br/>Keep going — small steps daily 💪</p></div></div></div>
 <div className="grid">
  <div className="card"><div className="muted">Calories<Why content={whyCalories(p)}/></div><div className="big">{d.calories} / {p.calories}</div><div className="bar"><div style={{width:pct(d.calories,p.calories)+'%'}}/></div></div>
  <div className="card"><div className="muted">Protein<Why content={whyProtein(p)}/></div><div className="big">{d.protein}g / {t.proteinG}g</div><div className="bar"><div style={{width:pct(d.protein,t.proteinG)+'%'}}/></div></div>
  <div className="card"><div className="muted">Carbs{t.carbsEstimated?' (est.)':''}<Why content={whyCarbs(p)}/></div><div className="big">{d.carbs??'—'}g / {t.carbsG}g</div><div className="bar"><div style={{width:pct(d.carbs||0,t.carbsG)+'%'}}/></div>{d.carbs==null&&<p className="muted" style={{fontSize:13}}>Log food with carbs to track this.</p>}</div>
  <div className="card"><div className="muted">Water<Why content={whyWater(p)}/></div><div className="big">{(d.waterMl/1000).toFixed(2)}L / {(p.waterMl/1000).toFixed(1)}L</div><div className="bar"><div style={{width:pct(d.waterMl,p.waterMl)+'%'}}/></div>
  <div className="row"><button disabled={waterBusy} onClick={()=>addWater(250)}>+250ml</button><button className="ghost" disabled={waterBusy} onClick={()=>addWater(500)}>+500ml</button></div>
  {waterWarning(d.waterMl,p.waterMl)&&<Why label={waterWarning(d.waterMl,p.waterMl).text} content={whyWater(p)}/>}
  {waterMsg&&<p className="muted" role="alert" style={{fontSize:13}}>{waterMsg}</p>}</div>
 </div>
 {warnings.map(w=><Why key={w.kind} label={w.text} content={w.why}/>)}
 <div className="card" style={{padding:'16px 22px'}}><a href="/protein" style={{fontWeight:700}}>🥩 Protein simulator →</a><span className="muted"> Slide your intake and see how it affects muscle, recovery and your goal{t.proteinOverrideG!=null?` · your target ${t.proteinG}g (recommended ${t.recommendedProteinG}g)`:''}.</span></div>
 <div className="card hero"><span className="pill">{isCustom?`My Program · ${d.customProgram.name}`:isCustomRest?'My Program · Rest day':"Today's workout"}</span><h2> {day.title} <span className="muted">({p.workoutTime})</span></h2>
 <p className="muted" style={{fontSize:13}}>Order: big lifts first while fresh, isolation after.<Why content={{title:'Why this exercise order?',lines:['Compound lifts (squat, press, row) come first while you are fresh — they need the most strength, balance and focus, and they drive most of your progress.','Isolation work (curls, lateral raises, extensions) comes after, when the target muscle is already warm and a lighter, controlled weight is exactly right.','Returning after a break or with joint pain? The Workout page will suggest flipping this — isolation/warm-up first — and starting lighter. Your choice either way.']}}/></p>
 {day.exercises.map(e=><p key={e.name}>{e.name} — {e.sets} × {e.reps} · rest {e.restSec}s{d.recommendations?.[e.name]?` · 🎯 ${d.recommendations[e.name].weightKg} kg`:''}</p>)}
 {isCustomRest&&<p>🌙 Rest day in your program — recover, eat, sleep. Generated plan below only if you still want to train.</p>}
 <a href="/workout"><button className="bigbtn" style={{background:"#f7f1e3",color:"#16130e"}}>▶ Start Workout</button></a>
 <a href="/workout?choose=1"><button className="bigbtn" style={{background:"transparent",color:"#f7f1e3",border:"2px solid rgba(247,241,227,.65)"}}>🎯 Choose body part — train something else</button></a>
 <p style={{margin:'4px 0'}}><a href="/program" style={{color:'#f7f1e3',fontWeight:700}}>🗓️ Edit my program</a></p></div>
 <div className="card"><h2>🧠 AI Coach{d.ai?.own&&<span className="muted"> · {d.ai.provider}</span>}</h2>
 <p><a href="/settings">{d.ai?.own?'Change model':'Use your own AI account'}</a></p>
 {d.ai?.lastError&&<p style={{color:'var(--err)'}}>{d.ai.lastError} <a href="/settings">Fix in Settings</a></p>}
 {d.latestInsight?<MarkdownText text={d.latestInsight}/>:<p className="muted">Finish a workout and your coach insight will appear here.</p>}
 <button className="ghost" disabled={busy} onClick={weekly}>{busy?'Thinking…':'Weekly review'}</button>
 {review&&<MarkdownText text={review.review}/>}</div>
 <div className="card"><h2>Food plan</h2>{p.plan.meals.map(m=><p key={m.meal}><b>{m.meal}</b> <span className="muted">{m.time}</span> — {m.items}</p>)}
 <MarkdownText text={p.plan.notes}/><a href="/food"><button className="ghost">Log food</button></a></div>
 <div className="grid"><div className="card"><h2>Weight trend</h2>
 {d.weights.slice(-8).map(x=><p key={x.id}>{x.date}: {x.weightKg} kg</p>)}
 <div className="row"><input style={{width:140}} type="number" step="0.1" placeholder="kg" value={w} onChange={e=>setW(e.target.value)}/><button onClick={addWeight}>Log weight</button></div></div>
 <div className="card"><h2>Recent workouts & PRs</h2>
 {d.sessions.slice(0,5).map(s=><p key={s.id}>{new Date(s.date).toLocaleDateString()} — {s.title} ({s.sets.length} sets)</p>)}
 {Object.entries(d.prs).slice(0,6).map(([k,v])=><p key={k}>🏆 {k}: {v} kg</p>)}</div></div></div>);}
