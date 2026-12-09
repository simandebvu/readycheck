import {isVercelPreview,anyHostEnabled} from '../review/project-config.mjs';
import {readSiteToken} from '../review/site-token.mjs';
import {INSPECT_FAILED,remoteReceipt} from '../shared/target.mjs';
// How Jira verifies the site before a run is reserved.
// Switch off, or a *.vercel.app site: Jira fetches the site itself, as before.
// Switch on and any other site: Jira cannot reach it (Forge may only call *.vercel.app), so ReadyCheck's browser service
// inspects it behind its network guard and answers with the same receipt. The project's site token travels in that
// signed request as proof of the owner's consent; the address inspected is the one saved with the connection.
export const NO_SITE_TOKEN='This site needs a site token. A Jira admin can create one in ReadyCheck Setup and add it to the marker file. Nothing was started.';
export function createTargetCheck({store,inspectLocal,inspectRemote,anyHost=anyHostEnabled}){
 const outside=url=>anyHost()===true&&!isVercelPreview(url);
 // The token for a job or a sign-in test on this project's site, or null when none is needed or none is valid.
 const siteToken=async(projectKey,url)=>outside(url)?(await readSiteToken(store,projectKey,url))?.token??null:null;
 async function verifyTarget(url,binding={}){
  if(anyHost()!==true)return inspectLocal(url,{});
  if(isVercelPreview(url))return inspectLocal(url,{anyHost:true});
  const token=await siteToken(binding.projectKey,url);
  if(!token){console.error('site inspection: no token for this address');throw Error(NO_SITE_TOKEN);}
  let body;
  try{body=await inspectRemote({projectKey:binding.projectKey,setupRevision:binding.setupRevision,siteToken:token});}catch(e){console.error('site inspection call failed:',String(e?.message??'').slice(0,120));throw Error(INSPECT_FAILED);}
  if(body?.ok!==true&&typeof body?.error==='string'&&body.error.startsWith('Too many checks'))throw Error(body.error+' Nothing was started.');
  if(body?.ok!==true)console.error('site inspection refused by the browser service');
  return remoteReceipt(body,url);
 }
 return {verifyTarget,siteToken};
}
