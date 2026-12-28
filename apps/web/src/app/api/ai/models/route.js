import {NextResponse} from 'next/server';import {currentUser} from '@/server/auth/auth';
import {listModels} from '@/server/ai/openrouter';
export async function GET(){
  if(!await currentUser())return NextResponse.json({error:'Login required'},{status:401});
  try{return NextResponse.json({models:await listModels()});}
  catch{return NextResponse.json({error:'Could not load the model list from OpenRouter.'},{status:502});}
}
