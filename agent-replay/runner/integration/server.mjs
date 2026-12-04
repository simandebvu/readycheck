import http from 'node:http';
import {readFile,writeFile,mkdir,rename,open,unlink,readdir} from 'node:fs/promises';
import {resolve,relative,sep} from 'node:path';
import {spawn} from 'node:child_process';
import {randomBytes,createHash} from 'node:crypto';
import {connect,assertFixture,flatten} from './jira.mjs';
import {validateConfig} from './config.mjs';
import {draftCriteria} from './draft.mjs';
import {createDiscoveryService} from './discovery-service.mjs';
import {verifyRemoteFixture} from './remote-fixture.mjs';
import {deployLocal} from './deploy.mjs';
import {issueFingerprint,makeMission,approveMission,runEligibility,missionText,finalVerdict,recoverInterrupted} from './core.mjs';
import {PROPERTY,validateJiraApproval} from './jira-approval.mjs';
const root=resolve('runner'),home=resolve(root,'.local'),port=4191,origin=`http://127.0.0.1:${port}`;
await mkdir(home,{recursive:true,mode:0o700});
const config=validateConfig(JSON.parse(await readFile(resolve(home,'pilot.json')))),client=await connect({renewHourly:true}),csrf=randomBytes(24).toString('hex');
const lock=await open(resolve(home,'pilot.lock'),'wx',0o600).catch(()=>{throw Error('Pilot already running, or stale pilot.lock requires inspection');});
await lock.writeFile(String(process.pid));
const cleanup=async()=>{await lock.close();await unlink(resolve(home,'pilot.lock')).catch(()=>{});};
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,async()=>{await cleanup();process.exit(0);});
const statePath=resolve(home,'pilot-state.json');
let state;try{state=JSON.parse(await readFile(statePath));}catch(e){if(e.code!=='ENOENT')throw e;state={status:'WAITING_FOR_QA',runs:[],events:[],draftCalls:0,approval:null};}
state=recoverInterrupted(state);
for(const run of state.runs)if(run.evidenceDirectory){try{const files=await readdir(resolve(root,run.evidenceDirectory,'run-01'));run.screenshotFile=files.filter(f=>/^screen-\d\.png$/.test(f)).sort().at(-1);}catch{}}
let busy=false,workerError=null,lastPublished,lastDiscovery=0;
const discoveryPath=resolve(home,'discovery-control.json');
let discoveryControl;try{discoveryControl=JSON.parse(await readFile(discoveryPath));}catch(e){if(e.code!=='ENOENT')throw e;discoveryControl={};}
const discoveryService=createDiscoveryService({state:discoveryControl,save:async value=>{await writeFile(discoveryPath+'.tmp',JSON.stringify(value),{mode:0o600});await rename(discoveryPath+'.tmp',discoveryPath);}});
async function refreshPreview({force=false}={}){
 const found=await discoveryService.discover({repository:config.githubRepository,issueKey:config.issueKey,projectName:config.vercelProject},{force});
 if(found.status==='NOT_DUE')return;
 state.previewVerified=false;state.deployment=null;state.discovery=found;lastDiscovery=Date.now();
 if(found.status!=="RESOLVED")return;
 state.deployment=found.deployment;
 try{state.previewPreflight=await verifyRemoteFixture(found.deployment,{policy:config});state.previewVerified=true;}catch(e){state.previewPreflight={error:e.message};}
}
function ensureChallenge(){
 if(config.approvalMode!=='jira-comment'||!state.mission||state.status!=='AWAITING_APPROVAL')return;
 if(!state.approvalChallenge||state.approvalChallenge.version!==state.mission.version){state.approvalChallenge={version:state.mission.version,nonce:randomBytes(24).toString('hex'),issuedAt:new Date().toISOString(),expiresAt:new Date(Date.now()+7*86400000).toISOString()};}
}
async function publish(){
 if(config.approvalMode!=='jira-comment'||!state.mission)return;
 const snapshot={mission:state.mission,challenge:state.approvalChallenge,status:state.status,qaStatus:config.qaStatus,remainingRuns:config.maxRuns-state.runs.length,deploymentProvider:state.deployment?.provider,discovery:state.discovery,runs:state.runs.filter(r=>!r.issueKey||r.issueKey===config.issueKey).map(r=>({id:r.id,missionVersion:r.missionVersion,verdict:r.verdict,reason:r.reason??'',evidence:r.evidence??[],attachments:r.attachment?.files??[],deployment:r.deployment?{url:r.deployment.url,sha:r.deployment.sha,pullRequest:r.deployment.pullRequest,provider:r.deployment.provider}:null}))};
 const serialized=JSON.stringify(snapshot);if(serialized===lastPublished)return;
 if(Buffer.byteLength(serialized)>30000)throw Error('Jira mission snapshot is too large');
 await client.request(`/rest/api/3/issue/${config.issueKey}/properties/${PROPERTY}`,'PUT',snapshot);lastPublished=serialized;
}
const persist=async()=>{ensureChallenge();await writeFile(statePath+'.tmp',JSON.stringify(state,null,2),{mode:0o600});await rename(statePath+'.tmp',statePath);try{await publish();delete state.publicationError;}catch(e){state.publicationError=e.message;await writeFile(statePath+'.tmp',JSON.stringify(state,null,2),{mode:0o600});await rename(statePath+'.tmp',statePath);}};
const event=(type,data={})=>state.events.push({at:new Date().toISOString(),type,...data});
const getIssue=async()=>{const i=await assertFixture(client,config.issueKey);return {key:i.key,title:i.fields.summary,description:flatten(i.fields.description),status:i.fields.status.name};};
async function sync(){
 const issue=await getIssue(),prior=state.issue;state.issue=issue;
 if(config.deploymentMode!=='vercel'){try{state.deployment=JSON.parse(await readFile(resolve(home,'deployment.json')));}catch(e){if(e.code!=='ENOENT')throw e;}}
 const sourceChanged=state.mission&&state.mission.sourceHash!==issueFingerprint(issue);
 if(sourceChanged){state.approval=null;state.approvalChallenge=null;state.status='AWAITING_APPROVAL';event('SOURCE_CHANGED_APPROVAL_REVOKED');}
 if(issue.status!==config.qaStatus){state.approval=null;state.approvalChallenge=null;state.status='WAITING_FOR_QA';await persist();return;}
 const entering=prior&&prior.status!==config.qaStatus;
 if(entering){state.approval=null;state.approvalChallenge=null;event('QA_HANDOFF_OBSERVED',{from:prior.status,to:issue.status});}
 const needsDraft=!state.mission||sourceChanged;
 if(needsDraft&&config.maxDraftCalls===0){state.status='BLOCKED';state.draftError='Automatic drafting is disabled. Supply explicit criteria using npm run mission:prepare.';await persist();return;}
 if(needsDraft){
  const sourceHash=issueFingerprint(issue);
  if(state.lastDraftAttempt===sourceHash){await persist();return;}
  if(state.draftCalls>=config.maxDraftCalls)throw Error('Four-draft pilot allowance reached');
  state.lastDraftAttempt=sourceHash;state.draftCalls++;state.status='DRAFTING';await persist();
  const dir=resolve(root,'results',`jira-draft-${Date.now()}`);
  try{const draft=await draftCriteria(issue,dir);state.mission=makeMission(issue,draft);state.approval=null;state.status='AWAITING_APPROVAL';delete state.draftError;state.draftEvidence=relative(root,dir);event('MISSION_DRAFTED',{version:state.mission.version});}
  catch(e){state.status='BLOCKED';state.draftError=e.message;await persist();throw e;}
 }else if(entering||!state.approval&&state.status==='WAITING_FOR_QA')state.status='AWAITING_APPROVAL';
 ensureChallenge();
 if(config.approvalMode==='jira-comment'&&state.mission){
  if(state.approval&&state.approval.authority!=='jira-comment'){state.approval=null;state.status='AWAITING_APPROVAL';ensureChallenge();}
  const options={mission:state.mission,challenge:state.approvalChallenge,reviewers:config.reviewerAccountIds??[]};
  if(state.approval?.authority==='jira-comment'){
   const comment=await client.request(`/rest/api/3/issue/${config.issueKey}/comment/${state.approval.commentId}`);
   if(!validateJiraApproval(comment,options).valid){state.approval=null;state.approvalChallenge=null;state.status='AWAITING_APPROVAL';event('JIRA_APPROVAL_REVOKED');ensureChallenge();}
  }else if(state.status==='AWAITING_APPROVAL'){
   const page=await client.request(`/rest/api/3/issue/${config.issueKey}/comment?maxResults=50&orderBy=-created`);
   for(const comment of page.comments){const check=validateJiraApproval(comment,options);if(check.valid){state=approveMission(state,state.mission.version,check.approval.actor);state.approval=check.approval;event('JIRA_REVIEWER_APPROVED',{accountId:check.approval.accountId,commentId:check.approval.commentId});break;}}
  }
 }
 if(config.deploymentMode==='vercel'&&state.runs.length<config.maxRuns)await refreshPreview();
 await persist();
}
async function runIfReady(){
 let eligibility=runEligibility(state,config);if(!eligibility.ready)return;
 if(config.deploymentMode==='vercel'){await refreshPreview({force:true});eligibility=runEligibility(state,config);if(!eligibility.ready){await persist();return;}}
 const sourceHash=createHash('sha256').update(await readFile(resolve(root,'fixture/server.mjs'))).digest('hex');
 if(config.deploymentMode!=='vercel'&&state.deployment.fixtureSourceHash!==sourceHash)throw Error('Fixture source changed since deployment');
 const run={id:eligibility.id,issueKey:config.issueKey,missionVersion:state.mission.version,deployment:structuredClone(state.deployment),approval:structuredClone(state.approval),startedAt:new Date().toISOString(),verdict:'RUNNING'};
 state.runs.push(run);state.status='RUNNING';event('RUN_STARTED',{id:run.id});await persist();
 const dir=resolve(root,'results','jira-run-'+run.id);await mkdir(dir,{recursive:true});
 const missionPath=resolve(dir,'mission.txt');await writeFile(missionPath,missionText(state.mission,run.deployment.url));
 let result;
 const deploymentPath=resolve(dir,'deployment.json');await writeFile(deploymentPath,JSON.stringify(run.deployment));
 try{
  const child=spawn('node',[resolve(root,'unattended.mjs'),config.deploymentMode==='vercel'?'preview':run.deployment.mode,'1'],{cwd:resolve(root,'..'),env:{...process.env,READYCHECK_MISSION_PATH:missionPath,READYCHECK_OUTPUT_DIR:dir,...(config.deploymentMode==='vercel'?{READYCHECK_DEPLOYMENT_PATH:deploymentPath,READYCHECK_POLICY_PATH:resolve(home,'pilot.json')}:{})},stdio:['ignore','pipe','pipe']});
  let log='';child.stdout.on('data',b=>log+=b);child.stderr.on('data',b=>log+=b);
  const code=await new Promise((yes,no)=>{child.on('exit',yes);child.on('error',no);});await writeFile(resolve(dir,'runner.log'),log);
  const summary=JSON.parse(await readFile(resolve(dir,'summary.json')));
  const current=await getIssue();state.issue=current;
  let approvalValid=true;
  if(config.approvalMode==='jira-comment'){const comment=await client.request(`/rest/api/3/issue/${config.issueKey}/comment/${run.approval.commentId}`);approvalValid=validateJiraApproval(comment,{mission:state.mission,challenge:state.approvalChallenge,reviewers:config.reviewerAccountIds}).valid;}
  if(config.deploymentMode==='vercel'){await refreshPreview({force:true});approvalValid=approvalValid&&state.previewVerified&&state.deployment?.sha===run.deployment.sha&&state.deployment?.url===run.deployment.url;}
  result=finalVerdict(summary.results[0],{integrity:summary.integrity&&[0,1].includes(code)&&(summary.results[0].verdict!=='PASSED'||summary.completedFixture),sourceUnchanged:approvalValid&&issueFingerprint(current)===state.mission.sourceHash&&current.status===config.qaStatus});
 }catch(e){result={verdict:'INCONCLUSIVE',reason:e.message,evidence:[]};}
 Object.assign(run,{...result,id:eligibility.id,completedAt:new Date().toISOString(),evidenceDirectory:relative(root,dir)});
 try{run.screenshotFile=(await readdir(resolve(dir,'run-01'))).filter(f=>/^screen-\d\.png$/.test(f)).sort().at(-1);}catch{}
 state.status=run.verdict==='PASSED'?'AWAITING_ACCEPTANCE':run.verdict==='FAILED'?'AWAITING_FAILURE_REVIEW':run.verdict;
 event('RUN_COMPLETED',{id:run.id,verdict:run.verdict});await persist();
 const report={product:'ReadyCheck synthetic pilot',issueKey:config.issueKey,runId:run.id,mission:state.mission,approval:run.approval,deployment:run.deployment,verdict:run.verdict,reason:run.reason,evidence:run.evidence,startedAt:run.startedAt,completedAt:run.completedAt,acceptance:'A person must review the evidence; Jira status is not changed automatically.',limits:'Synthetic browser fixture; deployment provenance is recorded above. Browser observations processed by the existing ChatGPT account. Screenshots/traces are retained on the local computer.'};
 await writeFile(resolve(dir,'report.json'),JSON.stringify(report,null,2));
 run.attachment={status:'PENDING'};await persist();
 try{run.attachment={status:'ATTACHED',files:await client.attach(config.issueKey,report)};event('EVIDENCE_ATTACHED',{id:run.id});}
 catch(e){run.attachment={status:'UNCERTAIN',reason:e.message};event('ATTACHMENT_NEEDS_REVIEW',{id:run.id});}
 await persist();
}
async function tick(){if(busy||workerError||Date.now()<(state.workerRetryAt??0))return;busy=true;try{await sync();await runIfReady();}catch(e){if(e.retryAt){state.workerRetryAt=e.retryAt;event('WORKER_WAITING',{reason:e.message,retryAt:e.retryAt});}else{workerError=e.message;state.status=state.status==='DRAFTING'?'BLOCKED':state.status;event('WORKER_PAUSED',{reason:workerError});}await persist();}finally{busy=false;}}
const mime={'.png':'image/png','.txt':'text/plain; charset=utf-8','.json':'application/json','.zip':'application/zip'};
const server=http.createServer(async(req,res)=>{
 const reply=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
 try{
  if(req.headers.host!==`127.0.0.1:${port}`)return reply(403,{error:'Local host only'});
  const url=new URL(req.url,origin);
  if(req.method==='GET'&&url.pathname==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'"});res.end(await readFile(new URL('ui.html',import.meta.url)));return;}
  if(req.method==='GET'&&url.pathname==='/api/state')return reply(200,{...state,config,busy,workerError,csrf,testMode:process.env.READYCHECK_TEST_MODE==='1',next:runEligibility(state,config)});
  if(req.method==='GET'&&url.pathname==='/evidence'){
   const requested=url.searchParams.get('path')||'',path=resolve(root,requested),base=resolve(root,'results')+sep;
   if(!path.startsWith(base)||!state.runs.some(r=>r.evidenceDirectory&&path.startsWith(resolve(root,r.evidenceDirectory)+sep)))return reply(403,{error:'Unknown run artifact'});
   const ext=path.slice(path.lastIndexOf('.'));if(!mime[ext])return reply(403,{error:'Unsupported evidence type'});
   res.writeHead(200,{'Content-Type':mime[ext],'Cache-Control':'no-store'});res.end(await readFile(path));return;
  }
  if(req.method!=='POST')return reply(404,{error:'Not found'});
  if(req.headers.origin!==origin||req.headers['x-readycheck-csrf']!==csrf)return reply(403,{error:'Local review session required'});
  if(busy)return reply(409,{error:'Worker is busy; wait for the current operation'});
  let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>20000)return reply(413,{error:'Request too large'});}
  const body=JSON.parse(raw||'{}');busy=true;
  try{
   if(url.pathname==='/api/sync'){workerError=null;await sync();}
   else if(url.pathname==='/api/retry-draft'){if(state.status!=='BLOCKED'||!state.draftError)throw Error('No interrupted draft to retry');workerError=null;state.lastDraftAttempt=null;await sync();}
   else if(url.pathname==='/api/approve'){
    if(config.approvalMode==='jira-comment')throw Error('Approve in the Jira ReadyCheck panel; local identity cannot authorize this run');
    await sync();state=approveMission(state,body.version,process.env.READYCHECK_TEST_MODE==='1'?'synthetic-integration-test (not human approval)':'local reviewer (not Jira-authenticated)');event('MISSION_APPROVED',{version:state.mission.version,actor:state.approval.actor});
   }else if(url.pathname==='/api/edit'){
    if(body.version!==state.mission?.version)throw Error('Mission changed; reload before editing');
    state.mission=makeMission(state.issue,{criteria:body.criteria,assumptions:body.assumptions??state.mission.assumptions,questions:body.questions??state.mission.questions});state.approval=null;state.status='AWAITING_APPROVAL';event('MISSION_EDITED_APPROVAL_REVOKED',{version:state.mission.version});
   }else if(url.pathname==='/api/review-again'){state.approval=null;state.approvalChallenge=null;state.status='AWAITING_APPROVAL';event('HUMAN_REVIEW_REQUESTED');}
   else if(url.pathname==='/api/deploy'){if(config.deploymentMode==='vercel')throw Error('Local deploy disabled for Vercel pilot');state.deployment=await deployLocal(body.mode,config);event('LOCAL_DEPLOYMENT',{sha:state.deployment.sha,mode:body.mode});}
   else return reply(404,{error:'Unknown operation'});
   await persist();reply(200,{ok:true});
  }finally{busy=false;setImmediate(tick);}
 }catch(e){reply(400,{error:e.message});}
});
await persist();server.listen(port,'127.0.0.1',()=>console.log(`ReadyCheck pilot ${origin} — ${config.issueKey}`));
setInterval(tick,config.pollSeconds*1000).unref();setImmediate(tick);
