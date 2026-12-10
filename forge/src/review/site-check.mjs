import {createHash} from 'node:crypto';
import {assertPrivacyActive} from '../privacy/fence.mjs';
import {isVercelPreview} from './project-config.mjs';
import {readSiteToken,siteCheckKey} from './site-token.mjs';
import {INSPECT_FAILED} from '../shared/target.mjs';
// "Check site": an administrator asks for the same inspection a run would make, without starting a run.
// It reserves nothing, changes no allowance and calls no model. The page gets one fixed sentence and nothing from the site.
// The outcome is kept as {ok,at,origin} (and, for a site with a token, a short digest that ties it to that token),
// so the Setup checklist can tell "verified" from "not checked yet". It is cleared when the preview or the token changes.
export const SITE_VERIFIED='Site verified. The marker file and token are in place.';
export const SITE_VERIFIED_VERCEL='Site verified. The marker file is in place.';
export const SITE_DYNAMIC_APP='This preview loads external script files (such as React, Next.js, or Vue). ReadyCheck’s hosted browser supports static HTML previews only — switch to Your own runner in Setup.';
export const CHECK_RATE_LIMITED='Too many checks of this site were asked for in the last hour. Try again later.';
export const CONNECT_FIRST='Connect ReadyCheck\'s browser first, then check the site.';
export const CHECK_CHANGED='The preview or the token changed. Check the site again.';
const PROJECT=/^[A-Z][A-Z0-9_]{0,19}$/;
// Ties a stored outcome to one token without storing the token a second time.
export const tokenRef=token=>createHash('sha256').update(String(token)).digest('hex').slice(0,16);
// The revision of the project's current connection to ReadyCheck's browser, or null when it is not connected.
export async function hostedRevision(store,projectKey){
 for(let n=1;n<=100;n++){
  if(!await store.get(`hosted-setup-v1:${projectKey}:${n}`)){const last=n>1?await store.get(`hosted-setup-v1:${projectKey}:${n-1}`):null;return last?.operation==='CONNECT'?n-1:null;}
 }
 return null;
}
// What the checklist may know: whether a token exists, and the last outcome if it is for the current address and token.
export async function readSiteCheck(store,projectKey,previewUrl){
 if(!PROJECT.test(projectKey??''))return null;
 let origin;try{origin=new URL(previewUrl).origin;}catch{return null;}
 const vercel=isVercelPreview(previewUrl),token=vercel?null:await readSiteToken(store,projectKey,previewUrl);
 const r=await store.get(siteCheckKey(projectKey));
 const current=Boolean(r)&&typeof r.ok==='boolean'&&r.origin===origin&&(vercel?r.tokenRef===undefined:Boolean(token)&&r.tokenRef===tokenRef(token.token));
 return {hasToken:Boolean(token),ok:current?r.ok:null,at:current?r.at:null,origin};
}
export function createSiteCheckService({store,canAdminister=async()=>false,previewUrlFor,verifyTarget,connectionFor=k=>hostedRevision(store,k),clock=()=>new Date().toISOString()}){
 const assertKey=projectKey=>{const k=String(projectKey??'').trim().toUpperCase();if(!PROJECT.test(k))throw Error('Invalid Jira project key.');return k;};
 return {
  // Read only.
  async view(projectKey){const k=assertKey(projectKey);return readSiteCheck(store,k,await previewUrlFor(k));},
  // Admin only, checked here. Always the saved preview address: the page sends no address.
  async check(projectKey,actor){
   if(!actor)throw Error('Sign in to Jira before checking the site.');
   const k=assertKey(projectKey);
   if(await canAdminister(k,actor)!==true)throw Error('Jira administrator permission and Administer Projects permission are required to check the site.');
   await assertPrivacyActive(store);
   const url=await previewUrlFor(k);
   let origin;try{origin=new URL(url).origin;}catch{throw Error('Save a preview site before checking it.');}
   const vercel=isVercelPreview(url),token=vercel?null:await readSiteToken(store,k,url);
   let setupRevision;
   // A site outside *.vercel.app is inspected by ReadyCheck's browser, which only answers for a connected project.
   if(!vercel){setupRevision=await connectionFor(k);if(!setupRevision)return {ok:false,text:CONNECT_FIRST};}
   let ok=false,dynamicApp=false;
   try{await verifyTarget(url,{projectKey:k,setupRevision});ok=true;}
   catch(e){
    const msg=String(e?.message??'');
    if(msg.startsWith('Too many checks'))return {ok:false,text:CHECK_RATE_LIMITED};
    if(vercel&&/self-contained static synthetic previews only/i.test(msg))dynamicApp=true;
   }
   // The outcome is only kept for the address and token it was made with.
   if(await previewUrlFor(k)!==url||(!vercel&&((await readSiteToken(store,k,url))?.token??null)!==(token?.token??null)))return {ok:false,text:CHECK_CHANGED};
   const record={ok,at:clock(),origin,...(token?{tokenRef:tokenRef(token.token)}:{})};
   await store.set(siteCheckKey(k),record);
   return {ok,text:ok?(vercel?SITE_VERIFIED_VERCEL:SITE_VERIFIED):dynamicApp?SITE_DYNAMIC_APP:INSPECT_FAILED,check:{hasToken:Boolean(token),ok,at:record.at,origin}};
  }
 };
}
