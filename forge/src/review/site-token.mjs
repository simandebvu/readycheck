import {randomBytes} from 'node:crypto';
import {assertPrivacyActive} from '../privacy/fence.mjs';
import {validatePreviewUrl,isVercelPreview,validSiteToken,anyHostEnabled} from './project-config.mjs';
// Site token: proof that the owner of a site that is not on *.vercel.app agreed to this project checking it.
// The owner publishes it in the site's marker file. It is not a credential to the site and opens nothing there.
// One per project, bound to the exact address it was created for. Forge storage is per installation, so a token
// can never be read or used by another Jira site. Never logged.
export const siteTokenKey=projectKey=>`site-token-v1:${projectKey}`;
// The last "Check site" outcome for the project (see site-check.mjs). It belongs to one address and one token.
export const siteCheckKey=projectKey=>`site-check-v1:${projectKey}`;
export async function clearSiteCheck(store,projectKey){
 const key=siteCheckKey(projectKey);
 if(!await store.get(key))return;
 if(typeof store.delete==='function')await store.delete(key);else await store.set(key,{invalidatedAt:new Date().toISOString()});
}
const PROJECT=/^[A-Z][A-Z0-9_]{0,19}$/;
// The project's token for this exact address, or null (none, invalidated, or made for another address).
export async function readSiteToken(store,projectKey,previewUrl){
 if(!PROJECT.test(projectKey??''))return null;
 let origin;try{origin=new URL(previewUrl).origin;}catch{return null;}
 const r=await store.get(siteTokenKey(projectKey));
 return r&&validSiteToken(r.token)&&r.origin===origin?r:null;
}
// The exact marker file a site must publish for this token.
export const markerFor=token=>JSON.stringify({protocol:'readycheck-browser-v1',synthetic:true,reset:'fresh-browser-context',persistence:'browser-only',owners:[token]});
export function createSiteTokenService({store,canAdminister=async()=>false,previewUrlFor,enabled=anyHostEnabled,newToken=()=>'rc1_'+randomBytes(16).toString('base64url'),clock=()=>new Date().toISOString()}){
 const assertKey=projectKey=>{const k=String(projectKey??'').trim().toUpperCase();if(!PROJECT.test(k))throw Error('Invalid Jira project key.');return k;};
 const shown=r=>r?{token:r.token,origin:r.origin,createdAt:r.createdAt,marker:markerFor(r.token)}:null;
 return {
  available:()=>enabled()===true,
  // Read only. The caller decides who may see it (administrators).
  async get(projectKey){
   if(enabled()!==true)return null;
   const k=assertKey(projectKey);
   return shown(await readSiteToken(store,k,await previewUrlFor(k)));
  },
  // Creates the token, or replaces it. The old token stops working at once. Admin only, checked here.
  async create(projectKey,actor){
   if(!actor)throw Error('Sign in to Jira before updating project settings.');
   const k=assertKey(projectKey);
   if(await canAdminister(k,actor)!==true)throw Error('Jira administrator permission and Administer Projects permission are required to update project settings.');
   if(enabled()!==true)throw Error('Site tokens are not available on this site yet.');
   await assertPrivacyActive(store);
   let url;try{url=validatePreviewUrl(await previewUrlFor(k),{anyHost:true});}catch{throw Error('Save a preview site before creating a site token.');}
   if(isVercelPreview(url))throw Error('A *.vercel.app site does not need a site token.');
   const token=newToken();
   if(!validSiteToken(token))throw Error('Site token could not be created.');
   const record={token,origin:new URL(url).origin,createdAt:clock(),createdBy:actor};
   await store.set(siteTokenKey(k),record);
   // A check made with the old token says nothing about the new one.
   await clearSiteCheck(store,k);
   // The address may have changed while this ran: the token is only returned for the address it was made for.
   if(await previewUrlFor(k)!==url)throw Error('The preview address changed. Create the site token again.');
   return shown(record);
  }
 };
}
