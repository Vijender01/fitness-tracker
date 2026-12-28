import {NextResponse} from 'next/server';import {db} from '@/lib/db';import {currentUser} from '@/server/auth/auth';
export async function POST(req){const u=await currentUser();if(!u)return NextResponse.json({error:'Login required'},{status:401});
 const{ml}=await req.json();const date=new Date().toISOString().slice(0,10);
 await db.waterLog.create({data:{userId:u.id,date,ml:+ml||250}});
 const all=await db.waterLog.findMany({where:{userId:u.id,date}});
 return NextResponse.json({waterMl:all.reduce((a,w)=>a+w.ml,0)});}
