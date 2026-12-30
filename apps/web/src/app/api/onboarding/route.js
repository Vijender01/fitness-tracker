import {NextResponse} from 'next/server';import {db} from '@/lib/db';import {currentUser} from '@/server/auth/auth';
import {targets,generatePlan} from '@/server/plans/generator';import {aiPlan} from '@/server/ai/ai.service';
export async function GET(){const u=await currentUser();if(!u)return NextResponse.json({error:'Login required'},{status:401});
 const profile=await db.profile.findUnique({where:{userId:u.id}});
 return NextResponse.json({profile:profile||null});}
export async function POST(req){const u=await currentUser();if(!u)return NextResponse.json({error:'Login required — please log in again'},{status:401});
 try{
 const b=await req.json().catch(()=>({}));
 const p={age:Math.round(+b.age),heightCm:+b.heightCm,weightKg:+b.weightKg,
  goal:['muscle-gain','fat-loss','strength','maintain'].includes(b.goal)?b.goal:'muscle-gain',
  diet:['veg','veg-eggs','non-veg'].includes(b.diet)?b.diet:'veg-eggs',
  experience:['beginner','intermediate','experienced'].includes(b.experience)?b.experience:'beginner',
  gymDays:Math.min(6,Math.max(3,Math.round(+b.gymDays)||4)),workoutTime:String(b.workoutTime||'7:30 PM').slice(0,40),mealTimes:String(b.mealTimes||'').slice(0,200)};
 if(!p.age||p.age<10||p.age>100||!p.heightCm||p.heightCm<100||p.heightCm>250||!p.weightKg||p.weightKg<30||p.weightKg>300)
  return NextResponse.json({error:'Please check age, height (cm) and weight (kg) — values look out of range'},{status:400});
 const t=targets(p);
 // AI generation must never block saving: fall back to rule-based plan.
 let plan,source='rule-based';
 try{({plan,source}=await aiPlan(p,u.id));}catch(e){console.error('Plan generation failed, using rule-based:',e.message);plan=generatePlan(p);source='rule-based-fallback';}
 const profile=await db.profile.upsert({where:{userId:u.id},update:{...p,...t,plan},create:{userId:u.id,...p,...t,plan}});
 try{await db.weightLog.create({data:{userId:u.id,date:new Date().toISOString().slice(0,10),weightKg:p.weightKg}});}catch(e){console.error('Weight log failed (non-fatal):',e.message);}
 return NextResponse.json({profile,source});
 }catch(e){console.error('Onboarding save failed:',e);
  return NextResponse.json({error:'Could not save your plan right now. Please tap Generate again — if it keeps failing, log out and log back in.'},{status:500});}}
