'use client';import {useEffect,useMemo,useState} from 'react';import {useRouter} from 'next/navigation';
import Why from '../../components/Why';
import {computeTargets,whyProtein,whyCalories,whyCarbs,whyWater} from '../../lib/nutrition';
const DEFAULTS={age:25,heightCm:183,weightKg:87,goal:'muscle-gain',diet:'veg-eggs',experience:'experienced',gymDays:6,workoutTime:'7:30 PM',mealTimes:'Breakfast 8 AM, Lunch 1:30 PM, Dinner 9:30 PM',
 sex:'',muscleMassKg:'',bodyFatPct:'',trainingIntensity:'',returningAfterBreak:false,daysSinceLastWorkout:'',jointPainToday:'none'};
const fromProfile=p=>({age:p.age,heightCm:p.heightCm,weightKg:p.weightKg,goal:p.goal,diet:p.diet,experience:p.experience,
 gymDays:p.gymDays,workoutTime:p.workoutTime||DEFAULTS.workoutTime,mealTimes:p.mealTimes||DEFAULTS.mealTimes,
 sex:p.sex||'',muscleMassKg:p.muscleMassKg??'',bodyFatPct:p.bodyFatPct??'',trainingIntensity:p.trainingIntensity||'',
 returningAfterBreak:!!p.returningAfterBreak,daysSinceLastWorkout:p.daysSinceLastWorkout??'',jointPainToday:p.jointPainToday||'none'});
