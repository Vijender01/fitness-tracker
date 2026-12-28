import {NextResponse} from 'next/server';import bcrypt from 'bcryptjs';import {db} from '@/lib/db';
import {signToken,setAuthCookie,publicUser} from '@/server/auth/auth';
export async function POST(req){const{email,password}=await req.json();
 const user=await db.user.findUnique({where:{email:(email||'').toLowerCase()},include:{profile:true}});
 if(!user||!(await bcrypt.compare(password||'',user.passwordHash)))return NextResponse.json({error:'Invalid email or password'+(process.env.GOOGLE_CLIENT_ID?'. If you have used Google login, choose Continue with Google.':'')},{status:401});
 setAuthCookie(signToken(user));return NextResponse.json({user:publicUser(user)});}
