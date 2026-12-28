import jwt from 'jsonwebtoken';import {cookies} from 'next/headers';import {db} from '@/lib/db';
const SECRET=()=>process.env.JWT_SECRET||'dev-secret-change-me';
export function signToken(user){return jwt.sign({sub:user.id,email:user.email},SECRET(),{expiresIn:'30d'});}
export function setAuthCookie(token){cookies().set('ft_token',token,{httpOnly:true,sameSite:'lax',path:'/',maxAge:60*60*24*30,secure:process.env.NODE_ENV==='production'});}
export async function currentUser(){
  const t=cookies().get('ft_token')?.value; if(!t)return null;
  try{const p=jwt.verify(t,SECRET());return await db.user.findUnique({where:{id:p.sub},include:{profile:true}});}catch{return null;}
}
export const publicUser=u=>u?{id:u.id,name:u.name,email:u.email,profile:u.profile||null}:null;
