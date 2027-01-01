import {NextResponse} from 'next/server';import {db} from '@/lib/db';import {currentUser} from '@/server/auth/auth';
import {aiStatus,testConnection} from '@/server/ai/ai.service';
import {decryptKey,encryptKey,encryptionReady} from '@/server/ai/crypto';
import {getConnection,listModels,manageUrl} from '@/server/ai/openrouter';
import {providerById,publicProviders,resolveConnection,testProviderKey,validateCustomBaseUrl} from '@/server/ai/providers';
const login=()=>NextResponse.json({error:'Login required'},{status:401});
const notConnected=()=>NextResponse.json({error:'No AI account connected'},{status:404});
const bad=error=>NextResponse.json({error},{status:400});

// Instance-local throttle for key tests: stops credential-stuffing the test
// endpoint and accidental billing loops. 10 attempts / 10 minutes / user.
const attempts=new Map();
function throttled(userId){
  const now=Date.now(),list=(attempts.get(userId)||[]).filter(t=>now-t<600000);
  if(list.length>=10)return true;
  list.push(now);attempts.set(userId,list);return false;
}
const tooMany=()=>NextResponse.json({error:'Too many attempts. Wait a few minutes and try again.'},{status:429});

// Never returns the key itself, or any part of it.
export async function GET(){
  const u=await currentUser();if(!u)return login();
  const c=await getConnection(u.id);
  const r=c?resolveConnection(c):null;
  return NextResponse.json({available:encryptionReady(),ai:await aiStatus(u.id),providers:publicProviders(),
    connection:c&&{provider:r.provider,providerLabel:r.label,model:r.model,
      baseUrl:r.provider==='custom'?r.baseUrl:null,
      lastError:c.lastError,createdAt:c.createdAt,manageUrl:manageUrl(c)}});
}

// Save a pasted key for any provider. The key is proven with one tiny request
// BEFORE saving, so a broken key never replaces a working connection.
export async function PUT(req){
  const u=await currentUser();if(!u)return login();
  if(!encryptionReady())return NextResponse.json({error:'AI connections are not set up on this server (AI_KEY_SECRET is missing).'},{status:503});
  if(throttled(u.id))return tooMany();
  let body;try{body=await req.json();}catch{return bad('Invalid request.');}
  const preset=providerById(String(body.provider||''));
  if(!preset)return bad('Choose an AI provider first.');
  const key=String(body.key||'').trim();
  if(key.length<8||key.length>512||/\s/.test(key))return bad('That does not look like an API key. Paste the full key with no spaces.');
  const model=String(body.model||preset.defaultModel||'').trim();
  if(!model||model.length>200||/\s/.test(model))return bad('Enter the model name exactly as your provider lists it, with no spaces.');
  let baseUrl=preset.baseUrl||null;
  if(preset.id==='custom'){
    try{baseUrl=await validateCustomBaseUrl(body.baseUrl);}catch(e){return bad(e.message);}
  }
  try{await testProviderKey({provider:preset.id,baseUrl,key,model});}
  catch(e){return NextResponse.json({error:e.message},{status:502});}
  const encryptedKey=encryptKey(key,u.id);
  await db.aiConnection.upsert({where:{userId:u.id},
    update:{encryptedKey,provider:preset.id,baseUrl:preset.id==='custom'?baseUrl:null,model,lastError:null},
    create:{userId:u.id,encryptedKey,provider:preset.id,baseUrl:preset.id==='custom'?baseUrl:null,model}});
  return NextResponse.json({ok:true,provider:preset.id,providerLabel:preset.label,model});
}

// Change model. OpenRouter models are picked from its live list; for every
// other provider the typed model is re-tested with the stored key first.
export async function PATCH(req){
  const u=await currentUser();if(!u)return login();
  const c=await getConnection(u.id);if(!c)return notConnected();
  const{model:raw}=await req.json().catch(()=>({}));
  const model=String(raw||'').trim(),r=resolveConnection(c);
  if(r.provider==='openrouter'){
    let models;try{models=await listModels();}
    catch{return NextResponse.json({error:'Could not load the model list from OpenRouter.'},{status:502});}
    if(!models.some(m=>m.id===model))return bad('Unknown model');
  }else{
    if(!model||model.length>200||/\s/.test(model))return bad('Enter the model name exactly as your provider lists it, with no spaces.');
    if(throttled(u.id))return tooMany();
    let key;try{key=decryptKey(c.encryptedKey,u.id);}catch{return bad('Your saved key could not be read. Disconnect and connect again.');}
    try{await testProviderKey({provider:r.provider,baseUrl:r.baseUrl,key,model});}
    catch(e){return NextResponse.json({error:e.message},{status:502});}
  }
  const res=await db.aiConnection.updateMany({where:{userId:u.id},data:{model,lastError:null}});
  return res.count?NextResponse.json({model}):notConnected();
}
// Sends one tiny request to the user's chosen model.
export async function POST(){
  const u=await currentUser();if(!u)return login();
  if(!await getConnection(u.id))return notConnected();
  if(throttled(u.id))return tooMany();
  try{await testConnection(u.id);return NextResponse.json({ok:true});}
  catch(e){return NextResponse.json({error:e.message},{status:502});}
}
export async function DELETE(){
  const u=await currentUser();if(!u)return login();
  const c=await getConnection(u.id);
  await db.aiConnection.deleteMany({where:{userId:u.id}});
  return NextResponse.json({ok:true,manageUrl:c?manageUrl(c):null,
    provider:c?resolveConnection(c).provider:null});
}
