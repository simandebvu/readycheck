import {registerPrivacy} from '../privacy/backend.js';
import {hostedPath} from '../customer/remote-path.mjs';
import {prepareCallback} from '../customer/backend.js';
import {createHostedSetup,statusForTarget} from '../review/hosted-setup.mjs';
import * as ResolverModule from '@forge/resolver';
const Resolver=ResolverModule.default?.default??ResolverModule.default;
import {asUser,route,fetch as forgeFetch,invokeRemote,webTrigger,getAppContext} from '@forge/api';
import {kvs} from '@forge/kvs';
import {flatten} from '../../../rovo/src/domain.mjs';
import {service as reviewService} from '../review/backend.js';
import {executionStatus} from '../execution/backend.js';
import {canManageSettings} from '../review/settings-permission.mjs';
import {createProjectConfigService,anyHostEnabled} from '../review/project-config.mjs';
import {createSiteTokenService} from '../review/site-token.mjs';
import {createSiteCheckService} from '../review/site-check.mjs';
import {createInstantCheckService} from '../review/live-check.mjs';
import {createBoardReader,createDashboardService,BOARD_LIMIT,extractSprintName,extractFixVersions} from './service.mjs';
import {createTestAccountService} from '../review/test-account.mjs';
import {createOwnRunnerService,readOwnConfig} from '../own-runner/service.mjs';
import {ownRunnerEnabled,customerAdmission,targetCheck} from '../customer/runtime.mjs';
import {createSignInTestService} from '../review/sign-in-test.mjs';
import {panelPropertyKey,panelEntry,ticketsNeedingPanel} from './panel-pin.mjs';
const kvStore={get:k=>kvs.get(k),set:(k,v)=>kvs.set(k,v),delete:k=>kvs.delete(k),deleteSecret:k=>kvs.deleteSecret(k),create:(k,v,o)=>kvs.set(k,v,{keyPolicy:'FAIL_IF_EXISTS',...(o?.ttlSeconds?{ttl:{unit:'SECONDS',value:o.ttlSeconds}}:{})})};
// Write-only from here: nothing in this file reads a secret back.
const accountSecrets={set:(k,v)=>kvs.setSecret(k,v),create:(k,v)=>kvs.setSecret(k,v,{keyPolicy:'FAIL_IF_EXISTS'}),delete:k=>kvs.deleteSecret(k)};
const canAdminister=async projectKey=>{
 const response=await asUser().requestJira(route`/rest/api/3/mypermissions?projectKey=${projectKey}&permissions=ADMINISTER,ADMINISTER_PROJECTS`,{method:'GET',headers:{Accept:'application/json'}});
 if(!response.ok)throw Error('Unable to verify Jira administrator permission. Settings were not changed.');
 const body=await response.json();
 return canManageSettings(body);
};
export const projectConfig=createProjectConfigService({store:kvStore,canAdminister});
export const testAccounts=createTestAccountService({store:kvStore,secrets:accountSecrets,canAdminister,previewUrlFor:async k=>(await projectConfig.get(k)).defaultPreviewUrl});
// Site token for a site outside *.vercel.app: proof of the owner's consent, created by an administrator.
export const siteTokens=createSiteTokenService({store:kvStore,canAdminister,previewUrlFor:async k=>(await projectConfig.get(k)).defaultPreviewUrl});
// "Check site": the inspection a run would make, asked for by an administrator. No run, no allowance, no model.
export const siteChecks=createSiteCheckService({store:kvStore,canAdminister,previewUrlFor:async k=>(await projectConfig.get(k)).defaultPreviewUrl,verifyTarget:targetCheck.verifyTarget});
// Admin-side pairing and settings for a customer-run runner. This instance can delete a runner secret but never reads one.
export const ownRunners=createOwnRunnerService({store:kvStore,secrets:{delete:k=>kvs.deleteSecret(k)},canAdminister});
// checkedAt is the server's time when the runner record was read: the board judges "online" against it, not the browser clock.
const ownRunnerView=async projectKey=>({available:ownRunnerEnabled(),config:await ownRunners.config(projectKey),runner:await ownRunners.status(projectKey),checkedAt:new Date().toISOString()});
const hostedSetup=createHostedSetup({store:kvStore,projectConfig,prepareCallback,enabled:()=>process.env.READYCHECK_HOSTED_SETUP_ENABLED==='true',remote:async(path,body)=>{
 const response=await invokeRemote('readycheck-onboarding',{path:hostedPath(path),method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 if(!response.ok)throw Error('ReadyCheck\'s browser could not be reached. Your preview is saved and nothing was started. Try again in a few minutes.');
 return response.json();
}});
// "Test sign-in": reserved and read here, performed by the browser service. This side writes the test's credential and never reads it.
export const signInTests=createSignInTestService({store:kvStore,secrets:accountSecrets,canAdminister,previewUrlFor:async k=>(await projectConfig.get(k)).defaultPreviewUrl,enabled:()=>process.env.READYCHECK_SIGN_IN_TEST_ENABLED==='true',remote:async(path,body)=>{
 const response=await invokeRemote('readycheck-onboarding',{path:hostedPath(path),method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 if(!response.ok)throw Error('Unavailable');
 return response.json();
}});
// The same count the ticket panel shows. Numbers only.
const runsLeft=async boardRead=>{const a=await customerAdmission.allowance(boardRead);return {remaining:a.remaining,limit:a.limit,period:a.period,scope:a.scope,executionEnabled:a.executionEnabled,...(a.billingStatus?{billingStatus:a.billingStatus}:{}),installationId:getAppContext().installationAri.installationId};};
export const instantChecks=createInstantCheckService({store:kvStore,review:reviewService,fetcher:forgeFetch});
const panelKey=()=>{try{const c=getAppContext();return panelPropertyKey(c.appAri?.appId,c.environmentAri?.environmentId);}catch{return null;}};
// Adds ReadyCheck's ticket panel to listed tickets that do not show it yet, as the person looking at the board.
// Best effort: a ticket the person cannot edit, or any error, is skipped and never stops the board.
// The key holds '/', which route() refuses in a path value, so it is sent percent-encoded (Jira decodes it).
async function addMissingPanels(issues,key){
 if(!key)return;
 const missing=ticketsNeedingPanel(issues,new Set(),issues.length);
 const marks=await Promise.all(missing.map(i=>kvs.get(`panel-added-v1:${i.id}`).then(v=>v?String(i.id):null).catch(()=>null)));
 const todo=ticketsNeedingPanel(missing,new Set(marks.filter(Boolean)),5);
 await Promise.allSettled(todo.map(async i=>{
  const r=await asUser().requestJira(route`/rest/api/3/issue/${i.key}/properties/${encodeURIComponent(key)}`,{method:'PUT',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify([panelEntry()])});
  if(r.ok)await kvs.set(`panel-added-v1:${i.id}`,true);
 }));
}
export async function listProjectIssues(projectKey){
 const jql=`project = "${projectKey}" ORDER BY updated DESC`;
 const key=panelKey();
 const fields='summary,description,status,assignee,issuetype,fixVersions,customfield_10020';
 const collected=[];
 let nextPageToken=null,truncated=false;
 for(let page=0;page<4&&collected.length<BOARD_LIMIT;page++){
  const remaining=BOARD_LIMIT-collected.length;
  const pageSize=Math.min(50,remaining);
  const path=key
   ?(nextPageToken?route`/rest/api/3/search/jql?jql=${jql}&maxResults=${pageSize}&fields=${fields}&properties=${key}&nextPageToken=${nextPageToken}`:route`/rest/api/3/search/jql?jql=${jql}&maxResults=${pageSize}&fields=${fields}&properties=${key}`)
   :(nextPageToken?route`/rest/api/3/search/jql?jql=${jql}&maxResults=${pageSize}&fields=${fields}&nextPageToken=${nextPageToken}`:route`/rest/api/3/search/jql?jql=${jql}&maxResults=${pageSize}&fields=${fields}`);
  const r=await asUser().requestJira(path,{method:'GET',headers:{Accept:'application/json'}});
  if(!r.ok)throw Error(`Jira project search failed (${r.status}). Check project permissions.`);
  const body=await r.json();
  for(const i of body.issues??[])collected.push(i);
  if(body.nextPageToken&&body.isLast!==true){
   if(collected.length>=BOARD_LIMIT||page===3){truncated=true;break;}
   nextPageToken=body.nextPageToken;
  }else break;
 }
 // Epics (and anything above them) are not checked on their own: their stories are.
 const issues=collected.filter(i=>!(Number(i.fields?.issuetype?.hierarchyLevel)>0)).map(i=>({
  id:String(i.id),
  key:i.key,
  title:i.fields?.summary??'',
  description:flatten(i.fields?.description),
  status:i.fields?.status?.name??'Unknown',
  // Read from the status field already requested: 'done' tickets are listed but left out of the readiness figure.
  statusCategory:i.fields?.status?.statusCategory?.key??'',
  assignee:i.fields?.assignee?.displayName??'Unassigned',
  sprint:extractSprintName(i.fields),
  fixVersions:extractFixVersions(i.fields),
  panelValue:key?i.properties?.[key]:undefined
 }));
 // Only auto-pin panels for the 25 most recently updated issues per board load so large projects stay fast.
 await addMissingPanels(issues.slice(0,25),key).catch(()=>{});
 const clean=issues.map(({panelValue,...rest})=>rest);
 return truncated?{issues:clean,truncated:true}:clean;
}
// The project's status names, read as the person looking at the board. The service turns any failure into "not known".
export async function listProjectStatuses(projectKey){
 const r=await asUser().requestJira(route`/rest/api/3/project/${projectKey}/statuses`,{method:'GET',headers:{Accept:'application/json'}});
 if(!r.ok)throw Error(`Jira project statuses could not be read (${r.status}).`);
 return r.json();
}
export const dashboard=createDashboardService({listProjectIssues,listProjectStatuses,review:reviewService,instantChecks,executionStatus,projectConfig,staleStore:kvStore,runTarget:k=>readOwnConfig(kvStore,k)});
function projectKeyFrom(context){
 const key=context?.extension?.project?.key;
 if(!context?.accountId||!/^[A-Z][A-Z0-9_]{0,19}$/i.test(String(key??'')))throw Error('Open the ReadyCheck Release board inside a Jira project while signed in.');
 return {projectKey:String(key).toUpperCase(),actor:context.accountId};
}
const resolver=new Resolver();
registerPrivacy(resolver);
resolver.define('dashboard.load',async({context})=>{
 try{
  const {projectKey,actor}=projectKeyFrom(context);
  const target=ownRunnerView(projectKey).catch(()=>({unavailable:true,available:false}));
  const boardRead=createBoardReader();
  const [data,permissions,hosted,testAccount,ownRunner,lastSignInTest,allowance]=await Promise.all([
   dashboard.loadBoard(projectKey,boardRead),
   projectConfig.permissions(projectKey,actor),
   statusForTarget(target.then(t=>t.unavailable?t:t.config),()=>hostedSetup.status(projectKey)),
   testAccounts.get(projectKey).catch(()=>null),
   target,
   signInTests.last(projectKey).catch(()=>null),
   runsLeft(boardRead).catch(()=>({unavailable:true}))
  ]);
  if(ownRunner.unavailable)throw Error('Runner settings could not be read. Refresh before changing setup.');
  // Only when the switch is on: the flag, and (for administrators) this project's site token.
  const anyHost=anyHostEnabled()?await Promise.all([
   permissions?.canConfigure===true?siteTokens.get(projectKey).catch(()=>null):Promise.resolve(null),
   siteChecks.view(projectKey).catch(()=>null)
  ]).then(([siteToken,siteCheck])=>({anyHost:true,siteToken,siteCheck})):{};
  return {ok:true,data:{...data,permissions,hostedSetup:hosted,testAccount,ownRunner,signInTest:{available:signInTests.available(),last:permissions?.canConfigure===true?lastSignInTest:null},allowance,...anyHost}};
 }catch(e){return {ok:false,error:e.message};}
});
resolver.define('dashboard.saveConfig',async({payload,context})=>{
 try{
  const {projectKey,actor}=projectKeyFrom(context);
  const config=await projectConfig.save(projectKey,payload??{},actor);
  return {ok:true,data:config};
 }catch(e){return {ok:false,error:e.message};}
});
// Saves only the sign-in link. Same admin check and validation as saveConfig; no other setting changes.
resolver.define('dashboard.saveSignInLink',async({payload,context})=>{
 try{const {projectKey,actor}=projectKeyFrom(context);return {ok:true,data:await projectConfig.saveSignInPath(projectKey,payload?.signInPath,actor)};}
 catch(e){return {ok:false,error:e.message};}
});
// Saves only the QA status name. Same admin check and validation as saveConfig; no other setting changes.
resolver.define('dashboard.saveQaStatus',async({payload,context})=>{
 try{const {projectKey,actor}=projectKeyFrom(context);return {ok:true,data:await projectConfig.saveQaStatus(projectKey,payload?.qaStatus,actor)};}
 catch(e){return {ok:false,error:e.message};}
});
// Saves only the approval expiry policy (24h, 72h, 168h, or 0 for no time expiry).
resolver.define('dashboard.saveApprovalExpiry',async({payload,context})=>{
 try{const {projectKey,actor}=projectKeyFrom(context);return {ok:true,data:await projectConfig.saveApprovalExpiry(projectKey,payload?.approvalExpiryHours,actor)};}
 catch(e){return {ok:false,error:e.message};}
});
resolver.define('dashboard.saveTestAccount',async({payload,context})=>{
 try{const {projectKey,actor}=projectKeyFrom(context);return {ok:true,data:await testAccounts.save(projectKey,payload??{},actor)};}
 catch(e){return {ok:false,error:e.message};}
});
resolver.define('dashboard.removeTestAccount',async({context})=>{
 try{const {projectKey,actor}=projectKeyFrom(context);return {ok:true,data:await testAccounts.remove(projectKey,actor)};}
 catch(e){return {ok:false,error:e.message};}
});
// Creates or replaces the project's site token (admins only, checked in the service).
resolver.define('dashboard.createSiteToken',async({context})=>{
 try{const {projectKey,actor}=projectKeyFrom(context);return {ok:true,data:await siteTokens.create(projectKey,actor)};}
 catch(e){return {ok:false,error:e.message};}
});
// "Check site" (admins only, checked in the service). Answers with one fixed sentence; nothing from the site is returned.
resolver.define('dashboard.checkSite',async({context})=>{
 try{const {projectKey,actor}=projectKeyFrom(context);return {ok:true,data:await siteChecks.check(projectKey,actor)};}
 catch(e){return {ok:false,error:e.message};}
});
// Starts one sign-in test (admins only). The outcome arrives later; the page asks for it with the read-only call below.
resolver.define('dashboard.testSignIn',async({context})=>{
 try{const {projectKey,actor}=projectKeyFrom(context);return {ok:true,data:await signInTests.start(projectKey,actor)};}
 catch(e){return {ok:false,error:e.message};}
});
resolver.define('dashboard.signInTestStatus',async({payload,context})=>{
 try{const {projectKey,actor}=projectKeyFrom(context);return {ok:true,data:await signInTests.status(projectKey,payload?.requestId,actor)};}
 catch(e){return {ok:false,error:e.message};}
});
resolver.define('dashboard.saveOwnRunner',async({payload,context})=>{
 try{const {projectKey,actor}=projectKeyFrom(context);const saved=await ownRunners.saveConfig(projectKey,payload??{},actor);const view=await ownRunnerView(projectKey);
 const hostedSetupStatus=await statusForTarget(view.config,()=>hostedSetup.status(projectKey));
 return {ok:true,data:{...view,hostedSetupStatus,approvalsReset:saved.approvalsReset}};}
 catch(e){return {ok:false,error:e.message};}
});
// The one-time code is returned once, to an administrator, together with the address a runner must call.
resolver.define('dashboard.pairOwnRunner',async({context})=>{
 try{const {projectKey,actor}=projectKeyFrom(context);const issued=await ownRunners.createCode(projectKey,actor);return {ok:true,data:{...await ownRunnerView(projectKey),pairing:{...issued,url:await webTrigger.getUrl('readycheck-own-runner')}}};}
 catch(e){return {ok:false,error:e.message};}
});
// "Test connection": read only, admins only. Returns the runner record as it is now, with the server's time.
// It reads no secret and contacts neither the runner nor the site it checks.
resolver.define('dashboard.ownRunnerStatus',async({context})=>{
 try{
  const {projectKey,actor}=projectKeyFrom(context);
  if((await projectConfig.permissions(projectKey,actor)).canConfigure!==true)throw Error('Jira administrator permission and Administer Projects permission are required.');
  return {ok:true,data:{...await ownRunnerView(projectKey),checkedAt:new Date().toISOString()}};
 }catch(e){return {ok:false,error:e.message};}
});
resolver.define('dashboard.revokeOwnRunner',async({context})=>{
 try{const {projectKey,actor}=projectKeyFrom(context);await ownRunners.revoke(projectKey,actor);return {ok:true,data:await ownRunnerView(projectKey)};}
 catch(e){return {ok:false,error:e.message};}
});
for(const action of ['connect','disconnect'])resolver.define('dashboard.'+action,async({context})=>{
 try{const {projectKey,actor}=projectKeyFrom(context);return {ok:true,data:await hostedSetup[action](projectKey,actor)};}
 catch(e){return {ok:false,error:e.message};}
});
export const handler=resolver.getDefinitions();
