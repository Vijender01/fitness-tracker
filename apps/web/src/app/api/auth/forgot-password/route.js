import {NextResponse} from 'next/server';import {db} from '@/lib/db';
import {emailAvailable,sendAccountEmail} from '@/server/auth/email';
export const dynamic='force-dynamic';
export async function GET(){return NextResponse.json({available:emailAvailable()});}
export async function POST(req){
  if(!emailAvailable())return NextResponse.json({error:'Password reset is not set up on this server yet.'},{status:503});
  const email=String((await req.json()).email||'').trim().toLowerCase();
  const user=email&&await db.user.findUnique({where:{email}});
  if(user)await sendAccountEmail(user,'reset');
  // Same reply either way, so this form does not reveal who has an account.
  return NextResponse.json({message:'If that email has an account, a reset link is on its way. Check spam too. You can ask for another after 2 minutes.'});
}