export default function Onboarding(){const r=useRouter();const[err,setErr]=useState('');const[msg,setMsg]=useState('');
 const[f,setF]=useState(DEFAULTS);const[loading,setLoading]=useState(true);const[saving,setSaving]=useState(false);const[exists,setExists]=useState(false);
 const set=(k,v)=>{setF(prev=>({...prev,[k]:v}));setMsg('');};
 useEffect(()=>{(async()=>{try{
   const res=await fetch('/api/onboarding');const j=await res.json().catch(()=>({}));
   if(res.status===401){r.push('/');return;}
   if(res.ok&&j.profile){setExists(true);setF(fromProfile(j.profile));}
   else if(!res.ok)setErr(j.error||'Could not load your saved plan');
 }catch(e){setErr('Could not load your saved plan');}finally{setLoading(false);}})();},[r]);
 // Live preview only — nothing recalculates/saves until you tap Save.
 const preview=useMemo(()=>{try{return computeTargets({...f,age:+f.age,heightCm:+f.heightCm,weightKg:+f.weightKg,gymDays:+f.gymDays});}catch{return null;}},[f]);
 const previewProfile=preview?{...f,age:+f.age,heightCm:+f.heightCm,weightKg:+f.weightKg,gymDays:+f.gymDays,
   calories:preview.calories,proteinG:preview.proteinG,carbsG:preview.carbsG,waterMl:preview.waterMl,proteinFormula:preview.formula}:null;
 async function submit(e){e.preventDefault();setErr('');setMsg('');setSaving(true);
  try{
   const res=await fetch('/api/onboarding',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(f)});
   const j=await res.json().catch(()=>({}));
   if(!res.ok){setErr(j.error||'Failed to save');return;}
   if(j.profile){setExists(true);setF(fromProfile(j.profile));}
   setMsg('✓ Plan saved. Your dashboard, workout and food targets now use these values.');
  }catch(e){setErr('Failed to save — check your connection and try again');}
  finally{setSaving(false);}}
 if(loading)return(<div><h1>Your personalised plan</h1><div className="card"><p>Loading your saved plan…</p></div></div>);
 const pc=preview?.formula.protein;
 return(<div><h1>Your personalised plan</h1><div className="card"><form onSubmit={submit}>
 <div className="grid"><div><label>Age</label><input type="number" value={f.age} onChange={e=>set('age',e.target.value)}/></div>
 <div><label>Sex (optional)</label><select value={f.sex} onChange={e=>set('sex',e.target.value)}><option value="">Prefer not to say</option><option value="female">Female</option><option value="male">Male</option></select></div>
 <div><label>Height (cm)</label><input type="number" value={f.heightCm} onChange={e=>set('heightCm',e.target.value)}/></div>
 <div><label>Weight (kg)</label><input type="number" step="0.1" value={f.weightKg} onChange={e=>set('weightKg',e.target.value)}/></div>
 <div><label>Goal</label><select value={f.goal} onChange={e=>set('goal',e.target.value)}><option value="muscle-gain">Build muscle & gain size</option><option value="fat-loss">Fat loss</option><option value="strength">Strength</option><option value="maintain">Maintain</option></select></div>
 <div><label>Diet</label><select value={f.diet} onChange={e=>set('diet',e.target.value)}><option value="veg">Vegetarian</option><option value="veg-eggs">Vegetarian + eggs</option><option value="non-veg">Non-vegetarian</option></select></div>
 <div><label>Experience</label><select value={f.experience} onChange={e=>set('experience',e.target.value)}><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="experienced">Experienced (2+ yrs)</option></select></div>
 <div><label>Gym days / week</label><input type="number" min="3" max="6" value={f.gymDays} onChange={e=>set('gymDays',e.target.value)}/></div>
 <div><label>Workout time</label><input value={f.workoutTime} onChange={e=>set('workoutTime',e.target.value)}/></div></div>
 <p className="muted" style={{fontSize:13,margin:'4px 0'}}>Sex only tunes estimates and defaults — protein/calorie maths, rep/rest defaults and first-time starting weights. Every exercise stays open to everyone, and your goal and history always override it.{exists&&!f.sex?' Add it anytime; nothing changes until you save.':''}</p>
 <label>Meal times</label><input value={f.mealTimes} onChange={e=>set('mealTimes',e.target.value)}/>
 <details className="trainer" open={!!(f.muscleMassKg||f.bodyFatPct||f.trainingIntensity||f.returningAfterBreak||f.daysSinceLastWorkout||f.jointPainToday!=='none')}>
  <summary>Trainer details (optional) — sharper protein &amp; gentler starts</summary>
  <div className="grid">
   <div><label>Muscle mass (kg)</label><input type="number" step="0.1" placeholder="e.g. 38" value={f.muscleMassKg} onChange={e=>set('muscleMassKg',e.target.value)}/></div>
   <div><label>Body fat %</label><input type="number" step="0.1" placeholder="e.g. 18" value={f.bodyFatPct} onChange={e=>set('bodyFatPct',e.target.value)}/></div>
   <div><label>Training intensity</label><select value={f.trainingIntensity} onChange={e=>set('trainingIntensity',e.target.value)}>
     <option value="">Auto from gym days</option><option value="moderate">Moderate</option><option value="regular">4-5 days / week</option><option value="intense">6 days intense</option></select></div>
   <div><label>Joint pain today</label><select value={f.jointPainToday} onChange={e=>set('jointPainToday',e.target.value)}>
     <option value="none">None</option><option value="knee">Knee</option><option value="shoulder">Shoulder</option><option value="back">Back</option></select></div>
   <div><label>Days since last workout</label><input type="number" min="0" placeholder="e.g. 10" value={f.daysSinceLastWorkout} onChange={e=>set('daysSinceLastWorkout',e.target.value)}/></div>
  </div>
  <label className="checkrow"><input type="checkbox" checked={f.returningAfterBreak} onChange={e=>set('returningAfterBreak',e.target.checked)}/> Returning after a break</label>
  <p className="muted" style={{fontSize:13,margin:'4px 0'}}>All optional. Muscle mass/body fat sharpen your protein target; break/pain makes the guided workout suggest a gentler start. Nothing changes until you save.</p>
 </details>
 {preview&&previewProfile&&<div className="card" style={{margin:'10px 0'}}>
  <p style={{margin:'4px 0'}}><b>Protein {preview.proteinG}g/day</b>
   <span className="muted"> · range {pc.rangeLo===pc.rangeHi?`${pc.rangeLo}g`:`${pc.rangeLo}-${pc.rangeHi}g`} ({pc.baseLabel} {pc.multiplierLabel}){pc.estimated?' · estimate':''}</span>
   <Why content={whyProtein(previewProfile)}/></p>
  <p style={{margin:'4px 0'}}><b>{preview.calories} kcal</b><Why content={whyCalories(previewProfile)}/>
   {' · '}<b>Carbs {preview.carbsG}g</b><Why content={whyCarbs(previewProfile)}/>
   {' · '}<b>Water {(preview.waterMl/1000).toFixed(1)}L</b><Why content={whyWater(previewProfile)}/></p>
 </div>}
 {err&&<p style={{color:'var(--err)'}}>{err}</p>}
 {msg&&<p style={{color:'var(--ok)',fontWeight:700}}>{msg}</p>}
 <button disabled={saving}>{saving?'Saving…':exists?'Save plan':'Generate my plan'}</button>
 {exists&&<a href="/dashboard"><button type="button" className="ghost">Go to dashboard</button></a>}
 </form></div></div>);}
