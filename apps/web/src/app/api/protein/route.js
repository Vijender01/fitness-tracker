import {NextResponse} from 'next/server';import {db} from '@/lib/db';import {currentUser} from '@/server/auth/auth';
import {proteinRange,effectiveProteinG} from '@/lib/nutrition';
// Protein simulator: read current/recommended target, apply a personal
// override, or reset to recommended. Override is additive + nullable;
// recommended proteinG is never overwritten here.
const view=p=>p?{profile:{weightKg:p.weightKg,goal:p.goal,experience:p.experience,sex:p.sex||null,
  calories:p.calories,proteinG:p.proteinG,proteinOverrideG:p.proteinOverrideG??null},
  range:proteinRange(p),effectiveProteinG:effectiveProteinG(p)}:null;
export async function GET(){const u=await currentUser();if(!u)return NextResponse.json({error:'Login required'},{status:401});
 return NextResponse.json(view(u.profile));}
export async function POST(req){const u=await currentUser();if(!u)return NextResponse.json({error:'Login required'},{status:401});
 if(!u.profile)return NextResponse.json({error:'Set up your plan first'},{status:400});
 const b=await req.json().catch(()=>({}));
 let override=null;
 if(b.reset!==true){
  const {min,max}=proteinRange(u.profile);const g=Math.round(+b.proteinG);
  if(!Number.isFinite(g)||g<min||g>max)
   return NextResponse.json({error:`Choose between ${min}g and ${max}g per day`},{status:400});
  override=g===u.profile.proteinG?null:g; // applying recommended = no override
 }
 const profile=await db.profile.update({where:{userId:u.id},data:{proteinOverrideG:override}});
 return NextResponse.json(view(profile));}
