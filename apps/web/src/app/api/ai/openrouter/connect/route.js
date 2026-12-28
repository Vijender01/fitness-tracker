import {NextResponse} from 'next/server';import {currentUser} from '@/server/auth/auth';
import {encryptionReady} from '@/server/ai/crypto';
import {appOrigin,startOAuth,OAUTH_COOKIE,OAUTH_COOKIE_PATH} from '@/server/ai/openrouter';
export async function POST(req){
  const u=await currentUser();if(!u)return NextResponse.json({error:'Login required'},{status:401});
  if(!encryptionReady())return NextResponse.json({error:'AI connections are not set up on this server (AI_KEY_SECRET is missing).'},{status:503});
  const{url,verifier,state}=startOAuth(appOrigin(req));
  const res=NextResponse.json({url});
  res.cookies.set(OAUTH_COOKIE,JSON.stringify({verifier,state,userId:u.id}),{httpOnly:true,sameSite:'lax',
    path:OAUTH_COOKIE_PATH,maxAge:600,secure:process.env.NODE_ENV==='production'});
  return res;
}
