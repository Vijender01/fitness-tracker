'use client';import {useEffect,useState} from 'react';
const VENDORS={anthropic:'Claude (Anthropic)',openai:'GPT (OpenAI)',google:'Gemini (Google)'};
const RESULTS={connected:'Connected. FitTrack now uses your own AI account.',cancelled:'Connection cancelled.',
  expired:'That connection attempt expired. Please try again.',failed:'OpenRouter could not complete the connection. Please try again.'};
export default function Settings(){
  const[s,setS]=useState(null);const[models,setModels]=useState([]);
  const[msg,setMsg]=useState(null);const[busy,setBusy]=useState('');
  const[provider,setProvider]=useState('gemini');const[key,setKey]=useState('');
  const[model,setModel]=useState('');const[baseUrl,setBaseUrl]=useState('');
  const[showForm,setShowForm]=useState(false);const[editModel,setEditModel]=useState('');
  const load=()=>fetch('/api/ai/settings').then(r=>{if(r.status===401){location.href='/';return;}return r.json().then(setS);});
  useEffect(()=>{
    const result=new URLSearchParams(location.search).get('ai');
    if(RESULTS[result]){setMsg({ok:result==='connected',text:RESULTS[result]});history.replaceState(null,'','/settings');}
    load();
  },[]);
  const c=s?.connection,providers=s?.providers||[];
  const preset=providers.find(p=>p.id===provider);
  useEffect(()=>{if(preset)setModel(preset.defaultModel||'');},[provider]); // eslint-disable-line
  useEffect(()=>{if(c?.provider==='openrouter')fetch('/api/ai/models').then(r=>r.json()).then(j=>j.error?setMsg({text:j.error}):setModels(j.models));},[c?.provider]);
  useEffect(()=>{if(c)setEditModel(c.model);},[c?.model]); // eslint-disable-line
  async function call(name,url,options){
    setBusy(name);setMsg(null);
    try{const r=await fetch(url,options);const j=await r.json();
      if(!r.ok){setMsg({text:j.error||'Something went wrong.'});return null;}return j;}
    catch{setMsg({text:'Could not reach the server.'});return null;}
    finally{setBusy('');}
  }
  const json=body=>({headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  async function connectOAuth(){const j=await call('oauth','/api/ai/openrouter/connect',{method:'POST'});if(j)location.href=j.url;}
  async function saveKey(){
    const j=await call('save','/api/ai/settings',{method:'PUT',...json({provider,key,model,baseUrl})});
    if(j){setKey('');setShowForm(false);
      setMsg({ok:true,text:`Connected to ${j.providerLabel} (${j.model}). FitTrack tested your key and saved it encrypted.`});}
    await load();}
  async function choose(m){
    const j=await call('model','/api/ai/settings',{method:'PATCH',...json({model:m})});
    if(j)setMsg({ok:true,text:'Model saved.'});await load();}
  async function test(){const j=await call('test','/api/ai/settings',{method:'POST'});
    if(j)setMsg({ok:true,text:'It works. The model replied.'});await load();}
  async function disconnect(){const j=await call('disconnect','/api/ai/settings',{method:'DELETE'});
    if(j)setMsg({ok:true,text:'Disconnected. FitTrack deleted its copy of your key.',link:j.manageUrl});await load();}
  if(!s)return <p>Loading…</p>;
  const known=models.some(m=>m.id===c?.model);
  const form=(<div>
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,margin:'12px 0'}} role="radiogroup" aria-label="AI provider">
      {providers.map(p=><button key={p.id} type="button" role="radio" aria-checked={provider===p.id}
        onClick={()=>setProvider(p.id)}
        style={{textAlign:'left',borderRadius:18,padding:'14px 16px',minHeight:64,boxShadow:'none',
          background:provider===p.id?'var(--text)':'var(--surface2)',
          color:provider===p.id?'var(--bg)':'var(--text)',
          border:`1.5px solid ${provider===p.id?'var(--text)':'var(--border)'}`}}>
        {p.label}</button>)}
    </div>
    {preset&&<p className="muted">{preset.blurb}
      {preset.keyUrl&&<> <a href={preset.keyUrl} target="_blank" rel="noreferrer">Get a key →</a></>}</p>}
    {provider==='openrouter'&&<p><button className="ghost" disabled={!!busy} onClick={connectOAuth}>
      {busy==='oauth'?'Opening OpenRouter…':'Connect with OpenRouter (no key pasting)'}</button></p>}
    {preset?.needsBaseUrl&&<><label htmlFor="baseUrl">Base URL</label>
      <input id="baseUrl" inputMode="url" autoComplete="off" placeholder="https://api.example.com/v1"
        value={baseUrl} onChange={e=>setBaseUrl(e.target.value)}/></>}
    <label htmlFor="apikey">API key</label>
    <input id="apikey" type="password" autoComplete="off" autoCapitalize="off" spellCheck={false}
      placeholder={preset?.keyHint||'Paste your API key'} value={key} onChange={e=>setKey(e.target.value)}/>
    <label htmlFor="model">Model</label>
    <input id="model" autoComplete="off" autoCapitalize="off" spellCheck={false}
      placeholder={preset?.defaultModel||'Model name from your provider'}
      value={model} onChange={e=>setModel(e.target.value)}/>
    <p className="muted">We send one tiny test request before saving, so a wrong key or model never replaces a working connection.
      Your key is stored encrypted and never shown again.</p>
    <button className="bigbtn" disabled={!!busy||!key.trim()} onClick={saveKey}>
      {busy==='save'?'Testing your key…':`Test & connect ${preset?.short||''}`}</button>
  </div>);
  return(<div>
  <p className="eyebrow">Settings</p>
  <h1>Your <em>AI,</em> your key.</h1>
  {msg&&<div className="card" role="status" style={{borderColor:msg.ok?'var(--ok)':'var(--err)'}}>{msg.text}
    {msg.link&&<> To revoke it completely, <a href={msg.link} target="_blank" rel="noreferrer">delete it on OpenRouter</a>.</>}</div>}
  <div className="card"><h2>AI assistant</h2>
  <p>Use your own ChatGPT, Gemini, Claude or other AI account for your plan, workout insights and weekly review — usually stronger models than the built-in free one.</p>
  <p className="muted"><b>Important:</b> an API key is billed separately by that provider. It does <b>not</b> use a ChatGPT Plus,
    Claude Pro or Gemini subscription, and usage is charged to your own account (some providers have a free tier).
    Set a spending limit in the provider’s console if you want a cap.</p>
  {!s.available&&<p style={{color:'var(--err)'}}>AI connections are not set up on this server yet.</p>}
  {s.available&&!c&&<>
    <p className="muted">In use now: {s.ai.connected?`${s.ai.provider} · ${s.ai.model}`:'built-in rules, no AI'}</p>
    {form}
  </>}
  {s.available&&c&&<>
    <p><span className="pill">{c.providerLabel}</span></p>
    <p>Connected since {new Date(c.createdAt).toLocaleDateString()} · model <b>{c.model}</b>
      {c.baseUrl&&<> · {c.baseUrl}</>}
      {c.manageUrl&&<> · <a href={c.manageUrl} target="_blank" rel="noreferrer">Usage and limits</a></>}</p>
    {c.lastError&&<p style={{color:'var(--err)'}}>Last request failed: {c.lastError}</p>}
    {c.provider==='openrouter'?<>
      <label htmlFor="ormodel">Model (price per million tokens, input / output)</label>
      <select id="ormodel" value={c.model} disabled={!!busy||!models.length} onChange={e=>choose(e.target.value)}>
        {!known&&<option value={c.model}>{c.model}</option>}
        {Object.entries(VENDORS).map(([v,label])=><optgroup key={v} label={label}>
          {models.filter(m=>m.vendor===v).map(m=><option key={m.id} value={m.id}>{m.name} — ${m.inPrice} / ${m.outPrice}</option>)}</optgroup>)}
      </select></>
    :<>
      <label htmlFor="editmodel">Model</label>
      <input id="editmodel" autoComplete="off" autoCapitalize="off" spellCheck={false}
        value={editModel} onChange={e=>setEditModel(e.target.value)}/>
      <p><button className="ghost" disabled={!!busy||editModel.trim()===c.model} onClick={()=>choose(editModel.trim())}>
        {busy==='model'?'Testing…':'Test & save model'}</button></p>
    </>}
    <div className="row"><button disabled={!!busy} onClick={test}>{busy==='test'?'Testing…':'Test connection'}</button>
    <button className="ghost" disabled={!!busy} onClick={()=>setShowForm(v=>!v)}>
      {showForm?'Hide':'Use a different provider / key'}</button>
    <button className="ghost" disabled={!!busy} onClick={disconnect}>Disconnect</button></div>
    {showForm&&form}
  </>}
  </div></div>);
}
