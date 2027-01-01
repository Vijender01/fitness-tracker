import {NextResponse} from 'next/server';import {db} from '@/lib/db';import {currentUser} from '@/server/auth/auth';
import {targets,generatePlan} from '@/server/plans/generator';import {aiPlan} from '@/server/ai/ai.service';
export async function GET(){const u=await currentUser();if(!u)return NextResponse.json({error:'Login required'},{status:401});
 const profile=await db.profile.findUnique({where:{userId:u.id}});
 return NextResponse.json({profile:profile||null});}
const optNum=(v,lo,hi)=>{const n=parseFloat(v);return Number.isFinite(n)&&n>=lo&&n<=hi?n:null;};
export async function POST(req){const u=await currentUser();if(!u)return NextResponse.json({error:'Login required — please log in again'},{status:401});
 try{
 const b=await req.json().catch(()=>({}));
 const p={age:Math.round(+b.age),heightCm:+b.heightCm,weightKg:+b.weightKg,
  goal:['muscle-gain','fat-loss','strength','maintain'].includes(b.goal)?b.goal:'muscle-gain',
  diet:['veg','veg-eggs','non-veg'].includes(b.diet)?b.diet:'veg-eggs',
  experience:['beginner','intermediate','experienced'].includes(b.experience)?b.experience:'beginner',
  gymDays:Math.min(6,Math.max(3,Math.round(+b.gymDays)||4)),workoutTime:String(b.workoutTime||'7:30 PM').slice(0,40),mealTimes:String(b.mealTimes||'').slice(0,200),
  // Optional trainer-feedback fields — absent/invalid stays null, never blocks saving.
  muscleMassKg:optNum(b.muscleMassKg,5,150),bodyFatPct:optNum(b.bodyFatPct,2,60),
  trainingIntensity:['moderate','regular','intense'].includes(b.trainingIntensity)?b.trainingIntensity:null,
  returningAfterBreak:typeof b.returningAfterBreak==='boolean'?b.returningAfterBreak:null,
  daysSinceLastWorkout:optNum(b.daysSinceLastWorkout,0,3650)!=null?Math.round(+b.daysSinceLastWorkout):null,
  jointPainToday:['knee','shoulder','back','none'].includes(b.jointPainToday)?b.jointPainToday:null,
  sex:['female','male'].includes(b.sex)?b.sex:null};
 if(!p.age||p.age<10||p.age>100||!p.heightCm||p.heightCm<100||p.heightCm>250||!p.weightKg||p.weightKg<30||p.weightKg>300)
  return NextResponse.json({error:'Please check age, height (cm) and weight (kg) — values look out of range'},{status:400});
 const t=targets(p);
 // AI generation must never block saving: fall back to rule-based plan.
 let plan,source='rule-based';
 try{({plan,source}=await aiPlan(p,u.id));}catch(e){console.error('Plan generation failed, using rule-based:',e.message);plan=generatePlan(p);source='rule-based-fallback';}
 if(!plan||typeof plan!=='object'||!Array.isArray(plan.workout)||!Array.isArray(plan.meals)){plan=generatePlan(p);source='rule-based-fallback';}
 // Transparent formula stored with the plan + on the profile.
 plan={...plan,explanations:t.formula};
 const data={...p,proteinOverrideG:null,calories:t.calories,proteinG:t.proteinG,carbsG:t.carbsG,waterMl:t.waterMl,proteinFormula:t.formula,plan};
 const profile=await db.profile.upsert({where:{userId:u.id},update:data,create:{userId:u.id,...data}});
 try{await db.weightLog.create({data:{userId:u.id,date:new Date().toISOString().slice(0,10),weightKg:p.weightKg}});}catch(e){console.error('Weight log failed (non-fatal):',e.message);}
 return NextResponse.json({profile,source});
 }catch(e){console.error('Onboarding save failed:',e);
  return NextResponse.json({error:'Could not save your plan right now. Please tap Generate again — if it keeps failing, log out and log back in.'},{status:500});}}
