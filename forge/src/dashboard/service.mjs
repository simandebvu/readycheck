import {issueFingerprint} from '../../../runner/integration/core.mjs';
import {statusOf} from '../review/service.mjs';
import {checksVersionOf} from '../review/version.mjs';
import {statusMatch} from './setup-steps.mjs';
import {approvalLapsed as lapsedApproval} from '../execution/presentation.mjs';
// Pure. The status names in Jira's answer to GET /rest/api/3/project/{key}/statuses (issue types, each with `statuses`):
// each name once, in the order given, at most 50. A name over 80 characters could never be saved, so it is left out.
// null means "not known": the answer was not the expected list, or it named no status.
export function statusNames(body){
 if(!Array.isArray(body))return null;
 const out=[],seen=new Set();
 for(const type of body)for(const s of Array.isArray(type?.statuses)?type.statuses:[]){
  const name=s?.name;
  if(typeof name!=='string'||!name||name!==name.trim()||name.length>80||seen.has(name))continue;
  seen.add(name);out.push(name);
  if(out.length===50)return out;
 }
 return out.length?out:null;
}
// The board lists this many of a project's tickets, most recently updated first (dashboard/backend.js).
export const BOARD_LIMIT=25;
export function classifyIssueRow({issue,reviewState,instantChecks=[],hostedJobs=[],staleNotice=null,runTarget=null,now=Date.now()}){
 const current=reviewState?.current??null;
 const reviewStatus=reviewState?.status??statusOf(current,issue);
 const missionVersion=current?.mission?.version??null;
 const currentInstant=instantChecks.slice().reverse().find(r=>r.missionVersion===missionVersion&&r.approvalRevision===reviewState?.revision)??null;
 const currentHosted=hostedJobs.slice().reverse().find(j=>j.missionVersion===missionVersion&&j.approvalRevision===reviewState?.revision&&j.result)??null;
 let latestVerdict=null,latestMode=null,latestAt=null,latestSummary='',latestPreviewUrl='';
 if(currentHosted&&(!currentInstant||Date.parse(currentHosted.result.completedAt??currentHosted.startedAt)>=Date.parse(currentInstant.at))){
  latestVerdict=currentHosted.result.verdict;
  latestMode=currentHosted.mode;
  latestAt=currentHosted.result.completedAt??currentHosted.startedAt;
  latestSummary=currentHosted.result.reason??'';
  latestPreviewUrl=currentHosted.previewUrl??'';
 }else if(currentInstant){
  latestVerdict=currentInstant.verdict;
  latestMode=currentInstant.mode;
  latestAt=currentInstant.at;
  latestSummary=currentInstant.summary??'';
  latestPreviewUrl=currentInstant.previewUrl??'';
 }
 let bucket='NOT_STARTED',approvalLapsed=false;
 if(reviewStatus==='STALE')bucket='STALE';
 else if(reviewStatus==='APPROVED'){
  // A pass on an approval older than 24 hours, or given before the project's run target settings last changed, is not a clean pass:
  // nothing can run again until someone approves again. Same rule as the panel and admission.
  if(latestVerdict==='PASSED'&&latestMode!=='FORGE_INSTANT_PREVIEW'&&lapsedApproval({at:current?.at,target:runTarget,now})){bucket='AWAITING_APPROVAL';approvalLapsed=true;}
  else if(latestVerdict==='PASSED')bucket=latestMode==='FORGE_INSTANT_PREVIEW'?'NEEDS_BROWSER':'VERIFIED_PASSED';
  else if(latestVerdict==='FAILED'||latestVerdict==='BLOCKED')bucket='FAILED';
  else if(latestVerdict==='PARTIAL'||latestVerdict==='INCONCLUSIVE')bucket='NEEDS_BROWSER';
  else bucket='APPROVED_PENDING_CHECK';
 }else if(reviewStatus==='DRAFT'||reviewStatus==='NEEDS_CLARIFICATION'||reviewStatus==='MODE_CHANGED'){
  bucket='AWAITING_APPROVAL';
 }
 return {
  id:issue.id,
  key:issue.key,
  title:issue.title,
  jiraStatus:issue.status,
  // In a Done status in Jira: listed, but not counted in the readiness figure.
  done:issue.statusCategory==='done',
  assignee:issue.assignee??'Unassigned',
  reviewStatus,
  revision:reviewState?.revision??0,
  // The number people see; `revision` stays the raw history position.
  checksVersion:reviewState?.checksVersion??checksVersionOf(reviewState?.history??[],reviewState?.revision),
  criteriaCount:current?.mission?.criteria?.length??0,
  bucket,
  approvalLapsed,
  latestVerdict,
  latestMode,
  latestAt,
  latestSummary,
  latestPreviewUrl,
  staleDetectedAt:reviewStatus==='STALE'?(staleNotice?.detectedAt??null):null
 };
}
function countBuckets(rows){
 const counts={
  total:rows.length,
  verifiedPassed:0,
  failed:0,
  stale:0,
  needsBrowser:0,
  approvedPendingCheck:0,
  awaitingApproval:0,
  notStarted:0
 };
 for(const r of rows){
  if(r.bucket==='VERIFIED_PASSED')counts.verifiedPassed++;
  else if(r.bucket==='FAILED')counts.failed++;
  else if(r.bucket==='STALE')counts.stale++;
  else if(r.bucket==='NEEDS_BROWSER')counts.needsBrowser++;
  else if(r.bucket==='APPROVED_PENDING_CHECK')counts.approvedPendingCheck++;
  else if(r.bucket==='AWAITING_APPROVAL')counts.awaitingApproval++;
  else counts.notStarted++;
 }
 return counts;
}
export function summarizeBoard(projectKey,rows,config,clock=()=>new Date().toISOString()){
 const counts=countBuckets(rows);
 // The readiness figure ("4 of 7 tickets with checks passed") counts only tickets not done in Jira.
 // `withChecks` is its denominator; tickets without checks and done tickets are counted apart, never in it.
 const open=rows.filter(r=>r.done!==true),readiness={...countBuckets(open),done:rows.length-open.length};
 readiness.withChecks=readiness.total-readiness.notStarted;
 const blockers=rows.filter(r=>['FAILED','STALE'].includes(r.bucket)).map(r=>`${r.key} (${r.bucket==='STALE'?'out of date: ticket changed since review':r.latestVerdict})`);
 const shipConfidence=counts.failed>0||counts.stale>0?'BLOCKED':counts.total>0&&counts.verifiedPassed===counts.total?'HIGH':counts.verifiedPassed>0?'PARTIAL':'UNVERIFIED';
 return {
  projectKey,
  generatedAt:clock(),
  shipConfidence,
  counts,
  readiness,
  limit:BOARD_LIMIT,
  blockers,
  config,
  rows
 };
}
export function createDashboardService({listProjectIssues,listProjectStatuses=null,review,instantChecks,executionStatus,projectConfig,staleStore,runTarget=async()=>null,clock=()=>new Date().toISOString()}){
 async function loadBoard(projectKey){
  const k=String(projectKey??'').trim().toUpperCase();
  if(!/^[A-Z][A-Z0-9_]{0,19}$/.test(k))throw Error('Invalid Jira project key.');
  // The status names are a help for Setup only: a failed read gives null and never stops the board.
  const readStatuses=async()=>{try{return statusNames(await listProjectStatuses(k));}catch{return null;}};
  // The run target settings are read once for the board, not per ticket. A failed read gives null: only the 24 hour rule then applies.
  const [config,issues,statuses,target]=await Promise.all([projectConfig.get(k),listProjectIssues(k),listProjectStatuses?readStatuses():null,runTarget(k).catch(()=>null)]);
  const rows=await Promise.all(issues.map(async issue=>{
   const [reviewState,instant,exec,staleNotice]=await Promise.all([
    review.load(issue.id).catch(()=>({issue,sourceHash:issueFingerprint(issue),revision:0,status:'EMPTY',current:null,history:[]})),
    instantChecks.list(issue.id).catch(()=>[]),
    executionStatus(issue.id).catch(()=>({jobs:[]})),
    staleStore.get(`stale-notice-v1:${issue.id}`).catch(()=>null)
   ]);
   return classifyIssueRow({issue,reviewState,instantChecks:instant,hostedJobs:exec?.jobs??[],staleNotice,runTarget:target,now:Date.parse(clock())||Date.now()});
  }));
  const board=summarizeBoard(k,rows,config,clock);
  // `qaStatusInProject`: true or false when the names are known, null when they are not.
  // How many of the listed tickets are in each status now, so Setup can show which statuses this project really uses.
  const statusCounts={};for(const i of issues)if(typeof i.status==='string')statusCounts[i.status]=(statusCounts[i.status]??0)+1;
  return listProjectStatuses?{...board,statuses,statusCounts,qaStatusInProject:statusMatch(statuses,config.qaStatus)}:board;
 }
 return {loadBoard};
}
