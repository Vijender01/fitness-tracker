import {NextResponse} from 'next/server';
import crypto from 'crypto';

// Starts Google OAuth. Only active when GOOGLE_CLIENT_ID/SECRET are set;
// otherwise returns 503 and the UI hides the button (see ?check=1).
export async function GET(req){
  const url=new URL(req.url);
  const configured=Boolean(process.env.GOOGLE_CLIENT_ID&&process.env.GOOGLE_CLIENT_SECRET);
  if(url.searchParams.get('check'))return NextResponse.json({google:configured});
  if(!configured)return NextResponse.json({error:'Google login is not configured'},{status:503});
  const state=crypto.randomBytes(24).toString('hex');
  const params=new URLSearchParams({
    client_id:process.env.GOOGLE_CLIENT_ID,
    redirect_uri:`${url.origin}/api/auth/google/callback`,
    response_type:'code',
    scope:'openid email profile',
    state,
    prompt:'select_account',
  });
  const res=NextResponse.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
  res.cookies.set('ft_oauth_state',state,{httpOnly:true,sameSite:'lax',path:'/',maxAge:600,secure:process.env.NODE_ENV==='production'});
  return res;
}
