import {NextResponse} from 'next/server';import {db} from '@/lib/db';import {currentUser} from '@/server/auth/auth';
import {targets} from '@/server/plans/generator';import {aiPlan} from '@/server/ai/ai.service';
export async function GET(){const u=await currentUser();if(!u)return NextResponse.json({error:'Login required'},{status:401});
 const profile=await db.profile.findUnique({where:{userId:u.id}});
 return NextResponse.json({profile:profile||null});}
export async function POST(req){const u=await currentUser();if(!u)return NextResponse.json({error:'Login required'},{status:401});
 const b=await req.json();
 const p={age:+b.age,heightCm:+b.heightCm,weightKg:+b.weightKg,goal:b.goal,diet:b.diet,experience:b.experience,
  gymDays:+b.gymDays,workoutTime:b.workoutTime||'7:30 PM',mealTimes:b.mealTimes||''};
 if(!p.age||!p.heightCm||!p.weightKg)return NextResponse.json({error:'Age, height and weight required'},{status:400});
 const t=targets(p);const{plan,source}=await aiPlan(p,u.id);
 const profile=await db.profile.upsert({where:{userId:u.id},update:{...p,...t,plan},create:{userId:u.id,...p,...t,plan}});
 await db.weightLog.create({data:{userId:u.id,date:new Date().toISOString().slice(0,10),weightKg:p.weightKg}});
 return NextResponse.json({profile,source});}
