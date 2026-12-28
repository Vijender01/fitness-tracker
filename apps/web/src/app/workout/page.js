'use client';import {useEffect,useMemo,useRef,useState} from 'react';

function targetReps(range){const m=String(range).match(/(\d+)\s*-\s*(\d+)/);return m?Math.round((+m[1]+ +m[2])/2):(parseInt(range)||10);}
const fmt=s=>`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;

export default function Workout(){
 const[day,setDay]=useState(null);const[history,setHistory]=useState({});const[prs,setPrs]=useState({});const[recs,setRecs]=useState({});
 const[phase,setPhase]=useState('ready'); // ready | active | rest | saving | done
 const[step,setStep]=useState(0);const[logged,setLogged]=useState([]);
 const[weight,setWeight]=useState('');const[reps,setReps]=useState('');
 const[timer,setTimer]=useState(0);const[restTotal,setRestTotal]=useState(90);
 const[startedAt,setStartedAt]=useState(null);const[summary,setSummary]=useState(null);const[msg,setMsg]=useState('');
 const iv=useRef(null);

 const steps=useMemo(()=>{if(!day)return[];const out=[];
   day.exercises.forEach((e,ei)=>{for(let s=1;s<=e.sets;s++)out.push({exercise:e.name,exerciseIdx:ei,setNo:s,setsTotal:e.sets,target:e.reps,restSec:e.restSec});});
   return out;},[day]);
 const cur=steps[step];const next=steps[step+1];

 useEffect(()=>{fetch('/api/dashboard').then(r=>r.json()).then(j=>{
   if(j.error)return location.href='/';if(!j.profile)return location.href='/onboarding';
   const d=j.profile.plan.workout[new Date().getDay()%j.profile.plan.workout.length];setDay(d);setPrs(j.prs||{});setRecs(j.recommendations||{});
   // last performance per exercise+set from most recent sessions
   const h={};(j.sessions||[]).forEach(s=>s.sets.forEach(x=>{const k=`${x.exercise}#${x.setNo}`;if(!h[k])h[k]={weightKg:x.weightKg,reps:x.reps};}));
   setHistory(h);});},[]);
 useEffect(()=>()=>clearInterval(iv.current),[]);

 function prefill(st){const last=history[`${st.exercise}#${st.setNo}`]||history[`${st.exercise}#1`];
   const rec=recs[st.exercise];
   setWeight(rec?String(rec.weightKg):last&&last.weightKg?String(last.weightKg):'');
   setReps(String(last&&last.reps?last.reps:targetReps(st.target)));}
 function start(){setLogged([]);setStep(0);setStartedAt(Date.now());setSummary(null);setMsg('');
   if(steps[0])prefill(steps[0]);setPhase('active');}
 function startRest(sec){setRestTotal(sec);setTimer(sec);setPhase('rest');clearInterval(iv.current);
   iv.current=setInterval(()=>setTimer(t=>{if(t<=1){clearInterval(iv.current);try{navigator.vibrate&&navigator.vibrate([200,100,200]);}catch{}advance();return 0;}return t-1;}),1000);}
 function advance(){clearInterval(iv.current);setTimer(0);
   if(next){setStep(step+1);prefill(next);setPhase('active');}else finish(logged);}
 function logSet(){if(!cur)return;const entry={exercise:cur.exercise,setNo:cur.setNo,reps:+reps||0,weightKg:+weight||0,restSec:cur.restSec};
   if(entry.reps<=0){setMsg('Enter reps done first');return;}setMsg('');
   const all=[...logged,entry];setLogged(all);
   if(next)startRest(cur.restSec);else finish(all);}
 function skipExercise(){if(!cur)return;const idx=steps.findIndex((s,i)=>i>step&&s.exerciseIdx!==cur.exerciseIdx);
   clearInterval(iv.current);setTimer(0);
   if(idx===-1){finish(logged);}else{setStep(idx);prefill(steps[idx]);setPhase('active');}}
 async function finish(all){clearInterval(iv.current);setTimer(0);
   if(!all.length){setPhase('ready');setMsg('No sets logged yet');return;}
   setPhase('saving');
   const durationMin=startedAt?Math.max(1,Math.round((Date.now()-startedAt)/60000)):0;
   const res=await fetch('/api/workouts',{method:'POST',headers:{'Content-Type':'application/json'},
     body:JSON.stringify({title:day.title,durationMin,sets:all})});
   const j=await res.json();
   if(!res.ok){setMsg(j.error||'Save failed — tap Finish to retry');setPhase('active');return;}
   const volume=all.reduce((a,s)=>a+s.reps*s.weightKg,0);
   const newPrs=all.filter(s=>s.weightKg>0&&s.weightKg>(prs[s.exercise]||0))
     .filter((s,i,a)=>a.findIndex(x=>x.exercise===s.exercise)===i)
     .map(s=>({exercise:s.exercise,weightKg:Math.max(...all.filter(x=>x.exercise===s.exercise).map(x=>x.weightKg))}));
   setSummary({sets:all.length,exercises:new Set(all.map(s=>s.exercise)).size,volume,durationMin,newPrs,all,
     insight:j.insight,insightSource:j.insightSource,similarCount:j.similarCount});
   setPhase('done');}

 if(!day)return <p>Loading…</p>;

 if(phase==='ready')return(<div>
   <h1>{day.title}</h1><p className="muted">Guided mode — I’ll tell you each exercise, set and reps, and time your rest.</p>
   <div className="card">{day.exercises.map((e,i)=><p key={e.name}><b>{i+1}. {e.name}</b> <span className="muted">{e.sets} sets × {e.reps} reps · rest {e.restSec}s{prs[e.name]?` · PR ${prs[e.name]} kg`:''}{recs[e.name]?` · Recommended ${recs[e.name].weightKg} kg (${recs[e.name].basis})`:''}</span></p>)}
   <p className="muted">{steps.length} sets total</p></div>
   {msg&&<p>{msg}</p>}
   <button className="bigbtn" onClick={start}>▶ Start Workout</button></div>);

 if(phase==='done'&&summary)return(<div>
   <h1>🎉 Workout complete!</h1>
   <div className="card"><div className="big">{summary.sets} sets</div>
   <p>{summary.exercises} exercises · {summary.durationMin} min · total volume {Math.round(summary.volume).toLocaleString()} kg</p>
   {summary.newPrs.map(p=><p key={p.exercise}>🏆 New PR — {p.exercise}: {p.weightKg} kg</p>)}
   {summary.all.map((s,i)=><p key={i} className="muted">{s.exercise} · set {s.setNo} — {s.weightKg} kg × {s.reps}</p>)}</div>
   {summary.insight&&<div className="card"><h3>🧠 Coach insight <span className="muted">({summary.insightSource==='llm'?'AI':'rule-based'})</span></h3><p>{summary.insight}</p>
   <p className="muted">Saved to vector memory{summary.similarCount?` · ${summary.similarCount} similar past session(s) recalled`:''}</p></div>}
   <a href="/dashboard"><button className="bigbtn">Back to dashboard</button></a>
   <button className="ghost bigbtn" onClick={()=>setPhase('ready')}>Do it again</button></div>);

 if(phase==='rest')return(<div>
   <p className="muted" style={{textAlign:'center'}}>Exercise {cur.exerciseIdx+1}/{day.exercises.length} · {logged.length}/{steps.length} sets done</p>
   <div className="bar"><div style={{width:(logged.length/steps.length*100)+'%'}}/></div>
   <div className="card" style={{textAlign:'center'}}><div className="muted">😮‍💨 Rest — breathe</div>
   <div className="timer huge">{fmt(timer)}</div>
   <div className="bar"><div style={{width:(restTotal?timer/restTotal*100:0)+'%'}}/></div>
   {next&&<p>Next up: <b>{next.exercise}</b> — set {next.setNo}/{next.setsTotal}, target {next.target} reps</p>}
   <div className="row" style={{justifyContent:'center'}}>
     <button className="bigbtn half" onClick={()=>{setTimer(t=>t+30);setRestTotal(t=>t+30);}}>+30s</button>
     <button className="bigbtn half" onClick={advance}>Skip rest ▶</button></div></div>
   <button className="ghost" onClick={()=>finish(logged)}>End workout & save</button></div>);

 // active / saving
 const last=cur?history[`${cur.exercise}#${cur.setNo}`]:null;
 return(<div>
   <p className="muted">Exercise {cur.exerciseIdx+1}/{day.exercises.length} · Set {cur.setNo}/{cur.setsTotal} · {logged.length}/{steps.length} sets done</p>
   <div className="bar"><div style={{width:(logged.length/steps.length*100)+'%'}}/></div>
   <div className="card" style={{textAlign:'center'}}>
     <div className="muted">Now do</div><h1 style={{margin:'6px 0'}}>{cur.exercise}</h1>
     <div className="big">Set {cur.setNo} · {cur.target} reps</div>
     {recs[cur.exercise]
       ?<p>🎯 <b>Recommended: {recs[cur.exercise].weightKg} kg</b> <span className="muted">({recs[cur.exercise].basis}; avg {recs[cur.exercise].avgReps} reps — {recs[cur.exercise].why})</span></p>
       :<p className="muted">{last?`Last time: ${last.weightKg} kg × ${last.reps} (no recommendation yet — need past sets)`:prs[cur.exercise]?`Your PR: ${prs[cur.exercise]} kg (fallback — no recent sets)`:'First time — pick a weight you can control, 1–2 reps in reserve'}</p>}
     <div className="stepper"><span>Weight (kg)</span>
       <button className="ghost step" onClick={()=>setWeight(String(Math.max(0,(+weight||0)-2.5)))}>−</button>
       <input type="number" inputMode="decimal" value={weight} onChange={e=>setWeight(e.target.value)} placeholder="kg"/>
       <button className="ghost step" onClick={()=>setWeight(String((+weight||0)+2.5))}>+</button></div>
     <div className="stepper"><span>Reps done</span>
       <button className="ghost step" onClick={()=>setReps(String(Math.max(0,(+reps||0)-1)))}>−</button>
       <input type="number" inputMode="numeric" value={reps} onChange={e=>setReps(e.target.value)} placeholder="reps"/>
       <button className="ghost step" onClick={()=>setReps(String((+reps||0)+1))}>+</button></div>
     {msg&&<p>{msg}</p>}
     <button className="bigbtn" disabled={phase==='saving'} onClick={logSet}>{phase==='saving'?'Saving…':next?'✓ Log set — start rest':'✓ Log final set & finish'}</button>
   </div>
   <div className="row" style={{justifyContent:'space-between'}}>
     <button className="ghost" onClick={skipExercise}>Skip exercise</button>
     <button className="ghost" onClick={()=>finish(logged)}>End & save</button></div>
   {logged.length>0&&<div className="card"><h3>Done so far</h3>
     {logged.map((s,i)=><p key={i} className="muted">✓ {s.exercise} set {s.setNo} — {s.weightKg} kg × {s.reps}</p>)}</div>}
 </div>);}
