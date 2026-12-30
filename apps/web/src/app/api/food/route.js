import {NextResponse} from 'next/server';import {db} from '@/lib/db';import {currentUser} from '@/server/auth/auth';
import {storeMemory} from '@/server/ai/embeddings';
const today=()=>new Date().toISOString().slice(0,10);
export async function GET(){const u=await currentUser();if(!u)return NextResponse.json({error:'Login required'},{status:401});
 return NextResponse.json({items:await db.foodLog.findMany({where:{userId:u.id,date:today()},orderBy:{createdAt:'asc'}}),profile:u.profile});}
export async function POST(req){const u=await currentUser();if(!u)return NextResponse.json({error:'Login required'},{status:401});
 const b=await req.json();const date=b.date||today();
 const item=await db.foodLog.create({data:{userId:u.id,date,meal:b.meal||'Meal',name:b.name||'Food',calories:+b.calories||0,proteinG:+b.proteinG||0,carbsG:b.carbsG===''||b.carbsG==null?null:Math.max(0,Math.round(+b.carbsG)||0)}});
 // Refresh the food-day summary in vector memory.
 try{const day=await db.foodLog.findMany({where:{userId:u.id,date}});
  const cal=day.reduce((a,f)=>a+f.calories,0),pro=day.reduce((a,f)=>a+f.proteinG,0);
  await db.memoryEmbedding.deleteMany({where:{userId:u.id,kind:'food-day',text:{startsWith:`Food ${date}:`}}});
  await storeMemory(u.id,'food-day',
   `Food ${date}: ${cal} kcal, ${pro}g protein. Meals: ${day.map(f=>`${f.meal} ${f.name} (${f.calories} kcal, ${f.proteinG}g protein)`).join('; ')}`,
   {date,calories:cal,proteinG:pro});}catch{}
 return NextResponse.json({item});}
