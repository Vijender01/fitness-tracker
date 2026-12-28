import {NextResponse} from 'next/server';import bcrypt from 'bcryptjs';import {db} from '@/lib/db';
import {publicUser,setAuthCookie,signToken,userFromEmailToken} from '@/server/auth/auth';
const expired=()=>NextResponse.json({error:'This link has expired or was already used. Ask for a new one.'},{status:400});
export async function POST(req){
  const b=await req.json();const password=String(b.password||'');
  if(password.length<6)return NextResponse.json({error:'Use at least 6 characters'},{status:400});
  const old=await userFromEmailToken(b.token,'reset');if(!old)return expired();
  const passwordHash=await bcrypt.hash(password,10);
  // Matching the old hash makes the link single-use. The new hash also signs out
  // every existing session.
  const {count}=await db.user.updateMany({where:{id:old.id,passwordHash:old.passwordHash},
    data:{passwordHash,emailVerifiedAt:old.emailVerifiedAt||new Date()}});
  if(!count)return expired();
  // Until now nobody had proven they own this email, so do not trust an AI account
  // that was connected before.
  if(!old.emailVerifiedAt)await db.aiConnection.deleteMany({where:{userId:old.id}});
  const user=await db.user.findUnique({where:{id:old.id},include:{profile:true}});
  setAuthCookie(signToken(user));return NextResponse.json({user:publicUser(user)});
}
