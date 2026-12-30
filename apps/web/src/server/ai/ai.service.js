// Free-LLM layer (OpenAI-compatible). Default: Google Gemini free tier via
// https://generativelanguage.googleapis.com/v1beta/openai/ model gemini-3.5-flash-lite.
// Alternatives: Groq (AI_BASE_URL=https://api.groq.com/openai/v1,
// AI_MODEL=llama-3.3-70b-versatile) or OpenRouter free models.
// Without AI_API_KEY everything falls back to rule-based logic.
import {generatePlan} from '../plans/generator';
import {searchMemories,storeMemory} from './embeddings';
import {decryptKey} from './crypto';
import {API_BASE,friendlyError,getConnection,setLastError} from './openrouter';
export {embedText,storeMemory,searchMemories} from './embeddings';
const BASE=()=>process.env.AI_BASE_URL||'https://generativelanguage.googleapis.com/v1beta/openai/';
const MODEL=()=>process.env.AI_MODEL||'gemini-3.5-flash-lite';
export async function aiStatus(userId){
  const embeddings=process.env.HF_API_KEY?'Hugging Face':'local-hash-fallback';
  let own=null;try{own=userId?await getConnection(userId):null;}catch(e){console.error('AI status connection check failed:',e.message);}
  if(own)return{connected:true,own:true,provider:'Your OpenRouter',model:own.model,lastError:own.lastError,embeddings};
  const key=process.env.AI_API_KEY;
  return{connected:!!key,own:false,provider:key?(BASE().includes('googleapis')?'Gemini (free tier)':BASE().includes('groq')?'Groq (free tier)':'Custom OpenAI-compatible'):'rule-based fallback',
    model:key?MODEL():null,embeddings};}
