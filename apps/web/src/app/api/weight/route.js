import {NextResponse} from 'next/server';import {db} from '@/lib/db';import {currentUser} from '@/server/auth/auth';
export async function POST(req){const u=await currentUser();if(!u)return NextResponse.json({error:'Login required'},{status:401});
 const{weightKg}=await req.json();if(!+weightKg)return NextResponse.json({error:'Weight required'},{status:400});
 const log=await db.weightLog.create({data:{userId:u.id,date:new Date().toISOString().slice(0,10),weightKg:+weightKg}});
 if(u.profile)await db.profile.update({where:{userId:u.id},data:{weightKg:+weightKg}});
 return NextResponse.json({log});}
