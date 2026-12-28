import {NextResponse} from 'next/server';import {db} from '@/lib/db';import {currentUser} from '@/server/auth/auth';
import {postWorkoutInsight} from '@/server/ai/ai.service';
export async function GET(){const u=await currentUser();if(!u)return NextResponse.json({error:'Login required'},{status:401});
 return NextResponse.json({sessions:await db.workoutSession.findMany({where:{userId:u.id},orderBy:{date:'desc'},take:20,include:{sets:true}})});}
export async function POST(req){const u=await currentUser();if(!u)return NextResponse.json({error:'Login required'},{status:401});
 const{title,durationMin,sets}=await req.json();
 const clean=(sets||[]).filter(s=>s.exercise&&+s.reps>0).map((s,i)=>({exercise:s.exercise,setNo:+s.setNo||i+1,reps:+s.reps,weightKg:+s.weightKg||0,restSec:+s.restSec||90}));
 if(!clean.length)return NextResponse.json({error:'Log at least one set'},{status:400});
 const session=await db.workoutSession.create({data:{userId:u.id,title:title||'Workout',durationMin:+durationMin||0,sets:{create:clean}},include:{sets:true}});
 // Process: embed summary into vector memory + generate coach insight.
 let ai=null;try{ai=await postWorkoutInsight(u,session);}catch(e){ai={error:String(e.message||e)};}
 return NextResponse.json({session,insight:ai?.insight||null,insightSource:ai?.source||null,
   memory:ai?.memory||null,similarCount:ai?.similarCount||0,llmError:ai?.llmError||ai?.error||null});}