async function chat({base,key,model,messages,...extra}){
  const r=await fetch(`${base.replace(/\/?$/,'/')}chat/completions`,{method:'POST',
    headers:{'Content-Type':'application/json',Authorization:`Bearer ${key}`},
    body:JSON.stringify({model,messages,temperature:0.5,...extra}),signal:AbortSignal.timeout(60000)});
  if(!r.ok){const b=await r.text().catch(()=> '');throw Object.assign(new Error('llm '+r.status+' '+b.slice(0,300)),{status:r.status});}
  const j=await r.json();
  // OpenRouter can report an upstream failure inside a 200 response.
  if(j.error)throw Object.assign(new Error('llm '+j.error.code),{status:+j.error.code||0});
  return j.choices?.[0]?.message?.content?.trim()||null;
}
// A connected user always uses their own account. If it fails we do not switch to
// the app's key: callers use rule-based output and the user sees lastError.
async function llm(messages,userId){
  let own=null;try{own=userId?await getConnection(userId):null;}catch(e){console.error('AI connection lookup failed:',e.message);}
  if(!own){
    const key=process.env.AI_API_KEY;
    return key?chat({base:BASE(),key,model:MODEL(),messages}):null;
  }
  let key;try{key=decryptKey(own.encryptedKey,userId);}catch{}
  try{
    if(!key)throw Object.assign(new Error('stored key unreadable'),{status:401});
    const text=await chat({base:API_BASE(),key,model:own.model,messages,max_tokens:8000});
    if(!text)throw new Error('empty reply');
    if(own.lastError)await setLastError(userId,null);
    return text;
  }catch(e){
    console.error('OpenRouter request failed:',e.message);
    const message=friendlyError(e.status);await setLastError(userId,message);
    throw new Error(message);
  }
}
export const testConnection=userId=>llm([{role:'user',content:'Reply with OK'}],userId);
// Models vary, so check the plan's shape before saving something pages cannot render.
export function parsePlan(text){
  const raw=JSON.parse(text.slice(text.indexOf('{'),text.lastIndexOf('}')+1));
  const str=v=>Array.isArray(v)?v.map(str).join(', '):v&&typeof v==='object'?Object.values(v).map(str).join(' '):String(v??'');
  const plan={
    workout:raw.workout.map(d=>({title:str(d.title)||'Workout',exercises:d.exercises.map(e=>({
      name:str(e.name),sets:Math.min(10,Math.max(1,parseInt(e.sets)||3)),reps:str(e.reps)||'8-12',restSec:parseInt(e.restSec)||90}))})),
    meals:raw.meals.map(m=>({meal:str(m.meal),time:str(m.time),items:str(m.items)})),notes:str(raw.notes)};
  if(!plan.workout.length||!plan.meals.length||plan.workout.some(d=>!d.exercises.length||d.exercises.some(e=>!e.name)))throw new Error('incomplete plan');
  return plan;
}
export async function aiPlan(profile,userId){
  try{const text=await llm([{role:'user',content:`Return ONLY JSON {workout:[{title,exercises:[{name,sets,reps,restSec}]}],meals:[{meal,time,items}],notes} for: ${JSON.stringify(profile)}. Indian home food.`}],userId);
    if(text)return{source:'ai',plan:parsePlan(text)};
  }catch(e){console.error('AI plan failed:',e.message);}
  return{source:(await aiStatus(userId)).connected?'rule-based-fallback':'rule-based',plan:generatePlan(profile)};
}
export function workoutSummaryText(title,sets,durationMin){
  const by={};sets.forEach(s=>{(by[s.exercise]=by[s.exercise]||[]).push(`${s.weightKg}kg x ${s.reps}`);});
  const vol=sets.reduce((a,s)=>a+s.reps*s.weightKg,0);
  return `Workout ${title} (${durationMin} min, volume ${Math.round(vol)} kg): `+
    Object.entries(by).map(([e,v])=>`${e}: ${v.join(', ')}`).join('; ');
}
function ruleInsight(title,sets,similar){
  const vol=Math.round(sets.reduce((a,s)=>a+s.reps*s.weightKg,0));
  const top=[...sets].sort((a,b)=>b.weightKg-a.weightKg)[0];
  let t=`${title} done: ${sets.length} sets, ${vol.toLocaleString()} kg total volume. `+
    (top?`Heaviest: ${top.exercise} ${top.weightKg} kg x ${top.reps}. `:'')+
    `Next time, weights are recommended from the average of your last 3 sets — hit the top of the rep range to earn +2.5 kg.`;
  if(similar?.length)t+=` Similar past session recalled from memory (${similar.length} match${similar.length>1?'es':''}).`;
  return t;
}
export async function postWorkoutInsight(user,session){
  const text=workoutSummaryText(session.title,session.sets,session.durationMin);
  let similar=[];try{similar=(await searchMemories(user.id,text,3)).results.filter(r=>r.kind==='workout');}catch{}
  let insight=null,source='rule-based',llmError=null;
  try{insight=await llm([
    {role:'system',content:'You are a concise, encouraging strength coach. 3-4 sentences max. Use kg. No medical advice.'},
    {role:'user',content:`Athlete goal: ${user.profile?.goal||'fitness'}. Just finished: ${text}\nSimilar past sessions from memory:\n${similar.map(s=>'- '+s.text).join('\n')||'(none)'}\nGive a short post-workout insight and one concrete focus for next session.`}],user.id);
    if(insight)source='llm';}catch(e){llmError=String(e.message||e);console.error('LLM insight failed:',llmError);}
  if(!insight)insight=ruleInsight(session.title,session.sets,similar);
  let memory=null;
  try{memory=await storeMemory(user.id,'workout',text,{sessionId:session.id,title:session.title});
      await storeMemory(user.id,'insight',insight,{sessionId:session.id,source});}catch(e){memory={error:String(e.message||e)};}
  return{insight,source,llmError,similarCount:similar.length,memory};
}
export async function weeklyReview(user){
  const {db}=await import('@/lib/db');
  const since=new Date(Date.now()-7*864e5);
  const [sessions,food,weights]=await Promise.all([
    db.workoutSession.findMany({where:{userId:user.id,date:{gte:since}},include:{sets:true},orderBy:{date:'asc'}}),
    db.foodLog.findMany({where:{userId:user.id,date:{gte:since.toISOString().slice(0,10)}}}),
    db.weightLog.findMany({where:{userId:user.id},orderBy:{createdAt:'desc'},take:2})]);
  const vol=sessions.reduce((a,s)=>a+s.sets.reduce((x,y)=>x+y.reps*y.weightKg,0),0);
  const days=new Set(food.map(f=>f.date)).size||1;
  const stats={workouts:sessions.length,sets:sessions.reduce((a,s)=>a+s.sets.length,0),
    volumeKg:Math.round(vol),avgCalories:Math.round(food.reduce((a,f)=>a+f.calories,0)/days),
    avgProteinG:Math.round(food.reduce((a,f)=>a+f.proteinG,0)/days),
    latestWeightKg:weights[0]?.weightKg??null};
  let memories=[];try{memories=(await searchMemories(user.id,'weekly training progress food protein',5)).results;}catch{}
  let review=null,source='rule-based',llmError=null;
  try{review=await llm([
    {role:'system',content:'You are a concise strength & nutrition coach. Short weekly review with 2 wins and 2 fixes. Use kg.'},
    {role:'user',content:`Goal ${user.profile?.goal}, targets ${user.profile?.calories} kcal/${user.profile?.proteinG}g protein. Last 7 days: ${JSON.stringify(stats)}. Memories:\n${memories.map(m=>'- '+m.text).join('\n')}`}],user.id);
    if(review)source='llm';}catch(e){llmError=String(e.message||e);console.error('LLM review failed:',llmError);}
  if(!review)review=`This week: ${stats.workouts} workouts, ${stats.sets} sets, ${stats.volumeKg.toLocaleString()} kg volume. `+
    `Average intake ${stats.avgCalories} kcal / ${stats.avgProteinG}g protein vs target ${user.profile?.calories||'-'} kcal / ${user.profile?.proteinG||'-'}g. `+
    (stats.workouts>=4?'Training consistency is strong — keep progressive overload going.':'Aim for one more session next week.')+
    (user.profile&&stats.avgProteinG<user.profile.proteinG*0.85?' Protein is the main gap — add a paneer/soya/egg serving daily.':' Protein is on track.');
  try{await storeMemory(user.id,'weekly-review',review,{stats});}catch{}
  return{review,source,stats,llmError};
}
