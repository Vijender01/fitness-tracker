import {NextResponse} from 'next/server';import bcrypt from 'bcryptjs';import {db} from '@/lib/db';
import {signToken,setAuthCookie,publicUser} from '@/server/auth/auth';
import {sendAccountEmail,verificationRequired} from '@/server/auth/email';
export async function POST(req){
  const b=await req.json();const name=String(b.name||'').trim(),email=String(b.email||'').trim().toLowerCase(),password=String(b.password||'');
  if(!name||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||password.length<6)return NextResponse.json({error:'Name, valid email and 6+ char password required'},{status:400});
  if(await db.user.findUnique({where:{email}}))return NextResponse.json({error:'Email already registered'},{status:409});
  const user=await db.user.create({data:{name,email,passwordHash:await bcrypt.hash(password,10),lastActiveAt:new Date()},include:{profile:true}});
  if(verificationRequired()){
    const sent=await sendAccountEmail(user,'verify');
    return NextResponse.json({needsVerification:true,message:sent==='failed'
      ?'Account created, but we could not send the confirmation email. Log in to try again.'
      :`Account created. We sent a link to ${email}. Open it to confirm your email.`});
  }
  setAuthCookie(signToken(user));return NextResponse.json({user:publicUser(user)});
}
