// AES-256-GCM for users' AI keys. The user id is authenticated with the
// ciphertext, so a stored key cannot be moved to another user's row.
import {createCipheriv,createDecipheriv,createHash,randomBytes} from 'crypto';
export const encryptionReady=()=>(process.env.AI_KEY_SECRET||'').length>=32;
function secret(){
  if(!encryptionReady())throw new Error('AI_KEY_SECRET must be set to at least 32 characters');
  return createHash('sha256').update(process.env.AI_KEY_SECRET).digest();
}
export function encryptKey(plain,userId){
  const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',secret(),iv);
  c.setAAD(Buffer.from(userId));
  const data=Buffer.concat([c.update(plain,'utf8'),c.final()]);
  return [iv,c.getAuthTag(),data].map(b=>b.toString('base64url')).join('.');
}
export function decryptKey(stored,userId){
  const [iv,tag,data]=stored.split('.').map(s=>Buffer.from(s,'base64url'));
  const d=createDecipheriv('aes-256-gcm',secret(),iv,{authTagLength:16});
  d.setAAD(Buffer.from(userId));d.setAuthTag(tag);
  return Buffer.concat([d.update(data),d.final()]).toString('utf8');
}
