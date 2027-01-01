// "Connect your AI": OpenRouter OAuth (PKCE). Each user's requests are billed to
// their own OpenRouter credits. https://openrouter.ai/docs/guides/overview/auth/oauth
import {createHash,randomBytes} from 'crypto';
import {db} from '@/lib/db';
import {decryptKey,encryptKey} from './crypto';
const HOST=()=>process.env.OPENROUTER_URL||'https://openrouter.ai';
export const API_BASE=()=>`${HOST()}/api/v1/`;
export const DEFAULT_MODEL='anthropic/claude-haiku-5.5';
export const OAUTH_COOKIE='ft_or_oauth';
export const OAUTH_COOKIE_PATH='/api/ai/openrouter';

// Public origin of this request; APP_URL overrides it behind unusual proxies.
export function appOrigin(req){
  if(process.env.APP_URL)return process.env.APP_URL.replace(/\/$/,'');
  const proto=req.headers.get('x-forwarded-proto')?.split(',')[0]||new URL(req.url).protocol.replace(':','');
  return `${proto}://${req.headers.get('host')}`;
}
export function startOAuth(origin){
  const verifier=randomBytes(32).toString('base64url'),state=randomBytes(16).toString('base64url');
  const q=new URLSearchParams({callback_url:`${origin}${OAUTH_COOKIE_PATH}/callback`,
    code_challenge:createHash('sha256').update(verifier).digest('base64url'),
    code_challenge_method:'S256',state,key_label:'FitTrack',limit:'5'});
  return{url:`${HOST()}/auth?${q}`,verifier,state};
}
export async function exchangeCode(code,verifier){
  const r=await fetch(`${API_BASE()}auth/keys`,{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({code,code_verifier:verifier,code_challenge_method:'S256'}),
    cache:'no-store',signal:AbortSignal.timeout(20000)});
  if(!r.ok)throw new Error(`OpenRouter key exchange failed (${r.status})`);
  const {key}=await r.json();
  if(!key)throw new Error('OpenRouter returned no key');
  return key;
}

export const getConnection=userId=>db.aiConnection.findUnique({where:{userId}});
export async function saveConnection(userId,key){
  const encryptedKey=encryptKey(key,userId);
  // OAuth always means OpenRouter, even if the user previously pasted another
  // provider's key. An existing model choice is kept only for OpenRouter rows.
  const existing=await getConnection(userId);
  const keepModel=existing&&(!existing.provider||existing.provider==='openrouter');
  await db.aiConnection.upsert({where:{userId},
    update:{encryptedKey,provider:'openrouter',baseUrl:null,lastError:null,...(keepModel?{}:{model:DEFAULT_MODEL})},
    create:{userId,encryptedKey,provider:'openrouter',model:DEFAULT_MODEL}});
}
// updateMany: does not throw if the user disconnected while a request was running.
export const setLastError=(userId,lastError)=>db.aiConnection.updateMany({where:{userId},data:{lastError}});
export function manageUrl(conn){
  if(conn.provider&&conn.provider!=='openrouter')return null;
  try{return `https://openrouter.ai/keys/${createHash('sha256').update(decryptKey(conn.encryptedKey,conn.userId)).digest('hex')}`;}
  catch{return 'https://openrouter.ai/keys';}
}
export function friendlyError(status){
  if(status===401)return 'OpenRouter rejected the connection. Disconnect, then connect again.';
  if(status===402)return 'Your OpenRouter account is out of credits, or this key reached its limit.';
  if(status===403||status===404)return 'This model is not available to your OpenRouter account. Choose another model.';
  if(status===429)return 'The model is busy or rate limited. Try again shortly or choose another model.';
  return `The AI request failed${status?` (${status})`:''}. Try again or choose another model.`;
}

let cache={at:0,models:[]};
export async function listModels(){
  if(cache.models.length&&Date.now()-cache.at<36e5)return cache.models;
  try{
    const r=await fetch(`${API_BASE()}models`,{cache:'no-store',signal:AbortSignal.timeout(15000)});
    if(!r.ok)throw new Error(`OpenRouter models failed (${r.status})`);
    const {data}=await r.json();
    const models=data.filter(m=>/^(anthropic|openai|google)\/[^:]+$/.test(m.id)
        &&m.architecture?.output_modalities?.join()==='text')
      .map(m=>({id:m.id,name:m.name.replace(/^[^:]+:\s*/,''),vendor:m.id.split('/')[0],
        inPrice:+(m.pricing.prompt*1e6).toFixed(3),outPrice:+(m.pricing.completion*1e6).toFixed(3)}));
    cache={at:Date.now(),models};
  }catch(e){if(!cache.models.length)throw e;}
  return cache.models;
}
