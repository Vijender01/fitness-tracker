import {NextResponse} from 'next/server';import {currentUser} from '@/server/auth/auth';
import {appOrigin,exchangeCode,saveConnection,OAUTH_COOKIE,OAUTH_COOKIE_PATH} from '@/server/ai/openrouter';
export async function GET(req){
  const done=result=>{
    const res=NextResponse.redirect(`${appOrigin(req)}/settings?ai=${result}`);
    res.cookies.set(OAUTH_COOKIE,'',{path:OAUTH_COOKIE_PATH,maxAge:0});
    return res;
  };
  const q=new URL(req.url).searchParams,code=q.get('code');
  if(!code)return done('cancelled'); // OpenRouter sends no state when access is denied.
  let saved=null;try{saved=JSON.parse(req.cookies.get(OAUTH_COOKIE)?.value||'null');}catch{}
  const u=await currentUser();
  if(!u||!saved||saved.userId!==u.id||!saved.state||saved.state!==q.get('state'))return done('expired');
  try{await saveConnection(u.id,await exchangeCode(code,saved.verifier));return done('connected');}
  catch(e){console.error('OpenRouter connect failed:',e.message);return done('failed');}
}
