import {createHmac} from 'crypto';import jwt from 'jsonwebtoken';import {cookies} from 'next/headers';import {db} from '@/lib/db';
const SECRET=()=>process.env.JWT_SECRET||'dev-secret-change-me';
// Ties a session to the current password: replacing passwordHash signs out every
// older session. Tokens issued before this check have no pw and are rejected.
const passwordTag=user=>createHmac('sha256',SECRET()).update(`${user.id}:${user.passwordHash}`).digest('base64url').slice(0,22);
export function signToken(user){return jwt.sign({sub:user.id,email:user.email,pw:passwordTag(user)},SECRET(),{expiresIn:'30d'});}
export function setAuthCookie(token){cookies().set('ft_token',token,{httpOnly:true,sameSite:'lax',path:'/',maxAge:60*60*24*30,secure:process.env.NODE_ENV==='production'});}
export const adminEmails=()=>(process.env.ADMIN_EMAILS||'vijendersingh580@gmail.com').split(',').map(e=>e.trim().toLowerCase()).filter(Boolean);
export const isAdmin=user=>Boolean(user&&adminEmails().includes(String(user.email||'').toLowerCase()));
// Throttled last-activity stamp: at most one write per user per 5 minutes.
export async function touchLastActive(user){
  try{
    const last=user.lastActiveAt?new Date(user.lastActiveAt).getTime():0;
    if(Date.now()-last>5*60*1000)await db.user.update({where:{id:user.id},data:{lastActiveAt:new Date()}});
  }catch{}
}
export async function currentUser(){
  const t=cookies().get('ft_token')?.value; if(!t)return null;
  try{const p=jwt.verify(t,SECRET());
    const u=await db.user.findUnique({where:{id:p.sub},include:{profile:true}});
    if(!u||p.pw!==passwordTag(u))return null;
    // Deactivated accounts are blocked everywhere (data preserved, reversible).
    if(u.isActive===false)return null;
    touchLastActive(u);
    return u;}catch{return null;}
}
// Tokens for emailed links. They carry no pw claim, so they never work as a session.
// They are tied to the current password: any password change cancels them.
export const signEmailToken=(user,use)=>jwt.sign({sub:user.id,use,tag:passwordTag(user)},SECRET(),{expiresIn:use==='reset'?'1h':'24h'});
export async function userFromEmailToken(token,use){
  try{const p=jwt.verify(String(token||''),SECRET());if(p.use!==use)return null;
    const u=await db.user.findUnique({where:{id:p.sub}});return u&&p.tag===passwordTag(u)?u:null;}catch{return null;}
}
export const publicUser=u=>u?{id:u.id,name:u.name,email:u.email,isAdmin:isAdmin(u),profile:u.profile||null}:null;
