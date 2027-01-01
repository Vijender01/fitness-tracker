'use client';import {useEffect,useState} from 'react';
import Why from '../../components/Why';
import {cachedJson} from '../../lib/clientCache';
import {displayTargets,whyProtein,whyCalories,whyCarbs,foodWarnings} from '../../lib/nutrition';
const QUICK=[['Paneer parantha + curd',520,24,55],['Mooli parantha + curd',420,12,62],['Dal + rice + sabzi',650,22,95],['Soya chunk sabzi + roti',580,38,55],['Matar paneer + rice',700,28,80],['5 egg omelette',390,30,3],['Milk + banana',320,12,45],['Curd + roasted chana',300,16,35]];
export default function Food(){const[items,setItems]=useState([]);const[recent,setRecent]=useState([]);const[showAllRecent,setShowAllRecent]=useState(false);const[q,setQ]=useState('');const[p,setP]=useState(null);
 const[f,setF]=useState({meal:'Lunch',name:'',calories:'',proteinG:'',carbsG:''});
 const load=()=>cachedJson('/api/food',{ttl:0,onData:j=>{if(j.error)location.href='/';else{setItems(j.items);setRecent(j.recent||[]);setP(j.profile);}}}).catch(()=>{});
 useEffect(load,[]);
 async function add(data){await fetch('/api/food',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});setF(x=>({meal:x.meal,name:'',calories:'',proteinG:'',carbsG:''}));load();}
 const cal=items.reduce((a,i)=>a+i.calories,0),pro=items.reduce((a,i)=>a+i.proteinG,0);
 const carbs=items.some(i=>i.carbsG!=null)?items.reduce((a,i)=>a+(i.carbsG||0),0):null;
 const t=p?displayTargets(p):null;const warnings=p?foodWarnings({protein:pro,carbs},p):[];
 return(<div><h1>Food log</h1>{p&&<div className="card"><div className="big" style={{fontSize:24}}>{cal} / {p.calories} kcal<Why content={whyCalories(p)}/></div><p style={{margin:'6px 0'}}><b>{pro}g / {t.proteinG}g protein</b><Why content={whyProtein(p)}/> · <b>{carbs??'—'}g / {t.carbsG}g carbs{t.carbsEstimated?' (est. target)':''}</b><Why content={whyCarbs(p)}/></p>{warnings.map(w=><Why key={w.kind} label={w.text} content={w.why}/>)}<p style={{margin:'8px 0 0'}}><a href="/protein">🥩 Protein simulator →</a></p></div>}
 {recent.length>0&&<div className="card"><h3>Your recent foods</h3>
 {recent.length>8&&<input placeholder="Search your foods" value={q} onChange={e=>setQ(e.target.value)}/>}
 <div className="row">{recent.filter(r=>r.name.toLowerCase().includes(q.trim().toLowerCase())).slice(0,showAllRecent?24:10).map(r=><button className="ghost" key={r.name} title="Tap to log again" onClick={()=>add({meal:r.meal||'Meal',name:r.name,calories:r.calories,proteinG:r.proteinG,carbsG:r.carbsG})}>{r.name} · {r.calories} kcal · {r.proteinG}g{r.count>1?` · ×${r.count}`:''}</button>)}</div>
 {recent.length>10&&<button className="ghost" onClick={()=>setShowAllRecent(!showAllRecent)}>{showAllRecent?'Show less':'Show more'}</button>}
 <p style={{opacity:.7,fontSize:13,margin:'6px 0 0'}}>Tap to log again with the same values. New foods you add below appear here automatically.</p></div>}
 <div className="card"><h3>Quick add (Indian home food)</h3><div className="row">
 {QUICK.map(([name,c,pr,cb])=><button className="ghost" key={name} onClick={()=>add({meal:'Meal',name,calories:c,proteinG:pr,carbsG:cb})}>{name} · {pr}g</button>)}</div></div>
 <div className="card"><h3>Add custom</h3>
 <select value={f.meal} onChange={e=>setF({...f,meal:e.target.value})}><option>Breakfast</option><option>Lunch</option><option>Snack</option><option>Dinner</option><option>Post-workout</option></select>
 <input placeholder="Food name" value={f.name} onChange={e=>setF({...f,name:e.target.value})}/>
 <div className="grid"><input type="number" placeholder="Calories" value={f.calories} onChange={e=>setF({...f,calories:e.target.value})}/>
 <input type="number" placeholder="Protein (g)" value={f.proteinG} onChange={e=>setF({...f,proteinG:e.target.value})}/><input type="number" placeholder="Carbs (g, optional)" value={f.carbsG} onChange={e=>setF({...f,carbsG:e.target.value})}/></div>
 <button onClick={()=>add(f)}>Add food</button></div>
 <div className="card"><h3>Today</h3>{items.map(i=><p key={i.id}><b>{i.meal}</b> — {i.name} · {i.calories} kcal · {i.proteinG}g protein{i.carbsG!=null?` · ${i.carbsG}g carbs`:''}</p>)}</div></div>);}
