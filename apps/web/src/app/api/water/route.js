import {NextResponse} from 'next/server';import {db} from '@/lib/db';import {currentUser} from '@/server/auth/auth';import {waterThresholds,waterWarning,WATER_LIMITS} from '@/lib/nutrition';
export async function POST(req){const u=await currentUser();if(!u)return NextResponse.json({error:'Login required'},{status:401});
 const body=await req.json().catch(()=>({}));const ml=Math.round(+body.ml);
 if(!Number.isFinite(ml)||ml<=0)return NextResponse.json({error:'Enter a water amount above 0 ml.'},{status:400});
 if(ml>WATER_LIMITS.singleMaxMl)return NextResponse.json({error:`One entry can be at most ${WATER_LIMITS.singleMaxMl}ml. Log a glass/bottle at a time — drinking about 1L or more in an hour is already more than healthy kidneys usually clear.`},{status:400});
 const date=new Date().toISOString().slice(0,10);
 const [profile,all]=await Promise.all([db.profile.findUnique({where:{userId:u.id}}),db.waterLog.findMany({where:{userId:u.id,date}})]);
 const current=all.reduce((a,w)=>a+w.ml,0);const target=profile?.waterMl||3000;const t=waterThresholds(target);const next=current+ml;
 if(next>t.hardMl)return NextResponse.json({error:`Daily safety cap reached: ${(current/1000).toFixed(2)}L already logged, cap is ${(t.hardMl/1000).toFixed(0)}L. Do not force more water today. If this was a logging mistake, check today's entries.`,waterMl:current,warning:waterWarning(current,target)},{status:400});
 if(next>=t.softMl&&!body.confirm){
   const strong=next>=t.strongMl;
   return NextResponse.json({needsConfirm:true,waterMl:current,nextMl:next,targetMl:target,level:strong?'strong':'soft',
     message:`You are already at ${(current/1000).toFixed(2)}L and this takes you to ${(next/1000).toFixed(2)}L, above your ${(target/1000).toFixed(1)}L target. Drinking far beyond need can be harmful — it can dilute blood sodium, especially if drunk fast. Heat or long training can justify more. Log anyway?`},{status:409});
 }
 await db.waterLog.create({data:{userId:u.id,date,ml}});
 return NextResponse.json({waterMl:next,targetMl:target,warning:waterWarning(next,target)});}
