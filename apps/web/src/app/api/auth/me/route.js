import {NextResponse} from 'next/server';import {currentUser,publicUser} from '@/server/auth/auth';
export async function GET(){const u=await currentUser();return NextResponse.json({user:publicUser(u)});}
