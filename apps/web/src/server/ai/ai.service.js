// Free-LLM layer (OpenAI-compatible). Default: Google Gemini free tier via
// https://generativelanguage.googleapis.com/v1beta/openai/ model gemini-3.5-flash-lite.
// Alternatives: Groq (AI_BASE_URL=https://api.groq.com/openai/v1,
// AI_MODEL=llama-3.3-70b-versatile) or OpenRouter free models.
// Without AI_API_KEY everything falls back to rule-based logic.
import {generatePlan} from '../plans/generator';
import {searchMemories,storeMemory} from './embeddings';
export {embedText,storeMemory,searchMemories} from './embeddings';
const BASE=()=>process.env.AI_BASE_URL||'https://generativelanguage.googleapis.com/v1beta/openai/';
const MODEL=()=>process.env.AI_MODEL||'gemini-3.5-flash-lite';
export function aiStatus(){const key=process.env.AI_API_KEY;
  return{connected:!!key,provider:key?(BASE().includes('googleapis')?'Gemini (free tier)':BASE().includes('groq')?'Groq (free tier)':'Custom OpenAI-compatible'):'rule-based fallback',
    model:key?MODEL():null,embeddings:process.env.HF_API_KEY?'Hugging Face':'local-hash-fallback'};}
async function llm(messages){
  const key=process.env.AI_API_KEY;if(!key)return null;
  const base=BASE().replace(/\/?$/,'/');
  const r=await fetch(`${base}chat/completions`,{method:'POST',
    headers:{'Content-Type':'application/json',Authorization:`Bearer ${key}`},
    body:JSON.stringify({model:MODEL(),messages,temperature:0.5})});
  if(!r.ok){const b=await r.text().catch(()=> '');throw new Error('llm '+r.status+' '+b.slice(0,300));}
  const j=await r.json();return j.choices?.[0]?.message?.content?.trim()||null;
}
export async function aiPlan(profile){
  try{const text=await llm([{role:'user',content:`Return ONLY JSON {workout:[{title,exercises:[{name,sets,reps,restSec}]}],meals:[{meal,time,items}],notes} for: ${JSON.stringify(profile)}. Indian home food.`}]);
    if(text)return{source:'ai',plan:JSON.parse(text.replace(/```json|```/g,''))};
  }catch{}
  return{source:process.env.AI_API_KEY?'rule-based-fallback':'rule-based',plan:generatePlan(profile)};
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
    {role:'user',content:`Athlete goal: ${user.profile?.goal||'fitness'}. Just finished: ${text}\nSimilar past sessions from memory:\n${similar.map(s=>'- '+s.text).join('\n')||'(none)'}\nGive a short post-workout insight and one concrete focus for next session.`}]);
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
  let review=null,source='rule-based';
  try{review=await llm([
    {role:'system',content:'You are a concise strength & nutrition coach. Short weekly review with 2 wins and 2 fixes. Use kg.'},
    {role:'user',content:`Goal ${user.profile?.goal}, targets ${user.profile?.calories} kcal/${user.profile?.proteinG}g protein. Last 7 days: ${JSON.stringify(stats)}. Memories:\n${memories.map(m=>'- '+m.text).join('\n')}`}]);
    if(review)source='llm';}catch{}
  if(!review)review=`This week: ${stats.workouts} workouts, ${stats.sets} sets, ${stats.volumeKg.toLocaleString()} kg volume. `+
    `Average intake ${stats.avgCalories} kcal / ${stats.avgProteinG}g protein vs target ${user.profile?.calories||'-'} kcal / ${user.profile?.proteinG||'-'}g. `+
    (stats.workouts>=4?'Training consistency is strong — keep progressive overload going.':'Aim for one more session next week.')+
    (user.profile&&stats.avgProteinG<user.profile.proteinG*0.85?' Protein is the main gap — add a paneer/soya/egg serving daily.':' Protein is on track.');
  try{await storeMemory(user.id,'weekly-review',review,{stats});}catch{}
  return{review,source,stats};
}
