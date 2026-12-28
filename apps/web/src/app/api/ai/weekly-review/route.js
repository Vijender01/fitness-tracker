import {NextResponse} from 'next/server';import {currentUser} from '@/server/auth/auth';
import {weeklyReview,aiStatus} from '@/server/ai/ai.service';
export async function GET(){const u=await currentUser();if(!u)return NextResponse.json({error:'Login required'},{status:401});
 return NextResponse.json({ai:await aiStatus(u.id)});}
export async function POST(){const u=await currentUser();if(!u)return NextResponse.json({error:'Login required'},{status:401});
 const r=await weeklyReview(u);return NextResponse.json({...r,ai:await aiStatus(u.id)});}
