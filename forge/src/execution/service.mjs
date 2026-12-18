import {assertPrivacyActive} from '../privacy/fence.mjs';
import {createHash,randomBytes,timingSafeEqual} from 'node:crypto';
import {validatePreviewReceipt} from '../../../runner/integration/remote-fixture.mjs';
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
import {compile} from '../../../runner/hosted/profile.mjs';
const digest=s=>createHash('sha256').update(String(s)).digest();
const equal=(a,b)=>timingSafeEqual(digest(a),digest(b));
export function createExecutionService({store,review,policy,now=Date.now,nonce=()=>randomBytes(32).toString('hex')}){
 const mode=policy.mode==='SCRIPTED_BROWSER'?'SCRIPTED_BROWSER':'BROWSER_AGENT';
 const prefix=mode==='SCRIPTED_BROWSER'?'scripted-execution-v1:':'execution-v1:';
 const cap=Number.isInteger(policy.maxRuns)&&policy.maxRuns>=0&&policy.maxRuns<=10?policy.maxRuns:0;
 async function jobs(){const out=[];for(let n=1;n<=10;n++){const j=await store.get(prefix+n);if(!j)break;out.push(j);}return out;}
 async function current(issueId){
  if(!policy.issueIds?.includes(String(issueId)))throw Error('Issue is not configured for this runner.');
  return review.load(String(issueId));
 }
 async function approved(issueId){const s=await current(issueId);if(s.status!=='APPROVED'||s.current.type!=='APPROVED')throw Error('Approve the current criteria in Jira first.');if(s.current.executionMode!==mode)throw Error('Approval does not authorize this execution mode. Review and approve again in Jira.');if(s.issue.status!==policy.qaStatus)throw Error('Ticket is not in the configured QA status.');if(now()-Date.parse(s.current.at)>86400000||Date.parse(s.current.at)>now())throw Error('Approval expired. Save and approve the checks again.');return s;}
 const publicJob=(j,r)=>({id:j.id,...(j.repeatOf?{repeatOf:j.repeatOf}:{}),slot:j.slot,issueId:j.issueId,missionVersion:j.mission.version,approvalRevision:j.approval.revision,build:j.deployment.sha,previewUrl:j.deployment.url,startedAt:j.startedAt,mode:j.mode,result:r??null,status:r?'COMPLETED':now()>j.expiresAt?'INCONCLUSIVE':'RUNNING'});
 async function status(issueId,boardRead){const all=await (boardRead?boardRead(jobs):jobs()),list=[];for(const j of all.filter(j=>j.issueId===String(issueId)))list.push(publicJob(j,await store.get(prefix+'result:'+j.slot)));return {mode,enabled:cap>0,remaining:Math.max(0,cap-all.length),reason:cap===0?'Execution disabled: zero additional runs authorized.':all.length>=cap?'Run allowance reached.':'Waiting for approved checks and a verified preview.',jobs:list};}
 async function claim({issueId,deployment}){
  const s=await approved(issueId);
  if(mode==='SCRIPTED_BROWSER')compile(s.current.mission);
  validatePreviewReceipt(deployment,policy);
  const key=s.issue.key.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  if(!new RegExp(`(^|[^A-Z0-9])${key}(?=$|[^A-Z0-9])`,'i').test(deployment.branch??''))throw Error('Preview branch does not match this Jira ticket.');
  const all=await jobs();
  // Approval revision does not let a user re-run the same mission/build accidentally.
  const baseId=hash({issueId:String(issueId),mission:s.current.mission.version,sha:deployment.sha});
  let id=baseId,repeatOf;
  // Only a server-configured, explicit one-time repeat of an inconclusive job.
  // A caller cannot request this or refund history. Each further attempt needs
  // a newly configured prior-job ID and a separately increased global allowance.
  if(policy.repeatOf){
   const prior=all.find(j=>j.id===policy.repeatOf),result=prior&&await store.get(prefix+'result:'+prior.slot);
   if(mode!=='BROWSER_AGENT'||!prior||prior.issueId!==String(issueId)||prior.mission.version!==s.current.mission.version||prior.deployment.sha!==deployment.sha||prior.approval.revision!==s.revision||result?.verdict!=='INCONCLUSIVE')throw Error('Explicit repeat does not match a completed inconclusive job and its current approval.');
   repeatOf=prior.id;id=hash({baseId,repeatOf,attempt:prior.slot+1});
  }
  if(all.some(j=>j.id===id))throw Error('This version of the checks and this build already have a reserved run. No automatic retry.');
  if(all.length>=cap)throw Error('Run allowance reached. No agent was started.');
  const token=nonce();
  const job={id,...(repeatOf?{repeatOf}:{}),slot:all.length+1,issueId:String(issueId),mission:s.current.mission,approval:{revision:s.revision,actor:s.current.actor,at:s.current.at},deployment,mode,startedAt:new Date(now()).toISOString(),expiresAt:now()+15*60000,tokenHash:hash(token)};
  // A global immutable slot reserves budget before any browser/model invocation.
  await assertPrivacyActive(store);await store.create(prefix+job.slot,job);
  const fresh=await approved(issueId);
  if(fresh.revision!==s.revision)throw Error('Approval changed during reservation. Run remains consumed; no execution is permitted.');
  return {...job,token,tokenHash:undefined};
 }
 async function jobFor(input){await assertPrivacyActive(store);const slot=input.slot;if(!Number.isInteger(slot)||slot<1||slot>10)throw Error('Invalid job.');const j=await store.get(prefix+slot);if(!j||!equal(hash(input.token),j.tokenHash))throw Error('Invalid job credential.');return j;}
 async function authorize(input){if(cap===0)throw Error('Execution disabled: zero allowance.');const j=await jobFor(input);if(await store.get(prefix+'result:'+j.slot))throw Error('Job already completed.');if(now()>j.expiresAt)throw Error('Job lease expired; do not restart it.');const s=await approved(j.issueId);if(s.revision!==j.approval.revision||s.current.mission.version!==j.mission.version)throw Error('Approval changed; execution is no longer authorized.');return {authorized:true,jobId:j.id,missionVersion:j.mission.version,build:j.deployment.sha};}
 async function complete(input){
  const j=await jobFor(input),r=input.result;
  if(!r||r.jobId!==j.id||r.missionVersion!==j.mission.version||r.build!==j.deployment.sha||r.mode!==mode)throw Error('Result does not match the reserved checks version, build and execution mode.');
  if(!['PASSED','FAILED','BLOCKED','INCONCLUSIVE'].includes(r.verdict)||typeof r.reason!=='string'||r.reason.length>2000||!Array.isArray(r.evidence)||!r.evidence.length||r.evidence.length>24||r.evidence.some(x=>typeof x!=='string'||!x.trim()||x.length>2000))throw Error('Result needs a valid verdict and bounded observations.');
  const submittedHash=hash(r),existing=await store.get(prefix+'result:'+j.slot);
  if(existing){if(existing.submittedHash===submittedHash)return existing;throw Error('A different result is already recorded.');}
  let invalid='';try{await authorize(input);}catch(e){invalid=e.message;}
  // Failed execution does not establish integrity, but does not prove reset failure.
  // Preserve its bounded reason; revoked/expired approval takes precedence.
  if(r.integrity!==true&&!invalid)invalid=r.verdict==='INCONCLUSIVE'?r.reason:'Execution integrity was not established; the submitted verdict cannot be accepted.';
  const result={...r,verdict:invalid?'INCONCLUSIVE':r.verdict,reason:invalid||r.reason,completedAt:new Date(now()).toISOString(),submittedHash};
  await store.create(prefix+'result:'+j.slot,result);
  return result;
 }
 return {status,claim,authorize,complete,mission:async issueId=>{const s=await approved(issueId);return {issue:s.issue,mission:s.current.mission,approval:s.current,execution:await status(issueId)};}};
}
