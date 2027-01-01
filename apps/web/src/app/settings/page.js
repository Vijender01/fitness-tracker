'use client';import {useEffect,useState} from 'react';
const VENDORS={anthropic:'Claude (Anthropic)',openai:'GPT (OpenAI)',google:'Gemini (Google)'};
const RESULTS={connected:'Connected. FitTrack now uses your own AI account.',cancelled:'Connection cancelled.',
  expired:'That connection attempt expired. Please try again.',failed:'OpenRouter could not complete the connection. Please try again.'};
export default function Settings(){
  const[s,setS]=useState(null);const[models,setModels]=useState([]);
  const[msg,setMsg]=useState(null);const[busy,setBusy]=useState('');
  const load=()=>fetch('/api/ai/settings').then(r=>{if(r.status===401){location.href='/';return;}return r.json().then(setS);});
  useEffect(()=>{
    const result=new URLSearchParams(location.search).get('ai');
    if(RESULTS[result]){setMsg({ok:result==='connected',text:RESULTS[result]});history.replaceState(null,'','/settings');}
    load();
  },[]);
  const connected=!!s?.connection;
  useEffect(()=>{if(connected)fetch('/api/ai/models').then(r=>r.json()).then(j=>j.error?setMsg({text:j.error}):setModels(j.models));},[connected]);
  async function call(name,url,options){
    setBusy(name);setMsg(null);
    try{const r=await fetch(url,options);const j=await r.json();
      if(!r.ok){setMsg({text:j.error||'Something went wrong.'});return null;}return j;}
    catch{setMsg({text:'Could not reach the server.'});return null;}
    finally{setBusy('');}
  }
  async function connect(){const j=await call('connect','/api/ai/openrouter/connect',{method:'POST'});if(j)location.href=j.url;}
  async function choose(model){
    const j=await call('model','/api/ai/settings',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({model})});
    if(j)setMsg({ok:true,text:'Model saved.'});await load();}
  async function test(){const j=await call('test','/api/ai/settings',{method:'POST'});if(j)setMsg({ok:true,text:'It works. The model replied.'});await load();}
  async function disconnect(){const j=await call('disconnect','/api/ai/settings',{method:'DELETE'});
    if(j)setMsg({ok:true,text:'Disconnected. FitTrack deleted its copy of your key.',link:j.manageUrl});await load();}
  if(!s)return <p>Loading…</p>;
  const c=s.connection,known=models.some(m=>m.id===c?.model);
  return(<div><h1>Settings</h1>
  {msg&&<div className="card" role="status" style={{borderColor:msg.ok?'var(--ok)':'var(--err)'}}>{msg.text}
    {msg.link&&<> To revoke it completely, <a href={msg.link} target="_blank" rel="noreferrer">delete it on OpenRouter</a>.</>}</div>}
  <div className="card"><h2>Your AI</h2>
  {!c&&<>
    <p>Use Claude, GPT or Gemini for your plan, workout insights and weekly review, paid from your own OpenRouter account.</p>
    <p className="muted">This uses OpenRouter credits. It does not use a ChatGPT Plus, Claude Pro or Gemini subscription. You can set a spending limit when you approve FitTrack.</p>
    <p className="muted">In use now: {s.ai.connected?`${s.ai.provider} · ${s.ai.model}`:'built-in rules, no AI'}</p>
    {s.available?<button disabled={!!busy} onClick={connect}>{busy==='connect'?'Opening OpenRouter…':'Connect with OpenRouter'}</button>
      :<p style={{color:'var(--err)'}}>AI connections are not set up on this server yet.</p>}
  </>}
  {c&&<>
    <p>Connected to OpenRouter since {new Date(c.createdAt).toLocaleDateString()}. <a href={c.manageUrl} target="_blank" rel="noreferrer">Usage and limits</a></p>
    {c.lastError&&<p style={{color:'var(--err)'}}>Last request failed: {c.lastError}</p>}
    <label htmlFor="model">Model (price per million tokens, input / output)</label>
    <select id="model" value={c.model} disabled={!!busy||!models.length} onChange={e=>choose(e.target.value)}>
      {!known&&<option value={c.model}>{c.model}</option>}
      {Object.entries(VENDORS).map(([v,label])=><optgroup key={v} label={label}>
        {models.filter(m=>m.vendor===v).map(m=><option key={m.id} value={m.id}>{m.name} — ${m.inPrice} / ${m.outPrice}</option>)}</optgroup>)}
    </select>
    <div className="row"><button disabled={!!busy} onClick={test}>{busy==='test'?'Testing…':'Test connection'}</button>
    <button className="ghost" disabled={!!busy} onClick={disconnect}>Disconnect</button></div>
  </>}
  </div></div>);
}
