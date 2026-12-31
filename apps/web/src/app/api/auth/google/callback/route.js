import {NextResponse} from 'next/server';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import {db} from '@/lib/db';
import {signToken,setAuthCookie,touchLastActive} from '@/server/auth/auth';

// Google OAuth callback: exchange code, fetch profile, find-or-create user,
// link to an existing email/password account with the same verified email,
// then set the same JWT cookie as email login.
// Email signup does not prove ownership of the address, so whoever created that
// account may not be its owner. Unless its email was verified, first link revokes the
// old password, all sessions and any connected AI account.
const unusablePassword=()=>bcrypt.hash(crypto.randomBytes(32).toString('hex'),10);
export async function GET(req){
  const url=new URL(req.url);
  const fail=msg=>NextResponse.redirect(`${url.origin}/?error=${encodeURIComponent(msg)}`);
  if(!process.env.GOOGLE_CLIENT_ID||!process.env.GOOGLE_CLIENT_SECRET)return fail('Google login is not configured');
  const code=url.searchParams.get('code');
  const state=url.searchParams.get('state');
  const cookieState=req.cookies.get('ft_oauth_state')?.value;
  if(!code||!state||!cookieState||state!==cookieState)return fail('Google login failed, please try again');
  try{
    const tokenRes=await fetch('https://oauth2.googleapis.com/token',{
      method:'POST',
      headers:{'Content-Type':'application/x-www-form-urlencoded'},
      body:new URLSearchParams({
        code,
        client_id:process.env.GOOGLE_CLIENT_ID,
        client_secret:process.env.GOOGLE_CLIENT_SECRET,
        redirect_uri:`${url.origin}/api/auth/google/callback`,
        grant_type:'authorization_code',
      }),
    });
    const token=await tokenRes.json();
    if(!tokenRes.ok||!token.access_token)return fail('Google login failed, please try again');
    const profileRes=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{
      headers:{Authorization:`Bearer ${token.access_token}`},
    });
    const profile=await profileRes.json();
    const email=(profile.email||'').toLowerCase();
    if(!profileRes.ok||!profile.sub||!email||profile.email_verified!==true)return fail('Google account email is not verified');
    let user=await db.user.findUnique({where:{googleId:profile.sub},include:{profile:true}});
    if(!user){
      const existing=await db.user.findUnique({where:{email}});
      if(existing?.googleId)return fail('This email is already linked to a different Google account');
      if(existing){
        // the googleId:null condition makes concurrent first logins safe: only one can link.
        const trusted=Boolean(existing.emailVerifiedAt);
        [,user]=await db.$transaction([
          db.aiConnection.deleteMany({where:{userId:trusted?'':existing.id}}),
          db.user.update({where:{id:existing.id,AND:{googleId:null,emailVerifiedAt:existing.emailVerifiedAt}},
            data:{googleId:profile.sub,...(trusted?{}:{emailVerifiedAt:new Date(),passwordHash:await unusablePassword()})},include:{profile:true}}),
        ]);
      }
    }
    if(!user){
      user=await db.user.create({
        data:{
          name:profile.name||email.split('@')[0],
          email,
          googleId:profile.sub,
          emailVerifiedAt:new Date(),
          // Unusable random password; they can set one with Forgot password.
          passwordHash:await unusablePassword(),
          lastActiveAt:new Date(),
        },
        include:{profile:true},
      });
    }
    if(user.isActive===false)return fail('Your account has been deactivated by the admin. Please contact the admin to reactivate it.');
    await touchLastActive({...user,lastActiveAt:null});
    setAuthCookie(signToken(user));
    const res=NextResponse.redirect(`${url.origin}${user.profile?'/dashboard':'/onboarding'}`);
    res.cookies.delete('ft_oauth_state');
    return res;
  }catch(e){
    console.error('Google login failed:',e.message);
    return fail('Google login failed, please try again');
  }
}
