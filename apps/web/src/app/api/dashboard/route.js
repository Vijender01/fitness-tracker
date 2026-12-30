import {NextResponse} from 'next/server';import {db} from '@/lib/db';import {currentUser} from '@/server/auth/auth';
import {recommendationsFor} from '@/server/recommend';
import {aiStatus} from '@/server/ai/ai.service';
export async function GET(){const u=await currentUser();if(!u)return NextResponse.json({error:'Login required'},{status:401});
 const today=new Date().toISOString().slice(0,10);
 const[food,water,weights,sessions]=await Promise.all([
  db.foodLog.findMany({where:{userId:u.id,date:today}}),
  db.waterLog.findMany({where:{userId:u.id,date:today}}),
  db.weightLog.findMany({where:{userId:u.id},orderBy:{createdAt:'asc'},take:30}),
  db.workoutSession.findMany({where:{userId:u.id},orderBy:{date:'desc'},take:10,include:{sets:true}})]);
 let customProgram=null;try{customProgram=await db.customProgram.findFirst({where:{userId:u.id,isActive:true},include:{days:true}});if(customProgram)customProgram={...customProgram,days:[...customProgram.days].sort((a,b)=>a.weekday-b.weekday)};}catch{}
 const [latestInsight,memoryCount]=await Promise.all([
  db.memoryEmbedding.findFirst({where:{userId:u.id,kind:'insight'},orderBy:{createdAt:'desc'}}),
  db.memoryEmbedding.count({where:{userId:u.id}})]);
 const prs={};sessions.forEach(s=>s.sets.forEach(x=>{if(!prs[x.exercise]||x.weightKg>prs[x.exercise])prs[x.exercise]=x.weightKg;}));
 return NextResponse.json({profile:u.profile,today,
  calories:food.reduce((a,f)=>a+f.calories,0),protein:food.reduce((a,f)=>a+f.proteinG,0),
  carbs:food.some(f=>f.carbsG!=null)?food.reduce((a,f)=>a+(f.carbsG||0),0):null,
  waterMl:water.reduce((a,w)=>a+w.ml,0),weights,sessions,prs,
  customProgram,recommendations:recommendationsFor(u.profile?.plan,sessions,await adjustmentsFor(u.id),(customProgram?.days||[]).flatMap(d=>d.exercises||[])),
  ai:aiStatus(),latestInsight:latestInsight?.text||null,memoryCount});}

async function adjustmentsFor(userId){try{const rows=await db.exerciseAdjustment.findMany({where:{userId}});const o={};rows.forEach(r=>o[r.exercise]={factor:r.factor,reason:r.reason});return o;}catch{return{};}}
