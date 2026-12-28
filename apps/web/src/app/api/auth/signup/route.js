import {NextResponse} from 'next/server';import bcrypt from 'bcryptjs';import {db} from '@/lib/db';
import {signToken,setAuthCookie,publicUser} from '@/server/auth/auth';
export async function POST(req){const{name,email,password}=await req.json();
 if(!name||!email||!password||password.length<6)return NextResponse.json({error:'Name, email and 6+ char password required'},{status:400});
 if(await db.user.findUnique({where:{email:email.toLowerCase()}}))return NextResponse.json({error:'Email already registered'},{status:409});
 const user=await db.user.create({data:{name,email:email.toLowerCase(),passwordHash:await bcrypt.hash(password,10)},include:{profile:true}});
 setAuthCookie(signToken(user));return NextResponse.json({user:publicUser(user)});}
