import {NextResponse} from 'next/server';import bcrypt from 'bcryptjs';import {db} from '@/lib/db';
import {publicUser,setAuthCookie,signToken,userFromEmailToken} from '@/server/auth/auth';
// Needs the link and the password. The link proves access to the inbox; the password
// proves this is who signed up. So an owner who clicks a link for an account someone
// else created with their address cannot confirm it for that person.
export async function POST(req){
  const b=await req.json();const u=await userFromEmailToken(b.token,'verify');
  if(!u)return NextResponse.json({error:'This link has expired or is no longer valid. Log in to get a new one.'},{status:400});
  if(!(await bcrypt.compare(String(b.password||''),u.passwordHash)))return NextResponse.json({error:'That password is not correct.'},{status:401});
  await db.user.updateMany({where:{id:u.id,emailVerifiedAt:null},data:{emailVerifiedAt:new Date()}});
  const user=await db.user.findUnique({where:{id:u.id},include:{profile:true}});
  setAuthCookie(signToken(user));return NextResponse.json({user:publicUser(user)});
}
