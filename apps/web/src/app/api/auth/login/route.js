import {NextResponse} from 'next/server';import bcrypt from 'bcryptjs';import {db} from '@/lib/db';
import {signToken,setAuthCookie,publicUser,touchLastActive} from '@/server/auth/auth';
import {sendAccountEmail,verificationRequired} from '@/server/auth/email';
export async function POST(req){
  const b=await req.json();const email=String(b.email||'').trim().toLowerCase();
  const user=await db.user.findUnique({where:{email},include:{profile:true}});
  if(!user||!(await bcrypt.compare(String(b.password||''),user.passwordHash)))
    return NextResponse.json({error:'Invalid email or password'+(process.env.GOOGLE_CLIENT_ID?'. If you have used Google login, choose Continue with Google.':'')},{status:401});
  if(user.isActive===false)return NextResponse.json({error:'Your account has been deactivated by the admin. Please contact the admin to reactivate it.'},{status:403});
  if(!user.emailVerifiedAt&&verificationRequired()){
    const sent=await sendAccountEmail(user,'verify');
    return NextResponse.json({needsVerification:true,error:{
      sent:`Please confirm your email first. We sent a link to ${email}.`,
      wait:`Please confirm your email first. We sent a link to ${email} a moment ago. If it does not arrive, check spam, then log in again in 2 minutes for a new one.`,
      failed:'Please confirm your email first. We could not send the link. Try again shortly.'}[sent]},{status:403});
  }
  await touchLastActive({...user,lastActiveAt:null});setAuthCookie(signToken(user));return NextResponse.json({user:publicUser(user)});
}
