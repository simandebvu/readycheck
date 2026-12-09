import {createHmac,randomBytes} from 'node:crypto';
import {assertPrivacyActive} from '../privacy/fence.mjs';
import {validateSignInPath} from './sign-in-path.mjs';
// A saved TEST account for the preview site. The summary (no secret) is ordinary app storage; the password and the
// authenticator key live only in Forge secret storage and are never returned by a resolver.
export const testAccountSummaryKey=projectKey=>`project-test-account-v1:${String(projectKey).toUpperCase()}`;
export const testAccountSecretKey=projectKey=>`project-test-secret-v1:${String(projectKey).toUpperCase()}`;
export function maskUser(raw){const s=String(raw??''),at=s.lastIndexOf('@');return ((s[0]??'')+'•••'+(at>0?s.slice(at):'')).slice(0,80);}
export function base32Bytes(raw){
 const text=String(raw??'').replace(/[\s-]/g,'').replace(/=+$/,'').toUpperCase();
 if(!/^[A-Z2-7]{16,128}$/.test(text))throw Error('Authenticator setup key must be letters A to Z and digits 2 to 7, at least 16 characters. It is the text behind the QR code.');
 let bits='';for(const c of text)bits+='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c).toString(2).padStart(5,'0');
 const out=[];for(let i=0;i+8<=bits.length;i+=8)out.push(parseInt(bits.slice(i,i+8),2));
 return Buffer.from(out);
}
export const normalizeTotpSecret=raw=>{const t=String(raw??'').replace(/[\s-]/g,'').replace(/=+$/,'').toUpperCase();if(!t)return '';base32Bytes(t);return t;};
// RFC 6238 with the common defaults: HMAC-SHA-1, 30-second step, 6 digits.
export function totp(keyBytes,timeMs,{digits=6,step=30}={}){
 const counter=Buffer.alloc(8);counter.writeBigUInt64BE(BigInt(Math.floor(timeMs/1000/step)));
 const mac=createHmac('sha1',keyBytes).update(counter).digest(),o=mac[mac.length-1]&15;
 return String((mac.readUInt32BE(o)&0x7fffffff)%10**digits).padStart(digits,'0');
}
export const totpSecondsLeft=(timeMs,step=30)=>step-Math.floor(timeMs/1000)%step;
const printable=(v,min,max,label)=>{if(typeof v!=='string'||v.length<min||v.length>max||/[\u0000-\u001f\u007f]/.test(v))throw Error(`${label} must be ${min} to ${max} characters with no line breaks.`);return v;};
export async function readTestAccount(store,projectKey){
 const s=await store.get(testAccountSummaryKey(projectKey));
 return s&&typeof s.accountRevision==='string'?{loginPath:s.loginPath,usernameMasked:s.usernameMasked,hasTotp:s.hasTotp===true,allowSubmissions:s.allowSubmissions===true,accountRevision:s.accountRevision,origin:s.origin}:null;
}
// Fails closed: the caller's store must be able to delete both records.
export async function clearTestAccount(store,projectKey){
 if(typeof store.deleteSecret!=='function'||typeof store.delete!=='function')throw Error('Test account cannot be removed from here.');
 await store.deleteSecret(testAccountSecretKey(projectKey));await store.delete(testAccountSummaryKey(projectKey));
}
export function createTestAccountService({store,secrets,previewUrlFor,canAdminister=async()=>false,newRevision=()=>randomBytes(12).toString('hex')}){
 const assertKey=projectKey=>{const k=String(projectKey??'').trim().toUpperCase();if(!/^[A-Z][A-Z0-9_]{0,19}$/.test(k))throw Error('Invalid Jira project key.');return k;};
 async function admin(projectKey,actor){
  if(!actor)throw Error('Sign in to Jira before updating project settings.');
  const k=assertKey(projectKey);
  if(await canAdminister(k,actor)!==true)throw Error('Jira administrator permission and Administer Projects permission are required to update project settings.');
  await assertPrivacyActive(store);return k;
 }
 return {
  get:projectKey=>readTestAccount(store,assertKey(projectKey)),
  async save(projectKey,input={},actor){
   const k=await admin(projectKey,actor),previewUrl=await previewUrlFor(k);
   if(!previewUrl)throw Error('Save a preview site before adding a test account.');
   const loginPath=validateSignInPath(input.loginPath,previewUrl);
   if(!loginPath)throw Error('Enter the sign-in page of the preview, for example /login.');
   const username=printable(String(input.username??'').trim(),1,120,'Test username');
   const password=printable(input.password,8,200,'Test password');
   const totpSecret=normalizeTotpSecret(input.totpSecret);
   const origin=new URL(previewUrl).origin,accountRevision=newRevision();
   const summary={loginPath,usernameMasked:maskUser(username),hasTotp:Boolean(totpSecret),allowSubmissions:input.allowSubmissions===true,accountRevision,origin};
   // Summary is removed first and written last, so a half-finished save never leaves a usable account.
   await store.delete(testAccountSummaryKey(k));
   await secrets.set(testAccountSecretKey(k),{loginPath,username,password,...(totpSecret?{totpSecret}:{}),revision:accountRevision,origin});
   await store.set(testAccountSummaryKey(k),summary);
   return summary;
  },
  async remove(projectKey,actor){const k=await admin(projectKey,actor);await store.delete(testAccountSummaryKey(k));await secrets.delete(testAccountSecretKey(k));return null;}
 };
}
