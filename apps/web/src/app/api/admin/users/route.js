import {NextResponse} from 'next/server';
import {db} from '@/lib/db';
import {currentUser,isAdmin,adminEmails} from '@/server/auth/auth';

// Admin-only user management. Never returns password hashes or tokens.
async function requireAdmin(){
  const u=await currentUser();
  return u&&isAdmin(u)?u:null;
}
const forbidden=()=>NextResponse.json({error:'Admin access only'},{status:403});

export async function GET(){
  const admin=await requireAdmin();
  if(!admin)return forbidden();
  const [users,sessionMax,foodMax,waterMax,weightMax,totalWorkouts,totalFood]=await Promise.all([
    db.user.findMany({
      orderBy:{createdAt:'desc'},
      select:{id:true,name:true,email:true,createdAt:true,isActive:true,lastActiveAt:true,
        profile:{select:{goal:true,experience:true,gymDays:true}},
        _count:{select:{sessions:true,foodLogs:true,waterLogs:true}}},
    }),
    db.workoutSession.groupBy({by:['userId'],_max:{date:true}}),
    db.foodLog.groupBy({by:['userId'],_max:{createdAt:true}}),
    db.waterLog.groupBy({by:['userId'],_max:{createdAt:true}}),
    db.weightLog.groupBy({by:['userId'],_max:{createdAt:true}}),
    db.workoutSession.count(),
    db.foodLog.count(),
  ]);
  const latest={};
  const consider=(userId,when,source)=>{
    if(!when)return;
    const t=new Date(when).getTime();
    if(!latest[userId]||t>latest[userId].t)latest[userId]={t,source};
  };
  for(const r of sessionMax)consider(r.userId,r._max.date,'workout');
  for(const r of foodMax)consider(r.userId,r._max.createdAt,'food log');
  for(const r of waterMax)consider(r.userId,r._max.createdAt,'water log');
  for(const r of weightMax)consider(r.userId,r._max.createdAt,'weight log');

  const now=Date.now(),day=24*60*60*1000;
  const list=users.map(u=>{
    // Last active: tracked stamp once available; before that, inferred from
    // the user's latest recorded activity and labelled as such.
    let lastActiveAt=u.lastActiveAt?new Date(u.lastActiveAt).getTime():null;
    let lastActiveSource=lastActiveAt?'tracked':null;
    const inf=latest[u.id];
    if(inf&&(!lastActiveAt||inf.t>lastActiveAt)){lastActiveAt=inf.t;lastActiveSource='inferred from '+inf.source;}
    return {
      id:u.id,name:u.name,email:u.email,
      joinedAt:u.createdAt,
      isActive:u.isActive!==false,
      isAdmin:adminEmails().includes(u.email.toLowerCase()),
      goal:u.profile?.goal||null,
      experience:u.profile?.experience||null,
      gymDays:u.profile?.gymDays??null,
      workouts:u._count.sessions,
      foodLogs:u._count.foodLogs,
      lastActiveAt:lastActiveAt?new Date(lastActiveAt).toISOString():null,
      lastActiveSource,
    };
  }).sort((a,b)=>(b.lastActiveAt?Date.parse(b.lastActiveAt):0)-(a.lastActiveAt?Date.parse(a.lastActiveAt):0));

  const activeWithin=ms=>list.filter(u=>u.lastActiveAt&&now-Date.parse(u.lastActiveAt)<=ms).length;
  return NextResponse.json({
    stats:{
      totalUsers:list.length,
      activeUsers:list.filter(u=>u.isActive).length,
      deactivatedUsers:list.filter(u=>!u.isActive).length,
      activeToday:activeWithin(day),
      active7d:activeWithin(7*day),
      active30d:activeWithin(30*day),
      newSignups7d:list.filter(u=>now-Date.parse(u.joinedAt)<=7*day).length,
      totalWorkouts,totalFoodLogs:totalFood,
    },
    users:list,
  });
}

export async function PATCH(req){
  const admin=await requireAdmin();
  if(!admin)return forbidden();
  const b=await req.json().catch(()=>({}));
  const userId=String(b.userId||'');
  if(!userId||typeof b.isActive!=='boolean')
    return NextResponse.json({error:'userId and isActive required'},{status:400});
  const target=await db.user.findUnique({where:{id:userId},select:{id:true,email:true,isActive:true}});
  if(!target)return NextResponse.json({error:'User not found'},{status:404});
  if(target.id===admin.id||adminEmails().includes(target.email.toLowerCase()))
    return NextResponse.json({error:'Admin accounts cannot be deactivated'},{status:400});
  const updated=await db.user.update({where:{id:userId},data:{isActive:b.isActive},
    select:{id:true,email:true,isActive:true}});
  return NextResponse.json({user:updated});
}
