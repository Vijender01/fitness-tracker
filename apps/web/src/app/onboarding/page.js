'use client';import {useState} from 'react';import {useRouter} from 'next/navigation';
export default function Onboarding(){const r=useRouter();const[err,setErr]=useState('');
 const[f,setF]=useState({age:25,heightCm:183,weightKg:87,goal:'muscle-gain',diet:'veg-eggs',experience:'experienced',gymDays:6,workoutTime:'7:30 PM',mealTimes:'Breakfast 8 AM, Lunch 1:30 PM, Dinner 9:30 PM'});
 const set=(k,v)=>setF({...f,[k]:v});
 async function submit(e){e.preventDefault();
  const res=await fetch('/api/onboarding',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(f)});
  const j=await res.json();if(!res.ok)return setErr(j.error||'Failed');r.push('/dashboard');}
 return(<div><h1>Your personalised plan</h1><div className="card"><form onSubmit={submit}>
 <div className="grid"><div><label>Age</label><input type="number" value={f.age} onChange={e=>set('age',e.target.value)}/></div>
 <div><label>Height (cm)</label><input type="number" value={f.heightCm} onChange={e=>set('heightCm',e.target.value)}/></div>
 <div><label>Weight (kg)</label><input type="number" step="0.1" value={f.weightKg} onChange={e=>set('weightKg',e.target.value)}/></div>
 <div><label>Goal</label><select value={f.goal} onChange={e=>set('goal',e.target.value)}><option value="muscle-gain">Build muscle & gain size</option><option value="fat-loss">Fat loss</option><option value="strength">Strength</option><option value="maintain">Maintain</option></select></div>
 <div><label>Diet</label><select value={f.diet} onChange={e=>set('diet',e.target.value)}><option value="veg">Vegetarian</option><option value="veg-eggs">Vegetarian + eggs</option><option value="non-veg">Non-vegetarian</option></select></div>
 <div><label>Experience</label><select value={f.experience} onChange={e=>set('experience',e.target.value)}><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="experienced">Experienced (2+ yrs)</option></select></div>
 <div><label>Gym days / week</label><input type="number" min="3" max="6" value={f.gymDays} onChange={e=>set('gymDays',e.target.value)}/></div>
 <div><label>Workout time</label><input value={f.workoutTime} onChange={e=>set('workoutTime',e.target.value)}/></div></div>
 <label>Meal times</label><input value={f.mealTimes} onChange={e=>set('mealTimes',e.target.value)}/>
 {err&&<p style={{color:'#f87171'}}>{err}</p>}<button>Generate my plan</button></form></div></div>);}
