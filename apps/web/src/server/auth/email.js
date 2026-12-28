// Account emails (verification, password reset) over SMTP. Works with Gmail (app
// password) or any provider. Without SMTP settings, development prints the link to
// the server log, and production turns these features off.
import nodemailer from 'nodemailer';
import {db} from '@/lib/db';
import {signEmailToken} from './auth';
const COOLDOWN_MS=2*60*1000;
const dev=()=>process.env.NODE_ENV!=='production';
const local=h=>h==='localhost'||h==='127.0.0.1';
// Never taken from the request: a forged Host header would send users' reset
// tokens to another site. Vercel sets VERCEL_PROJECT_PRODUCTION_URL itself.
function baseUrl(){
  if(process.env.APP_URL)return process.env.APP_URL.replace(/\/$/,'');
  if(process.env.VERCEL_PROJECT_PRODUCTION_URL)return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return dev()?`http://localhost:${process.env.PORT||3000}`:null;
}
const smtpReady=()=>Boolean(process.env.SMTP_USER&&process.env.SMTP_PASS&&baseUrl());
export const emailAvailable=()=>smtpReady()||dev();
// Only enforce verification when the email can really be delivered.
export const verificationRequired=smtpReady;

const KINDS={
  verify:{path:'/verify-email',subject:'Confirm your FitTrack email',action:'Confirm email',life:'24 hours',
    text:'Someone created a FitTrack account with this email address. If it was you, confirm your email.',
    ignore:'If you did not create this account, do not confirm it. You can ignore this email.'},
  reset:{path:'/reset-password',subject:'Reset your FitTrack password',action:'Choose a new password',life:'1 hour',
    text:'We received a request to reset your FitTrack password.',
    ignore:'If you did not ask for this, ignore this email. Your password stays the same.'},
};
async function deliver(to,kind,url){
  const k=KINDS[kind];
  if(!smtpReady()){console.log(`[email not configured] ${k.subject} for ${to}:\n${url}`);return;}
  const host=process.env.SMTP_HOST||'smtp.gmail.com',port=+process.env.SMTP_PORT||465;
  const transport=nodemailer.createTransport({host,port,secure:port===465,requireTLS:port!==465&&!local(host),
    auth:{user:process.env.SMTP_USER,pass:process.env.SMTP_PASS},
    connectionTimeout:10000,greetingTimeout:10000,socketTimeout:15000});
  await transport.sendMail({from:process.env.EMAIL_FROM||`FitTrack <${process.env.SMTP_USER}>`,to,subject:k.subject,
    text:`${k.text}\n\n${k.action}: ${url}\n\nThis link works for ${k.life}. ${k.ignore}`,
    html:`<div style="font-family:sans-serif;max-width:480px"><h2>FitTrack</h2><p>${k.text}</p>
<p><a href="${url}" style="background:#f97316;color:#fff;padding:12px 18px;border-radius:8px;text-decoration:none;display:inline-block">${k.action}</a></p>
<p style="color:#666">This link works for ${k.life}. ${k.ignore}</p></div>`});
}
// Returns 'sent', 'wait' (one was sent moments ago) or 'failed'.
export async function sendAccountEmail(user,kind){
  const now=new Date();
  const {count}=await db.user.updateMany({data:{lastEmailAt:now},
    where:{id:user.id,OR:[{lastEmailAt:null},{lastEmailAt:{lt:new Date(now-COOLDOWN_MS)}}]}});
  if(!count)return 'wait';
  try{
    // The token goes in the #fragment, which browsers never send to servers or logs.
    await deliver(user.email,kind,`${baseUrl()}${KINDS[kind].path}#${signEmailToken(user,kind)}`);
    return 'sent';
  }catch(e){
    console.error(`Could not send ${kind} email:`,e.message);
    await db.user.updateMany({where:{id:user.id,lastEmailAt:now},data:{lastEmailAt:null}});
    return 'failed';
  }
}
