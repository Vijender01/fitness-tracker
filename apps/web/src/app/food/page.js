'use client';import {useEffect,useState} from 'react';
const QUICK=[['Paneer parantha + curd',520,24],['Mooli parantha + curd',420,12],['Dal + rice + sabzi',650,22],['Soya chunk sabzi + roti',580,38],['Matar paneer + rice',700,28],['5 egg omelette',390,30],['Milk + banana',320,12],['Curd + roasted chana',300,16]];
export default function Food(){const[items,setItems]=useState([]);const[p,setP]=useState(null);
 const[f,setF]=useState({meal:'Lunch',name:'',calories:'',proteinG:''});
 const load=()=>fetch('/api/food').then(r=>r.json()).then(j=>{if(j.error)location.href='/';else{setItems(j.items);setP(j.profile);}});
 useEffect(load,[]);
 async function add(data){await fetch('/api/food',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});load();}
 const cal=items.reduce((a,i)=>a+i.calories,0),pro=items.reduce((a,i)=>a+i.proteinG,0);
 return(<div><h1>Food log</h1>{p&&<div className="card"><div className="big">{cal} / {p.calories} kcal · {pro}g / {p.proteinG}g protein</div></div>}
 <div className="card"><h3>Quick add (Indian home food)</h3><div className="row">
 {QUICK.map(([name,c,pr])=><button className="ghost" key={name} onClick={()=>add({meal:'Meal',name,calories:c,proteinG:pr})}>{name} · {pr}g</button>)}</div></div>
 <div className="card"><h3>Add custom</h3>
 <select value={f.meal} onChange={e=>setF({...f,meal:e.target.value})}><option>Breakfast</option><option>Lunch</option><option>Snack</option><option>Dinner</option><option>Post-workout</option></select>
 <input placeholder="Food name" value={f.name} onChange={e=>setF({...f,name:e.target.value})}/>
 <div className="grid"><input type="number" placeholder="Calories" value={f.calories} onChange={e=>setF({...f,calories:e.target.value})}/>
 <input type="number" placeholder="Protein (g)" value={f.proteinG} onChange={e=>setF({...f,proteinG:e.target.value})}/></div>
 <button onClick={()=>add(f)}>Add food</button></div>
 <div className="card"><h3>Today</h3>{items.map(i=><p key={i.id}><b>{i.meal}</b> — {i.name} · {i.calories} kcal · {i.proteinG}g protein</p>)}</div></div>);}
