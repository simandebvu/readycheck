import {isFixtureNote} from '../review/requirement-notes.mjs';
import {issueFingerprint} from '../../../runner/integration/core.mjs';
import {statusOf} from '../review/service.mjs';
import {checksVersionOf} from '../review/version.mjs';
import {statusMatch} from './setup-steps.mjs';
import {APPROVAL_HOURS,approvalLapse,approvalLapsed as lapsedApproval} from '../execution/presentation.mjs';
import {mapRequirementsToChecks} from '../review/requirement-coverage.mjs';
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
// The board lists up to this many of a project's tickets, most recently updated first (dashboard/backend.js).
export const BOARD_LIMIT=100;
export function extractSprintName(fields){
 const raw=fields?.sprint??fields?.customfield_10020;
 if(!raw)return null;
 const list=Array.isArray(raw)?raw:[raw];
 const objs=list.filter(s=>s&&typeof s==='object'&&typeof s.name==='string'&&s.name.trim());
 if(!objs.length)return null;
 const active=objs.find(s=>String(s.state??'').toLowerCase()==='active');
 return (active??objs[objs.length-1]).name.trim();
}
export function extractFixVersions(fields){
 const list=Array.isArray(fields?.fixVersions)?fields.fixVersions:[];
 return [...new Set(list.map(v=>typeof v==='string'?v.trim():typeof v?.name==='string'?v.name.trim():'').filter(Boolean))];
}
function provedNothingJob(job){
 const verdict=job?.result?.verdict??job?.status;
 if(verdict!=='INCONCLUSIVE')return false;
 const ev=job?.result?.evidence;
 return !Array.isArray(ev)||!ev.length||ev.every(e=>typeof e==='string'&&e.startsWith('Execution stopped'));
}
export function classifyIssueRow({issue,reviewState,instantChecks=[],hostedJobs=[],previewUrl="",staleNotice=null,runTarget=null,expiryHours=APPROVAL_HOURS,now=Date.now()}){
 const current=reviewState?.current??null;
 const reviewStatus=reviewState?.status??statusOf(current,issue);
 const missionVersion=current?.mission?.version??null;
 const recordedNotCoveredList=Array.isArray(current?.notCovered)?current.notCovered.filter(t=>typeof t==='string'&&t.trim()&&!isFixtureNote(t)):[];
 const recordedNotCovered=recordedNotCoveredList.length;
 const examplesOnly=current?.checksFrom==='EXAMPLES';
 const previouslyConfirmed=!examplesOnly&&recordedNotCovered===0&&current?.coverageReviewed===true;
 // Detect uncovered/partial ticket requirements from the description even when an earlier matcher was approved. Preserve the original human decision.
 let detectedGapCount=recordedNotCovered,manualCount=0,firstGap='';
 if(current&&!examplesOnly&&issue?.description){
  try{
   const cov=mapRequirementsToChecks(String(issue.description),current.mission?.criteria??[],recordedNotCoveredList);
   const gap=cov.items.find(item=>item.status!=='matched');
   if(gap)firstGap=gap.text.length>144?gap.text.slice(0,143)+'…':gap.text;
   manualCount=cov.needsPersonCount;
   detectedGapCount=Math.max(recordedNotCovered,cov.total-cov.matchedCount);
  }catch{firstGap="Coverage could not be evaluated. Review the ticket manually.";manualCount=1;detectedGapCount=Math.max(1,recordedNotCovered);}
 }
 // Coverage is explicit: REVIEWED (human confirmed all criteria covered), PARTIAL (recorded omissions),
 // DEMO (demo-store checks only), UNKNOWN (older record or approved without confirming coverage), or null (no checks).
 const coverageReviewed=previouslyConfirmed&&!detectedGapCount;
 const coverage=!current?null:examplesOnly?'DEMO':detectedGapCount>0?'PARTIAL':coverageReviewed?'REVIEWED':'UNKNOWN';
 const notCoveredCount=coverage==='PARTIAL'?detectedGapCount:coverage==='REVIEWED'?0:null;
 const currentInstant=instantChecks.slice().reverse().find(r=>r.missionVersion===missionVersion&&r.approvalRevision===reviewState?.revision)??null;
 // Keep other previews in ticket history, outside the current release decision.
 const otherPreview=j=>previewUrl&&j?.jobKind==='CUSTOMER'&&j.location!=='OWN_RUNNER'&&j.previewUrl&&j.previewUrl!==previewUrl;
 const latestJob=hostedJobs.slice().reverse().find(j=>j.missionVersion===missionVersion&&j.approvalRevision===reviewState?.revision)??null;
 const activeJob=latestJob?.status==='RUNNING'&&!latestJob.result?latestJob:null;
 const currentHosted=otherPreview(latestJob)?null:hostedJobs.slice().reverse().find(j=>j.missionVersion===missionVersion&&j.approvalRevision===reviewState?.revision&&!otherPreview(j)&&j.result)??null;
 let testedBuild='',latestVerdict=null,latestMode=null,latestAt=null,latestSummary='',latestPreviewUrl='';
 if(currentHosted&&(!currentInstant||Date.parse(currentHosted.result.completedAt??currentHosted.startedAt)>=Date.parse(currentInstant.at))){
  testedBuild=String(currentHosted.build??'').slice(0,10);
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
 let bucket='NOT_STARTED',approvalLapsed=false,approvalMoved=false,repeatBuildRun=null;
 if(reviewStatus==='STALE')bucket='STALE';
 else if(reviewStatus==='APPROVED'){
  // Approval validity follows the project's configured expiry window (default 24h; 0 = no time expiry)
  // and invalidates immediately if run target settings changed. Controlled same-build reruns are allowed
  // on explicit confirmation, so a previously tested build is recorded as evidence context (repeatBuild)
  // rather than forcing an artificial deployment of unchanged software.
  const lapse=current?.at?approvalLapse({at:current.at,target:runTarget,now,expiryHours}):{expired:false,moved:false};
  // A failed run can also have an expired approval. Keep both facts.
  approvalLapsed=lapse.expired||lapse.moved;
  approvalMoved=lapse.moved;
  if(activeJob)bucket='RUNNING';
  else if(latestVerdict==='PASSED'&&latestMode!=='FORGE_INSTANT_PREVIEW'&&lapsedApproval({at:current?.at,target:runTarget,now,expiryHours})){
   bucket='AWAITING_APPROVAL';approvalLapsed=true;approvalMoved=lapse.moved;
   if(currentHosted?.jobKind==='CUSTOMER'&&currentHosted?.build&&!provedNothingJob(currentHosted))repeatBuildRun=currentHosted;
  }
  else if(latestVerdict==='PASSED')bucket=latestMode==='FORGE_INSTANT_PREVIEW'?'NEEDS_BROWSER':'VERIFIED_PASSED';
  else if(latestVerdict==='FAILED'||latestVerdict==='BLOCKED')bucket='FAILED';
  else if(latestVerdict==='PARTIAL'||latestVerdict==='INCONCLUSIVE')bucket='NEEDS_BROWSER';
  else{
   repeatBuildRun=missionVersion
    ?hostedJobs.slice().reverse().find(j=>!otherPreview(j)&&j.jobKind==='CUSTOMER'&&j.missionVersion===missionVersion&&j.build&&!provedNothingJob(j))??null
    :null;
   if(lapse.expired||lapse.moved){
    bucket='AWAITING_APPROVAL';
    approvalLapsed=true;
    approvalMoved=lapse.moved;
   }else bucket='APPROVED_PENDING_CHECK';
  }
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
  sprint:typeof issue.sprint==='string'&&issue.sprint.trim()?issue.sprint.trim():null,
  fixVersions:Array.isArray(issue.fixVersions)?issue.fixVersions.filter(v=>typeof v==='string'&&v.trim()):[],
  reviewStatus,
  revision:reviewState?.revision??0,
  // The number people see; `revision` stays the raw history position.
  checksVersion:reviewState?.checksVersion??checksVersionOf(reviewState?.history??[],reviewState?.revision),
  criteriaCount:current?.mission?.criteria?.length??0,
  criteria:reviewStatus==='APPROVED'&&Array.isArray(current?.mission?.criteria)?current.mission.criteria.slice(0,12):[],
  testedBuild,
  pendingCount:reviewState?.pendingCount??0,
  latestProvenance:currentHosted?.result?.provenance??null,
  coverage,
  coverageReviewed,
  notCoveredCount,
  detectedGapCount,manualCount,
  ...(firstGap?{firstGap}:{}),
  examplesOnly,
  // Controlled same-build reruns are allowed when explicitly confirmed; never force a deploy hold.
  awaitingNewBuild:false,
  sameBuildTested:Boolean(repeatBuildRun),
  repeatBuild:repeatBuildRun?String(repeatBuildRun.build).slice(0,10):'',
  bucket,
  activeRunId:activeJob?.id??null,
  executionPhase:activeJob?.executionPhase??null,
  approvalLapsed,
  approvalMoved,
  latestVerdict,
  latestMode,
  latestAt,
  latestSummary,
  latestPreviewUrl,
  staleDetectedAt:reviewStatus==='STALE'?(staleNotice?.detectedAt??null):null
 };
}
function loadErrorRow(issue,reviewState=null,reason='Saved ReadyCheck data could not be loaded.'){
 const current=reviewState?.current??null;
 const reviewStatus=reviewState?.status??'LOAD_ERROR';
 return {
  id:issue.id,
  key:issue.key,
  title:issue.title,
  jiraStatus:issue.status,
  done:issue.statusCategory==='done',
  assignee:issue.assignee??'Unassigned',
  sprint:typeof issue.sprint==='string'&&issue.sprint.trim()?issue.sprint.trim():null,
  fixVersions:Array.isArray(issue.fixVersions)?issue.fixVersions.filter(v=>typeof v==='string'&&v.trim()):[],
  reviewStatus,
  revision:reviewState?.revision??0,
  checksVersion:reviewState?.checksVersion??checksVersionOf(reviewState?.history??[],reviewState?.revision),
  criteriaCount:current?.mission?.criteria?.length??0,
  criteria:[],
  latestProvenance:null,
  coverage:null,
  coverageReviewed:false,
  notCoveredCount:null,
  examplesOnly:false,
  awaitingNewBuild:false,
  repeatBuild:'',
  bucket:'LOAD_ERROR',
  loadError:true,
  loadErrorReason:reason,
  approvalLapsed:false,
  approvalMoved:false,
  latestVerdict:null,
  latestMode:null,
  latestAt:null,
  latestSummary:'',
  latestPreviewUrl:'',
  staleDetectedAt:null
 };
}
function countBuckets(rows){
 const counts={
  total:rows.length,
  verifiedPassed:0,
  partialPassed:0,
  unreviewedPassed:0,
  running:0,
  failed:0,
  stale:0,
  needsBrowser:0,
  approvedPendingCheck:0,
  waitingNewBuild:0,
  awaitingApproval:0,
  lapsedPassed:0,
  loadError:0,
  notStarted:0
 };
 for(const r of rows){
  if(r.bucket==='VERIFIED_PASSED'){
   if((r.notCoveredCount??0)>0||r.detectedGapCount>0||r.examplesOnly===true||r.coverage==='PARTIAL'||r.coverage==='DEMO')counts.partialPassed++;
   else if(r.coverage==='UNKNOWN')counts.unreviewedPassed++;
   else counts.verifiedPassed++;
  }
  else if(r.bucket==='RUNNING')counts.running++;
  else if(r.bucket==='FAILED')counts.failed++;
  else if(r.bucket==='STALE')counts.stale++;
  else if(r.bucket==='NEEDS_BROWSER')counts.needsBrowser++;
  else if(r.bucket==='APPROVED_PENDING_CHECK'){
   if(r.awaitingNewBuild===true)counts.waitingNewBuild++;
   else counts.approvedPendingCheck++;
  }
  else if(r.bucket==='AWAITING_APPROVAL'){
   counts.awaitingApproval++;
   if(r.approvalLapsed===true&&r.latestVerdict==='PASSED')counts.lapsedPassed++;
  }
  else if(r.bucket==='LOAD_ERROR')counts.loadError++;
  else counts.notStarted++;
 }
 return counts;
}
export function summarizeBoard(projectKey,rows,config,clock=()=>new Date().toISOString(),{truncated=false}={}){
 const counts=countBuckets(rows);
 // Readiness counts all open tickets, including those without checks and load errors.
 // withChecks is retained for API consumers; it is not the UI readiness denominator.
 const open=rows.filter(r=>r.done!==true),readiness={...countBuckets(open),done:rows.length-open.length};
 readiness.withChecks=Math.max(0,readiness.total-readiness.notStarted-readiness.loadError);
 const blockers=rows.filter(r=>['FAILED','STALE'].includes(r.bucket)).map(r=>`${r.key} (${r.bucket==='STALE'?'out of date: ticket changed since review':r.latestVerdict})`);
 const anyPassed=counts.verifiedPassed>0||counts.partialPassed>0||counts.unreviewedPassed>0;
 const shipConfidence=counts.failed>0||counts.stale>0?'BLOCKED':counts.total>0&&counts.loadError===0&&counts.verifiedPassed===counts.total?'HIGH':anyPassed?'PARTIAL':'UNVERIFIED';
 const sprints=[...new Set(rows.map(r=>r.sprint).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
 const fixVersions=[...new Set(rows.flatMap(r=>Array.isArray(r.fixVersions)?r.fixVersions:[]).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
 return {
  projectKey,
  generatedAt:clock(),
  shipConfidence,
  counts,
  readiness,
  limit:BOARD_LIMIT,
  truncated:Boolean(truncated),
  sprints,
  fixVersions,
  blockers,
  config,
  rows
 };
}
// Keep pending reads local to one board request, including concurrent ticket batches.
export function createBoardReader(){
 const pending=new Map();
 return read=>{
  if(!pending.has(read))pending.set(read,read());
  return pending.get(read);
 };
}
export function createDashboardService({listProjectIssues,listProjectStatuses=null,review,instantChecks,executionStatus,projectConfig,staleStore,runTarget=async()=>null,clock=()=>new Date().toISOString()}){
 async function loadBoard(projectKey,boardRead=createBoardReader()){
  const k=String(projectKey??'').trim().toUpperCase();
  if(!/^[A-Z][A-Z0-9_]{0,19}$/.test(k))throw Error('Invalid Jira project key.');
  // The status names are a help for Setup only: a failed read gives null and never stops the board.
  const readStatuses=async()=>{try{return statusNames(await listProjectStatuses(k));}catch{return null;}};
  // The run target settings are read once for the board, not per ticket. A failed read gives null: only the 24 hour rule then applies.
  const [config,listed,statuses,target]=await Promise.all([projectConfig.get(k),listProjectIssues(k),listProjectStatuses?readStatuses():null,runTarget(k).catch(()=>null)]);
  const issues=Array.isArray(listed)?listed:(listed?.issues??[]);
  const truncated=Boolean(!Array.isArray(listed)&&listed?.truncated);
  const rows=[];
  const loadReview=issue=>typeof review.loadSummary==='function'?review.loadSummary(issue):review.load(issue.id);
  const capture=p=>Promise.resolve(p).then(value=>({ok:true,value}),error=>({ok:false,error}));
  // Batch storage reads in chunks of 15 so large boards stay well inside Forge resolver limits.
  for(let i=0;i<issues.length;i+=15){
   const batch=await Promise.all(issues.slice(i,i+15).map(async issue=>{
    const reviewRes=await capture(loadReview(issue));
    if(!reviewRes.ok)return loadErrorRow(issue,null,'Could not load saved checks for this ticket.');
    const reviewState=reviewRes.value;
    // Empty tickets have no saved checks, so they have no current results or stale notices to fetch.
    if(!reviewState?.current&&reviewState?.status==='EMPTY'){
     return classifyIssueRow({issue,reviewState,instantChecks:[],hostedJobs:[],staleNotice:null,runTarget:target,expiryHours:config?.approvalExpiryHours,now:Date.parse(clock())||Date.now()});
    }
    const needStale=reviewState?.status==='STALE';
    const [instantRes,execRes,staleNotice]=await Promise.all([
     capture(instantChecks.list(issue.id)),
     capture(executionStatus(issue.id,{boardRead})),
     needStale?staleStore.get(`stale-notice-v1:${issue.id}`).catch(()=>null):Promise.resolve(null)
    ]);
    // Never downgrade an approved ticket to "not run" or hide its results when execution or quick-check reads fail.
    if(!execRes.ok||!instantRes.ok){
     return loadErrorRow(issue,reviewState,'Could not load saved browser results for this ticket.');
    }
    return classifyIssueRow({issue,reviewState,instantChecks:instantRes.value,hostedJobs:execRes.value?.jobs??[],previewUrl:config?.defaultPreviewUrl,staleNotice,runTarget:target,expiryHours:config?.approvalExpiryHours,now:Date.parse(clock())||Date.now()});
   }));
   rows.push(...batch);
  }
  const board=summarizeBoard(k,rows,config,clock,{truncated});
  // `qaStatusInProject`: true or false when the names are known, null when they are not.
  // How many of the listed tickets are in each status now, so Setup can show which statuses this project really uses.
  const statusCounts={};for(const i of issues)if(typeof i.status==='string')statusCounts[i.status]=(statusCounts[i.status]??0)+1;
  return listProjectStatuses?{...board,statuses,statusCounts,qaStatusInProject:statusMatch(statuses,config.qaStatus)}:board;
 }
 return {loadBoard};
}
