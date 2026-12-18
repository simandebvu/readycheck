import {runnerWorkflow} from './runner-workflow.mjs';
import {firstSteps,openDemo,guide} from './demo.mjs';
import {openWorkflowExample} from '../shared/review-dialogs.mjs';
import {mountPrivacyControls} from '../privacy/ui.js';
import {onboardingHtml,onboardingState,connectionText} from '../review/onboarding.mjs';
import {resultSummary,boardState,boardCounts,orderedRunBlockers,friendlyLoadError,nextActionForRow,rowNextAction,APPROVAL_EXPIRY_CHOICES,approvalExpiryHoursOf,approvalExpiryLabel} from '../execution/presentation.mjs';
import {uiBuildId} from '../shared/build-info.mjs';
import {setupSteps,setupSummary,isSetUp,ownRunnerSaved,runnerConnection,qaStatusOf} from './setup-steps.mjs';
import {signInTestMessage} from '../review/sign-in-test-codes.mjs';
import {runnerHealth} from '../shared/runner-health.mjs';
import {view,invoke,router} from '@forge/bridge';
import {askForMore,MORE_RUNS_NOTE} from '../execution/more-runs.mjs';
import {exportReleasePlaywrightSuite,releaseSuiteFilename,exportTargetUrl} from '../review/playwright-export.mjs';
import {DEMO_PREVIEWS,fieldShops} from '../shared/demos.mjs';
// A project can list statuses that only some ticket types use. Statuses that tickets are in now come first, with a count.
const usedBy=(counts,n)=>Number.isSafeInteger(counts?.[n])?counts[n]:0;
const orderedStatuses=(statuses,counts)=>[...statuses].sort((x,y)=>usedBy(counts,y)-usedBy(counts,x));
const statusLabel=(n,counts)=>{const c=usedBy(counts,n);return !counts||!Object.keys(counts).length?n:c?`${n} (${c} ${c===1?'ticket':'tickets'} now)`:`${n} (no ticket is in it now)`;};
const app=document.getElementById('app');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let loading=false,autoRefreshTimer=null,refreshFrozen=false;
let suiteExport=null,exportScope='APPROVED';
const BOARD_REFRESH_MS=10000,IDLE_REFRESH_MS=300000;
let lastBoardRequest=0;
let board=null,loadFailure=null,filter='ALL',qaOnly=false,openOnly=true,sprintFilter='ALL',versionFilter='ALL',searchQuery='',pageNum=1,busy=false,notice='',showSettings=false,setupTab='checklist',accountNote=null,accountDraft=null;
const PAGE_SIZE=20;
// One return to this board in the same tab. Discard the saved filters on return. Ignore stale state after 15 minutes.
let contextKey='',returnIssue='',showAllFilters=false;
const queueKey=()=>`readycheck.queue:${contextKey}:${board.projectKey}`;
function openTicket(key){
 try{
  sessionStorage.setItem(queueKey(),JSON.stringify({until:Date.now()+15*60*1000,key,filter,qaOnly,openOnly,sprintFilter,versionFilter,searchQuery,pageNum}));
 }catch{} // Storage may be disabled in embedded Jira views.
 (router.navigate??router.open)(`/browse/${key}`);
}
function resumeQueue(){
 try{
  const key=queueKey(),state=JSON.parse(sessionStorage.getItem(key));
  sessionStorage.removeItem(key);
  if(!state||!(state.until>Date.now())||!board.rows.some(row=>row.key===state.key))return;
  if(state.filter!=='ALL'&&state.filter!=='SUGGESTIONS'&&!Object.hasOwn(BUCKET_META,state.filter))return;
  if(![state.sprintFilter,state.versionFilter,state.searchQuery].every(v=>typeof v==='string'))return;
  if(typeof state.openOnly!=='boolean'||typeof state.qaOnly!=='boolean'||!Number.isSafeInteger(state.pageNum)||state.pageNum<1)return;
  ({filter,qaOnly,openOnly,sprintFilter,versionFilter,searchQuery,pageNum}=state);
  returnIssue=state.key;
 }catch{}
}
// Sign-in: which option is shown ('ACCOUNT' or 'LINK'; null follows what is saved). Looking at an option changes nothing that is saved.
let signInChoice=null,linkNote=null,linkDraft=null;
// "Test sign-in": the status line survives a redraw; `ok` is true (green), false (red) or null (still testing).
let signInNote=null,signInTesting=false;
// "Ticket status for QA", approval expiry policy, and "More options" metadata inline notes.
let statusNote=null,qaDraft=null,expiryNote=null,expiryDraft=null,metaNote=null;
// The id of a control to scroll to and focus after the next redraw (a checklist action, or the step left after a save).
let pendingFocus=null;

