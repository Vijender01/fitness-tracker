// "Bring your own AI key": provider presets, all spoken to through the
// OpenAI-compatible chat/completions shape. Keys are only ever sent in the
// Authorization header to the chosen provider host, never in a URL.
import {lookup} from 'dns/promises';
import {isIP} from 'net';

export const PROVIDERS=[
  {id:'openai',label:'OpenAI (ChatGPT)',short:'OpenAI',
   baseUrl:'https://api.openai.com/v1/',defaultModel:'gpt-4o-mini',
   keyUrl:'https://platform.openai.com/api-keys',keyHint:'sk-…',
   blurb:'GPT models from your own OpenAI API account.'},
  {id:'gemini',label:'Google Gemini',short:'Gemini',
   baseUrl:'https://generativelanguage.googleapis.com/v1beta/openai/',defaultModel:'gemini-3.5-flash-lite',
   keyUrl:'https://aistudio.google.com/apikey',keyHint:'AIza…',
   blurb:'Gemini models from Google AI Studio. A free tier is available.'},
  {id:'anthropic',label:'Anthropic Claude',short:'Claude',
   baseUrl:'https://api.anthropic.com/v1/',defaultModel:'claude-haiku-4-5',
   keyUrl:'https://console.anthropic.com/settings/keys',keyHint:'sk-ant-…',
   blurb:'Claude models from your own Anthropic API account.'},
  {id:'openrouter',label:'OpenRouter',short:'OpenRouter',
   baseUrl:'https://openrouter.ai/api/v1/',defaultModel:'anthropic/claude-haiku-5.5',
   keyUrl:'https://openrouter.ai/keys',keyHint:'sk-or-…',
   blurb:'One key for Claude, GPT, Gemini and more, billed as OpenRouter credits.'},
  {id:'groq',label:'Groq',short:'Groq',
   baseUrl:'https://api.groq.com/openai/v1/',defaultModel:'llama-3.3-70b-versatile',
   keyUrl:'https://console.groq.com/keys',keyHint:'gsk_…',
   blurb:'Very fast open models. A free tier is available.'},
  {id:'custom',label:'Custom (OpenAI-compatible)',short:'Custom provider',
   baseUrl:'',defaultModel:'',
   keyUrl:'',keyHint:'Your provider key',
   blurb:'Any other service with an OpenAI-compatible API. You supply its base URL and model name.'},
];
export const providerById=id=>PROVIDERS.find(p=>p.id===id)||null;
// What the client may see: presets only, never a stored key.
export const publicProviders=()=>PROVIDERS.map(({id,label,short,defaultModel,keyUrl,keyHint,blurb,baseUrl})=>
  ({id,label,short,defaultModel,keyUrl,keyHint,blurb,needsBaseUrl:id==='custom',baseUrl:id==='custom'?'':baseUrl}));

// Existing rows predate providers: provider defaults to 'openrouter' in the DB
// and baseUrl is null, so they resolve exactly as before.
export function resolveConnection(conn){
  const preset=providerById(conn?.provider||'openrouter')||PROVIDERS[3];
  return{provider:preset.id,label:preset.label,short:preset.short,
    baseUrl:conn?.baseUrl||preset.baseUrl,model:conn?.model||preset.defaultModel};
}

export function friendlyProviderError(provider,status){
  const name=providerById(provider)?.short||'Your AI provider';
  if(status===401||status===403)return `${name} rejected this key. Check you pasted the full API key, then try again.`;
  if(status===402)return `Your ${name} account is out of credits or this key reached its spending limit. Add credits or raise the limit, then try again.`;
  if(status===404)return `That model is not available on your ${name} account. Check the model name, or use the suggested default.`;
  if(status===429)return `${name} rate-limited the request (or the account has no quota left). Wait a minute, check billing/quota, then try again.`;
  if(status===400)return `${name} refused the request. The model name is the usual cause — check it, or use the suggested default.`;
  return `The ${name} request failed${status?` (${status})`:''}. Try again, or check the model name and your account.`;
}

