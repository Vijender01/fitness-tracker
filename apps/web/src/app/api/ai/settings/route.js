import {NextResponse} from 'next/server';import {db} from '@/lib/db';import {currentUser} from '@/server/auth/auth';
import {aiStatus,testConnection} from '@/server/ai/ai.service';
import {encryptionReady} from '@/server/ai/crypto';
import {getConnection,listModels,manageUrl} from '@/server/ai/openrouter';
const login=()=>NextResponse.json({error:'Login required'},{status:401});
const notConnected=()=>NextResponse.json({error:'No AI account connected'},{status:404});
// Never returns the key itself.
export async function GET(){
  const u=await currentUser();if(!u)return login();
  const c=await getConnection(u.id);
  return NextResponse.json({available:encryptionReady(),ai:await aiStatus(u.id),
    connection:c&&{model:c.model,lastError:c.lastError,createdAt:c.createdAt,manageUrl:manageUrl(c)}});
}
export async function PATCH(req){
  const u=await currentUser();if(!u)return login();
  const{model}=await req.json();
  let models;try{models=await listModels();}
  catch{return NextResponse.json({error:'Could not load the model list from OpenRouter.'},{status:502});}
  if(!models.some(m=>m.id===model))return NextResponse.json({error:'Unknown model'},{status:400});
  const r=await db.aiConnection.updateMany({where:{userId:u.id},data:{model,lastError:null}});
  return r.count?NextResponse.json({model}):notConnected();
}
// Sends one tiny request to the user's chosen model.
export async function POST(){
  const u=await currentUser();if(!u)return login();
  if(!await getConnection(u.id))return notConnected();
  try{await testConnection(u.id);return NextResponse.json({ok:true});}
  catch(e){return NextResponse.json({error:e.message},{status:502});}
}
export async function DELETE(){
  const u=await currentUser();if(!u)return login();
  const c=await getConnection(u.id);
  await db.aiConnection.deleteMany({where:{userId:u.id}});
  return NextResponse.json({ok:true,manageUrl:c?manageUrl(c):null});
}
