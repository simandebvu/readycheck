import {assertPrivacyActive} from '../privacy/fence.mjs';
import {validateSignInPath} from './sign-in-path.mjs';
export {validateSignInPath};
// Kept free of node built-ins: the hosted service imports this file.
const testAccountKeys=k=>[`project-test-account-v1:${k}`,`project-test-secret-v1:${k}`];
const ALLOWED_PREVIEW_SUFFIXES=['.vercel.app'];
// ---- Any public https site (default off). The switch must be on in Jira and on the browser service. ----
export const anyHostEnabled=()=>typeof process!=='undefined'&&process?.env?.READYCHECK_ANY_HOST_ENABLED==='true';
export const isVercelHost=host=>ALLOWED_PREVIEW_SUFFIXES.some(s=>host.endsWith(s)&&host.length>s.length);
// True only for an https address whose hostname ends in .vercel.app. `a.vercel.app.evil.example` is not one.
export function isVercelPreview(raw){try{const u=new URL(String(raw??'').trim());return u.protocol==='https:'&&isVercelHost(u.hostname.toLowerCase());}catch{return false;}}
// Proof of the site owner's consent for one project. Not a credential to the site.
export const validSiteToken=t=>typeof t==='string'&&/^rc1_[A-Za-z0-9_-]{22}$/.test(t);
// Optional build name in the marker file.
export const validBuildLabel=b=>typeof b==='string'&&/^[A-Za-z0-9._-]{1,64}$/.test(b);
const DENIED_HOSTS=['localhost','local','internal','arpa','test','invalid','simakk.co.za','atlassian.net','atlassian.com','atlassian.app','atlassian-dev.net','onion','alt','home','lan','corp','intranet','private'];
const HOST_LABEL=/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/;
const NOT_PUBLIC='Preview URL must be a public site name. IP addresses, private names and ReadyCheck or Atlassian addresses are not accepted.';
// Pure. The rules for a site that is not on *.vercel.app: https, the home address only, a public DNS name.
// The address must already be written in its plain lowercase (punycode) form, so nothing is rewritten on the way in.
export function validateAnyHostUrl(raw){
 const value=String(raw??'').trim();
 if(!value)throw Error('Enter a public HTTPS preview URL.');
 if(value.length>500)throw Error('Preview URL is too long.');
 let u;
 try{u=new URL(value);}catch{throw Error('Preview URL must be a valid HTTPS address.');}
 if(u.protocol!=='https:')throw Error('Preview URL must use HTTPS.');
 if(u.username||u.password||u.port||u.hash||/^[a-z]+:\/\/[^/?#]*[@:]/i.test(value))throw Error('Preview URL cannot include credentials, custom ports or fragments.');
 if(u.search||u.pathname!=='/'||/[?#]/.test(value))throw Error('Use the home address of the site, with nothing after the slash.');
 const host=u.hostname,typed=value.toLowerCase();
 // What was typed must be what the address means: no IP written as a number, no encoded or look-alike characters.
 if(typed!==u.origin&&typed!==u.origin+'/')throw Error(NOT_PUBLIC);
 const labels=host.split('.');
 if(host.length>253||labels.length<2||!labels.every(l=>HOST_LABEL.test(l)))throw Error(NOT_PUBLIC);
 const tld=labels.at(-1);
 if(!/^[a-z]{2,63}$/.test(tld)&&!/^xn--[a-z0-9-]{1,59}$/.test(tld))throw Error(NOT_PUBLIC);
 if(DENIED_HOSTS.some(d=>host===d||host.endsWith('.'+d)))throw Error(NOT_PUBLIC);
 return u.origin+'/';
}
export const DEMO_PREVIEWS=[
 {id:'field-supply',label:'Field Supply live preview',url:'https://readycheck-q3fvcl9b8-simandebvus-projects.vercel.app/',description:'Public sample catalogue made for trying ReadyCheck (Vercel)'}
];
export function validatePreviewUrl(raw,{anyHost=anyHostEnabled()}={}){
 const value=String(raw??'').trim();
 if(!value)throw Error('Enter a public HTTPS preview URL.');
 if(value.length>500)throw Error('Preview URL is too long.');
 let u;
 try{u=new URL(value);}catch{throw Error('Preview URL must be a valid HTTPS address.');}
 if(u.protocol!=='https:')throw Error('Preview URL must use HTTPS.');
 if(u.username||u.password||u.port||u.hash)throw Error('Preview URL cannot include credentials, custom ports or fragments.');
 const host=u.hostname.toLowerCase();
 if(!ALLOWED_PREVIEW_SUFFIXES.some(s=>host.endsWith(s)&&host.length>s.length)){
  if(anyHost===true)return validateAnyHostUrl(value);
  throw Error('Preview URL must be hosted on *.vercel.app.');
 }
 return u.href;
}
export const APPROVAL_EXPIRY_OPTIONS=[24,72,168,0];
export const DEFAULT_APPROVAL_EXPIRY_HOURS=24;
export function validateApprovalExpiryHours(raw){
 if(raw===undefined||raw===null||raw==='')return DEFAULT_APPROVAL_EXPIRY_HOURS;
 const n=Number(raw);
 if(!Number.isInteger(n)||!APPROVAL_EXPIRY_OPTIONS.includes(n))throw Error('Approval expiry must be 24 hours, 3 days (72h), 7 days (168h), or no time expiry (0).');
 return n;
}
export function validateProjectConfig(input={}){
 const repository=String(input.repository??'').trim();
 const vercelProject=String(input.vercelProject??'').trim();
 const vercelTeam=String(input.vercelTeam??'').trim();
 const qaStatus=String(input.qaStatus??'Ready for QA').trim()||'Ready for QA';
 const defaultPreviewUrlRaw=String(input.defaultPreviewUrl??'').trim();
 if(repository&&!/^[A-Za-z0-9_-][A-Za-z0-9_.-]*\/[A-Za-z0-9_-][A-Za-z0-9_.-]*$/.test(repository))throw Error('Repository must use owner/repo format.');
 if(vercelProject&&!/^([a-z0-9]+-)*[a-z0-9]+$/.test(vercelProject))throw Error('Vercel project slug must be lowercase letters, numbers and hyphens.');
 if(vercelTeam&&!/^([a-z0-9]+-)*[a-z0-9]+$/.test(vercelTeam))throw Error('Vercel team slug must be lowercase letters, numbers and hyphens.');
 if(qaStatus.length>80)throw Error('QA status name is too long.');
 const defaultPreviewUrl=defaultPreviewUrlRaw?validatePreviewUrl(defaultPreviewUrlRaw):'';
 const signInPath=validateSignInPath(input.signInPath,defaultPreviewUrl);
 const hasExpiry=input.approvalExpiryHours!==undefined&&input.approvalExpiryHours!==null&&input.approvalExpiryHours!=='';
 const approvalExpiryHours=hasExpiry?validateApprovalExpiryHours(input.approvalExpiryHours):undefined;
 return {repository,vercelProject,vercelTeam,qaStatus,defaultPreviewUrl,signInPath,...(approvalExpiryHours!==undefined?{approvalExpiryHours}:{})};
}
export function createProjectConfigService({store,canAdminister=async()=>false,clock=()=>new Date().toISOString()}){
 const key=projectKey=>`project-config-v1:${String(projectKey).toUpperCase()}`;
 const assertKey=projectKey=>{
  const k=String(projectKey??'').trim().toUpperCase();
  if(!/^[A-Z][A-Z0-9_]{0,19}$/.test(k))throw Error('Invalid Jira project key.');
  return k;
 };
 async function get(projectKey){
  const k=assertKey(projectKey);
  const saved=await store.get(key(k));
  return saved??{projectKey:k,repository:'',vercelProject:'',vercelTeam:'',qaStatus:'Ready for QA',defaultPreviewUrl:'',signInPath:'',updatedAt:null,updatedBy:null};
 }
 async function save(projectKey,input,actor){
  if(!actor)throw Error('Sign in to Jira before updating project settings.');
  const k=assertKey(projectKey);
  if(await canAdminister(k,actor)!==true)throw Error('Jira administrator permission and Administer Projects permission are required to update project settings.');
  await assertPrivacyActive(store);
  const prior=await store.get(key(k));
  // A caller that does not send the sign-in link (the ticket panel) keeps the saved one while a preview site is still set.
  const signInPath=input?.signInPath!==undefined?input.signInPath:String(input?.defaultPreviewUrl??'').trim()?prior?.signInPath??'':'';
  // Preserve approvalExpiryHours when callers update other settings without sending it.
  const approvalExpiryHours=input?.approvalExpiryHours!==undefined?input.approvalExpiryHours:prior?.approvalExpiryHours;
  const clean=validateProjectConfig({...input,signInPath,approvalExpiryHours});
  const record={projectKey:k,...clean,updatedAt:clock(),updatedBy:actor};
  // A saved test account belongs to one preview site. When the preview address changes it is removed before the
  // new address is saved, so a password can never be typed on a site it was not entered for.
  const [summaryKey,secretKey]=testAccountKeys(k);
  let testAccountRemoved=false;
  if((prior?.defaultPreviewUrl??'')!==clean.defaultPreviewUrl&&await store.get(summaryKey)){
   if(typeof store.delete!=='function'||typeof store.deleteSecret!=='function')throw Error('This project has a saved test account. Change the preview on the ReadyCheck release board so the test account is removed with it.');
   await store.delete(summaryKey);await store.deleteSecret(secretKey);testAccountRemoved=true;
  }
  // A site token is consent for one exact address. A changed address ends it, whether or not the switch is on.
  let siteTokenRemoved=false;
  if((prior?.defaultPreviewUrl??'')!==clean.defaultPreviewUrl){
   const tokenKey=`site-token-v1:${k}`,token=await store.get(tokenKey);
   if(token?.token){if(typeof store.delete==='function')await store.delete(tokenKey);else await store.set(tokenKey,{invalidatedAt:record.updatedAt});siteTokenRemoved=true;}
  }
  // A "Check site" outcome is for one address too.
  if((prior?.defaultPreviewUrl??'')!==clean.defaultPreviewUrl){
   const checkKey=`site-check-v1:${k}`;
   if(await store.get(checkKey)){if(typeof store.delete==='function')await store.delete(checkKey);else await store.set(checkKey,{invalidatedAt:record.updatedAt});}
  }
  await store.set(key(k),record);
  return testAccountRemoved||siteTokenRemoved?{...record,...(testAccountRemoved?{testAccountRemoved:true}:{}),...(siteTokenRemoved?{siteTokenRemoved:true}:{})}:record;
 }
 // Saves only the sign-in link (an empty value removes it). It goes through save(), so the admin check, the privacy
 // check and the link validation are the same; every other setting is written back as it was.
 async function saveSignInPath(projectKey,signInPath,actor){
  if(!actor)throw Error('Sign in to Jira before updating project settings.');
  const k=assertKey(projectKey);
  if(await canAdminister(k,actor)!==true)throw Error('Jira administrator permission and Administer Projects permission are required to update project settings.');
  if(typeof signInPath!=='string')throw Error('Enter a sign-in link.');
  const c=await get(k);
  return save(k,{repository:c.repository,vercelProject:c.vercelProject,vercelTeam:c.vercelTeam,qaStatus:c.qaStatus,defaultPreviewUrl:c.defaultPreviewUrl,signInPath},actor);
 }
 // Saves only the QA status name. It goes through save(), so the admin check, the privacy check and the validation are
 // the same; every other setting is written back as it was.
 async function saveQaStatus(projectKey,qaStatus,actor){
  if(!actor)throw Error('Sign in to Jira before updating project settings.');
  const k=assertKey(projectKey);
  if(await canAdminister(k,actor)!==true)throw Error('Jira administrator permission and Administer Projects permission are required to update project settings.');
  if(typeof qaStatus!=='string'||!qaStatus.trim())throw Error('Choose a ticket status.');
  const c=await get(k);
  return save(k,{repository:c.repository,vercelProject:c.vercelProject,vercelTeam:c.vercelTeam,qaStatus,defaultPreviewUrl:c.defaultPreviewUrl,signInPath:c.signInPath??'',approvalExpiryHours:c.approvalExpiryHours},actor);
 }
 // Saves only the approval expiry policy (24h, 72h, 168h, or 0 for no time expiry).
 async function saveApprovalExpiry(projectKey,approvalExpiryHours,actor){
  if(!actor)throw Error('Sign in to Jira before updating project settings.');
  const k=assertKey(projectKey);
  if(await canAdminister(k,actor)!==true)throw Error('Jira administrator permission and Administer Projects permission are required to update project settings.');
  const cleanHours=validateApprovalExpiryHours(approvalExpiryHours);
  const c=await get(k);
  return save(k,{repository:c.repository,vercelProject:c.vercelProject,vercelTeam:c.vercelTeam,qaStatus:c.qaStatus,defaultPreviewUrl:c.defaultPreviewUrl,signInPath:c.signInPath??'',approvalExpiryHours:cleanHours},actor);
 }
 async function permissions(projectKey,actor){
  const k=assertKey(projectKey);
  if(!actor)return {canConfigure:false};
  try{return {canConfigure:await canAdminister(k,actor)===true};}
  catch{return {canConfigure:false};}
 }
 return {get,save,saveSignInPath,saveQaStatus,saveApprovalExpiry,permissions};
}
export function extractPreviewContext(issue,remoteLinks=[]){
 const previews=[],pullRequests=[],specs=[];
 const seen=new Set();
 const addUrl=(raw,title='')=>{
  if(!raw||typeof raw!=='string')return;
  let u;try{u=new URL(raw.trim());}catch{return;}
  if(u.protocol!=='https:'||u.username||u.password)return;
  const href=u.href;if(seen.has(href))return;seen.add(href);
  const host=u.hostname.toLowerCase();
  if(ALLOWED_PREVIEW_SUFFIXES.some(s=>host.endsWith(s)&&host.length>s.length)){
   previews.push({url:href,label:title||host});
  }else if(host==='github.com'&&/\/pull\/\d+/.test(u.pathname)){
   pullRequests.push({url:href,label:title||u.pathname.slice(1)});
  }else if(host.endsWith('.atlassian.net')&&u.pathname.includes('/wiki/')){
   specs.push({url:href,label:title||'Confluence spec'});
  }
 };
 for(const link of Array.isArray(remoteLinks)?remoteLinks:[])addUrl(link?.object?.url??link?.url,link?.object?.title??link?.title??'');
 const text=`${issue?.title??''}\n${issue?.description??''}`;
 for(const match of text.matchAll(/https:\/\/[^\s<>)"'`]+/g))addUrl(match[0].replace(/[.,;:!?]+$/,''));
 return {previews:previews.slice(0,6),pullRequests:pullRequests.slice(0,6),specs:specs.slice(0,6)};
}