const plural=(n,word)=>`${n} ${word}${n===1?'':'s'}`;
const when=ts=>{const d=new Date(ts);return Number.isFinite(d.getTime())?d.toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'}):'';};
// Day, month and time: enough to place a result, short enough for a table cell.
const shortWhen=ts=>{const d=new Date(ts);return Number.isFinite(d.getTime())?d.toLocaleString(undefined,{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}):'';};
const pill=(text,tone='neutral')=>`<span class="pill pill-${tone}">${esc(text)}</span>`;
const hostOf=raw=>{try{return new URL(String(raw??'')).host;}catch{return '';}};

function tabForFocus(id){
 if(['ta-login','ta-user','cfg-signin','rc-account'].includes(id))return 'signin';
 if(['cfg-qa','rc-status','cfg-approval-expiry','rc-expiry','cfg-repo','cfg-vproj','cfg-vteam'].includes(id))return 'workflow';
 if(['cfg-preview','site-token-block','connect-hosted','own-target','pair-own-runner','test-own-runner','rc-location'].includes(id))return 'runner';
 return 'checklist';
}

const BUCKET_META={
 VERIFIED_PASSED:{label:'Reviewed pass',tone:'pass'},
 PARTIAL_PASS:{label:'Coverage gaps',tone:'warn'},
 UNREVIEWED_PASS:{label:'Coverage unreviewed',tone:'warn'},
 NEW_BUILD_AND_APPROVE:{label:'New build + approve',tone:'warn'},
 SETTINGS_CHANGED:{label:'Settings changed',tone:'warn'},
 LAPSED_PASSED:{label:'Approval expired',tone:'warn'},
 FAILED:{label:'Failed',tone:'fail'},
 STALE:{label:'Out of date',tone:'warn'},
 NEEDS_BROWSER:{label:'Awaiting run',tone:'info'},
 RUNNING:{label:'Running',tone:'info'},
 APPROVED_PENDING_CHECK:{label:'Awaiting run',tone:'info'},
 WAITING_NEW_BUILD:{label:'New build needed',tone:'info'},
 AWAITING_APPROVAL:{label:'Needs approval',tone:'warn'},
 LOAD_ERROR:{label:'Couldn’t load',tone:'warn'},
 NOT_STARTED:{label:'No checks',tone:'neutral'},
 // Shown by the board only (execution/presentation.mjs boardState): the run happened but was not confirmed.
 NOT_CONFIRMED:{label:'Not confirmed',tone:'warn'}
};
const RESULT_WORDS={PASSED:'passed',FAILED:'failed',BLOCKED:'blocked',INCONCLUSIVE:'not confirmed',PARTIAL:'coverage gaps'};
// A browser run that ran but could not be confirmed is not "not run yet": it has its own state.
const metaOf=r=>BUCKET_META[boardState(r)]??BUCKET_META.NOT_STARTED;
// Row status badges match Board filter chips and Ticket Panel lead pills 1-to-1.
const rowBadge=r=>{
 const st=boardState(r);
 if(st==='RUNNING'&&r.executionPhase)return {label:r.executionPhase==='QUEUED'?'Queued':'Executing',tone:'info'};
 if(st==='NEW_BUILD_AND_APPROVE')return {label:'New build + approve',tone:'warn'};
 if(st==='LAPSED_PASSED')return {label:r?.approvalMoved?'Settings changed':'Approval expired',tone:'warn'};
 if(st==='PARTIAL_PASS'&&r?.examplesOnly)return {label:'Demo passed',tone:'warn'};
 if(st==='PARTIAL_PASS')return {label:'Coverage gaps',tone:'warn'};
 if(st==='UNREVIEWED_PASS')return {label:'Coverage unreviewed',tone:'warn'};
 return metaOf(r);
};
const bucketLabel=r=>rowBadge(r).label;

function countsFromRows(rows){
 const out={total:rows.length,verifiedPassed:0,partialPassed:0,unreviewedPassed:0,running:0,failed:0,stale:0,needsBrowser:0,approvedPendingCheck:0,waitingNewBuild:0,awaitingApproval:0,lapsedPassed:0,loadError:0,notStarted:0};
 for(const r of rows){
  if(r.bucket==='VERIFIED_PASSED'){
   if((r.notCoveredCount??0)>0||r.examplesOnly===true||r.coverage==='PARTIAL'||r.coverage==='DEMO')out.partialPassed++;
   else if(r.coverage==='UNKNOWN')out.unreviewedPassed++;
   else out.verifiedPassed++;
  }
  else if(r.bucket==='RUNNING')out.running++;
  else if(r.bucket==='FAILED')out.failed++;
  else if(r.bucket==='STALE')out.stale++;
  else if(r.bucket==='NEEDS_BROWSER')out.needsBrowser++;
  else if(r.bucket==='APPROVED_PENDING_CHECK'){
   if(r.awaitingNewBuild===true)out.waitingNewBuild++;
   else out.approvedPendingCheck++;
  }
  else if(r.bucket==='AWAITING_APPROVAL'){
   out.awaitingApproval++;
   if(r.approvalLapsed===true&&r.latestVerdict==='PASSED')out.lapsedPassed++;
  }
  else if(r.bucket==='LOAD_ERROR')out.loadError++;
  else out.notStarted++;
 }
 return out;
}
function confidenceOf(c){
 const anyPassed=(c.verifiedPassed??0)>0||(c.partialPassed??0)>0||(c.unreviewedPassed??0)>0;
 return c.failed>0||c.stale>0?'BLOCKED':c.total>0&&(c.loadError??0)===0&&c.verifiedPassed===c.total?'HIGH':anyPassed?'PARTIAL':'UNVERIFIED';
}

// All open tickets are in the denominator, including tickets without checks or with load errors.
// Distinguishes current readiness, historical passes whose approval lapsed, and coverage so the headline never contradicts rows.
function headline(board,r=board.counts,total=board.counts.total,confidence=board.shipConfidence){
 const partial=r.partialPassed??0,unreviewed=r.unreviewedPassed??0,bothBlock=r.newBuildAndApprove??0,lapsed=r.lapsedPassed??0,err=r.loadError??0;
 const passed=r.total?`Reviewed passes · ${r.verifiedPassed} of ${plural(r.total,'open ticket')}`:'No open tickets to check';
 const partialPill=r.verifiedPassed===0&&partial>0&&unreviewed===0?['Coverage gaps','warn']:r.verifiedPassed===0&&unreviewed>0&&partial===0?['Coverage unreviewed','warn']:r.verifiedPassed===0&&(partial>0||unreviewed>0)?['Coverage incomplete','warn']:err>0?['Incomplete data','warn']:['In progress','info'];
 const unverifiedPill=err>0?['Incomplete data','warn']:bothBlock>0?['New build + approve','warn']:partial>0?['Coverage gaps','warn']:lapsed>0?['Approval expired','warn']:['0 ready','neutral'];
 return ({
  HIGH:{pill:['Checks passed','pass'],title:passed},
  PARTIAL:{pill:partialPill,title:passed},
  BLOCKED:{pill:['Needs attention','warn'],title:passed},
  UNVERIFIED:{pill:unverifiedPill,title:total?'No open tickets have a current reviewed pass':'No tickets to show yet'}
 })[confidence]??{pill:['0 ready','neutral'],title:'No open tickets have a current reviewed pass'};
}
// Concise hero note for exclusions not visible in the readiness ratio (done tickets or failed reads).
function heroNote(c,hidingDone=false){
 const err=c.loadError??0;
 return [c.notStarted?`${c.notStarted} open ${c.notStarted===1?'ticket has':'tickets have'} no checks yet`:'',err?`${err} couldn’t load (excluded from readiness)`:'',c.done?`${c.done} done in Jira (excluded from readiness${hidingDone?' · hidden below':' · shown in list below'})`:''].filter(Boolean).join(' · ');
}
// Interactive, keyboard-accessible stacked release bar (zero inline style attributes for Jira Forge CSP).
// Each bar segment counts a ticket once. The independent triage filters can overlap.
function matchesFilter(row,key){
 const primary=boardState(row);
 if(key==='ALL')return true;
 if(key==='SUGGESTIONS')return row.pendingCount>0;
 if(key==='PARTIAL_PASS')return primary===key||row.notCoveredCount>0||row.detectedGapCount>0||row.coverage==='PARTIAL';
 if(key==='SETTINGS_CHANGED')return Boolean(row.approvalMoved);
 if(key==='LAPSED_PASSED')return !row.approvalMoved&&(primary===key||Boolean(row.approvalLapsed));
 if(key==='APPROVED_PENDING_CHECK')return primary===key||primary==='NEEDS_BROWSER';
 return primary===key;
}
function healthBarHtml(c,moved){
 if(!c.total)return '';
 const notRun=(c.approvedPendingCheck??0)+(c.needsBrowser??0),waiting=c.waitingNewBuild??0,bothBlock=c.newBuildAndApprove??0,partial=c.partialPassed??0,unreviewed=c.unreviewedPassed??0,lapsed=c.lapsedPassed??0,err=c.loadError??0,needsApproval=Math.max(0,(c.awaitingApproval??0)-lapsed);
 const segs=[
  {key:'VERIFIED_PASSED',n:c.verifiedPassed,cls:'rc-seg-pass',label:'Reviewed pass'},
  {key:'PARTIAL_PASS',n:partial,cls:'rc-seg-partial',label:'Coverage gaps'},
  {key:'UNREVIEWED_PASS',n:unreviewed,cls:'rc-seg-unreviewed',label:'Coverage unreviewed'},
  {key:'RUNNING',n:c.running??0,cls:'rc-seg-info',label:'Running'},
  {key:'APPROVED_PENDING_CHECK',n:notRun,cls:'rc-seg-info',label:'Awaiting run'},
  {key:'WAITING_NEW_BUILD',n:waiting,cls:'rc-seg-wait',label:'New build needed'},
  {key:'NEW_BUILD_AND_APPROVE',n:bothBlock,cls:'rc-seg-lapsed',label:'New build + approve'},
  {key:'SETTINGS_CHANGED',n:moved,cls:'rc-seg-lapsed',label:'Settings changed'},
  {key:'LAPSED_PASSED',n:lapsed-moved,cls:'rc-seg-lapsed',label:'Approval expired'},
  {key:'AWAITING_APPROVAL',n:needsApproval,cls:'rc-seg-warn-soft',label:'Needs approval'},
  {key:'STALE',n:c.stale,cls:'rc-seg-warn',label:'Out of date'},
  {key:'NOT_CONFIRMED',n:c.notConfirmed??0,cls:'rc-seg-unconfirmed',label:'Not confirmed'},
  {key:'LOAD_ERROR',n:err,cls:'rc-seg-error',label:'Couldn’t load'},
  {key:'FAILED',n:c.failed,cls:'rc-seg-fail',label:'Failed'},
  {key:'NOT_STARTED',n:c.notStarted,cls:'rc-seg-neutral',label:'No checks'}
 ].filter(s=>s.n>0);
 let x=0;
 const rects=segs.map(s=>{
  const w=(s.n/c.total)*100,rect=`<rect x="${x.toFixed(2)}" y="0" width="${w.toFixed(2)}" height="10" class="rc-health-seg ${s.cls}" data-filter="${s.key}" role="button" tabindex="0" aria-label="Filter by ${esc(s.label)} · ${s.n} primary"><title>${esc(s.label)}: ${s.n}</title></rect>`;
  x+=w;return rect;
 }).join('');
 return `<div class="rc-health">
  <svg class="rc-health-svg" viewBox="0 0 100 10" preserveAspectRatio="none" role="group" aria-label="Primary status per ticket">${rects}</svg>

 </div>`;
}

// Own-runner Setup: the mode being edited, app-fit choice, and a pairing code that is held in memory only until dismissed.
let liveGuide=false;
let ownDraftMode=null,ownPairing=null,appFitChoice=null;
// Site token (sites outside *.vercel.app): the status line beside its button.
let tokenNote=null;
// "Ask for more runs": whether its box is open, and the note beside its buttons.
let askMoreOpen=false,moreNote=null;
// "Check site" beside the preview field (a *.vercel.app preview): its one status line.
let checkNote=null;
// "Test connection": the line shown next to the button, built from the runner record just read from the server.
let ownNote=null;
const originOf=raw=>{try{return new URL(String(raw??'')).origin;}catch{return '';}};
async function call(name,payload={}){const r=await invoke('dashboard.'+name,payload);if(!r.ok)throw Error(r.error);return r.data;}

function render({preserveSearch=false}={}){
 if(!showSettings||setupTab!=='runner')ownPairing=null;
 const searchNode=preserveSearch?document.getElementById('board-search'):null;
 if(!board){app.innerHTML='<div class="rc-skel" role="status" aria-label="Loading the release board"><span></span><span></span><span></span></div>';return;}
 const canConfigure=board.permissions?.canConfigure===true;
 const sprints=Array.isArray(board.sprints)?board.sprints:[...new Set(board.rows.map(r=>r.sprint).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
 const fixVersions=Array.isArray(board.fixVersions)?board.fixVersions:[...new Set(board.rows.flatMap(r=>Array.isArray(r.fixVersions)?r.fixVersions:[]).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
 if(sprintFilter!=='ALL'&&!sprints.includes(sprintFilter))sprintFilter='ALL';
 if(versionFilter!=='ALL'&&!fixVersions.includes(versionFilter))versionFilter='ALL';
 const scoped=sprintFilter!=='ALL'||versionFilter!=='ALL';
 const scopedRows=board.rows
  .filter(r=>sprintFilter==='ALL'||r.sprint===sprintFilter)
  .filter(r=>versionFilter==='ALL'||(Array.isArray(r.fixVersions)&&r.fixVersions.includes(versionFilter)));
 const openScoped=scopedRows.filter(r=>r.done!==true);
 const doneScopedCount=scopedRows.length-openScoped.length;

 const activeScopeRows=openOnly?openScoped:scopedRows;
 const rawCounts=scoped||openOnly?countsFromRows(activeScopeRows):board.counts;
 const openScopedCounts=scoped?countsFromRows(openScoped):null;
 const rawReadiness=scoped?{...openScopedCounts,done:doneScopedCount,withChecks:Math.max(0,openScoped.length-openScopedCounts.notStarted-openScopedCounts.loadError)}:(board.readiness??board.counts);
 // The bar uses exclusive primary states. Filters also count secondary gaps and lapses.
 const activeScopeCounts=boardCounts(rawCounts,activeScopeRows);
 const primaryMoved=rows=>rows.filter(r=>r.approvalMoved&&boardState(r)==='LAPSED_PASSED').length;
 // The headline ratio always measures open (not Done) tickets.
 const rc=boardCounts(rawReadiness,openScoped),head=headline(board,rc,activeScopeCounts.total,scoped?confidenceOf(countsFromRows(scopedRows)):board.shipConfidence);
 if(head.pill[0]==='Approval expired'&&primaryMoved(openScoped)===rc.lapsedPassed)head.pill=['Settings changed','warn'];
 const expiredRows=activeScopeRows.filter(r=>matchesFilter(r,'LAPSED_PASSED'));
 const failedExpired=expiredRows.filter(r=>boardState(r)==='FAILED').length;
 const countsBar=c=>{
  const bothBlock=c.newBuildAndApprove??0,lapsed=c.lapsedPassed??0,needsApproval=Math.max(0,(c.awaitingApproval??0)-lapsed);
  const choices=[
   ['ALL',c.total,openOnly?'All open':'All',''],
   ['FAILED',c.failed,'Failed','fail'],
   ['SUGGESTIONS',activeScopeRows.filter(r=>r.pendingCount>0).length,'Agent suggestions','info'],
   ['STALE',c.stale,'Out of date','warn'],
   ['NOT_CONFIRMED',c.notConfirmed,'Not confirmed','warn'],
   ['LOAD_ERROR',c.loadError??0,'Couldn’t load','warn'],
   ['NEW_BUILD_AND_APPROVE',bothBlock,'New build + approve','warn'],
   ['PARTIAL_PASS',activeScopeRows.filter(r=>matchesFilter(r,'PARTIAL_PASS')).length,'Tickets with gaps','warn'],
   ['LAPSED_PASSED',expiredRows.length,'Approval expired','warn'],
   ['SETTINGS_CHANGED',activeScopeRows.filter(r=>r.approvalMoved).length,'Settings changed','warn'],
   ['AWAITING_APPROVAL',needsApproval,'Needs approval','warn'],
   ['RUNNING',c.running??0,'Running','info'],
   ['APPROVED_PENDING_CHECK',c.approvedPendingCheck+c.needsBrowser,'Awaiting run','info'],
   ['WAITING_NEW_BUILD',c.waitingNewBuild??0,'New build needed','info'],
   ['UNREVIEWED_PASS',c.unreviewedPassed??0,'Coverage unreviewed','warn'],
   ['NOT_STARTED',c.notStarted,'No checks',''],
   ['VERIFIED_PASSED',c.verifiedPassed,'Reviewed pass','pass'],
  ].filter(([key,n])=>n>0||key==='ALL'||key===filter);
  // Keep the active status visible even when returning from an issue.
  const limit=4;
  const selected=choices.findIndex(([key])=>key===filter);
  if(!showAllFilters&&selected>=limit)choices.splice(limit-1,0,...choices.splice(selected,1));
  const visible=showAllFilters?choices:choices.slice(0,limit);
  return `
    <div class="rc-counts" role="group" aria-label="Filter tickets by ReadyCheck status">
     ${visible.map(choice=>count(...choice)).join('')}
     ${choices.length>limit?`<button type="button" id="more-statuses" class="link" aria-expanded="${showAllFilters}">${showAllFilters?'Fewer filters':'More filters ('+(choices.length-limit)+')'}</button>`:''}
     ${c.total>1?`<span class="muted rc-overlap">Filters overlap.${failedExpired?' '+failedExpired+' failed with expired approval.':''}</span>`:''}
    </div>`;
 };
 const savedQa=qaStatusOf(board);
 // Tickets that need work come first; full coverage-confirmed passed tickets last.
 const ORDER=['RUNNING','FAILED','STALE','NOT_CONFIRMED','LOAD_ERROR','NEW_BUILD_AND_APPROVE','PARTIAL_PASS','LAPSED_PASSED','AWAITING_APPROVAL','APPROVED_PENDING_CHECK','NEEDS_BROWSER','WAITING_NEW_BUILD','UNREVIEWED_PASS','NOT_STARTED','VERIFIED_PASSED'];
 const rank=r=>{const i=ORDER.indexOf(boardState(r));return i<0?ORDER.length:i;};
 const reasons=new Map();
 for(const row of [...openScoped].sort((a,b)=>rank(a)-rank(b))){
  const label=bucketLabel(row);
  reasons.set(label,(reasons.get(label)??0)+1);
 }
 const summary=[...reasons].map(([label,n])=>n+' '+(label==='No checks'?'without checks':label.toLowerCase())).join(' · ');
 const ticketHeading=n=>n===activeScopeRows.length?`Tickets (${n})`:`Viewing ${n} of ${activeScopeRows.length}`;
 const filterRows=(query=searchQuery)=>{
  const q=query.trim().toLowerCase();
  return activeScopeRows
   .filter(r=>matchesFilter(r,filter))
   .filter(r=>!qaOnly||r.jiraStatus===savedQa)
   .filter(r=>!q||`${r.key} ${r.title} ${r.assignee??''} ${r.jiraStatus??''} ${r.sprint??''} ${(r.fixVersions??[]).join(' ')}`.toLowerCase().includes(q))
   .map((r,i)=>[r,i]).sort((a,b)=>rank(a[0])-rank(b[0])||a[1]-b[1]).map(x=>x[0]);
 };
 const rows=filterRows();
 const qaReadyCount=activeScopeRows.filter(r=>r.jiraStatus===savedQa).length;
 // Failed tickets first, then tickets that changed after approval.
 // The primary action is hidden while typing. Clear restores it without replacing the input.
 const queue=searchQuery?filterRows(''):rows;
 const attention=[...queue.filter(r=>r.bucket==='FAILED'),...queue.filter(r=>r.bucket==='STALE')];
 const count=(key,n,label,tone)=>n===0&&key!=='ALL'&&filter!==key?'':`<button class="rc-count ${tone?'is-'+tone:''}${n===0?' is-zero':''}" data-filter="${key}" aria-pressed="${filter===key}"><span class="rc-count-label">${esc(label)}</span><span class="rc-count-num">${n}</span></button>`;
 const setup=onboardingState(board),hasPreview=Boolean(board.config?.defaultPreviewUrl);
 // Set up: a saved preview, or an own-runner project with a saved site to check.
 const ready=isSetUp(board);
 // Runner health is judged against the server's time from the last read, so a wrong browser clock cannot change it.
 const serverNow=Date.parse(board.ownRunner?.checkedAt)||Date.now();
 const steps=setupSteps(board,serverNow),stepSum=setupSummary(steps);
 const remainingSteps=stepSum.total-stepSum.done;
 // An optional step that is not set is not "done": count it apart so the heading does not claim it.
 const optionalLeft=steps.filter(x=>x.state==='optional').length;
 const nextStep=steps.find(s=>s.state==='attention'||s.state==='todo')??null;
 // The same count the ticket panel shows. Runs on your own runner do not use it.
 const left=board.allowance?.unavailable?null:board.allowance,ownMode0=board.ownRunner?.available===true&&board.ownRunner?.config?.executionMode==='OWN_RUNNER';
 const runsLeftLine=!ownMode0&&left&&Number.isSafeInteger(left.remaining)&&Number.isSafeInteger(left.limit)&&left.limit>0?`Runs left on this Jira site: ${left.remaining} of ${left.limit}`:'';
 // Shown with 2 or fewer free runs left, zero included. It opens a box here; it sends nothing.
 const allowanceHelp=left?.period==='UTC_MONTH'?'Hosted runs reset monthly on the first day of the month (UTC).':left?.scope==='SUBSCRIPTION'||left?.billingStatus?'Your subscription determines the next allocation.':'At zero, hosted runs pause. With two or fewer left, you can request more by email. Requests are reviewed manually.';
 const more=runsLeftLine?askForMore({allowance:left,own:ownMode0}):null;
 const moreBoxHtml=more&&askMoreOpen?`
   <div class="rc-pairing" role="region" aria-label="Ask for more runs">
    <p>${esc(MORE_RUNS_NOTE)}</p>
    <p class="source">${esc(more.email)}</p>
    <p class="source" id="ask-more-text">${esc(more.body)}</p>
    <div class="actions"><button id="copy-ask-more">Copy request</button><button id="email-ask-more">Open email</button>${moreNote?`<span role="status" class="rc-inline-note ${moreNote.ok?'is-ok':'is-error'}">${esc(moreNote.text)}</span>`:''}</div>
   </div>`:'';
 const moreHtml=more?`<p class="muted" id="rc-more-runs">Need more runs? <button class="link" id="ask-more" aria-expanded="${askMoreOpen}">Ask for more</button></p>${moreBoxHtml}`:'';
 const STEP_WORDS={done:'Done',todo:'To do',attention:'Needs attention',optional:'Optional'};
 // A not-done step's action is a button: it opens the ticket it names, or moves to the control under Setup.
 const stepAction=s=>!s.action?'':s.go?.issue?`<button class="link rc-step-action" data-issue="${esc(s.go.issue)}">${esc(s.action)}</button>`:s.go?.focus?`<button class="link rc-step-action" data-step-focus="${esc(s.go.focus)}">${esc(s.action)}</button>`:`<span class="rc-step-action">${esc(s.action)}</span>`;
 const stepsHtml=`<ol class="rc-checklist" aria-label="Setup checklist">${steps.map(s=>`<li class="rc-check-item is-${s.state}"><span class="rc-check-mark" aria-hidden="true"></span><div class="rc-check-head"><span class="rc-check-title">${esc(s.title)}</span><span class="rc-check-state">${STEP_WORDS[s.state]}</span></div><span class="rc-check-status">${esc(s.status)}</span>${stepAction(s)}</li>`).join('')}</ol>`;
 // One primary action: the first ticket that needs attention, otherwise the first ticket.
 // While the first-time card is shown, its "Save preview" is the primary action instead.
 const byNeed=queue.map((r,i)=>[r,i]).filter(([r])=>boardState(r)!=='VERIFIED_PASSED').sort((a,b)=>rank(a[0])-rank(b[0])||(a[0].jiraStatus===savedQa?0:1)-(b[0].jiraStatus===savedQa?0:1)||a[1]-b[1]).map(x=>x[0]);
 const first=attention[0]??byNeed[0]??null;
 const firstAct=first?rowNextAction(first,{qaStatus:savedQa,qaMissing:board.qaStatusInProject===false}):null;
 const firstPriorityReason=first?(()=>{
  const st=boardState(first),gaps=Number(first.detectedGapCount??0)||Number(first.notCoveredCount??0)||0;
  if(st==='FAILED')return 'highest priority — failing browser check';
  if(st==='STALE')return 'highest priority — ticket edited since review';
  if(st==='NOT_CONFIRMED')return 'highest priority — browser run was not confirmed';
  if(st==='LAPSED_PASSED'||st==='NEW_BUILD_AND_APPROVE')return gaps?`highest open blocker — ${gaps} coverage ${gaps===1?'gap':'gaps'} & approval expired`:'highest open blocker — approval expired (passed earlier)';
  if(st==='AWAITING_APPROVAL')return gaps?`needs coverage review (${gaps} ${gaps===1?'gap':'gaps'}) before approval`:'ready for check approval';
  if(st==='APPROVED_PENDING_CHECK'||st==='NEEDS_BROWSER')return first.jiraStatus===savedQa?`approved in “${savedQa}” · check run availability`:`approved — move to “${savedQa}” to run`;
  if(st==='PARTIAL_PASS'||st==='UNREVIEWED_PASS')return gaps?`passed checks with ${gaps} uncovered ${gaps===1?'requirement':'requirements'}`:'passed checks awaiting coverage confirmation';
  return 'next ticket without saved checks';
 })():'';
 const firstWhy=first?`Priority #1 · ${first.key}: ${firstPriorityReason}`:'';
 const primaryAction=ready&&first?`<button class="primary" ${searchQuery?'hidden':''} data-issue="${esc(first.key)}" title="${esc(firstWhy)}">${first.pendingCount&&first.bucket==='STALE'?`Review ${plural(first.pendingCount,'suggestion')} (${esc(first.key)})`:attention.length?`${first.bucket==='FAILED'?'Review failure':'Review change'} ${esc(first.key)}`:firstAct?.kind==='in_app'&&firstAct.action==='issue'?`${esc(firstAct.label)} (${esc(first.key)})`:`Review ${esc(first.key)}`}</button>`:'';
 // One sign-in block with two options. A saved test account is used instead of a saved sign-in link (customer/admission.mjs).
 // The password and authenticator key are write-only: the page never receives them.
 const account=board.testAccount??null,savedLink=board.config?.signInPath??'';
 const signInShown=signInChoice??(account?'ACCOUNT':savedLink?'LINK':'ACCOUNT');
 const own=board.ownRunner?.available?board.ownRunner:null,ownCfg=own?.config??{},ownMode=ownDraftMode??ownCfg.executionMode??'HOSTED';
 const savedMode=own?ownCfg.executionMode??'HOSTED':'HOSTED';
 const signInUse=()=>savedMode==='OWN_RUNNER'?'Not used now. Checks run on your own runner.':account?`In use now: test account ${account.usernameMasked}.${savedLink?' The saved sign-in link is not used while a test account is saved.':''}`:savedLink?`In use now: sign-in link ${savedLink}`:'In use now: none. Checks run without signing in.';
 const accountFields=()=>`
    ${account?`<p class="muted">Saved: ${esc(account.usernameMasked)} · password · ${account.hasTotp?'authenticator key':'no authenticator key'}</p>`:''}
    <div class="form-grid">
     <div><label for="ta-login">Sign-in page</label><input id="ta-login" type="text" maxlength="200" placeholder="/login" value="${esc(accountDraft?.loginPath??account?.loginPath??'')}">
      <div class="rc-chips-bar"><span class="rc-chips-label">Common:</span>${['/login','/signin','/auth/login'].map(p=>`<button type="button" class="rc-quick-chip" data-fill-input="ta-login" data-fill-val="${p}" ${busy||!canConfigure?'disabled':''}>${p}</button>`).join('')}</div>
     </div>
     <div><label for="ta-user">Test username</label><input id="ta-user" type="text" maxlength="120" autocomplete="off" value="${esc(accountDraft?.username??'')}" placeholder="${account?'Saved. Enter again to change':'tester@example.com'}"></div>
     <div><label for="ta-pass">Test password</label><input id="ta-pass" type="password" maxlength="200" autocomplete="new-password" placeholder="${account?'Saved. Enter again to change':''}"></div>
     <div><label for="ta-totp">Authenticator setup key (the text behind the QR code), optional</label><input id="ta-totp" type="password" maxlength="160" autocomplete="off" placeholder="${account?.hasTotp?'Saved. Enter again to change':account?'None saved. For 6-digit codes':'For sites that ask for a 6-digit code'}"></div>
    </div>
    <label class="rc-check" for="ta-allow"><input type="checkbox" id="ta-allow" ${account?.allowSubmissions?'checked':''}> Allow form submissions during checks (up to 3 per run)</label>
    <p class="muted">${account?`To save a change, enter the username and password again${account.hasTotp?', and the authenticator key':''}. Saved values are never shown. `:''}Test accounts only. Never a real person's login. Used instead of the sign-in link.</p>
    <p class="muted">The password and authenticator key are kept in the app’s encrypted secret storage in Jira. When a check or a sign-in test runs, the username and password are sent to ReadyCheck’s browser to sign in. The key stays in Jira: only a 6-digit code is sent. The password, key and code are never sent to the AI model.</p>
    <div class="actions"><button id="save-test-account" ${busy||!canConfigure?'disabled':''}>${busy&&accountNote===null&&accountDraft?'Saving…':'Save test account'}</button>${account?`<button id="remove-test-account" ${busy||!canConfigure?'disabled':''}>Remove test account</button>`:''}${accountNote?`<span role="status" class="rc-inline-note ${accountNote.ok?'is-ok':'is-error'}">${esc(accountNote.text)}</span>`:''}</div>
    ${account&&canConfigure&&board.signInTest?.available===true?`<div class="actions"><button id="test-sign-in" ${busy||signInTesting?'disabled':''}>Test sign-in</button><span role="status" id="test-sign-in-note" class="rc-inline-note ${signInNote?.ok===true?'is-ok':signInNote?.ok===false?'is-error':''}">${esc(signInNote?.text??'')}</span></div>`:''}`;
 const linkFields=()=>`
    <div><label for="cfg-signin">Sign-in link</label>
     <input id="cfg-signin" type="text" maxlength="200" placeholder="/api/test-login?user=demo" value="${esc(linkDraft??savedLink)}">
     <div class="rc-chips-bar"><span class="rc-chips-label">Example:</span><button type="button" class="rc-quick-chip" data-fill-input="cfg-signin" data-fill-val="/api/test-login?user=demo" ${busy||!canConfigure?'disabled':''}>/api/test-login?user=demo</button></div>
    </div>
    <p class="muted">A page on your preview that signs in a test user. Test accounts only. This link is visible to people who can view Setup.</p>
    <div class="actions"><button id="save-signin-link" ${busy||!canConfigure?'disabled':''}>Save sign-in link</button>${savedLink?`<button id="remove-signin-link" ${busy||!canConfigure?'disabled':''}>Remove sign-in link</button>`:''}${linkNote?`<span role="status" class="rc-inline-note ${linkNote.ok?'is-ok':'is-error'}">${esc(linkNote.text)}</span>`:''}</div>`;
 const signInHtml=()=>`
   <section class="rc-signin rc-drawer-card" id="rc-account" aria-labelledby="rc-signin-h">
    <h3 id="rc-signin-h">Sign-in (optional)</h3>
    <p class="rc-signin-use" id="rc-signin-use">${esc(signInUse())}</p>
    <div class="rc-seg" role="group" aria-label="How checks sign in">
     <button type="button" data-signin-choice="ACCOUNT" aria-pressed="${signInShown==='ACCOUNT'}">Test account (username and password)</button>
     <button type="button" data-signin-choice="LINK" aria-pressed="${signInShown==='LINK'}">Sign-in link</button>
    </div>
    ${signInShown==='ACCOUNT'?accountFields():linkFields()}
   </section>`;
 // The status a ticket must be in before a run starts. It applies wherever checks run, so it has its own block and Save.
 // With the project's status names known it is a list; a saved name the project does not have stays, marked, until changed.
 const statuses=Array.isArray(board.statuses)?board.statuses:null,shownQa=qaDraft??savedQa;
 const savedExpiry=approvalExpiryHoursOf(board.config?.approvalExpiryHours),shownExpiry=expiryDraft??savedExpiry;
 const statusHtml=()=>`
   <section class="rc-signin rc-drawer-card" id="rc-status" aria-labelledby="rc-status-h" ${ready&&setupTab!=='workflow'?'hidden':''}>
    <h3 id="rc-status-h">Ticket status for QA</h3>
    <div><label for="cfg-qa">Jira status that means ready for QA</label>
     ${statuses?`<select id="cfg-qa" ${busy||!canConfigure?'disabled':''}>${[...(statuses.includes(savedQa)?[]:[[savedQa,savedQa+' (not in this project)']]),...orderedStatuses(statuses,board.statusCounts).map(n=>[n,statusLabel(n,board.statusCounts)])].map(([v,t])=>`<option value="${esc(v)}" ${v===shownQa?'selected':''}>${esc(t)}</option>`).join('')}</select>`:`<input id="cfg-qa" type="text" maxlength="80" placeholder="Ready for QA" value="${esc(shownQa)}" ${busy||!canConfigure?'disabled':''}>`}
    </div>
    <p class="muted">Checks can run when a ticket is in this status. ReadyCheck never changes a ticket’s status.</p>
    <div class="actions"><button id="save-qa-status" ${busy||!canConfigure?'disabled':''}>Save status</button>${statusNote?`<span role="status" class="rc-inline-note ${statusNote.ok?'is-ok':'is-error'}">${esc(statusNote.text)}</span>`:''}</div>
   </section>
   ${ready?`<section class="rc-signin rc-drawer-card" id="rc-expiry" aria-labelledby="rc-expiry-h" ${setupTab!=='workflow'?'hidden':''}>
    <h3 id="rc-expiry-h">Approval validity &amp; reruns</h3>
    <div><label for="cfg-approval-expiry">How long an approval stays valid</label>
     <select id="cfg-approval-expiry" ${busy||!canConfigure?'disabled':''}>${APPROVAL_EXPIRY_CHOICES.map(opt=>`<option value="${opt.hours}" ${opt.hours===shownExpiry?'selected':''}>${esc(opt.label)}</option>`).join('')}</select>
    </div>
    <p class="muted">Approvals always invalidate automatically if the ticket text, checks, or run target change. Controlled reruns on an unchanged build are allowed when explicitly confirmed.</p>
    <div class="actions"><button id="save-approval-expiry" ${busy||!canConfigure?'disabled':''}>Save approval policy</button>${expiryNote?`<span role="status" class="rc-inline-note ${expiryNote.ok?'is-ok':'is-error'}">${esc(expiryNote.text)}</span>`:''}</div>
   </section>`:''}`;
 // What the hosted browser sees and where page text goes (PRIVACY.md, "Automatic hosted connection and customer runs").
 const HOSTED_SEES='Structured checks run deterministically in Playwright with no AI calls. If model-assisted execution is used for free-text checks, Claude Sonnet (Anthropic) receives page text and control names to choose actions; browser observations still determine the result. Each result identifies which mode ran. AI drafting is a separate action that sends ticket and preview text to Claude. Observations are stored in Jira; public hosted runs can include screenshots, while signed-in runs omit images.';
 const runnerLine=r=>r?.state==='CODE_PENDING'?'Waiting for the runner to use the pairing code':[runnerHealth({paired:r?.state==='PAIRED',lastSeen:r?.lastSeen,now:serverNow}).label,r?.state==='PAIRED'&&r.version?'v'+String(r.version).replace(/^v/,''):''].filter(Boolean).join(' · ');
 // Same image name, setting names and state volume as runner/own/README.md. Settings go in a file, not on the command line.
 // The model key is the customer's own and is never entered in Jira; only the single-use pairing code is filled in.
 const BUILD_LINE='docker build -f runner/own/Dockerfile -t readycheck-runner .';
 const DOCKER_LINE='docker run --rm --read-only --tmpfs /tmp --env-file runner.env -v readycheck-state:/state readycheck-runner';
 const evidenceChoice=ownCfg.targetUrl?ownCfg.evidencePolicy??'REDACTED_LINES':'VERDICT_ONLY';
 const evidenceHelp={VERDICT_ONLY:'Jira gets a verdict per check without page text.',REDACTED_LINES:'Jira gets short observations. Pattern matching can miss sensitive text.',FULL:'Jira gets complete evidence lines, which can include private page text.'};
 const envLines=p=>[`READYCHECK_URL=${p.url}`,`READYCHECK_PAIRING_CODE=${p.code}`,`READYCHECK_ALLOWED_ORIGINS=${originOf(ownCfg.targetUrl)}`,'READYCHECK_MODEL_KIND=deterministic',`READYCHECK_EVIDENCE=${evidenceChoice}`].join('\n');
 // Connection status and Connect/Disconnect sit directly under the "ReadyCheck's browser" option.
 const hostedHtml=()=>`
    <div class="rc-conn rc-drawer-card" id="rc-conn">
     <p class="muted">Each hosted run counts toward the site limit even if interrupted. For a private app, your team starts and maintains its own runner. Private runs use no hosted allowance.</p>
     <div class="section-head"><strong>ReadyCheck’s browser</strong>${pill(setup.hostedConnection[0],setup.hostedConnection[1])}</div>
     <p class="muted">${esc(connectionText(board))}</p>
     <p class="muted">${HOSTED_SEES}</p>
     ${!canConfigure||['UNAVAILABLE','SETUP_UNCONFIRMED'].includes(setup.hostedState)?'':setup.hostedState==='CONNECTED_PAUSED'?`<div class="actions"><button id="disconnect-hosted" ${busy?'disabled':''}>Disconnect ReadyCheck’s browser</button></div>`:savedMode==='OWN_RUNNER'?'':!hasPreview?'<p class="muted">Save a preview site first, then connect.</p>':`<div class="actions"><button class="primary" id="connect-hosted" ${busy?'disabled':''}>${setup.hostedState==='NOT_CONNECTED'?'Connect ReadyCheck’s browser':'Connect ReadyCheck’s browser again'}</button></div>`}
    </div>`;
 const FIT_CHOICES=[
  {id:'static',label:'Static HTML / Demo shop',mode:'HOSTED',note:'A project admin saves the demo shop or compatible public HTTPS preview and connects ReadyCheck’s browser. Hosted runs use the site allowance and can return images to Jira.'},
  {id:'spa',label:'React / Next.js / Vue / SPA',mode:'OWN_RUNNER',note:'Ask an engineer to connect GitHub Actions or Docker to your preview. Your runner sends results to Jira without screenshots. Up to 200 runs per project per day.'},
  {id:'private',label:'Private / VPN / Staging',mode:'OWN_RUNNER',note:'Ask an engineer to pair a runner inside your network and allow the staging origin. Session files and screenshots stay on the runner. Jira receives results.'}
 ];
 const activeFit=FIT_CHOICES.find(f=>f.id===appFitChoice)??null;
 const fitSelectorHtml=(inChecklist=false)=>`
   <div class="rc-fit-box" id="${inChecklist?'rc-checklist-fit':'rc-app-fit'}">
    <span class="rc-fit-label">What do you test?</span>
    <div class="rc-fit-chips" role="group" aria-label="App compatibility selector">${FIT_CHOICES.map(f=>`<button type="button" class="rc-quick-chip" data-app-fit="${f.id}" ${inChecklist?'data-fit-jump="runner"':''} aria-pressed="${appFitChoice===f.id}" ${busy||!canConfigure?'disabled':''}>${esc(f.label)}</button>`).join('')}</div>
    ${activeFit?`<p class="muted rc-fit-note" role="status">${esc(activeFit.note)}</p>`:'<p class="muted rc-fit-note">Choose a site type to see who sets it up and what comes back to Jira.</p>'}
   </div>`;
 // `first` is the first-time card: the choice and, for your own runner, its fields. Connecting comes after a preview is saved.
 const locationHtml=first=>first&&!own?'':`
   <section class="rc-own ${first?'':'rc-drawer-card'}" id="rc-location" tabindex="-1" aria-labelledby="rc-own-h">
    <div class="section-head"><h3 id="rc-own-h">Where checks run</h3>${own&&ownMode!==savedMode?pill('Unsaved switch','warn'):''}</div>
    ${fitSelectorHtml(false)}
    ${activeFit?.mode==='OWN_RUNNER'||ownMode==='OWN_RUNNER'?`<div class="rc-reuse"><strong>Sample Jira result · 5 of 6 passed</strong>
     <p>Check 4 failed. By default Jira receives verdicts only. Your runner can also share text. Screenshots stay on your runner.</p>
     <button type="button" data-copy-guide="runner-request">Copy setup request</button></div>
     <details class="rc-fold rc-handoff">
     <summary>Example Jira result and setup request</summary>
     <p><strong>Private support desk · Sample result</strong></p>
     <p>5 of 6 passed. Check 4 could not confirm “Status: Resolved” after resolving the invoice request. After the repair, the same six checks passed.</p>
     <p class="muted">Recorded local browser test with simulated Jira delivery. A verdict-only policy shows the check number and result without page text.</p>
     <p>Sign-in files stay on your runner.</p>
     <blockquote id="runner-request">Please connect a ReadyCheck runner to our test preview using GitHub Actions or Docker. Allow only the required test origins, keep any sign-in session on the runner and verify a synthetic ticket in Jira. Let us know which text evidence can be shared.</blockquote>
    </details>`:''}
    <details class="rc-fold"><summary>Compare setup, costs and evidence</summary>
     <table class="rc-capabilities" aria-label="Runner capabilities"><thead><tr><th>Capability</th><th>ReadyCheck’s browser</th><th>Your own runner</th></tr></thead><tbody>
      <tr><th>Applications</th><td>Static public HTTPS; no external scripts</td><td>React, Next.js, Vue, private networks</td></tr>
      <tr><th>Before first run</th><td>Compatible preview + fixture manifest</td><td>GitHub Actions or Docker, allowed origins and a session if required. No model key for structured checks</td></tr>
      <tr><th>Evidence in Jira</th><td>Text observations and replay on new public runs. Signed-in runs omit pictures.</td><td>Verdicts or text lines. No screenshots or replay uploaded.</td></tr>
      <tr><th>Costs and limits</th><td>${esc(left?`${left.remaining} of ${left.limit} hosted runs remaining on this site`:'Check your site allowance before running')}; request additional allowance</td><td>No hosted-run allowance; 200 runs/project/day limit; you operate the runner; structured checks make no model calls</td></tr>
     </tbody></table>
    </details>
    ${own?`<div class="rc-mode-cards" role="group" aria-label="Where checks run">
     <button type="button" class="rc-mode-card" data-own-mode="HOSTED" aria-pressed="${ownMode==='HOSTED'}" ${busy||!canConfigure?'disabled':''}>
      <span class="rc-mode-card-head"><span class="rc-mode-card-title">ReadyCheck’s browser</span>${savedMode==='HOSTED'?pill('Currently saved','neutral'):''}${ownMode==='HOSTED'&&ownMode!==savedMode?pill('Selected change','info'):''}</span>
      <span class="rc-mode-card-desc">Uses your site allowance. Public static HTTPS previews and the Demo Shop (no external script files).</span>
     </button>
     <button type="button" class="rc-mode-card" data-own-mode="OWN_RUNNER" aria-pressed="${ownMode==='OWN_RUNNER'}" ${busy||!canConfigure?'disabled':''}>
      <span class="rc-mode-card-head"><span class="rc-mode-card-title">Your own runner</span>${savedMode==='OWN_RUNNER'?pill('Currently saved','neutral'):''}${ownMode==='OWN_RUNNER'&&ownMode!==savedMode?pill('Selected change','info'):''}</span>
      <span class="rc-mode-card-desc">GitHub Actions or Docker for SPAs and private staging. Your team operates the runner.</span>
     </button>
    </div>`:''}
    ${ownMode==='OWN_RUNNER'?`
    <p class="muted">The browser runs inside your network and signs in your way. ReadyCheck never receives a password or contacts your site. Works with React, Next.js, Vue, SPAs, and private staging environments.</p>
    <details class="rc-fold" aria-label="Guided runner setup"><summary>Prepare Docker or GitHub Actions</summary>
     <p class="muted">Build before pairing. Save the site and evidence settings, then select Pair runner. Your engineer needs access to the test site and a safe place for the pairing file.</p>
     <div class="rc-runner-choice">
      <strong>GitHub Actions</strong> · Run once after a deployment
      <p>Use a runner that can reach staging. Pair locally first, then stop the local runner. Store READYCHECK_URL, READYCHECK_PAIRING_JSON and READYCHECK_ALLOWED_ORIGINS as repository secrets. <a href="https://github.com/simandebvu/readycheck/blob/main/runner/own/QUICKSTART.md" target="_blank" rel="noopener noreferrer">Prepare the pairing file</a>. For private networks use a self-hosted runner with network access.</p>
     <details class="rc-fold"><summary>Workflow and download</summary><p>Save as <code>.github/workflows/readycheck.yml</code>. Queue a check in Jira, then dispatch the workflow. It also runs after successful deployments. The template returns verdicts only.</p><pre class="source" id="own-gha-snippet">${esc(runnerWorkflow)}</pre><div class="actions"><button type="button" id="download-own-gha">Download readycheck.yml</button><button type="button" id="copy-own-gha">Copy workflow</button></div></details>
     </div>
     <div class="rc-runner-choice">
      <strong>Docker</strong> · Keep a runner online
      <p>Use a machine with Docker and access to the test site. <a href="https://github.com/simandebvu/readycheck/blob/main/runner/own/README.md" target="_blank" rel="noopener noreferrer">Open the runner quickstart</a></p>
     <details class="rc-fold"><summary>Docker build command</summary><p class="source">git clone https://github.com/simandebvu/readycheck.git<br>cd readycheck<br>${BUILD_LINE}</p></details>
     </div>
     <details class="rc-fold"><summary>Sign-in, evidence and first check</summary>
      <p>Keep the test session on the runner. <a href="https://github.com/simandebvu/readycheck/blob/main/runner/own/QUICKSTART.md" target="_blank" rel="noopener noreferrer">Session configuration and local preflight</a></p>
      <p>Test connection confirms connectivity only. Approve one visible assertion in “${esc(qaStatusOf(board))}”, run it and inspect the result. The stricter of the Jira and local evidence settings applies. Screenshots stay on your runner.</p>
     </details>
    </details>
    <div class="form-grid">
     <div><label for="own-target">Site to check</label><input id="own-target" type="url" maxlength="300" placeholder="https://staging.example.internal/" value="${esc(ownCfg.targetUrl??'')}"></div>
     <div><label for="own-evidence">What the result shows in Jira</label><select id="own-evidence" aria-describedby="own-evidence-help">
      ${[['VERDICT_ONLY','Pass or fail only'],['REDACTED_LINES','Short lines with partial redaction'],['FULL','Full evidence lines']].map(([v,t])=>`<option value="${v}" ${evidenceChoice===v?'selected':''}>${t}</option>`).join('')}
     </select><p id="own-evidence-help" class="muted" aria-live="polite">${esc(evidenceHelp[evidenceChoice])}</p></div>
    </div>
    <label class="rc-check" for="own-allow"><input type="checkbox" id="own-allow" ${ownCfg.allowSubmissions?'checked':''}> Allow form submissions during checks</label><p class="muted">Your runner must also opt in with <code>READYCHECK_ALLOW_SUBMISSIONS=true</code>. Leave both off for read-only checks.</p>`:first?`<p class="muted">${HOSTED_SEES}</p>`:hostedHtml()}
    ${own&&(ownMode==='OWN_RUNNER'||ownMode!==savedMode)?`<div class="actions"><button class="${first?'primary':''}" id="save-own-runner" ${busy||!canConfigure?'disabled':''}>Save</button><span class="muted">Changing this means approving checks again.</span></div>`:''}
    ${own&&ownMode==='OWN_RUNNER'&&savedMode==='OWN_RUNNER'?`
    <p class="rc-runner-status" role="status">Runner: ${esc(runnerLine(own.runner))}</p>
    ${canConfigure?`<div class="actions"><button id="test-own-runner" ${busy?'disabled':''}>Test connection</button>${ownNote?`<span role="status" id="own-runner-note" class="rc-inline-note ${ownNote.ok?'is-ok':'is-error'}">${esc(ownNote.text)}</span>`:''}</div>`:''}
    <div class="actions"><button id="pair-own-runner" ${busy||!canConfigure?'disabled':''}>${own.runner?.state==='PAIRED'?'Pair a new runner':'Pair runner'}</button>${own.runner?.state&&own.runner.state!=='NOT_PAIRED'?`<button id="revoke-own-runner" ${busy||!canConfigure?'disabled':''}>Disconnect runner</button>`:''}</div>
    ${own.runner?.state==='PAIRED'?'<p class="muted">Pairing a new runner disconnects the current one immediately.</p>':''}
    <div id="runner-confirm" role="group" aria-label="Confirm runner change" hidden>
     <p role="alert" id="runner-impact"></p>
     <div class="actions"><button type="button" id="cancel-runner-change">Keep current runner</button><button type="button" id="confirm-runner-change"></button></div>
    </div>
    ${ownPairing?`
    <div class="rc-pairing" role="region" aria-label="Pairing code">
     <p><strong>Pairing code (shown once, valid 10 minutes)</strong></p>
     <p class="source" id="own-code">${esc(ownPairing.code)}</p>
     <p class="muted">1. If you have not already built the image, run this from your cloned ReadyCheck source folder. Generate a fresh pairing code if this takes longer than 10 minutes:</p>
     <p class="source">${BUILD_LINE}</p>
     <p class="muted">2. Save these lines privately as <code>runner.env</code>. Never commit this file. Structured checks need no AI key.</p>
     <p class="source" id="own-env">${esc(envLines(ownPairing))}</p>
     <p class="muted">3. Check the browser and allowed origin locally. This does not contact Jira or test the site.</p>
     <p class="source" id="own-preflight">docker run --rm --network none --env-file runner.env --entrypoint node readycheck-runner runner/own/preflight.mjs --target '${esc(originOf(ownCfg.targetUrl).replaceAll("'","'\\''"))}'</p>
     <p class="muted">4. Start the runner, then select Test connection.</p>
     <p class="source" id="own-docker">${DOCKER_LINE}</p>
     <p class="muted">Once paired, remove the code from runner.env. Use a different Docker volume for each project or replacement runner.</p>
     <div class="actions"><button id="copy-own-env" class="primary">Copy runner.env</button><button id="copy-own-preflight">Copy preflight</button><button id="copy-own-docker">Copy start command</button><button id="hide-own-pairing">Done</button></div>
    </div>`:''}
    <details class="rc-fold" id="own-runner-recovery" ${own.runner?.state==='PAIRED'&&!runnerHealth({paired:true,lastSeen:own.runner?.lastSeen,now:serverNow}).online?'open':''}><summary>Troubleshooting &amp; recovery</summary>
     <ul class="rc-plain muted">
      <li><strong>Sign-in expired:</strong> refresh the local storage-state file or sign-in script, then rerun the approved signed-in assertion. Keep the existing pairing.</li>
      <li><strong>Runner offline or not seen:</strong> confirm the workflow or container is running and can reach Jira over HTTPS, then press <strong>Test connection</strong>. This reads the last check-in; it does not open your app or validate a session.</li>
      <li><strong>Origin refused:</strong> verify <code>READYCHECK_ALLOWED_ORIGINS</code> in <code>runner.env</code> matches <code>${esc(originOf(ownCfg.targetUrl)||'your saved Site to check origin')}</code>.</li>
      <li><strong>Restarting after first pair:</strong> remove <code>READYCHECK_PAIRING_CODE</code> from <code>runner.env</code> once paired; keep the <code>readycheck-state</code> volume mounted.</li>
      <li><strong>Lost state or moving hosts:</strong> press <strong>Pair a new runner</strong> above to rotate credentials immediately and start a fresh container.</li>
     </ul>
    </details>`:''}
   </section>`;
 // The marker the hosted browser requires at /readycheck-fixture.json (forge/src/shared/target.mjs; same content as runner/agent/README.md).
 const MARKER_FILE='{"protocol":"readycheck-browser-v1","synthetic":true,"reset":"fresh-browser-context","persistence":"browser-only"}';
 // Any public https site (only when the switch is on). A site outside *.vercel.app also needs this project's site token in its marker file.
 const anyHost=board.anyHost===true,savedPreview=board.config?.defaultPreviewUrl??'';
 const isVercel=raw=>{try{return new URL(raw).hostname.endsWith('.vercel.app');}catch{return false;}};
 const needsToken=anyHost&&Boolean(savedPreview)&&!isVercel(savedPreview);
 const siteToken=needsToken&&board.siteToken?.token?board.siteToken:null;
 // A saved *.vercel.app preview needs no token: its "Check site" button sits beside the preview field.
 const checkVercel=canConfigure&&Boolean(savedPreview)&&isVercel(savedPreview);
 const TOKEN_PLACE='rc1_YOUR_SITE_TOKEN';
 const markerText=needsToken?(siteToken?siteToken.marker:MARKER_FILE.slice(0,-1)+',"owners":["'+TOKEN_PLACE+'"]}'):MARKER_FILE;
 const siteTokenHtml=()=>needsToken?`
   <div class="rc-pairing" role="region" aria-label="Site token" id="site-token-block" tabindex="-1">
    <p><strong>Site token</strong></p>
    <p class="muted">Shows that the owner of this site agreed to these checks. It is not a password. Add it to the marker file on the site.</p>
    ${siteToken?`<p class="source" id="site-token">${esc(siteToken.token)}</p>
    <p class="muted">Marker file to publish at <code>/readycheck-fixture.json</code>:</p>
    <p class="source" id="site-marker">${esc(siteToken.marker)}</p>`:`<p class="muted">${canConfigure?'No site token yet. Create one, then add it to the marker file.':'A Jira administrator can create the site token.'}</p>`}
    ${canConfigure?`<div class="actions"><button id="create-site-token" ${busy?'disabled':''}>${siteToken?'Replace':'Create'}</button>${siteToken?`<button id="copy-site-token">Copy token</button><button id="copy-site-marker">Copy marker file</button><button id="check-site" ${busy?'disabled':''}>Check site</button>`:''}${tokenNote?`<span role="status" class="rc-inline-note ${tokenNote.ok?'is-ok':'is-error'}">${esc(tokenNote.text)}</span>`:''}</div>`:''}
    ${siteToken?'<p class="muted">Check site looks for the marker file and the token on the site. It does not start a run.</p><p class="muted">Replace makes a new token. The old one stops working at once.</p>':''}
   </div>`:'';
 // Compact Environment & Allowance bar at top of active board.
 const activeHost=savedMode==='OWN_RUNNER'?hostOf(ownCfg.targetUrl):hostOf(savedPreview);
 const envBarHtml=ready?`
  <div class="rc-env-bar" aria-label="Project environment">
   <div class="rc-env-items">
    <span class="rc-env-item">
     <span class="rc-env-dot is-${setup.connection[1]}" aria-hidden="true"></span>
     <button class="link" data-open-tab="runner" data-open-focus="${savedMode==='OWN_RUNNER'?'rc-location':'connect-hosted'}">${esc(setup.connection[0])}</button>
    </span>
    <details class="rc-environment"><summary>Preview &amp; workflow</summary>
    ${activeHost?`<span class="rc-env-item"><button title="${esc(activeHost)}" class="link rc-host" data-open-tab="runner" data-open-focus="${savedMode==='OWN_RUNNER'?'own-target':'cfg-preview'}">${esc(activeHost)}</button></span>`:''}
    <span class="rc-env-item">QA status: <button class="link" data-open-tab="workflow" data-open-focus="rc-status">${esc(savedQa)}</button></span>
    </details>
   </div>
   <div class="rc-env-right">
    ${runsLeftLine?`<details class="rc-quota"><summary id="rc-env-runs" class="rc-allowance-badge${more?' is-low':''}">${esc(runsLeftLine)}</summary><p>${allowanceHelp}</p></details>`:savedMode==='OWN_RUNNER'?'<span class="muted">Own runner</span>':''}
    ${more&&!showSettings?`<button class="link" id="ask-more" aria-expanded="${askMoreOpen}">Ask for more</button>`:''}
   </div>
  </div>
  ${more&&!showSettings?moreBoxHtml:''}`:'';

 // Non-admin read-only setup summary inside drawer (replaces wall of disabled inputs).
 const readOnlySetupHtml=()=>`
  <div class="rc-drawer-body">
   <p class="muted">You have view-only access to project settings. Ask a Jira administrator with project administration access to make changes. You can still read checks and saved results on every ticket.</p>
   <div class="rc-summary-list">
    <div class="rc-summary-row"><span>Where checks run</span><strong>${savedMode==='OWN_RUNNER'?'Your own runner':'ReadyCheck’s browser'}</strong></div>
    <div class="rc-summary-row"><span>Site to check</span><strong>${esc(savedMode==='OWN_RUNNER'?(ownCfg.targetUrl||'Not set'):(savedPreview||'Not set'))}</strong></div>
    <div class="rc-summary-row"><span>Connection</span>${pill(setup.connection[0],setup.connection[1])}</div>
    <div class="rc-summary-row"><span>Sign-in</span><strong>${esc(signInUse())}</strong></div>
    <div class="rc-summary-row"><span>Ticket status for QA</span><strong>${esc(savedQa)}</strong></div>
    <div class="rc-summary-row"><span>Approval validity</span><strong>${esc(approvalExpiryLabel(savedExpiry))}</strong></div>
    ${runsLeftLine?`<div class="rc-summary-row"><span>Hosted runs</span><strong>${esc(runsLeftLine)}</strong></div>`:''}
   </div>
   ${stepsHtml}
  </div>`;

 const drawerTabBtn=(id,label,badge='')=>`<button type="button" class="rc-drawer-tab" role="tab" data-setup-tab="${id}" aria-selected="${setupTab===id}">${esc(label)}${badge?`<span class="rc-badge-count">${esc(badge)}</span>`:''}</button>`;

 const showDemoPreviews=canConfigure&&(!savedPreview||
  savedPreview==='https://readycheck-q3fvcl9b8-simandebvus-projects.vercel.app/'||
  DEMO_PREVIEWS.some(demo=>demo.url===savedPreview));

 const formHtml=primary=>`
   ${canConfigure?'':'<p role="status">Ask a Jira administrator with project administration access to save the preview. You can still read checks and saved results.</p>'}
   ${primary?locationHtml(true):''}
   ${ownMode==='OWN_RUNNER'?(primary?'':statusHtml()):`
   <fieldset ${busy||!canConfigure?'disabled':''}>
   <div class="${primary?'':'rc-drawer-panel rc-drawer-card'}" ${primary?'':`role="tabpanel" data-panel="runner" ${setupTab==='runner'?'':'hidden'}`}>
    ${primary?'':'<h3>Preview site</h3>'}
    ${showDemoPreviews&&(!primary||!liveGuide)?`<div class="rc-demo-strip"><div class="actions"><strong>Choose a sample preview</strong> <button type="button" id="use-demo-preview" ${busy?'disabled':''}>Use the ReadyCheck demo shop</button>
    ${DEMO_PREVIEWS.slice(1).map(d=>`<button type="button" id="use-${d.id}" title="${esc(d.description)}" ${busy?'disabled':''}>${esc(d.label)}</button>`).join('')}</div><p class="muted">Choose the demo shop for the sample catalogue checks. All three sites use fictional data. Press <strong>Save preview</strong> and connect ReadyCheck’s browser.</p></div>`:''}
    ${canConfigure&&(liveGuide||Object.values(fieldShops).includes(savedPreview))?`<div class="rc-demo-strip">
     <strong>Compare Field Supply builds</strong>
     <div class="actions"><button type="button" data-shop="original">Use original shop</button><button type="button" data-shop="repair">Use repaired shop</button></div>
     <p class="muted">${savedPreview===fieldShops.original?'Original saved. Expect 3/4. ':savedPreview===fieldShops.repair?'Repair saved. Expect 4/4. ':''}Choosing a shop only fills the URL. Save preview and reconnect the browser to change the project target.</p>
    </div>`:''}
    <div><label for="cfg-preview">Preview site</label>
     <div class="rc-url-row"><input id="cfg-preview" type="url" placeholder="${anyHost?'https://test.my-site.com/':'https://my-app.vercel.app/'}" value="${esc(savedPreview||(liveGuide?fieldShops.original:''))}"><button class="${primary?'primary':''}" id="save-config" ${busy||!canConfigure?'disabled':''}>Save preview</button>${checkVercel?`<button id="check-site" ${busy?'disabled':''}>Check site</button>`:''}</div>
     ${checkVercel&&checkNote?`<p role="status" class="rc-inline-note ${checkNote.ok?'is-ok':'is-error'}">${esc(checkNote.text)}</p>`:''}
    </div>
    ${anyHost?`<p class="muted">A public https test site that has the ReadyCheck marker file. No real customer data. Test accounts only.${own?' A site that is not public: use your own runner.':''}</p>
    ${siteTokenHtml()}`:`<p class="muted">A public <code>*.vercel.app</code> test site that has the ReadyCheck marker file. No real customer data. Test accounts only.${own?' Any other site: use your own runner.':''}</p>`}
    <details class="rc-fold"><summary>How to add the marker file</summary>
     <p class="muted">Add a file named <code>readycheck-fixture.json</code> at the top level of the site, so it opens at <code>/readycheck-fixture.json</code>, with this content:</p>
     <p class="source">${esc(markerText)}</p>
     <p class="muted">Save the home address of the site, with nothing after the slash. The home page must not load script files.</p>
     ${anyHost?`<p class="muted">A site that is not on <code>*.vercel.app</code> must list this project’s site token under <code>owners</code> (up to 10 tokens) and serve the file as <code>application/json</code>. The address cannot be an IP address and cannot use a port.</p>
     <p class="muted">Optional: add <code>"build":"your-build-name"</code> (letters, numbers, dot, dash, underscore, up to 64) to show a build name on the ticket.</p>`:''}
    </details>
   </div>
   ${primary?'':`<div class="rc-drawer-panel" role="tabpanel" data-panel="signin" ${setupTab==='signin'?'':'hidden'}>${signInHtml()}</div>`}
   <div class="${primary?'':'rc-drawer-panel'}" ${primary?'':`role="tabpanel" data-panel="workflow" ${setupTab==='workflow'?'':'hidden'}`}>
    ${statusHtml()}
    <div class="${primary?'':'rc-drawer-card'}">
     <details class="rc-fold" ${!primary&&(board.config?.repository||board.config?.vercelProject||board.config?.vercelTeam)?'open':''}><summary>More options</summary><div class="form-grid"><div><label for="cfg-repo">GitHub repository (owner/repo)</label><input id="cfg-repo" type="text" placeholder="org/repo" value="${esc(board.config?.repository??'')}"></div>
      <div><label for="cfg-vproj">${anyHost?'Vercel project slug (optional, Vercel only)':'Vercel project slug'}</label><input id="cfg-vproj" type="text" placeholder="my-app" value="${esc(board.config?.vercelProject??'')}"></div>
      <div><label for="cfg-vteam">${anyHost?'Vercel team slug (optional, Vercel only)':'Vercel team slug'}</label><input id="cfg-vteam" type="text" placeholder="my-team" value="${esc(board.config?.vercelTeam??'')}"></div>
     </div>
     ${primary?'':`<div class="actions"><button id="save-integrations" ${busy||!canConfigure?'disabled':''}>Save metadata</button>${metaNote?`<span role="status" class="rc-inline-note ${metaNote.ok?'is-ok':'is-error'}">${esc(metaNote.text)}</span>`:'<span class="muted">Links pull requests and Vercel previews to tickets.</span>'}</div>`}
     </details>
    </div>
   </div>
   </fieldset>`}`;

 // Tabbed Slide-Over Setup Drawer.
 const setupDrawerHtml=ready&&showSettings?`
  <div class="rc-drawer-backdrop" id="setup-backdrop">
   <aside class="rc-drawer" role="dialog" aria-label="Project setup">
    <div class="rc-drawer-head">
     <div class="rc-drawer-title-row">
      <div>
       <div class="rc-brand"><h3>Setup</h3>${canConfigure?'':pill('Admins only')}</div>
       <p class="muted">Project settings — changes apply to future runs.</p>
      </div>
      <button id="toggle-settings" aria-expanded="true">Close setup</button>
     </div>
     ${canConfigure?`<div class="rc-drawer-tabs" role="tablist" aria-label="Setup sections">
      ${drawerTabBtn('checklist','Checklist',remainingSteps?String(remainingSteps):'')}
      ${drawerTabBtn('runner','Site & Runner')}
      ${drawerTabBtn('signin','Sign-in')}
      ${drawerTabBtn('workflow','Workflow & More')}
     </div>`:''}
    </div>
    ${canConfigure?`<div class="rc-drawer-body">
     ${notice?`<p role="status" class="rc-notice">${esc(notice)}</p>`:''}
     <div class="rc-drawer-panel" role="tabpanel" data-panel="checklist" ${setupTab==='checklist'?'':'hidden'}>
      ${fitSelectorHtml(true)}
      <div class="section-head"><strong>Setup checklist (${stepSum.done-optionalLeft} of ${stepSum.total-optionalLeft} required steps done${optionalLeft?`, ${optionalLeft} optional step not set`:''})</strong><span class="muted">Click any step to jump straight to it</span></div>
      ${stepsHtml}
      ${runsLeftLine?`<div class="rc-drawer-card"><div class="section-head"><strong>Hosted run allowance</strong><span class="rc-allowance-badge${more?' is-low':''}" id="rc-runs-left">${esc(runsLeftLine)}</span></div><p>${allowanceHelp}</p>${moreHtml}</div>`:''}
     </div>
     <div class="rc-drawer-panel" role="tabpanel" data-panel="runner" ${setupTab==='runner'?'':'hidden'}>
      ${locationHtml(false)}
     </div>
     ${formHtml(false)}
    </div>`:readOnlySetupHtml()}
   </aside>
  </div>`:'';

 // Single setup callout above the board (never duplicate two setup surfaces at once).
 const uncertain=!ownMode0&&(setup.hostedState==='SETUP_UNCONFIRMED'||board.allowance?.unavailable);
 const setupCalloutHtml=uncertain?`<div role="status" class="rc-box"><strong>Hosted checks temporarily unavailable</strong><p>We couldn’t verify the connection or run allowance. You can still review saved checks and results. Keep your current settings and check again before starting a run.</p><button id="recheck-service" ${busy?'disabled':''}>Recheck status</button></div>`:!ready
  ?onboardingHtml(board,{form:formHtml(true),hostedChosen:ownMode==='HOSTED'})
  :!showSettings&&!setup.folded
   ?onboardingHtml(board)
   :!showSettings&&!stepSum.complete
    ?`<div class="rc-setup-banner"><div class="rc-setup-banner-left"><span class="rc-setup-pill">${stepSum.done}/${stepSum.total}</span><span><strong>Setup in progress:</strong> ${esc(nextStep?`${nextStep.title} (${nextStep.status})`:`${stepSum.done} of ${stepSum.total} done`)}</span></div><button id="finish-setup">${esc(nextStep?.action||'Finish setup')}</button></div>`
    :'';

 const qaMissing=board.qaStatusInProject===false;
 const tableRegionHtml=list=>{
  const totalPages=Math.max(1,Math.ceil(list.length/PAGE_SIZE));
  if(pageNum>totalPages)pageNum=totalPages;
  if(pageNum<1)pageNum=1;
  const start=(pageNum-1)*PAGE_SIZE,visible=list.slice(start,start+PAGE_SIZE);
  if(!list.length)return `<div class="rc-empty-board"><p class="muted">No tickets match this filter.</p>${filter!=='ALL'||qaOnly||openOnly||scoped||searchQuery?'<button id="reset-filters">Reset filters</button>':''}</div>`;
  const pager=totalPages>1?`<div class="rc-pager" role="navigation" aria-label="Ticket pages"><span class="muted">Showing ${start+1}\u2013${Math.min(start+PAGE_SIZE,list.length)} of ${list.length}</span><div class="actions"><button type="button" id="page-prev" ${pageNum<=1?'disabled':''}>Previous</button><span class="muted">Page ${pageNum} of ${totalPages}</span><button type="button" id="page-next" ${pageNum>=totalPages?'disabled':''}>Next</button></div></div>`:'';
  return `<div class="table-wrap"><table class="board-table"><thead><tr><th scope="col">Ticket</th><th scope="col">Jira status</th><th scope="col"><span class="rc-status-heading">Review status</span><span class="rc-fact-head" aria-hidden="true"><span>Checks</span><span>Coverage</span><span>Approval</span></span></th><th scope="col">Next action</th></tr></thead><tbody>
   ${visible.map(r=>{const version=r.checksVersion??r.revision,inQa=!qaMissing&&r.jiraStatus===savedQa,act=rowNextAction(r,{qaStatus:savedQa,qaMissing}),nextAct=nextActionForRow(r,{qaStatus:savedQa,qaMissing});
    const gaps=Number(r.detectedGapCount??0)||Number(r.notCoveredCount??0)||0;
    const subParts=r.loadError
     ?[r.assignee&&r.assignee!=='Unassigned'?r.assignee:'Unassigned',r.criteriaCount?`${plural(r.criteriaCount,'check')}${version?` · v${version}`:''}`:r.lastKnownCriteriaCount?`Last loaded: ${plural(r.lastKnownCriteriaCount,'check')}`:'Saved data could not be read','Checks were not deleted',r.sprint||'',...(Array.isArray(r.fixVersions)?r.fixVersions.map(v=>`Release ${v}`):[])].filter(Boolean)
     :[r.assignee&&r.assignee!=='Unassigned'?r.assignee:'Unassigned',r.done?'Done in Jira':'',r.manualCount?plural(r.manualCount,'manual review')+' needed':'',r.criteriaCount?`${plural(r.criteriaCount,'check')}${version?` · v${version}`:''}`:'No checks yet',gaps>0&&!r.approvalLapsed&&r.reviewStatus!=='STALE'?(gaps===1?'1 coverage gap':`${gaps} coverage gaps`):r.examplesOnly?'Demo store checks only':r.coverage==='UNKNOWN'?'Coverage not confirmed':'',r.sprint||'',...(Array.isArray(r.fixVersions)?r.fixVersions.map(v=>`Release ${v}`):[])].filter(Boolean);
    const statusTip=inQa?'Matches QA status: eligible for browser runs':qaMissing?'No QA status is set for this project. Choose an existing status in Setup.':'Move to '+savedQa+' to run checks';
    const runBlocker=r.awaitingNewBuild||(!r.latestSummary&&r.approvalLapsed)?orderedRunBlockers({awaitingNewBuild:r.awaitingNewBuild===true,repeatBuild:r.repeatBuild||'',expired:r.approvalLapsed===true,moved:r.approvalMoved===true,expiryHours:savedExpiry}):null;
    const latestHtml=r.loadError
     ?`<span class="rc-result-main">${esc(r.lastKnownSummary?`Last loaded: ${resultSummary(r.lastKnownSummary)}`:'Couldn’t load saved checks or results')}</span><span class="rc-version">${esc(r.lastKnownBadge?`${r.lastKnownBadge} · Refresh to try again`:'Refresh to try again')}</span>`
     :r.bucket==='RUNNING'?`<span class="rc-result-main">${r.executionPhase==='QUEUED'?'Waiting for your runner':r.executionPhase==='EXECUTING'?'Your runner is executing the checks':'Browser check in progress'}</span>${r.latestSummary?`<span class="rc-version">Previous result: ${esc(resultSummary(r.latestSummary))}</span>`:''}`
     :r.latestSummary?`<span class="rc-result-main">${esc(resultSummary(r.latestSummary))}</span><span class="rc-version">${esc([r.latestMode==='FORGE_INSTANT_PREVIEW'?'Quick page check':'',r.latestAt?shortWhen(r.latestAt):''].filter(Boolean).join(' · '))}</span>`:r.sameBuildTested&&r.repeatBuild?`<span class="rc-result-main">Tested on build ${esc(r.repeatBuild)}</span><span class="rc-version">Ready to rerun or test a new build</span>`:`<span class="muted">${r.criteriaCount?'Not run yet':'—'}</span>`;
    const nextActionCell=r.pendingCount>0&&act.action==='issue'&&r.bucket!=='FAILED'
     ?`<button class="rc-row-action" data-issue="${esc(r.key)}">Review ${plural(r.pendingCount,'suggestion')}</button>`
     :act.kind==='in_app'
     ?(act.action==='refresh'
      ?`<button type="button" class="rc-row-action" data-row-refresh="true" title="${esc(act.title)}">${esc(nextAct)} ↻</button>`
      :`<button type="button" class="rc-row-action" data-issue="${esc(r.key)}" title="${esc(act.title)}">${esc(r.reviewStatus==='STALE'?'Review change':nextAct)} →</button>`)
     :act.kind==='external'
      ?`<div class="rc-ext-act" title="${esc(act.title)}"><span class="rc-dep-tag">${esc(act.dependency)}</span><span class="rc-next-act">${esc(nextAct)}</span></div>`
      :`<span class="rc-next-done">${esc(nextAct)}</span>`;
    const outdated=r.reviewStatus==='STALE'||r.bucket==='STALE'||r.approvalLapsed||r.approvalMoved;
    const reviewed=!outdated&&!gaps&&!r.examplesOnly&&r.bucket==='VERIFIED_PASSED'&&r.reviewStatus==='APPROVED'&&r.coverage==='REVIEWED';
    const checksTone=r.loadError?'warn':r.bucket==='FAILED'?'fail':r.bucket==='RUNNING'?'info':r.latestVerdict==='PASSED'?(reviewed?'pass':'neutral'):r.latestVerdict==='FAILED'||r.latestVerdict==='BLOCKED'?'fail':r.latestSummary?'warn':'neutral';
    const covText=r.loadError?'Unavailable':gaps?plural(gaps,'gap'):r.examplesOnly?'Demo only':outdated&&r.coverage==='REVIEWED'?'Prior review':r.coverage==='REVIEWED'?'Confirmed':r.criteriaCount?'Not confirmed':'No checks';
    const covTone=r.loadError||gaps||r.examplesOnly?'warn':r.coverage==='REVIEWED'?(reviewed?'pass':'neutral'):r.criteriaCount?'warn':'neutral';
    const appText=r.loadError?'Unavailable':r.approvalMoved?'Settings changed':r.reviewStatus==='STALE'||r.bucket==='STALE'?'Out of date':r.approvalLapsed?'Approval expired':r.reviewStatus==='APPROVED'?'Current':r.criteriaCount?'Needed':'Not started';
    const appTone=r.loadError||r.approvalMoved||r.approvalLapsed||r.reviewStatus==='STALE'?'warn':r.reviewStatus==='APPROVED'?(reviewed?'pass':'neutral'):r.criteriaCount?'warn':'neutral';
    const historical=outdated&&!r.loadError&&r.bucket!=='RUNNING'&&r.bucket!=='FAILED';
    const past=r.latestSummary?`Previous result · ${esc(resultSummary(r.latestSummary))}${r.latestAt?' · '+esc(shortWhen(r.latestAt)):''}`:'Review required before running';
    const expiry=r.approvalLapsed&&!r.approvalMoved&&savedExpiry&&appText==='Approval expired'
     ?`<span class="rc-version">${esc(approvalExpiryLabel(savedExpiry))} elapsed</span>`:'';
    return `<tr class="rc-row-clickable" data-row-issue="${esc(r.key)}">
     <td><div class="rc-ticket"><button class="link issue-link" data-issue="${esc(r.key)}">${esc(r.key)}</button><div class="rc-ticket-body"><span class="rc-ticket-title" title="${esc(r.title)}">${esc(r.title)}</span>${gaps&&r.firstGap?`<div class="rc-gap-detail">Gap · ${esc(r.firstGap)}</div>`:''}<span class="rc-row-sub">${esc(subParts.join(' · '))}</span></div></div></td>
     <td data-label="Jira status"><span class="pill ${inQa?'pill-qa':'pill-neutral'}" title="${esc(statusTip)}">${inQa?'<span class="rc-qa-dot" aria-hidden="true"></span>':''}${esc(r.jiraStatus)}</span></td>
     <td data-label="Review status"><dl class="rc-readiness-facts${historical?' rc-past':''}" aria-label="${esc(r.key)} review status">
      <div><dt>Checks</dt><dd class="is-${historical?'neutral':checksTone}">${historical?past:latestHtml}</dd></div>
      <div><dt>Coverage</dt><dd class="is-${covTone}"><span class="rc-fact-badge is-${covTone}">${esc(covText)}</span></dd></div>
      <div><dt>Approval</dt><dd class="is-${appTone}"><span class="rc-fact-badge is-${appTone}">${esc(appText)}</span>${expiry}</dd></div>
     </dl>
      ${r.testedBuild||reviewed?`<div class="rc-tested">${historical?'Previous build':r.bucket==='RUNNING'?'Last tested':'Tested'} <code>${esc(r.testedBuild||'build unknown')}</code>${reviewed?' · Compare with release candidate':''}</div>`:''}
      ${r.pendingCount>0&&(act.action!=='issue'||r.bucket==='FAILED')?`<span class="rc-suggestion-count">${plural(r.pendingCount,'pending suggestion')}</span>`:''}</td>
     <td data-label="Next action">${nextActionCell}</td>
    </tr>`;}).join('')}
  </tbody></table></div>${pager}`;
 };
 const scopeSummary=[sprintFilter!=='ALL'?`Sprint: ${sprintFilter}`:'',versionFilter!=='ALL'?`Release ${versionFilter}`:''].filter(Boolean).join(' · ');
 const countLine=board.truncated?`Most recent ${esc(board.rows.length)} of ${esc(board.projectKey)} (capped at ${esc(board.limit??100)})`:doneScopedCount?`${esc(openScoped.length)} open in ${esc(board.projectKey)} (${doneScopedCount} Done)`:`${esc(board.rows?.length??0)} ${board.rows?.length===1?'ticket':'tickets'} in ${esc(board.projectKey)}`;
 const hasSprintOrRelease=sprints.length>0||fixVersions.length>0;
 const exportPanelHtml=suiteExport?`<section class="rc-export-panel rc-box" id="rc-export-panel" aria-label="Export saved tests">
   <div class="section-head"><h2>Export saved tests</h2><button type="button" id="close-export">Close export</button></div>
   <label for="export-scope">Tickets to export</label><select id="export-scope">
    <option value="VISIBLE" ${exportScope==='VISIBLE'?'selected':''}>Matching current filters (all matching pages)</option>
    <option value="ALL" ${exportScope==='ALL'?'selected':''}>${hasSprintOrRelease?'All tickets in the selected release or sprint':`All tickets in ${esc(board.projectKey)} (ignoring filters)`}</option>
    <option value="APPROVED" ${exportScope==='APPROVED'?'selected':''}>Currently approved with confirmed coverage, in current filters</option>
   </select>
   <p>${plural(suiteExport.count,'ticket')} included · ${suiteExport.omitted} excluded · ${plural(suiteExport.reviewNeeded,'included ticket')} ${suiteExport.reviewNeeded===1?'needs':'need'} approval or coverage review.</p>
   ${suiteExport.count?'':`<div class="rc-changes" role="status"><strong>No eligible tests in this selection</strong>
   <p>${suiteExport.expired?`Approval expired on ${plural(suiteExport.expired,'saved plan')}. `:''}${suiteExport.plans?'The default export requires current approval and confirmed coverage.':'Select a different scope or save checks on a ticket first.'}</p>
   ${suiteExport.plans?`<button type="button" id="inspect-excluded">Inspect ${plural(suiteExport.plans,'saved plan')}</button>`:''}</div>`}
   ${suiteExport.count?`<details class="rc-fold"><summary>Review included tickets</summary><ul class="rc-plain">${suiteExport.included.map(r=>`<li><strong>${esc(r.key)}</strong> · Approval ${r.approvalMoved?'target changed':r.approvalLapsed?'expired':r.reviewStatus==='APPROVED'?'current':'unconfirmed'} · Coverage ${r.detectedGapCount||r.notCoveredCount?'incomplete':r.coverageReviewed?'confirmed':'unconfirmed'} · Last result ${esc(r.latestVerdict||'unavailable')}</li>`).join('')}</ul></details>`:''}
   <p class="muted">Approval confirms the test plan. A test can still fail. Drafts and unavailable versions are omitted. Review each test and configure authentication before CI.</p>
   ${suiteExport.count?`<label for="export-code">${esc(suiteExport.file)}</label><textarea id="export-code" readonly rows="10">${esc(suiteExport.text)}</textarea>
   <div class="actions"><button type="button" id="download-export" ${!suiteExport.count?'disabled':''} class="primary">Download .spec.ts</button><button type="button" id="copy-export" ${!suiteExport.count?'disabled':''}>Copy test suite</button><span id="export-feedback" role="status"></span></div>`:''}
  </section>`:'';

 app.innerHTML=`

  ${judgeCopy&&!ready?'<div class="rc-installation">Judge copy · Separate checks and settings</div>':''}
  ${!ready?firstSteps(canConfigure,setup.hostedState!=='UNAVAILABLE'):''}
  ${liveGuide?guide:''}

  ${ready?`<header class="rc-hero">
   <div class="rc-hero-top">
    <div class="rc-hero-copy">
     <div class="rc-brand">${pill(head.pill[0],head.pill[1])}${scopeSummary?pill(scopeSummary,'info'):''}<span class="muted">Updated ${esc(when(board.generatedAt))}</span></div>
     <h1>${esc(head.title)}</h1>
     ${summary?`<p class="rc-priorities" aria-label="Primary status of open tickets">Primary status per ticket · ${esc(summary)}</p>`:''}
    </div>
    <div class="rc-hero-right">
     <div class="rc-hero-actions">
      ${primaryAction}
      <button data-explore>Replay the missing mug</button>
     </div>
    </div>
   </div>
   <div class="rc-board-context">
      ${judgeCopy?'<span title="Separate checks and settings">Judge copy</span>':''}
      ${!showSettings?`<button class="link" id="toggle-settings" aria-expanded="false">Setup${remainingSteps?`<span class="rc-badge-count">${remainingSteps}</span>`:''}</button>`:''}
      ${scopedRows.some(r=>Array.isArray(r.criteria)&&r.criteria.length)?`<button class="link" id="copy-release-suite" ${busy?'disabled':''}>Export tests</button>`:''}
      <button class="link" id="refresh" ${busy?'disabled':''}>Refresh</button>
    <details id="rc-scope-info"><summary>What counts as ready?</summary>
     <button class="link" id="workflow-example">See workflow example</button>
     <p>A reviewed pass requires passing checks, confirmed coverage and current approval. Compare each tested build with your release candidate. Earlier evidence remains available after expiry.</p>
   <div class="rc-distribution"><span>Main status per ticket</span>${healthBarHtml(activeScopeCounts,primaryMoved(activeScopeRows))}<span>Filters can overlap</span></div>
     <p>Each bar segment counts one primary status per ticket. Filters include overlapping issues. ${countLine} · Updates automatically</p>
     ${heroNote(rc,openOnly)?`<p>${esc(heroNote(rc,openOnly))}</p>`:''}
    </details>
    <details class="rc-run-details" ${more||showSettings?'open':''}><summary>Runner &amp; allowance${more?' · Low':''}</summary>${envBarHtml}</details>
   </div>
  </header>`:`<div class="rc-env-bar" aria-label="Project overview"><span class="muted">${countLine} · Updates automatically · Updated ${esc(when(board.generatedAt))}</span><button class="link" id="refresh" ${busy?'disabled':''}>Refresh</button></div>`}

  ${loadFailure?`<div class="rc-warnbox rc-load-error-banner" role="alert"><div class="section-head"><strong>Couldn’t refresh the board. Showing the last loaded data.</strong><button type="button" id="retry-refresh" ${busy?'disabled':''}>Try again</button></div><p>${esc(loadFailure.summary)}</p>${loadFailure.detail?`<details class="rc-fold"><summary>Technical details</summary><p class="source">${esc(loadFailure.detail)}</p></details>`:''}</div>`:''}
  ${notice&&!showSettings?`<p role="status" class="rc-notice">${esc(notice)}</p>`:''}

  ${setupCalloutHtml}
  ${!ready?'<div class="rc-example-link"><button class="link" id="workflow-example">See workflow example</button> · Compare both builds and the support desk.</div>':''}
  ${exportPanelHtml}
  ${!showSettings&&board.ownRunner?.config?.executionMode==='OWN_RUNNER'&&board.ownRunner?.runner?.state==='PAIRED'&&!runnerConnection(board.ownRunner.runner,serverNow).ok?`<div class="rc-runtime-note"><span><strong>Runner offline.</strong> Your setup is saved. Start your workflow or container to process checks.</span><button type="button" data-open-tab="runner" data-open-focus="test-own-runner">Connection details</button></div>`:''}

  <section class="rc-board-card" aria-labelledby="rc-tickets-h">
   <div class="rc-toolbar">
    ${countsBar(activeScopeCounts)}
    <div class="rc-triage-row">
     <div class="rc-triage-controls">
      <div class="rc-search-wrap">
       <label for="board-search" class="sr-only">Search tickets</label>
       <input id="board-search" type="search" placeholder="Filter by key, title, or assignee" value="${esc(searchQuery)}">
       <button type="button" class="rc-search-clear" id="clear-search" aria-label="Clear search" ${searchQuery?'':'hidden'}>✕</button>
      </div>
      ${qaMissing?(canConfigure?`<button type="button" class="rc-qa-toggle is-warn" data-open-tab="workflow" data-open-focus="rc-status">Set QA status in Setup</button>`:''):`<button type="button" class="rc-qa-toggle" id="toggle-qa-only" aria-pressed="${qaOnly}"><span class="rc-qa-dot" aria-hidden="true"></span>In “${esc(savedQa)}” (${qaReadyCount})</button>`}
      ${doneScopedCount?`<button type="button" class="rc-qa-toggle" id="toggle-open-only" aria-pressed="${openOnly}">${openOnly?`Open only (${openScoped.length}) · ${doneScopedCount} Done hidden`:`Hide Done (${doneScopedCount})`}</button>`:''}
      ${sprints.length?`<label for="filter-sprint" class="sr-only">Filter by sprint</label><select id="filter-sprint" class="rc-scope-select" aria-label="Filter by sprint"><option value="ALL">All sprints</option>${sprints.map(s=>`<option value="${esc(s)}" ${sprintFilter===s?'selected':''}>${esc(s)}</option>`).join('')}</select>`:''}
      ${fixVersions.length?`<label for="filter-version" class="sr-only">Filter by release</label><select id="filter-version" class="rc-scope-select" aria-label="Filter by release"><option value="ALL">All releases</option>${fixVersions.map(v=>`<option value="${esc(v)}" ${versionFilter===v?'selected':''}>Release ${esc(v)}</option>`).join('')}</select>`:''}
     </div>
     <h2 id="rc-tickets-h" class="muted">${ticketHeading(rows.length)}</h2>
    </div>
   </div>

   <div id="board-table-region">${tableRegionHtml(rows)}</div>
  </section>

  <footer class="rc-board-footer">
   <span class="rc-build-id muted" id="rc-build-id" data-build="${esc(uiBuildId())}">ReadyCheck UI ${esc(uiBuildId())}</span>
  </footer>
  ${setupDrawerHtml}
 `;

 // Retain the input node itself so an in-flight keystroke or paste keeps its target.
 if(searchNode)document.getElementById('board-search')?.replaceWith(searchNode);
 const bindTableRegion=()=>{
  const region=document.getElementById('board-table-region');if(!region)return;
  region.querySelector('#reset-filters')?.addEventListener('click',()=>{filter='ALL';qaOnly=false;openOnly=false;sprintFilter='ALL';versionFilter='ALL';searchQuery='';pageNum=1;render();});
  region.querySelector('#page-prev')?.addEventListener('click',()=>{if(pageNum>1){pageNum--;updateTableOnly();}});
  region.querySelector('#page-next')?.addEventListener('click',()=>{pageNum++;updateTableOnly();});
  for(const b of region.querySelectorAll('[data-issue]'))b.onclick=e=>{e.stopPropagation();openTicket(b.dataset.issue);};
  for(const b of region.querySelectorAll('[data-row-refresh]'))b.onclick=e=>{e.stopPropagation();load();};
  for(const tr of region.querySelectorAll('[data-row-issue]'))tr.onclick=()=>openTicket(tr.dataset.rowIssue);
 };
 const updateTableOnly=()=>{
  const nextRows=filterRows();
  const action=app.querySelector('.rc-hero-actions [data-issue]');
  if(action)action.hidden=Boolean(searchQuery);
  const region=document.getElementById('board-table-region');if(region)region.innerHTML=tableRegionHtml(nextRows);
  const heading=document.getElementById('rc-tickets-h');if(heading)heading.textContent=ticketHeading(nextRows.length);
  const clearBtn=document.getElementById('clear-search');if(clearBtn)clearBtn.hidden=!searchQuery;
  bindTableRegion();
 };
 bindTableRegion();

 // ---- Event Wiring ----
 for(const button of app.querySelectorAll('[data-copy-guide]'))button.onclick=async()=>{
  const source=document.getElementById(button.dataset.copyGuide);
  try{
   await navigator.clipboard.writeText(source.textContent);
   button.textContent='Copied';
  }catch{
   const range=document.createRange();range.selectNodeContents(source);
   const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);
   button.textContent='Text selected · copy manually';
  }
 };
 for(const trigger of app.querySelectorAll('[data-explore]'))trigger.onclick=openDemo;
 document.getElementById('rc-live')?.addEventListener('click',()=>{
  if(!canConfigure||busy)return;
  liveGuide=true;ownDraftMode='HOSTED';appFitChoice='static';render();
  const input=document.getElementById('cfg-preview');
  if(input&&!input.value)input.value=fieldShops.original;
  const start=app.querySelector('.rc-guide');
  start.scrollIntoView({block:'start'});start.querySelector('button').focus({preventScroll:true});
 });
 document.getElementById('rc-own')?.addEventListener('click',()=>{
  if(!canConfigure||busy)return;
  liveGuide=false;ownDraftMode=null;appFitChoice=null;pendingFocus=own?'rc-location':'cfg-preview';render();
 });
 document.getElementById('rc-end-guide')?.addEventListener('click',e=>{
  const preview=document.getElementById('cfg-preview')?.value;
  liveGuide=false;render();
  const input=document.getElementById('cfg-preview');if(input&&preview)input.value=preview;
  (document.getElementById('rc-live')??app.querySelector('[data-explore]'))?.focus();
 });
 const example=document.getElementById('workflow-example');if(example)example.onclick=()=>openWorkflowExample();
 document.getElementById('finish-setup')?.addEventListener('click',()=>{
  showSettings=true;
  if(nextStep?.go?.focus){setupTab=tabForFocus(nextStep.go.focus);pendingFocus=nextStep.go.focus;}
  else if(nextStep?.go?.issue){openTicket(nextStep.go.issue);return;}
  else setupTab='checklist';
  render();
 });
 document.getElementById('start-setup')?.addEventListener('click',()=>{showSettings=true;setupTab='runner';pendingFocus=ownRunnerSaved(board)?'rc-location':'cfg-preview';render();});
 for(const b of app.querySelectorAll('[data-open-tab]'))b.onclick=()=>{showSettings=true;setupTab=b.dataset.openTab;pendingFocus=b.dataset.openFocus||null;render();};
 for(const b of app.querySelectorAll('[data-setup-tab]'))b.onclick=()=>{setupTab=b.dataset.setupTab;render();};
 document.getElementById('setup-backdrop')?.addEventListener('click',e=>{if(e.target.id==='setup-backdrop'){showSettings=false;render();}});
 // Checklist actions: open Setup on the saved run location and move to the control the step names.
 for(const b of app.querySelectorAll('[data-step-focus]'))b.onclick=()=>{if(b.dataset.stepFocus==='recheck-service')return load();showSettings=true;ownDraftMode=null;setupTab=tabForFocus(b.dataset.stepFocus);if(b.dataset.stepFocus==='ta-login')signInChoice='ACCOUNT';pendingFocus=b.dataset.stepFocus;render();};
 for(const b of app.querySelectorAll('[data-fill-input]'))b.onclick=()=>{const el=document.getElementById(b.dataset.fillInput);if(el){el.value=b.dataset.fillVal;el.focus();}};
 for(const action of ['connect','disconnect'])document.getElementById(action+'-hosted')?.addEventListener('click',async()=>{
  if(busy)return;busy=true;notice='';render();
  try{board.hostedSetup=await call(action);notice=board.hostedSetup.state==='SETUP_UNCONFIRMED'?'Connection change unconfirmed. Recheck status before trying again.':action==='connect'?'Connected to ReadyCheck’s browser. Nothing runs from this page.':'Disconnected from ReadyCheck’s browser. Saved results stay on the Jira tickets.';}
  catch(e){notice=e.message;}finally{busy=false;render();}
 });
 document.getElementById('refresh').onclick=load;
 document.getElementById('retry-refresh')?.addEventListener('click',load);
 document.getElementById('recheck-service')?.addEventListener('click',()=>load());
 const toggle=document.getElementById('toggle-settings');
 if(toggle)toggle.onclick=()=>{showSettings=!showSettings;ownPairing=null;if(showSettings&&!canConfigure)setupTab='checklist';render();};
 document.getElementById('more-statuses')?.addEventListener('click',()=>{
  showAllFilters=!showAllFilters;render();document.getElementById('more-statuses')?.focus();
 });
 for(const b of app.querySelectorAll('[data-filter]')){
  const applyFilter=()=>{const next=b.dataset.filter;filter=filter===next&&next!=='ALL'?'ALL':next;pageNum=1;render();
   app.querySelector('button.rc-count[aria-pressed="true"]')?.focus({preventScroll:true});};
  b.onclick=applyFilter;
  if(b.tagName!=='BUTTON')b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();applyFilter();}});
 }
 const searchEl=document.getElementById('board-search');
 if(searchEl)searchEl.oninput=()=>{searchQuery=searchEl.value;pageNum=1;updateTableOnly();};
 document.getElementById('clear-search')?.addEventListener('click',()=>{searchQuery='';pageNum=1;const el=document.getElementById('board-search');if(el){el.value='';el.focus();}updateTableOnly();});
 document.getElementById('toggle-qa-only')?.addEventListener('click',()=>{qaOnly=!qaOnly;pageNum=1;render();});
 document.getElementById('toggle-open-only')?.addEventListener('click',()=>{openOnly=!openOnly;pageNum=1;render();});
 document.getElementById('filter-sprint')?.addEventListener('change',e=>{sprintFilter=e.target.value;pageNum=1;render();});
 document.getElementById('filter-version')?.addEventListener('change',e=>{versionFilter=e.target.value;pageNum=1;render();});
 for(const b of app.querySelectorAll('.rc-hero [data-issue], .rc-checklist [data-issue], .card-elevated [data-issue]'))b.onclick=e=>{e.stopPropagation();openTicket(b.dataset.issue);};
 // Looking at the other option only changes what is shown. Nothing is saved or removed.
 for(const b of app.querySelectorAll('[data-signin-choice]'))b.onclick=()=>{signInChoice=b.dataset.signinChoice;render();document.querySelector(`[data-signin-choice="${signInChoice}"]`)?.focus();};
 // The sign-in link has its own Save. Only the link is sent; the server keeps every other setting as it is.
 const saveLink=async(value,removing)=>{
  if(busy)return;
  if(!removing&&!value.trim()&&!(board.config?.signInPath)){linkNote={ok:false,text:'Not saved. Enter the sign-in link.'};linkDraft=null;render();document.getElementById('cfg-signin')?.focus();return;}
  busy=true;notice='';linkNote=null;linkDraft=removing?null:value;signInChoice='LINK';render();
  try{board.config=await call('saveSignInLink',{signInPath:removing?'':value});linkDraft=null;linkNote={ok:true,text:board.config.signInPath?'Sign-in link saved.':'Sign-in link removed.'};}
  catch(e){linkNote={ok:false,text:'Not saved. '+e.message};}
  finally{busy=false;render();}
 };
 document.getElementById('save-signin-link')?.addEventListener('click',()=>saveLink(document.getElementById('cfg-signin')?.value??'',false));
 document.getElementById('remove-signin-link')?.addEventListener('click',()=>saveLink('',true));
 // The QA status has its own Save. Only the status is sent; the server keeps every other setting as it is.
 document.getElementById('save-qa-status')?.addEventListener('click',async()=>{
  if(busy)return;
  const value=document.getElementById('cfg-qa')?.value??'';
  if(!value.trim()){statusNote={ok:false,text:'Not saved. Choose a status.'};qaDraft=null;render();document.getElementById('cfg-qa')?.focus();return;}
  busy=true;notice='';statusNote=null;qaDraft=value;render();
  try{board.config=await call('saveQaStatus',{qaStatus:value});qaDraft=null;statusNote={ok:true,text:'Saved.'};}
  catch(e){statusNote={ok:false,text:'Not saved. '+e.message};}
  finally{busy=false;render();document.getElementById('save-qa-status')?.focus();}
 });
 document.getElementById('save-approval-expiry')?.addEventListener('click',async()=>{
  if(busy)return;
  const raw=document.getElementById('cfg-approval-expiry')?.value;
  const hours=Number(raw);
  busy=true;notice='';expiryNote=null;expiryDraft=hours;render();
  try{board.config=await call('saveApprovalExpiry',{approvalExpiryHours:hours});expiryDraft=null;expiryNote={ok:true,text:`Saved (${approvalExpiryLabel(board.config.approvalExpiryHours)}).`};}
  catch(e){expiryNote={ok:false,text:'Not saved. '+e.message};}
  finally{busy=false;render();document.getElementById('save-approval-expiry')?.focus();}
 });
 const saveAccount=document.getElementById('save-test-account');
 if(saveAccount)saveAccount.onclick=async()=>{
  const v=id=>document.getElementById(id)?.value??'';
  const input={loginPath:v('ta-login'),username:v('ta-user'),password:v('ta-pass'),totpSecret:v('ta-totp'),allowSubmissions:document.getElementById('ta-allow')?.checked===true};
  // Say what is missing next to the button, without a round trip and without clearing what was typed.
  const missing=[!input.loginPath.trim()&&'the sign-in page',!input.username.trim()&&'the test username',!input.password&&'the test password'].filter(Boolean);
  if(missing.length){accountNote={ok:false,text:'Not saved. Enter '+missing.join(' and ')+(board.testAccount?' again. Saved values are never shown.':'.')};const first=!input.loginPath.trim()?'ta-login':!input.username.trim()?'ta-user':'ta-pass';saveAccount.parentElement.querySelector('.rc-inline-note')?.remove();saveAccount.insertAdjacentHTML('afterend',`<span role="status" class="rc-inline-note is-error">${esc(accountNote.text)}</span>`);document.getElementById(first)?.focus();return;}
  // The sign-in page and username survive a failed save; the password and key are never kept in the page.
  accountDraft={loginPath:input.loginPath,username:input.username};
  busy=true;notice='';accountNote=null;signInChoice='ACCOUNT';render();
  try{board.testAccount=await call('saveTestAccount',input);accountDraft=null;signInNote=null;if(board.signInTest)board.signInTest.last=null;accountNote={ok:true,text:'Saved '+board.testAccount.usernameMasked+' with a password'+(board.testAccount.hasTotp?' and an authenticator key.':'. No authenticator key was entered.')};}
  catch(e){accountNote={ok:false,text:'Not saved. '+e.message+' Enter the password'+(input.totpSecret?' and key':'')+' again.'};}
  finally{busy=false;render();}
 };
 // Starts one test, then asks for the outcome every 3 seconds for up to 3 minutes. The line is updated in place so nothing typed is lost.
 const testSignIn=document.getElementById('test-sign-in');
 if(testSignIn)testSignIn.onclick=async()=>{
  if(busy||signInTesting)return;
  const show=(text,ok)=>{signInNote={text,ok};const el=document.getElementById('test-sign-in-note');if(el){el.textContent=text;el.className='rc-inline-note'+(ok===true?' is-ok':ok===false?' is-error':'');}};
  const lock=on=>{signInTesting=on;const b=document.getElementById('test-sign-in');if(b)b.disabled=on||busy;};
  const done=r=>{show(signInTestMessage(r.code,r.landed),r.code==='SIGN_IN_OK');if(board?.signInTest)board.signInTest.last={code:r.code,at:new Date().toISOString()};};
  lock(true);show('Testing…',null);
  try{
   let r=await call('testSignIn');
   const id=r.requestId;
   for(let n=0;r.state==='PENDING'&&n<60;n++){await new Promise(resolve=>setTimeout(resolve,3000));r=await call('signInTestStatus',{requestId:id});}
   done(r.state==='DONE'?r:{code:'SIGN_IN_TEST_EXPIRED'});
  }catch(e){show(String(e.message??'').slice(0,200)||signInTestMessage('SIGN_IN_TEST_UNAVAILABLE'),false);}
  finally{lock(false);}
 };
 const removeAccount=document.getElementById('remove-test-account');
 if(removeAccount)removeAccount.onclick=async()=>{
  busy=true;notice='';render();
  try{await call('removeTestAccount');board.testAccount=null;signInNote=null;accountNote=null;accountDraft=null;notice='Test account removed.';}
  catch(e){notice=e.message;}
  finally{busy=false;render();}
 };
 for(const b of app.querySelectorAll('[data-own-mode]'))b.onclick=()=>{ownPairing=null;ownDraftMode=b.dataset.ownMode;render();};
 for(const b of app.querySelectorAll('[data-app-fit]'))b.onclick=()=>{
  appFitChoice=b.dataset.appFit;
  const chosen=FIT_CHOICES.find(f=>f.id===appFitChoice);
  if(chosen&&own)ownDraftMode=chosen.mode;
  if(b.dataset.fitJump==='runner'&&chosen&&own&&chosen.mode!==savedMode){setupTab='runner';pendingFocus='rc-location';}
  render();
 };
 const ownAction=async(work)=>{if(busy)return;busy=true;notice='';render();try{await work();}catch(e){notice=e.message;}finally{busy=false;render();}};
 const evidenceSelect=document.getElementById('own-evidence');
 if(evidenceSelect)evidenceSelect.onchange=()=>{document.getElementById('own-evidence-help').textContent=evidenceHelp[evidenceSelect.value];};
 const saveOwn=document.getElementById('save-own-runner');
 if(saveOwn)saveOwn.onclick=()=>{
  const mode=ownDraftMode??board.ownRunner?.config?.executionMode??'HOSTED';
  const input={executionMode:mode,targetUrl:document.getElementById('own-target')?.value??'',evidencePolicy:document.getElementById('own-evidence')?.value??'VERDICT_ONLY',allowSubmissions:document.getElementById('own-allow')?.checked===true};
  return ownAction(async()=>{const saved=await call('saveOwnRunner',input);ownPairing=null;if(saved.hostedSetupStatus)board.hostedSetup=saved.hostedSetupStatus;board.ownRunner=saved;ownDraftMode=null;notice=(mode==='OWN_RUNNER'?'Checks now run on your own runner.':'Checks now run in ReadyCheck’s browser.')+(saved.approvalsReset?' Approve checks again on each ticket before the next run.':'');
   // A runner still has to be paired: open Setup on the Pair button.
   if(mode==='OWN_RUNNER'&&saved.runner?.state!=='PAIRED'){showSettings=true;setupTab='runner';pendingFocus='pair-own-runner';notice+=' Next: pair a runner.';}});
 };
 const confirmRunnerChange=(button,action)=>{
  const group=document.getElementById('runner-confirm'),cancel=document.getElementById('cancel-runner-change'),confirm=document.getElementById('confirm-runner-change');
  group.hidden=false;
  document.getElementById('runner-impact').textContent='This immediately revokes the current runner and stops any unfinished run. Saved evidence stays in Jira.';
  confirm.textContent=button.id==='pair-own-runner'?'Disconnect and replace':'Disconnect now';
  cancel.onclick=()=>{group.hidden=true;button.focus();};
  confirm.onclick=()=>{group.hidden=true;action();};
  cancel.focus();
 };
 const pairOwn=document.getElementById('pair-own-runner');
 const pairRunner=()=>ownAction(async()=>{const r=await call('pairOwnRunner');ownPairing=r.pairing;ownNote=null;board.ownRunner={available:r.available,config:r.config,runner:r.runner,checkedAt:r.checkedAt};notice='Pairing code created. It is shown once.';});
 if(pairOwn)pairOwn.onclick=()=>own.runner?.state==='PAIRED'?confirmRunnerChange(pairOwn,pairRunner):pairRunner();
 // Reads the runner record again from the server (not the board loaded earlier) and says what it shows.
 // Nothing is sent to the runner or to the site it checks, and no secret is read.
 const testOwn=document.getElementById('test-own-runner');
 if(testOwn)testOwn.onclick=async()=>{
  if(busy)return;busy=true;notice='';ownNote=null;render();
  try{const r=await call('ownRunnerStatus');board.ownRunner={available:r.available,config:r.config,runner:r.runner,checkedAt:r.checkedAt};if(r.runner?.state==='PAIRED')ownPairing=null;ownNote=runnerConnection(r.runner,Date.parse(r.checkedAt));}
  catch(e){ownNote={ok:false,text:e.message};}
  finally{busy=false;render();document.getElementById('test-own-runner')?.focus();}
 };
 const revokeOwn=document.getElementById('revoke-own-runner');
 if(revokeOwn)revokeOwn.onclick=()=>confirmRunnerChange(revokeOwn,()=>ownAction(async()=>{board.ownRunner=await call('revokeOwnRunner');ownPairing=null;ownNote=null;notice='Runner disconnected. It can no longer fetch or report runs.';}));
 for(const [button,source,done] of [['copy-own-docker','own-docker','Command copied.'],['copy-own-env','own-env','File lines copied.'],['copy-own-preflight','own-preflight','Preflight copied.'],['copy-own-gha','own-gha-snippet','GitHub Actions workflow copied.']]){
  const copy=document.getElementById(button);
  if(copy)copy.onclick=async()=>{try{await navigator.clipboard.writeText(document.getElementById(source).textContent);notice=done;}catch{notice='Copy did not work here. Select the text and copy it.';}render();};
 }
 const dlOwnGha=document.getElementById('download-own-gha');
 if(dlOwnGha)dlOwnGha.onclick=()=>{
  const origin=originOf(document.getElementById('own-target')?.value||ownCfg.targetUrl)||'https://staging.example.com';
  const yml=runnerWorkflow;
  const url=URL.createObjectURL(new Blob([yml],{type:'text/yaml;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download='readycheck.yml';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 const approvedForExport=r=>r.reviewStatus==='APPROVED'&&!r.approvalLapsed&&!r.approvalMoved&&r.coverageReviewed===true&&!(r.detectedGapCount>0)&&!(r.notCoveredCount>0)&&!r.examplesOnly;
 const prepareExport=()=>{
  const candidates=exportScope==='ALL'?scopedRows:filterRows();
  const exportable=candidates.filter(r=>Array.isArray(r.criteria)&&r.criteria.length&&(exportScope!=='APPROVED'||approvedForExport(r)));
  const plans=candidates.filter(r=>r.criteria?.length);
  suiteExport={plans:plans.length,expired:plans.filter(r=>r.approvalLapsed).length,included:exportable,file:releaseSuiteFilename(board.projectKey),count:exportable.length,omitted:candidates.length-exportable.length,reviewNeeded:exportable.filter(r=>!approvedForExport(r)).length,text:exportReleasePlaywrightSuite({projectKey:board.projectKey,previewUrl:exportTargetUrl(board),tickets:exportable})};
 };
 const copySuite=document.getElementById('copy-release-suite');
 if(copySuite)copySuite.onclick=()=>{exportScope='APPROVED';prepareExport();render();const panel=document.getElementById('rc-export-panel');panel?.scrollIntoView?.({block:'nearest'});document.getElementById('export-scope')?.focus({preventScroll:true});};
 const scopeSelect=document.getElementById('export-scope');
 if(scopeSelect)scopeSelect.onchange=()=>{exportScope=scopeSelect.value;prepareExport();render();document.getElementById('export-scope')?.focus({preventScroll:true});};
 const inspect=document.getElementById('inspect-excluded');
 if(inspect)inspect.onclick=()=>{scopeSelect.value='VISIBLE';scopeSelect.onchange();const details=document.querySelector('#rc-export-panel details');if(details)details.open=true;};
 const closeExport=document.getElementById('close-export');if(closeExport)closeExport.onclick=()=>{suiteExport=null;render();document.getElementById('copy-release-suite')?.focus();};
 const copyExport=document.getElementById('copy-export');if(copyExport)copyExport.onclick=async()=>{
  const code=document.getElementById('export-code'),fb=document.getElementById('export-feedback');
  let copied=false;
  try{await navigator.clipboard.writeText(suiteExport.text);copied=true;}catch{}
  if(!copied&&code){code.focus();code.select();try{copied=document.execCommand('copy');}catch{}}
  if(fb)fb.textContent=copied?'Copied '+suiteExport.file:'Selected above — press ⌘C or Ctrl+C, or use Download .spec.ts.';
 };
 const dlExport=document.getElementById('download-export');if(dlExport)dlExport.onclick=()=>{
  if(!suiteExport)return;
  const url=URL.createObjectURL(new Blob([suiteExport.text],{type:'text/plain;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download=suiteExport.file;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 const askMore=document.getElementById('ask-more'),copyMore=document.getElementById('copy-ask-more'),emailMore=document.getElementById('email-ask-more');
 if(askMore)askMore.onclick=()=>{askMoreOpen=!askMoreOpen;moreNote=null;render();document.getElementById('ask-more')?.focus();};
 if(copyMore)copyMore.onclick=async()=>{try{await navigator.clipboard.writeText(document.getElementById('ask-more-text').textContent);moreNote={ok:true,text:'Request copied.'};}catch{moreNote={ok:false,text:'Copy did not work here. Select the text and copy it.'};}render();};
 if(emailMore&&more)emailMore.onclick=()=>router.open(more.mailto);
 // Site token: create or replace it (the server checks the administrator permission), and copy the marker file.
 const createToken=document.getElementById('create-site-token');
 if(createToken)createToken.onclick=async()=>{
  if(busy)return;busy=true;notice='';tokenNote=null;render();
  try{const replaced=Boolean(board.siteToken?.token);board.siteToken=await call('createSiteToken');board.siteCheck={hasToken:true,ok:null,at:null,origin:board.siteToken?.origin??originOf(board.config?.defaultPreviewUrl)};tokenNote={ok:true,text:(replaced?'New token created.':'Token created.')+' Add it to the marker file, then press Check site.'};}
  catch(e){tokenNote={ok:false,text:e.message};}
  finally{busy=false;render();}
 };
 // "Check site": the server inspects the saved preview as a run would and answers with one fixed line. No run is started.
 // Fills the address only; saving stays a separate, deliberate click.
 for(const button of app.querySelectorAll('[data-shop]'))button.onclick=()=>{
  const input=document.getElementById('cfg-preview');
  input.value=fieldShops[button.dataset.shop];input.focus();
 };
 DEMO_PREVIEWS.forEach((demo,index)=>{
  document.getElementById(index===0?'use-demo-preview':'use-'+demo.id)?.addEventListener('click',()=>{
   const input=document.getElementById('cfg-preview');
   if(input){input.value=demo.url;input.focus();}
  });
 });
 const checkSite=document.getElementById('check-site');
 if(checkSite)checkSite.onclick=async()=>{
  if(busy)return;busy=true;notice='';tokenNote=null;checkNote=null;render();
  let note;
  try{const r=await call('checkSite');if(r.check&&board.anyHost===true)board.siteCheck=r.check;note={ok:r.ok===true,text:r.text};}
  catch(e){note={ok:false,text:e.message};}
  if(needsToken)tokenNote=note;else checkNote=note;
  busy=false;render();document.getElementById('check-site')?.focus();
 };
 const copyMarker=document.getElementById('copy-site-marker');
 const copyToken=document.getElementById('copy-site-token');
 if(copyToken)copyToken.onclick=async()=>{try{await navigator.clipboard.writeText(document.getElementById('site-token').textContent);tokenNote={ok:true,text:'Token copied.'};}catch{tokenNote={ok:false,text:'Copy did not work here. Select the text and copy it.'};}render();};
 if(copyMarker)copyMarker.onclick=async()=>{try{await navigator.clipboard.writeText(document.getElementById('site-marker').textContent);tokenNote={ok:true,text:'Marker file copied.'};}catch{tokenNote={ok:false,text:'Copy did not work here. Select the text and copy it.'};}render();};
 const hideOwn=document.getElementById('hide-own-pairing');
 if(hideOwn)hideOwn.onclick=()=>{ownPairing=null;render();};
 const saveBtn=document.getElementById('save-config');
 if(saveBtn)saveBtn.onclick=async()=>{
  const input={
    defaultPreviewUrl:document.getElementById('cfg-preview').value,
    repository:document.getElementById('cfg-repo').value,
    vercelProject:document.getElementById('cfg-vproj').value,
    vercelTeam:document.getElementById('cfg-vteam').value,
    qaStatus:document.getElementById('cfg-qa').value
  };
  const priorPreview=board.config?.defaultPreviewUrl??'';
  busy=true;notice='';render();
  try{
   const saved=await call('saveConfig',input);
   board.config=saved;
   // The connection is tied to the preview address: a new address has to be connected again.
   if(board.hostedSetup?.state==='CONNECTED_PAUSED'&&saved.defaultPreviewUrl!==priorPreview)board.hostedSetup={...board.hostedSetup,state:'PREVIEW_CHANGED'};
   // Hosted projects still need the browser connected: say so and show the Connect button.
   const connectLeft=Boolean(saved.defaultPreviewUrl)&&!ownRunnerSaved(board)&&board.ownRunner?.config?.executionMode!=='OWN_RUNNER'&&onboardingState(board).needsConnect;
   notice=!saved.defaultPreviewUrl?'Settings saved.':connectLeft?'Preview saved. One step left: connect ReadyCheck’s browser.':'Preview saved. Open a ticket to write and approve its checks. Saving a preview does not start a run.';
   linkNote=null;linkDraft=null;statusNote=null;qaDraft=null;
   if(saved.testAccountRemoved){board.testAccount=null;notice='Preview changed: test account removed, enter it again.'+(connectLeft?' One step left: connect ReadyCheck’s browser.':'');}
   // A site token belongs to one address: a new address needs a new token.
   if(saved.defaultPreviewUrl!==priorPreview){board.siteToken=null;tokenNote=null;checkNote=null;if(board.anyHost===true)board.siteCheck=saved.defaultPreviewUrl?{hasToken:false,ok:null,at:null,origin:originOf(saved.defaultPreviewUrl)}:null;if(saved.siteTokenRemoved)notice+=' The site token was removed: create a new one.';}
   if(connectLeft){showSettings=true;setupTab='runner';ownDraftMode=null;pendingFocus='connect-hosted';}
  }catch(e){notice=e.message;}
  finally{busy=false;render();}
 };
 document.getElementById('save-integrations')?.addEventListener('click',async()=>{
  if(busy)return;
  const input={
   defaultPreviewUrl:board.config?.defaultPreviewUrl??'',
   qaStatus:board.config?.qaStatus??savedQa,
   repository:document.getElementById('cfg-repo')?.value??'',
   vercelProject:document.getElementById('cfg-vproj')?.value??'',
   vercelTeam:document.getElementById('cfg-vteam')?.value??''
  };
  busy=true;metaNote=null;render();
  try{board.config=await call('saveConfig',input);metaNote={ok:true,text:'Metadata saved.'};}
  catch(e){metaNote={ok:false,text:e.message};}
  finally{busy=false;render();document.getElementById('save-integrations')?.focus();}
 });
 // Move to the control a checklist action or a save pointed at. Skipped while a request is in flight (the page redraws when it ends).
 if(pendingFocus&&!busy){
  const el=document.getElementById(pendingFocus)??document.getElementById('rc-location');pendingFocus=null;
  if(el){el.closest('details')?.setAttribute('open','');el.scrollIntoView({block:'center'});el.focus({preventScroll:true});}
 }
}
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&showSettings){showSettings=false;render();}});
// Quiet refreshes retain filters and search; do not redraw a settings form or overlap a mutation.
function deferBackgroundLoad(){
 const field=document.getElementById('cfg-preview');
 return busy||showSettings||document.hidden||document.querySelector('.rc-tour[open],.rc-board-context details[open]:not(.rc-run-details),.rc-run-details:focus-within')||
  (field&&field.value!==field.defaultValue)||Boolean(document.activeElement?.closest('[aria-label="ReadyCheck setup"]'));
}
async function load({background=false}={}){
 if(loading||refreshFrozen||background&&deferBackgroundLoad())return;
 loading=true;
 const previous=board;
 if(!background){busy=true;notice='';loadFailure=null;render();}
 try{
  lastBoardRequest=Date.now();
  const next=await call('load');
  if(refreshFrozen||background&&deferBackgroundLoad())return;
  if(previous&&Array.isArray(previous.rows)&&Array.isArray(next?.rows)){
   const prevById=new Map(previous.rows.filter(r=>!r.loadError).map(r=>[String(r.id),r]));
   next.rows=next.rows.map(r=>{
    if(!r.loadError)return r;
    const prev=prevById.get(String(r.id));
    return prev?{...r,lastKnownSummary:prev.latestSummary||'',lastKnownBadge:bucketLabel(prev),lastKnownCriteriaCount:prev.criteriaCount||0}:r;
   });
  }
  board=next;loadFailure=null;
  if(!previous)resumeQueue();
 }catch(e){
  if(refreshFrozen||background&&deferBackgroundLoad())return;
  const err=friendlyLoadError(e?.message);
  if(previous){board=previous;loadFailure=err;}
  else{
   app.innerHTML=`<section class="card" aria-label="Unable to load the release board"><h1>Unable to load the release board</h1><p role="alert">${esc(err.summary)}</p><div class="actions"><button class="primary" id="retry">Try again</button></div>${err.detail?`<details class="rc-fold"><summary>Technical details</summary><p class="source">${esc(err.detail)}</p></details>`:''}</section>`;
   document.getElementById('retry').onclick=load;return;
  }
 }finally{loading=false;if(!background)busy=false;}
 const focused=document.activeElement;
 const focusState=background&&focused?.id?{id:focused.id,start:focused.selectionStart,end:focused.selectionEnd}:null;
 const scroll={x:window.scrollX,y:window.scrollY};
 render({preserveSearch:background});
 if(returnIssue){
  const row=[...app.querySelectorAll('[data-row-issue]')].find(tr=>tr.dataset.rowIssue===returnIssue);
  row?.querySelector('.issue-link')?.focus({preventScroll:true});
  row?.scrollIntoView({block:'nearest'});
  returnIssue='';
 }
 if(background){
  const el=focusState&&document.getElementById(focusState.id);
  if(el){el.focus({preventScroll:true});if(typeof focusState.start==='number')el.setSelectionRange?.(focusState.start,focusState.end);}
  window.scrollTo(scroll.x,scroll.y);
 }
}
function stopBoardRefresh(){if(autoRefreshTimer){clearInterval(autoRefreshTimer);autoRefreshTimer=null;}}
function startBoardRefresh(){if(!refreshFrozen&&!autoRefreshTimer)autoRefreshTimer=setInterval(()=>{
 if(!loadFailure&&board&&!board.rows.some(row=>row.bucket==='RUNNING')&&Date.now()-lastBoardRequest<IDLE_REFRESH_MS)return;
 void load({background:true});
},BOARD_REFRESH_MS);}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)void load({background:true});});
window.addEventListener('pagehide',stopBoardRefresh);
window.addEventListener('pageshow',startBoardRefresh);
let judgeCopy=false;
try{const ctx=await view.getContext?.();contextKey=[ctx?.cloudId,ctx?.accountId,ctx?.localId].join(':');judgeCopy=String(ctx?.localId??'').includes('83212451-da57-4dad-8dff-67739c26869d');}catch{}
try{await view.theme.enable();}catch{}
await load();
startBoardRefresh();

mountPrivacyControls({parent:app.parentElement,call,onFreeze:()=>{refreshFrozen=true;stopBoardRefresh();app.innerHTML='<h1>ReadyCheck data removal</h1><p>Changes are frozen for this installation. Use the privacy section below to check progress, or contact support.</p>';}});