// --- SSRF guard for user-supplied base URLs ---------------------------------
function isPrivateIp(ip){
  if(isIP(ip)===4){
    const[a,b]=ip.split('.').map(Number);
    return a===0||a===10||a===127||(a===172&&b>=16&&b<=31)||(a===192&&b===168)
      ||(a===169&&b===254)||(a===100&&b>=64&&b<=127)||a>=224;
  }
  const v=ip.toLowerCase();
  if(v==='::1'||v==='::')return true;
  if(v.startsWith('::ffff:'))return isPrivateIp(v.slice(7));
  return v.startsWith('fe8')||v.startsWith('fe9')||v.startsWith('fea')||v.startsWith('feb')
    ||v.startsWith('fc')||v.startsWith('fd')||v.startsWith('ff');
}
export async function validateCustomBaseUrl(raw){
  let u;try{u=new URL(String(raw||'').trim());}catch{throw new Error('Enter a valid base URL, like https://api.example.com/v1');}
  if(u.protocol!=='https:')throw new Error('The base URL must start with https://');
  if(u.username||u.password)throw new Error('Do not put a username or password in the base URL.');
  if(u.port&&u.port!=='443')throw new Error('Only the standard https port (443) is allowed.');
  if(u.search||u.hash)throw new Error('Remove anything after ? or # from the base URL.');
  const host=u.hostname.toLowerCase().replace(/\.$/,'');
  if(!host||host==='localhost'||host.endsWith('.local')||host.endsWith('.internal')||!host.includes('.'))
    throw new Error('That host is not allowed. Use your provider’s public API address.');
  if(isIP(host)){
    if(isPrivateIp(host))throw new Error('That address is private and not allowed.');
  }else{
    let addrs;try{addrs=await lookup(host,{all:true});}catch{throw new Error('Could not find that host. Check the base URL.');}
    if(!addrs.length||addrs.some(a=>isPrivateIp(a.address)))
      throw new Error('That host resolves to a private address and is not allowed.');
  }
  u.pathname=u.pathname.replace(/\/?$/,'/');
  return u.toString();
}

// One chat/completions call. Redirects are refused (a redirect could bounce a
// validated public host to a private one), the reply is size-capped, and the
// key travels only in the Authorization header.
const MAX_BYTES=2*1024*1024;
export async function chatCompletion({baseUrl,key,model,messages,maxTokens,timeoutMs=60000}){
  const url=`${String(baseUrl).replace(/\/?$/,'/')}chat/completions`;
  let r;
  try{
    r=await fetch(url,{method:'POST',redirect:'error',cache:'no-store',
      headers:{'Content-Type':'application/json',Authorization:`Bearer ${key}`},
      body:JSON.stringify({model,messages,temperature:0.5,...(maxTokens?{max_tokens:maxTokens}:{})}),
      signal:AbortSignal.timeout(timeoutMs)});
  }catch(e){
    throw Object.assign(new Error('network: '+(e.cause?.code||e.message||'fetch failed')),{status:0,network:true});
  }
  const buf=await r.arrayBuffer();
  if(buf.byteLength>MAX_BYTES)throw Object.assign(new Error('reply too large'),{status:r.status});
  const text=Buffer.from(buf).toString('utf8');
  if(!r.ok)throw Object.assign(new Error(`llm ${r.status} ${text.slice(0,200)}`),{status:r.status});
  let j;try{j=JSON.parse(text);}catch{throw Object.assign(new Error('reply was not JSON'),{status:r.status});}
  // Some gateways report an upstream failure inside a 200 response.
  if(j.error)throw Object.assign(new Error('llm '+(j.error.code||'error')),{status:+j.error.code||0});
  return j.choices?.[0]?.message?.content?.trim()||null;
}

// Tiny real request proving key + model + credits before anything is saved.
export async function testProviderKey({provider,baseUrl,key,model}){
  try{
    const text=await chatCompletion({baseUrl,key,model,timeoutMs:25000,maxTokens:16,
      messages:[{role:'user',content:'Reply with OK'}]});
    if(!text)throw Object.assign(new Error('empty reply'),{status:0});
    return text;
  }catch(e){
    if(e.network)throw new Error(`Could not reach ${providerById(provider)?.short||'that provider'}. Check the base URL and try again.`);
    throw new Error(friendlyProviderError(provider,e.status));
  }
}
