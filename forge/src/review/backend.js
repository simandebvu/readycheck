import {structuredSubjects} from '../privacy/reporting.mjs';
import {hostedPath} from '../customer/remote-path.mjs';
import {createHostedSetup,statusForTarget} from './hosted-setup.mjs';
import {makeCustomerAdmission,customerEnabled,ownRunnerEnabled,ownRunners,targetCheck} from '../customer/runtime.mjs';
import {createAiDraftService,aiDraftEnabled} from './ai-draft.mjs';
import {readOwnConfig} from '../own-runner/service.mjs';
import {createJudgeRequest} from '../execution/judge-request.mjs';
import {checkExternal} from './external-readiness.mjs';
import {readinessOf} from './readiness.mjs';
import {readTestAccount} from './test-account.mjs';
import {createProjectConfigService,extractPreviewContext,DEMO_PREVIEWS,anyHostEnabled} from './project-config.mjs';
import {createInstantCheckService,formatEvidenceComment} from './live-check.mjs';
import * as ResolverModule from '@forge/resolver';
const Resolver=ResolverModule.default?.default??ResolverModule.default;
import {asUser,route,fetch as forgeFetch,getAppContext,invokeRemote} from '@forge/api';
import {kvs} from '@forge/kvs';
import {createReviewService,panelRequest} from './service.mjs';
import {executionStatus,activeExecutionMode,policy,execution} from '../execution/backend.js';
import {flatten} from '../../../rovo/src/domain.mjs';
async function json(path,optional=false){const r=await asUser().requestJira(path,{method:'GET',headers:{Accept:'application/json'}});if(optional&&r.status===404)return null;if(!r.ok)throw Error(`Jira access failed (${r.status}). Check your access and app consent.`);return r.json();}
const kvStore={get:key=>kvs.get(key),set:(key,value)=>kvs.set(key,value),delete:key=>kvs.delete(key),deleteSecret:key=>kvs.deleteSecret(key),create:(key,value)=>kvs.set(key,value,{keyPolicy:'FAIL_IF_EXISTS'})};
export const projectConfig=createProjectConfigService({store:kvStore});
export const service=createReviewService({
 executionMode:activeExecutionMode,
 runTarget:issue=>readOwnConfig(kvStore,issue.projectKey??issue.key.split('-')[0]),
 approvalExpiry:async issue=>(await projectConfig.get(issue.projectKey??issue.key.split('-')[0]).catch(()=>null))?.approvalExpiryHours,
 store:kvStore,
 readIssue:async id=>{const i=await json(route`/rest/api/3/issue/${id}?fields=summary,description,status,project`);return {id:i.id,key:i.key,projectKey:i.fields.project?.key??i.key.split('-')[0],title:i.fields.summary,description:flatten(i.fields.description),subjectAccountIds:structuredSubjects(i.fields.description),status:i.fields.status.name};},
 canEdit:async id=>{const p=await json(route`/rest/api/3/mypermissions?issueId=${id}&permissions=EDIT_ISSUES`);return p.permissions?.EDIT_ISSUES?.havePermission===true;}
});
const hostedSetup=createHostedSetup({store:kvStore,projectConfig,enabled:()=>process.env.READYCHECK_HOSTED_SETUP_ENABLED==='true',remote:async(path,body)=>{
 const r=await invokeRemote('readycheck-onboarding',{path:hostedPath(path),method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 if(!r.ok)throw Error('ReadyCheck\'s browser could not be reached to confirm the connection. Refresh in a few minutes.');
 return r.json();
}});
export const instantChecks=createInstantCheckService({store:kvStore,review:service,fetcher:forgeFetch});
const judgeRequest=createJudgeRequest({store:kvStore,review:service,mission:id=>execution.mission(id),fetcher:forgeFetch,configuration:()=>({enabled:process.env.READYCHECK_JUDGE_DISPATCH_ENABLED==='true',issueId:process.env.READYCHECK_JUDGE_ISSUE_ID,siteId:process.env.READYCHECK_JUDGE_INSTALLATION_ID,repository:process.env.READYCHECK_JUDGE_REPOSITORY,workflow:process.env.READYCHECK_JUDGE_WORKFLOW,ref:process.env.READYCHECK_JUDGE_REF??'main',build:process.env.READYCHECK_JUDGE_BUILD,repeatOf:process.env.READYCHECK_REPEAT_OF??'',token:process.env.READYCHECK_JUDGE_GITHUB_TOKEN})});
const basePreviewPolicy={repository:process.env.READYCHECK_READONLY_REPOSITORY??policy.repository,vercelProject:process.env.READYCHECK_READONLY_VERCEL_PROJECT??policy.vercelProject,vercelTeam:process.env.READYCHECK_READONLY_VERCEL_TEAM??policy.vercelTeam};
function mergedPolicy(cfg){
 return {
  ...policy,
  repository:cfg?.repository||basePreviewPolicy.repository,
  vercelProject:cfg?.vercelProject||basePreviewPolicy.vercelProject,
  vercelTeam:cfg?.vercelTeam||basePreviewPolicy.vercelTeam,
  qaStatus:cfg?.qaStatus||policy.qaStatus
 };
}
async function enrich(data){
 const pKey=data.issue.projectKey??data.issue.key.split('-')[0];
 const hostedSetupOn=process.env.READYCHECK_HOSTED_SETUP_ENABLED==='true';
 const target=readOwnConfig(kvStore,pKey).catch(()=>({unavailable:true}));
 const [exec,checks,cfg,remoteLinks,staleNotice,allowance,cfgOwn,testAccount,customerSetup]=await Promise.all([
  executionStatus(data.issue.id,{paginate:true}),
  instantChecks.list(data.issue.id),
  projectConfig.get(pKey).catch(()=>null),
  json(route`/rest/api/3/issue/${data.issue.id}/remotelink`,true).catch(()=>[]),
  kvStore.get(`stale-notice-v1:${data.issue.id}`).catch(()=>null),
  customer.allowance().catch(()=>({unavailable:true})),
  target,
  readTestAccount(kvStore,pKey).catch(()=>({unavailable:true})),
  hostedSetupOn?statusForTarget(target,()=>hostedSetup.status(pKey)):Promise.resolve(null)
 ]);
 const effPolicy=mergedPolicy(cfg);
 data.execution=exec;
 // The installation id is the key of this site's run limit. It is shown in the "ask for more runs" request.
 data.customerAllowance={...allowance,installationId:getAppContext().installationAri.installationId};
 // Where this project's checks run. Settings only; no runner secret or pairing code is ever read here.
 // Read in every mode, as admission does: run target settings saved after an approval end it, even after switching back to hosted.
 const own=ownRunnerEnabled()?cfgOwn:null;
 data.runTargetChangedAt=cfgOwn?.changedAt??null;
 // The runner record as the release board reads it: paired, and when it last checked in. Read at server time `now`.
 const runner=own?.executionMode==='OWN_RUNNER'?await ownRunners.status(pKey).catch(()=>null):null,paired=runner?.state==='PAIRED';
 data.ownRunner=own?.executionMode==='OWN_RUNNER'?{executionMode:'OWN_RUNNER',targetUrl:own.targetUrl,evidencePolicy:own.evidencePolicy,allowSubmissions:own.allowSubmissions,revision:own.revision,changedAt:own.changedAt,paired,lastSeen:paired?runner.lastSeen??null:null,checkedAt:new Date().toISOString()}:null;
 if(data.ownRunner)data.customerAllowance={...data.customerAllowance,executionEnabled:true}; // This path has its own switch, already checked above.
 data.serviceUnavailable=Boolean(cfgOwn?.unavailable||(!data.ownRunner&&customerSetup?.state==='PRIVATE')||(data.ownRunner?!runner:allowance.unavailable||testAccount?.unavailable||customerSetup?.state==='SETUP_UNCONFIRMED'));
 data.customerExecutionAvailable=!data.serviceUnavailable&&(data.ownRunner?data.ownRunner.paired===true:customerEnabled()&&data.customerAllowance.remaining>0); // Own-runner runs do not use the site's run allowance.
 data.judgeRequestAvailable=judgeRequest.available(getAppContext().installationAri.installationId);
 data.instantChecks=checks;
 data.projectConfig=cfg;
 data.testAccount=testAccount?.unavailable?null:testAccount; // Summary only: never the password or authenticator key.
 data.demoPreviews=DEMO_PREVIEWS;
 if(anyHostEnabled())data.anyHost=true; // The panel may then link to the project's saved preview site.
 data.linkedContext=extractPreviewContext(data.issue,remoteLinks);
 data.staleNotice=data.status==='STALE'?staleNotice:null;
 // AI draft checks: only when switched on. Absent means the panel shows nothing about them.
 if(aiDraftEnabled())data.aiDraft=await aiDraft.status(data.issue.id,data).catch(()=>null);
 data.readiness=readinessOf(data,{customer:data.ownRunner?{state:'OWN_RUNNER'}:customerSetup,policy:effPolicy,mode:activeExecutionMode(),secretConfigured:(process.env.READYCHECK_RUNNER_SECRET??'').length>=32});
 return data;
}
const customer=makeCustomerAdmission(service);
// AI draft checks (off unless READYCHECK_AI_DRAFT_ENABLED=true). The panel asks for one and polls its status.
const aiDraft=createAiDraftService({store:kvStore,review:service,previewUrlFor:async k=>(await projectConfig.get(k))?.defaultPreviewUrl,siteToken:(k,url)=>targetCheck.siteToken(k,url),remote:async(path,body)=>{
 const r=await invokeRemote('readycheck-onboarding',{path:hostedPath(path),method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 if(!r.ok)throw Error('Draft not started');return r.json();
}});
const resolver=new Resolver();
resolver.define('review.customerEvidence',async({payload,context})=>{try{
 const {id}=panelRequest(context,payload);await service.load(id);
 return {ok:true,data:await customer.evidence(id,payload?.slot)};
}catch(e){return {ok:false,error:e.message};}});
resolver.define('review.customerHistory',async({payload,context})=>{try{
 const {id}=panelRequest(context,payload);await service.load(id);
 return {ok:true,data:await customer.statusPage(id,{before:payload?.before,limit:20})};
}catch(e){return {ok:false,error:e.message};}});
resolver.define('review.requestCustomerCheck',async({payload,context})=>{try{const {id,actor}=panelRequest(context,payload);return {ok:true,data:await customer.request(id,payload??{},actor)};}catch(e){return {ok:false,error:e.message};}});
resolver.define('review.requestJudgeCheck',async({payload,context})=>{try{const {id,actor}=panelRequest(context,payload);return {ok:true,data:await judgeRequest.request(id,payload??{},actor,getAppContext().installationAri.installationId)};}catch(e){return {ok:false,error:e.message};}});
resolver.define('review.external',async({context})=>{
 try{
  const {id}=panelRequest(context);
  const data=await service.load(id);
  if(process.env.READYCHECK_HOSTED_SETUP_ENABLED==='true')return {ok:false,error:'This site uses the saved project preview and ReadyCheck\'s browser. Refresh the panel to see the connection status.'};
  const cfg=await projectConfig.get(data.issue.projectKey??data.issue.key.split('-')[0]).catch(()=>null);
  return {ok:true,data:await checkExternal({issueKey:data.issue.key,policy:mergedPolicy(cfg)},{fetcher:forgeFetch})};
 }catch{return {ok:false,error:'Unable to read this Jira issue for the check. Refresh and confirm your access.'};}
});
resolver.define('review.instantCheck',async({payload,context})=>{
 try{
  const {id,actor}=panelRequest(context,payload);
  const record=await instantChecks.run(id,{previewUrl:payload?.previewUrl,origin:'JIRA_PANEL'},actor);
  const data=await enrich(await service.load(id));
  return {ok:true,data:{record,state:data}};
 }catch(e){return {ok:false,error:e.message};}
});
resolver.define('review.postComment',async({payload,context})=>{
 try{
  const {id}=panelRequest(context,payload);
  const checks=await instantChecks.list(id);
  const target=payload?.checkId?checks.find(c=>c.id===payload.checkId):checks.at(-1);
  if(!target)throw Error('There is no quick page check result to post yet.');
  const r=await asUser().requestJira(route`/rest/api/3/issue/${id}/comment`,{method:'POST',headers:{Accept:'application/json','Content-Type':'application/json'},body:JSON.stringify({body:formatEvidenceComment(target)})});
  if(!r.ok)throw Error(`Could not post Jira comment (${r.status}). Check your Add Comments permission.`);
  const created=await r.json();
  return {ok:true,data:{commentId:created.id,checkId:target.id}};
 }catch(e){return {ok:false,error:e.message};}
});
resolver.define('review.saveProjectConfig',async({payload,context})=>{
 try{
  const {id,actor}=panelRequest(context,payload);
  const loaded=await service.load(id);
  const pKey=loaded.issue.projectKey??loaded.issue.key.split('-')[0];
  const saved=await projectConfig.save(pKey,payload??{},actor);
  return {ok:true,data:saved};
 }catch(e){return {ok:false,error:e.message};}
});
resolver.define('review.requestDraft',async({payload,context})=>{try{const {id,actor}=panelRequest(context,payload);return {ok:true,data:await aiDraft.request(id,actor)};}catch(e){return {ok:false,error:e.message};}});
resolver.define('review.draftStatus',async({payload,context})=>{try{const {id}=panelRequest(context,payload);return {ok:true,data:await aiDraft.status(id)};}catch(e){return {ok:false,error:e.message};}});
resolver.define('review.dismissSuggestion',async({payload,context})=>{
 try{
  const {id,actor}=panelRequest(context,payload);
  return {ok:true,data:await service.dismissSuggestion(id,actor,{at:payload?.at})};
 }catch(e){return {ok:false,error:e.message};}
});
for(const name of ['load','suggest','save','approve'])resolver.define('review.'+name,async({payload,context})=>{
 try{
  const {id,actor,input}=panelRequest(context,payload);
  const data=await service[name](id,input,actor);
  if(name!=='suggest')await enrich(data);
  return {ok:true,data};
 }catch(e){return {ok:false,error:e.message};}
});
export const handler=resolver.getDefinitions();
