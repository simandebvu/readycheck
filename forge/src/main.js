import {previewPlan} from './review/preview-plan.mjs';
import {resultReason,executionLabel,resultLabel,resultTone,builderProblem,canonicalCheck,friendlyCheck,suggestionSentence,quotedCandidates,perCheckResults,durationText,checksVersion,resultSummary,ownWords,OWN_WORDS_TAG,hasRunnerReady,agentPrompt,resultDetail,orderResults,resultCounts,checkedByText,APPROVAL_HOURS,approvalTooOld,approvalLapse,agentTag,mergeAgentRows,runBlock,allowanceLine as allowanceLineOf,nothingWasStarted,isDuplicateRun,shortCheck,resultLine,browserSteps,checksFromExamples,EXAMPLES_BUTTON,EXAMPLES_NOTE,ticketStep,checkSideOnly,checkSideAdvice,evidenceLine,isStopLine,criteriaIntro,CRITERION_BUTTON,CRITERION_DONE,CRITERION_FROM,openCriteriaNote,openCriteriaHead,CRITERIA_CUT,NOT_COVERED_TITLE,NOT_COVERED_NOTE,notCheckedLine,notCoveredOf,checksFromAi,isAiDraft,AI_BUTTON,AI_NOTE,aiLeftLine,AI_PENDING,AI_TIMED_OUT,AI_FAILED_LEAD,AI_TAG,AI_UNSURE_TITLE,AI_UNSURE_NOTE,AI_STALE,aiSourceLine,questionPrefill,criterionPrefill,CRITERION_EXACT_HINT,needsPerson,NEEDS_PERSON_TAG,NEEDS_PERSON_NOTE,coverageNote,previewMismatch,RUNNING_NOTE,draftOrigin,browserRead} from './execution/presentation.mjs';
import {criterionKind,draftChecksFromTicket} from './review/ticket-draft.mjs';
import {EXAMPLE_CHECKS,onlyExampleChecks} from './review/check-shapes.mjs';
import {adviceFor,isRawBrowserError,RAW_ERROR_SENTENCE,plainLine,plainReason,technicalDetail,isTechnicalReason} from './execution/advice.mjs';
import {askForMore,isOutOfRuns,MORE_RUNS_NOTE} from './execution/more-runs.mjs';
import {replayFrames,replayHtml,bindReplay} from './execution/replay.mjs';
import {view,invoke,requestJira,router} from '@forge/bridge';
import {isSetupBlocker,setupPill,setupCountText,locationSentence,passBlocker,lastPassLine} from './review/panel-status.mjs';
import recorded from '../../runner/agent/fixtures/recorded/recorded-results.json';
const app=document.getElementById('app');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let customerConfirmation=null,customerAttempted=false;
// "Ask for more runs": whether its box is open, and whether a run was just refused for lack of free runs.
let askMoreOpen=false,runsRefused=false;
let state,busy=false,editing=false,dirty=false,acknowledged=false,reapproving=false,notice='',noticeIsError=false,evidence=null,external=null,previewInput='';
// Where the panel is shown (project, app). Used only to link to the release board.
let panelContext=null;
// While a run is in progress the panel asks for its result on a timer. No other state polls.
let pollTimer=null,polling=false;
const POLL_MS=12000;
// AI draft checks: after "Draft checks with AI" the panel asks for the draft's status every 4 seconds, for at most 3 minutes.
// aiRun is null, {phase:'pending',until} or {phase:'failed',reason}. Nothing else polls for drafts.
let aiRun=null,aiTimer=null,aiPolling=false;
const AI_POLL_MS=4000,AI_WAIT_MS=180000;
// Editor state lives here, not in the DOM, so a re-render never loses what the person chose.
let ed=null;
const lines=s=>String(s??'').split('\n').map(x=>x.trim()).filter(Boolean);
const plural=(n,word)=>`${n} ${word}${n===1?'':'s'}`;
const when=ts=>{const d=new Date(ts);return Number.isFinite(d.getTime())?d.toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'}):'';};
const clock=ts=>{const d=new Date(ts);return Number.isFinite(d.getTime())?d.toLocaleTimeString(undefined,{timeStyle:'short'}):'';};
const day=ts=>{const d=new Date(ts);return Number.isFinite(d.getTime())?d.toLocaleDateString(undefined,{dateStyle:'medium'}):'';};
const MAX_CHECKS=12;

const TICK=`<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 7.5l3 3 6-6.5"/></svg>`;

// "Try it on ReadyCheck’s demo store" fills in checks for ReadyCheck's demo catalogue (review/check-shapes.mjs).
const SAMPLE_CRITERIA=EXAMPLE_CHECKS;
// The quick page check cannot be started in this release. Its saved results stay readable.
const QUICK_CHECK_AVAILABLE=false;
const BUILDER_KINDS=[['SEE','Page shows text'],['CLICK_THEN_SEE','Click something'],['FILL_THEN_SEE','Type something'],['CLICK_THEN_NO_LONGER_SEE','Click hides text'],['CLICK_THEN_STILL_SEE','Click keeps text']];
// [key, visible label, example placeholder, muted suffix]. The starting text is required by the check grammar, so it comes first.
const BUILDER_FIELDS={
 SEE:[['text','The page shows','e.g. 3 products']],
 CLICK_THEN_SEE:[['before','Starting from the page showing','e.g. 3 products'],['control','When I click','e.g. Add to cart'],['after','the page shows','e.g. Cart (1)']],
 FILL_THEN_SEE:[['before','Starting from the page showing','e.g. Total $80.00'],['value','Type','e.g. SAVE10'],['field','into the field','e.g. Promo code'],['after','the page shows','e.g. Code ready: SAVE10']],
 // The text must be on the starting page too. The fill versions can be typed as sentences.
 CLICK_THEN_NO_LONGER_SEE:[['before','Starting from the page showing','e.g. 3 products'],['control','When I click','e.g. Available only'],['after','the page no longer shows','e.g. Camp Mug']],
 CLICK_THEN_STILL_SEE:[['before','Starting from the page showing','e.g. 3 products'],['control','When I click','e.g. Available only'],['after','the page still shows','e.g. Trail Backpack']]
};

// The server's clock, as of its last answer, plus the time since: approval expiry is judged on server time, never on this browser's clock.
let clockSkew=0;const serverNow=()=>Date.now()+clockSkew;
async function call(name,payload={}){const r=await invoke('review.'+name,payload);if(!r.ok)throw Error(r.error);const at=Date.parse(r.data?.readiness?.checkedAt??r.data?.state?.readiness?.checkedAt);if(Number.isFinite(at))clockSkew=at-Date.now();return r.data;}

// ---- Editor state ----
function addRow(text,source,agent='',from=''){
 const t=String(text??'').trim();
 if(!t||ed.rows.some(r=>r.text===t))return false;
 ed.rows.push({id:++ed.seq,text:t,keep:true,source,agent,from});
 return true;
}
function agentName(a){return typeof a?.agent==='string'&&a.agent.trim()?a.agent.trim().slice(0,60):'';}
function agentChecks(s){
 const a=s?.agentSuggestion;
 if(!a||typeof a!=='object'||!Array.isArray(a.checks)||a.stale===true)return [];
 return a.checks.slice(0,MAX_CHECKS).map(suggestionSentence).filter(Boolean);
}
function mergeAgent(s){
 const a=s?.agentSuggestion;
 if(!a||typeof a!=='object'||!Array.isArray(a.checks))return;
 const ai=isAiDraft(a);
 if(a.stale===true){ed.agentNote=ai?AI_STALE:'An agent suggested checks for an older version of this ticket text, so they are not shown.';return;}
 // Which suggestion the person is looking at. Only this one is dismissed after a save.
 ed.agentAt=typeof a.at==='string'?a.at:null;
 if(mergeAgentRows(ed.rows,agentChecks(s),agentName(a),()=>++ed.seq))ed.agentShown=true;
 if(!ai)return;
 // An AI draft: each check says which ticket line it is for; what Claude could not draft is listed apart.
 for(const c of a.checks.slice(0,MAX_CHECKS)){const t=suggestionSentence(c),row=ed.rows.find(r=>r.text===t);if(row){row.ai=true;row.agent=agentName(a);if(typeof c.source==='string'&&c.source.trim())row.criterion=c.source.trim();}}
 const asked=Array.isArray(a.openQuestions)?a.openQuestions.filter(q=>typeof q==='string'&&q.trim()).slice(0,8):[];
 ed.unsure=asked.map(q=>({id:++ed.seq,text:q.trim(),check:''}));
 ed.aiShown=ed.rows.some(r=>r.ai)||ed.unsure.length>0;
 // Saving decides on the whole draft, so it is dismissed then, as an agent's suggestion is.
 if(ed.aiShown)ed.agentShown=true;
}
const aiRowsShown=()=>Boolean(ed?.rows.some(r=>r.ai&&!r.hidden));
function newEditor(s){
 const m=s.current?.mission;
 ed={rows:[],seq:0,ownWords:false,ownText:'',assumptions:(m?.assumptions??[]).join('\n'),questions:(m?.questions??[]).join('\n'),kind:'SEE',vals:{},activeField:'',builderError:'',ticketNote:'',agentNote:'',agentShown:false,agentAt:null,drafted:false,askAgent:false,criteria:[],criteriaCut:false,fromCriterion:null,unsure:[],aiShown:false,lastSuggest:null};
 // Criteria saved as not covered come back as open rows, so they can still be turned into checks.
 for(const t of notCoveredOf(s.current))ed.criteria.push({id:++ed.seq,text:t,check:''});
 for(const c of m?.criteria??[])addRow(c,'saved');
 mergeAgent(s);
 return ed;
}
function applySuggestion(d){
 const fromTicket=Array.isArray(d?.criteria)?d.criteria:[];
 // The backend may also say which ticket line each drafted check came from.
 const lineOf=i=>Array.isArray(d?.sources)&&typeof d.sources[i]==='string'?d.sources[i]:'';
 ed.rows=[];ed.ownWords=false;ed.ownText='';ed.agentShown=false;ed.agentAt=null;ed.agentNote='';ed.unsure=[];ed.aiShown=false;ed.lastSuggest=d;
 for(const [i,c] of fromTicket.entries())addRow(c,'ticket','',lineOf(i));
 mergeAgent(state);
 // Ticket lines kept as prose are never pre-ticked: a browser run has nothing exact to confirm in them.
 // With an agent's suggestions, or with no exact check at all, they are not listed either; they come
 // back, as written, when the person chooses to write checks in their own words.
 // This applies to a ticket with nothing saved yet. Editing a saved version is unchanged.
 // An AI draft is reviewed beside the ticket's criteria, so each criterion shows whether a drafted check covers it.
 const aiDraft=isAiDraft(state.agentSuggestion)&&agentChecks(state).length>0;
 const unsaved=!state.current?.mission,suggested=agentChecks(state).length>0&&!aiDraft;
 ed.askAgent=unsaved&&fromTicket.length>0&&!hasRunnerReady(fromTicket)&&!suggested&&!aiDraft;
 // Acceptance criteria in plain words are listed on their own, each with "Make this a check".
 // Only on a ticket with nothing saved and nothing suggested by an agent.
 const plain=unsaved&&!suggested&&Array.isArray(d?.ticketCriteria)?d.ticketCriteria.filter(t=>typeof t==='string'&&t.trim()).slice(0,MAX_CHECKS):[];
 // Editing a saved version keeps the criteria it was saved with.
 if(unsaved){ed.criteria=plain.map(t=>({id:++ed.seq,text:t,check:''}));ed.criteriaCut=plain.length>0&&d?.ticketCriteriaCut===true;}
 ed.fromCriterion=null;
 if(unsaved)for(const r of ed.rows)if(r.source==='ticket'&&ownWords(r.text)&&!r.ai){r.keep=false;r.optional=true;r.hidden=suggested||aiDraft||ed.askAgent||plain.includes(r.text);}
 ed.drafted=true;
 ed.ticketNote=fromTicket.length?'':'The ticket has no description to draft checks from.';
 // A question is only carried over together with drafted checks. On an empty ticket it would block approval for no reason.
 if(fromTicket.length&&!lines(ed.questions).length&&Array.isArray(d?.questions))ed.questions=d.questions.join('\n');
}
const shownRows=()=>ed.rows.filter(r=>!r.hidden);
// A criterion counts as converted while the check made from it is still kept.
const kept=text=>ed.ownWords?lines(ed.ownText).includes(text):ed.rows.some(r=>r.text===text&&r.keep);
// Ticket lines compared loosely: the AI draft names its line after the same clean-up the ticket drafter does.
const sameLine=(a,b)=>{const n=v=>String(v??'').replace(/[\u201C\u201D]/g,'"').replace(/\s+/g,' ').trim().toLowerCase();return n(a)===n(b);};
// Or, for a ticket criterion, while a kept AI-drafted check names it as its source.
const criterionDone=c=>Boolean(c.check&&kept(c.check))||ed.rows.some(r=>r.ai&&r.criterion&&sameLine(r.criterion,c.text)&&kept(r.text));
const openCriteria=()=>(ed?.criteria??[]).filter(c=>!criterionDone(c));
function keptChecks(){return ed.ownWords?lines(ed.ownText):ed.rows.filter(r=>r.keep).map(r=>r.text);}
// A prose ticket with nothing suggested: the person writes the first check with the picker.
const coldStart=()=>Boolean(ed?.askAgent&&!ed.ownWords);
// Header for the editor of a ticket with nothing saved. It counts only what would be saved now.
function draftHead(){
 const rows=shownRows(),k=keptChecks().length;
 const aiRows=rows.filter(r=>r.ai);
 if(aiRows.length&&!ed.ownWords){
  const open=openCriteria().length;
  return {pill:['Draft','neutral'],title:!k?'No checks are ticked':`Claude drafted ${plural(aiRows.length,'check')} for you`,sub:`From the ticket and your preview page. Untick any that are wrong. ${open?openCriteriaHead(open):'Nothing runs until you approve.'}`};
 }
 if(ed.askAgent){
  if(ed.ownWords)return {pill:['Draft','neutral'],title:'Write checks in your own words',sub:'One check per line. Put the exact words from the page in quotes, or the browser has nothing to click or look for.'};
  if(!k){const browserable=ed.criteria.filter(c=>!needsPerson(c.text)).length;
  if(ed.criteria.length&&!browserable)return {pill:['No checks','neutral'],title:'This ticket is for a person to test',sub:'Its acceptance criteria ask for testing a browser check cannot confirm. You can still add a check below if part of it shows on the page.'};
  return {pill:['No checks','neutral'],title:'Write the first check for this ticket',sub:browserable?criteriaIntro(browserable):'This ticket has no exact text to check yet. Say what the page should show. It takes about 10 seconds.'};}
  return {pill:['Draft','neutral'],title:`${plural(k,'check')} ready to save`,sub:'Add more, or save now. Nothing runs until you approve the checks.'};
 }
 if(rows.length||ed.ownWords&&k){
  const loose=rows.some(r=>r.optional&&ownWords(r.text));
  // Heading and origin from the kept rows' own sources (execution/presentation.mjs draftOrigin); with none kept, from the rows shown.
  const keptRows=ed.rows.filter(r=>r.keep),o=draftOrigin(keptRows.length?keptRows:rows);
  const untick=o.mine?'Untick any you no longer want.':'Untick any that are wrong.';
  return {pill:['Draft','neutral'],title:!k?'No checks are ticked':ed.ownWords?`${plural(k,'check')} in your own words`:o.title,
   sub:loose?`${o.lead} ${untick} Lines with no exact text to look for are left unticked.`.trim()
    :`${o.lead} ${untick} ${openCriteria().length?openCriteriaHead(openCriteria().length):rows.some(r=>ownWords(r.text))?'Lines with no quoted text are kept as written.':o.mine?'Nothing runs until you approve.':'No typing needed.'}`.trim()};
 }
 return {pill:['No checks','neutral'],title:'No checks yet',sub:`${ed.ticketNote||'Nothing has been saved for this ticket.'} Add a check below by picking what the page should show.`};
}
function draft(){return {criteria:keptChecks(),assumptions:lines(ed.assumptions),questions:lines(ed.questions)};}
function saveProblem(s){
 const n=keptChecks().length;
 if(!s.canEdit)return 'You need the Edit Issues permission on this ticket to save checks.';
 if(n<1)return 'Keep or add at least one check.';
 if(n>MAX_CHECKS)return `You can save up to ${MAX_CHECKS} checks. Untick some.`;
 return '';
}

function defaultUrlFor(s){
 return previewInput
  ||s.linkedContext?.previews?.[0]?.url
  ||s.projectConfig?.defaultPreviewUrl
  ||'';
}
// An address the panel may open in a new tab: a *.vercel.app address or, when any public site may be checked,
// an address on exactly the project's saved preview site. Always https, never with credentials.
function safePreviewUrl(raw){
 try{
  const u=new URL(String(raw??''));
  if(u.protocol!=='https:'||u.username||u.password)return '';
  if(u.hostname.endsWith('.vercel.app'))return u.href;
  if(state?.anyHost!==true)return '';
  const saved=new URL(String(state.projectConfig?.defaultPreviewUrl??''));
  if(saved.protocol==='https:'&&!saved.username&&!saved.password&&u.origin===saved.origin)return u.href;
 }catch{}
 return '';
}
// The build name the site's marker file gave, if any, beside the build fingerprint.
const buildName=j=>j?.buildLabel?` (${String(j.buildLabel).slice(0,64)})`:'';
function shortUrl(raw){
 try{const u=new URL(String(raw??''));const h=u.hostname.length>34?u.hostname.slice(0,20)+'…'+u.hostname.slice(-11):u.hostname;return h+(u.pathname.length>1?u.pathname:'');}catch{return String(raw??'');}
}
const OWN_EVIDENCE={VERDICT_ONLY:'pass or fail for each check, nothing from the page.',REDACTED_LINES:'short evidence lines with emails, long numbers and tokens hidden.',FULL:'full evidence lines.'};
const hostOf=raw=>{try{return new URL(String(raw??'')).hostname;}catch{return '';}};
// The release board is this app's project page. Its address is built from where the panel is shown.
function boardUrl(){
 const app=/extension\/([0-9a-f-]{36})\/([0-9a-f-]{36})\//i.exec(String(panelContext?.localId??'')),project=panelContext?.extension?.project;
 const area={software:'software',business:'core',service_desk:'servicedesk'}[project?.type];
 if(!app||!area||!/^[A-Z][A-Z0-9_]{0,19}$/.test(String(project?.key??'')))return '';
 return `/jira/${area}/projects/${project.key}/apps/${app[1]}/${app[2]}`;
}
const MODE_WORDS={BROWSER_AGENT:'ReadyCheck\u2019s browser',SCRIPTED_BROWSER:'a scripted browser',REVIEW_ONLY:'review only, with no runs'};
const pill=(text,tone='neutral')=>`<span class="pill pill-${tone}">${esc(text)}</span>`;
const ownTag=c=>ownWords(c)?pill(OWN_WORDS_TAG,'neutral'):'';
const resultPill=v=>pill(resultLabel(v),resultTone(v));
const verdictOf=j=>j?.result?.verdict??j?.status;
const MOVED_TEXT='Where these checks run changed after they were approved. Approve again to run.';
const EXPIRED_TEXT=`This approval is more than ${APPROVAL_HOURS} hours old. Approvals last ${APPROVAL_HOURS} hours so an old approval cannot start a run later. Approve again to run; the checks and this result stay as they are.`;
// Raw browser errors never reach the panel; each stop reason gets one "What to do" line (execution/advice.mjs).
const shownReason=r=>plainLine(r);
const adviceHtml=(reason,ev=[])=>{const a=adviceFor(reason)??adviceFor((Array.isArray(ev)?ev:[]).find(v=>typeof v==='string'&&v.startsWith('Execution stopped'))??'')??(isTechnicalReason(reason)?adviceFor('Execution stopped'):null);/* no advice when the message already ends with the same instruction */return a&&!String(reason??'').includes(a.next.split('. ').at(-1))?`<p class="rc-advice"><strong>What to do:</strong> ${esc(a.next)}</p>`:'';};
// A run's saved reason and "Execution stopped" lines, in the runner's own words, folded away under "Technical details".
// Raw browser errors and our own limits stay in plain words here too (plainLine).
function technicalHtml(reason,ev=[],id=''){
 const items=[technicalDetail(reason),...(Array.isArray(ev)?ev:[]).filter(isStopLine).map(plainLine)].filter(Boolean);
 const seen=new Set(),list=items.filter(t=>{const k=t.replace(/^Execution stopped: /,'');if(seen.has(k))return false;seen.add(k);return true;});
 return list.length?`<details class="rc-fold rc-tech"${id?` id="${esc(id)}"`:''}><summary>Technical details</summary><ul class="rc-plain">${list.map(t=>'<li>'+esc(t)+'</li>').join('')}</ul></details>`:'';
}
// Saved evidence lines in plain words, without the runner's "Execution stopped" lines (those go under "Technical details").
const shownEvidence=ev=>(Array.isArray(ev)?ev:[]).filter(v=>!isStopLine(v)).map(v=>plainLine(evidenceLine(v)));
const runReason=j=>resultReason(j.result)!=null?resultSummary(resultReason(j.result)):(j.status==='INCONCLUSIVE'?(j.stopped==='RUNNER_REVOKED'?'The runner was disconnected or replaced before it reported back. Pair a runner, then run again.':j.location==='OWN_RUNNER'?'Your runner did not report back within 30 minutes. It was not retried.':'The run did not report back within 15 minutes. It was not retried.'):j.status==='RUNNING'?'The run has started. The result has not arrived yet.':'');
// The run for the approved checks as they are now, if it has not finished.
function runningJob(s){
 const m=s?.current?.mission,jobs=Array.isArray(s?.execution?.jobs)?s.execution.jobs:[];
 if(s?.status!=='APPROVED'||!m)return null;
 const j=jobs.slice().reverse().find(j=>j.missionVersion===m.version&&j.approvalRevision===s.revision)??null;
 return j&&verdictOf(j)==='RUNNING'?j:null;
}

function checkList(criteria){
 return `<ol class="rc-list">${criteria.map((c,i)=>`<li><span class="rc-num" aria-hidden="true">${i+1}</span><span class="rc-grow" title="${esc(c)}">${esc(friendlyCheck(c))}</span>${ownTag(c)}</li>`).join('')}</ol>`;
}
function stepsHtml(steps){
 return `<ol class="rc-steps" aria-label="Progress">${steps.map((st,i)=>`<li class="rc-step ${st.state==='done'?'is-done':st.state==='current'?'is-current':''}" ${st.state==='current'?'aria-current="step"':''}>
  <span class="rc-dot" aria-hidden="true">${st.state==='done'?TICK:i+1}</span>
  <span class="rc-step-text"><span class="rc-step-title">${esc(st.title)}${st.state==='done'?'<span class="sr-only"> (done)</span>':''}</span><span class="rc-step-sub">${esc(st.sub)}</span></span>
 </li>`).join('')}</ol>`;
}
function runCard(j,versionOf,isCurrent){
 const ev=Array.isArray(j.result?.evidence)?j.result.evidence:[];
 const preview=safePreviewUrl(j.previewUrl);
 const dur=j.result?.completedAt?durationText(j.startedAt,j.result.completedAt):'';
 const ts=j.result?.completedAt??j.startedAt;
 const reason=runReason(j);
 return `<article class="rc-run">
  <div class="rc-run-head">${resultPill(verdictOf(j))}<strong>Version ${esc(versionOf(j.approvalRevision))}</strong><span class="muted">${esc([when(ts),dur?'took '+dur:'',checkedByText(j)].filter(Boolean).join(' · '))}</span></div>
  ${reason?`<p>${esc(plainReason(reason))}</p>`:''}${reason||ev.length?adviceHtml(reason,ev):''}
  ${(lines=>lines.length?`<ul class="rc-plain">${lines.map(v=>`<li>${esc(v)}</li>`).join('')}</ul>`:'')(shownEvidence(ev))}
  ${technicalHtml(reason,ev)}
  <p class="muted">${isCurrent?'For the current checks.':'For an earlier version. It does not count for the current checks.'}${j.build?` Tested build ${esc(String(j.build).slice(0,10)+buildName(j))}.`:''}${j.slot?` Run ${esc(j.slot)}.`:''} ${preview?`<button class="link" data-open="${esc(preview)}">Open the tested preview</button>`:''}</p>
 </article>`;
}

function render(){
 const s=state,m=s.current?.mission;
 const execution=s.execution&&typeof s.execution==='object'?s.execution:{enabled:false,jobs:[]};
 const jobs=Array.isArray(execution.jobs)?execution.jobs:[];
 const history=Array.isArray(s.history)?s.history:[];
 const editor=editing||s.status==='EMPTY'||!m;
 if(editor&&!ed)newEditor(s);
 if(!editor)ed=null;
 // The version number comes from the backend. `s.revision` is only the token sent back when saving or approving.
 const versionOf=rev=>rev===s.revision&&Number.isInteger(s.checksVersion)?s.checksVersion:Array.isArray(s.checksVersions)&&Number.isInteger(s.checksVersions[rev-1])?s.checksVersions[rev-1]:checksVersion(history,rev);
 const V=versionOf(s.revision),nextV=V+1;
 const n=m?.criteria.length??0;
 const approved=s.status==='APPROVED';
 const isCurrent=j=>approved&&j.missionVersion===m?.version&&j.approvalRevision===s.revision;
 const ordered=jobs.slice().reverse();
 const currentRun=editor?null:ordered.find(isCurrent)??null;
 const verdict=verdictOf(currentRun);
 const hasResult=Boolean(currentRun)&&verdict!=='RUNNING';
 const perCheck=hasResult?perCheckResults(m.criteria,currentRun.result?.evidence):null;
 // Not confirmed only because of how the checks are written: the next step is to edit them, not the preview.
 const checkSide=hasResult&&checkSideOnly(verdict,perCheck);
 const olderRuns=ordered.filter(j=>j!==currentRun);
 const approver=s.current?.actor===s.viewer?'you':'a Jira reviewer';
 // Known before the click: the backend will refuse to start a run on an approval older than 24 hours (server time),
 // or one given before the project's run target settings last changed, in any mode. Same rule as admission and re-approval.
 const lapse=approved&&!editor?approvalLapse({at:s.current?.at,target:{changedAt:s.runTargetChangedAt??s.ownRunner?.changedAt},now:serverNow()}):{};
 const moved=lapse.moved===true,expired=lapse.expired===true||moved;
 if(expired)customerConfirmation=null;

 // Run availability comes only from the backend.
 const customer=s.customerExecutionAvailable===true,judge=s.judgeRequestAvailable===true;
 const allowance=s.customerAllowance&&typeof s.customerAllowance==='object'?s.customerAllowance:null;
 // Set only when this project runs checks on the customer's own runner.
 const own=s.ownRunner?.executionMode==='OWN_RUNNER'?s.ownRunner:null;
 const targetUrl=own?own.targetUrl:s.projectConfig?.defaultPreviewUrl||'';
 const targetHost=hostOf(targetUrl);
 const effectiveExternal=s.readiness?.path==='CUSTOMER'?null:external;
 const setupRows=s.readiness?[...s.readiness.rows.map(r=>r.id==='preview'&&effectiveExternal?effectiveExternal.preview:r),...(effectiveExternal?[effectiveExternal.github]:[])]:[];
 const blockers=setupRows.filter(r=>r.status==='blocked');
 // Setup is shown outside "Setup and details" only when it stands between approved checks and a run.
 const setupBlockers=blockers.filter(isSetupBlocker);
 const setupBlocksRun=approved&&!editor&&setupBlockers.length>0;
 // Why a run cannot start, if it cannot: one true reason (execution/presentation.mjs runBlock).
 const onCustomerPath=s.readiness?.path==='CUSTOMER';
 // Path CUSTOMER covers both ReadyCheck’s browser and your own runner: the sentence follows the actual mode.
 const whereLine=locationSentence(s.readiness?.location??(own?'OWN_RUNNER':onCustomerPath?'HOSTED':''));
 const runsRemaining=allowance?.remaining??0;
 const block=runBlock({judge,customer,allowance,customerPath:onCustomerPath,setupBlockers,boardLink:Boolean(boardUrl()),dayText:ts=>day(ts)||ts});
 // What stops a run now, if anything. A passed result keeps its green headline only when this is null.
 const stopNow=approved&&!editor?passBlocker({expired,moved,setupBlockers,block,qaStatus:s.readiness?.qaStatus}):null;
 // The single line under a Run button that can be pressed.
 const allowanceLine=own?'':allowanceLineOf({judge,customer,allowance,execution}); // Runs on your own runner do not use the site's run allowance.
 // An offline runner does not block the button: a run waits up to 30 minutes for it. The warning sits under the button.
 const ownOffline=own?setupRows.find(r=>r.id==='own-runner'&&r.status==='offline'):null;
 const offlineHtml=ownOffline?`<p class="rc-hint" id="run-runner-offline">${esc(ownOffline.detail)} ${esc(ownOffline.next)}</p>`:'';
 // Shown with 2 or fewer free runs left, or after a refusal for lack of runs. It opens a box here; it sends nothing.
 const more=customer||!judge?askForMore({allowance,own:Boolean(own),refused:runsRefused}):null;
 const moreHtml=more?`<p class="muted" id="more-runs">Need more runs? <button class="link" id="ask-more" aria-expanded="${askMoreOpen}">Ask for more</button></p>${askMoreOpen?`
   <div class="rc-pairing" role="region" aria-label="Ask for more runs">
    <p>${esc(MORE_RUNS_NOTE)}</p>
    <p class="source">${esc(more.email)}</p>
    <p class="source" id="ask-more-text">${esc(more.body)}</p>
    <div class="actions"><button id="copy-ask-more">Copy request</button><button id="email-ask-more">Open email</button></div>
   </div>`:''}`:'';
 // Admission refuses a second run of the same checks on the same preview build. The panel
 // cannot see the preview's current build, so it says which build already has a run.
 const sameChecksRun=m?ordered.find(j=>j.jobKind==='CUSTOMER'&&j.missionVersion===m.version&&j.build)??null:null;
 const buildOf=j=>String(j?.build??'').slice(0,10)+buildName(j);
 // Mirrors the admission rule: a run that stopped before any check, or never reported back, may run again on the same build.
 const provedNothing=(run,verdict)=>{if(verdict!=='INCONCLUSIVE')return false;const ev=run?.result?.evidence;return !Array.isArray(ev)||!ev.length||ev.every(e=>typeof e==='string'&&e.startsWith('Execution stopped'));};
 // These checks already ran on the last known build (hosted runs only). A run on that build is refused and uses no run.
 const repeatJob=!own&&sameChecksRun&&!provedNothing(sameChecksRun,verdictOf(sameChecksRun))?sameChecksRun:null;
 const instantList=s.instantChecks??[];
 const latestInstant=instantList.slice().reverse().find(r=>r.missionVersion===m?.version&&r.approvalRevision===s.revision)??null;
 const olderInstant=instantList.filter(r=>r!==latestInstant);
 const quickCount=m?previewPlan(m.criteria).filter(c=>c.kind!=='BROWSER_REQUIRED').length:0;
 // Shown only when it can be started and would answer at least one check; saved results stay readable.
 const quickUsable=QUICK_CHECK_AVAILABLE&&quickCount>0;
 const urlValue=defaultUrlFor(s);
 const ctx={previews:[],pullRequests:[],specs:[],...(s.linkedContext??{})};
 const pendingAgent=editor?[]:agentChecks(s).filter(c=>!m.criteria.includes(c));
 const staleAgent=!editor&&s.agentSuggestion?.stale===true;

 // ---- Header: where the person is ----
 // The version number is small print: it appears in the steps, on results and in the history.
 let head;
 if(editor){
  if(m)head={pill:['Editing','neutral'],title:s.status==='STALE'?'Review the checks against the new ticket text':'Edit the checks',sub:'Saving replaces the current checks. They need a new approval before anything runs.'};
  else head=draftHead();
 }else if(s.status==='DRAFT')head={pill:['Needs approval','warn'],title:n===1?'1 check is waiting for your approval':`${n} checks are waiting for your approval`,sub:'Nothing runs until someone approves these exact checks.'};
 else if(s.status==='NEEDS_CLARIFICATION')head={pill:['Questions open','warn'],title:'Answer the open questions before approving',sub:`The checks were saved with ${plural(m.questions.length,'open question')}. Answer or remove them, then save again.`};
 else if(s.status==='MODE_CHANGED'){
  // Say what changed when both values are known; otherwise the general sentence.
  const nowMode=MODE_WORDS[execution.mode],thenMode=s.current?.executionMode;
  const what=nowMode&&execution.mode!==thenMode?`Browser checks were switched to ${nowMode} after ${approver==='you'?'you':'they were'} approved.`:'The way browser checks are run on this site changed after the approval.';
  head={pill:['Needs approval','warn'],title:'These checks need approving again',sub:`${what} The checks are the same. Approve them again to allow a run.`};
 }else if(s.status==='STALE'){
  const wasApproved=s.current?.type==='APPROVED';
  head={pill:['Out of date','warn'],title:'The ticket changed, so the checks need a new look',sub:`${s.staleNotice?.detectedAt?'Edited '+when(s.staleNotice.detectedAt):'The ticket was edited'}. ${wasApproved?'The earlier approval and result stay in the history but no longer count for the new ticket text.':'The earlier checks stay in the history but no longer match the new ticket text.'}`};
 }else if(!currentRun&&expired)head={pill:['Approve again','warn'],title:moved?'Where checks run changed \u2014 approve again to run':'Approval expired \u2014 approve again to run',sub:moved?'Where these checks run changed after they were approved. The checks have not changed.':`Approvals last ${APPROVAL_HOURS} hours so a run always matches what someone recently read. The checks have not changed.`};
 else if(!currentRun)head=repeatJob?{pill:['Approved','info'],title:'Approved. Runs after a new build',sub:`These checks already ran on build ${buildOf(repeatJob)}. A run on the same build is refused and uses no run. Approved by ${approver} on ${when(s.current.at)}.`}
  :{pill:['Approved','info'],title:'Approved. Ready to run in a browser',sub:`Approved by ${approver} on ${when(s.current.at)}.`};
 else if(!hasResult)head={pill:['Running','info'],title:'The browser check is running',sub:RUNNING_NOTE};
 else{
  const ts=currentRun.result?.completedAt??currentRun.startedAt,dur=currentRun.result?.completedAt?durationText(currentRun.startedAt,currentRun.result.completedAt):'';
  const counted=perCheck?resultCounts(perCheck):'';
  const title=verdict==='PASSED'?`All ${plural(n,'check')} passed`.replace('All 1 check','The 1 check')
   :counted?counted.charAt(0).toUpperCase()+counted.slice(1)
   :verdict==='FAILED'?'The browser check failed'
   :verdict==='BLOCKED'?'The browser check was blocked'
   :'The browser check could not be confirmed';
  if(verdict==='PASSED'&&stopNow)head={pill:[stopNow.pill,'warn'],title:stopNow.title,sub:`${lastPassLine({n,dayText:day(ts),build:currentRun.build?buildOf(currentRun):''})} ${stopNow.why}`.trim()};
  else head={pill:[resultLabel(verdict),resultTone(verdict)],title,sub:[`Version ${V}`,`run ${when(ts)}`,dur?`took ${dur}`:''].filter(Boolean).join(' · ')};
 }

 // ---- Steps: always the same three ----
 const steps=[
  editor?{state:'current',title:'Write checks',sub:'You are here'}
   :s.status==='STALE'?{state:'current',title:'Write checks',sub:'Review checks against the new ticket text'}
   :s.status==='NEEDS_CLARIFICATION'?{state:'current',title:'Write checks',sub:'Answer the open questions'}
   :{state:'done',title:'Write checks',sub:`${plural(n,'check')}, version ${V}`},
  editor||s.status==='NEEDS_CLARIFICATION'?{state:'',title:'Approve',sub:'Next'}
   :s.status==='STALE'?{state:'',title:'Approve',sub:'Needs a new approval'}
   :approved&&expired&&!currentRun?{state:'current',title:'Approve',sub:'Approve again'}
   :approved?{state:'done',title:'Approve',sub:`By ${approver}, ${day(s.current.at)}`}
   :{state:'current',title:'Approve',sub:'You are here'},
  !approved||editor||(expired&&!currentRun)?{state:'',title:'Run in a browser',sub:'After approval'}
   :!currentRun?{state:'current',title:'Run in a browser',sub:'You are here'}
   :!hasResult?{state:'current',title:'Run in a browser',sub:'Running now'}
   :verdict==='PASSED'?{state:'done',title:'Run in a browser',sub:`Passed ${day(currentRun.result?.completedAt??currentRun.startedAt)}`}
   :{state:'current',title:'Run in a browser',sub:resultLabel(verdict)}
 ];

 // ---- Body pieces ----
 const candidates=editor?quotedCandidates([s.issue?.title,s.issue?.description,...ed.rows.map(r=>r.text),...lines(ed.ownText)]):[];
 // Starting-state texts already seen in saved/drafted See checks so users never have to retype "Starting from".
 const startCandidates=editor?ed.rows.map(r=>{const m=/^See "([^"\n]+)"[.!]?$/i.exec(r.text);return m?m[1]:'';}).filter((v,i,a)=>v&&a.indexOf(v)===i).slice(0,6):[];
 const tagFor=r=>r.ai?`<span class="pill pill-agent" title="${esc(agentTag(r.agent))}">${esc(AI_TAG)}</span>`:r.source==='agent'?pill(agentTag(r.agent),'agent'):r.source==='ticket'?`<span class="pill pill-neutral"${r.from&&r.from!==r.text?` title="${esc('Ticket line: '+r.from)}"`:''}>From the ticket</span>`:r.source==='saved'?pill('Saved','neutral'):r.source==='example'?pill('Example','neutral'):pill('Added by you','info');
 const problem=editor?saveProblem(s):'';
 const keptCount=editor?keptChecks().length:0;

 // Jira-to-browser trust chain: shows live ticket -> human approval -> real browser proof.
 const trustChainHtml=()=>{
  if(editor||!m)return '';
  const stale=s.status==='STALE';
  // Checks from ReadyCheck's demo store never read as matched with this ticket.
  const {text:ticketTxt,cls:ticketCls}=ticketStep({stale,examples:checksFromExamples(s.current),partly:notCoveredOf(s.current).length>0,ai:checksFromAi(s.current)});
  const apprCls=stale||expired?'is-warn':approved?'is-ok':'is-info';
  const apprTxt=stale?'Approval out of date':moved?`Approved v${V} · where checks run changed`:expired?`Approved v${V} · lapsed after ${APPROVAL_HOURS} h`:approved?`Approved v${V}`:`Draft v${V} (needs approval)`;
  const runCls=stale?'is-warn':!currentRun?'':!hasResult?'is-info':verdict==='PASSED'?'is-ok':verdict==='FAILED'||verdict==='BLOCKED'?'is-fail':'is-warn';
  const runTxt=stale?'Result invalidated':!currentRun?'Awaiting browser run':!hasResult?'Browser running':verdict==='PASSED'?`Browser passed${currentRun.build?' · '+buildOf(currentRun):''}`:`Browser: ${resultLabel(verdict)}`;
  return `<div class="rc-chain" aria-label="Verification chain">
   <span class="rc-chain-node${ticketCls?' '+ticketCls:''}">${esc(ticketTxt)}</span>
   <span class="rc-chain-arrow" aria-hidden="true">→</span>
   <span class="rc-chain-node ${apprCls}">${esc(apprTxt)}</span>
   <span class="rc-chain-arrow" aria-hidden="true">→</span>
   <span class="rc-chain-node ${runCls}">${esc(runTxt)}</span>
  </div>`;
 };

 const shown=editor?shownRows():[];
 const cold=editor&&coldStart();
 // Nothing to save yet on a prose ticket: the Save button waits for the first check.
 const saveHidden=()=>ed.askAgent&&keptChecks().length===0;
 const checksHeading=`<h2 id="rc-checks-h">What should be true on the preview</h2>${targetHost&&safePreviewUrl(targetUrl)?`<button class="link rc-host" data-open="${esc(safePreviewUrl(targetUrl))}" title="Open the preview in a new tab">${esc(targetHost)}</button>`:targetHost?`<span class="rc-host">${esc(targetHost)}</span>`:''}`;
 const sampleButton=asLink=>`<button ${asLink?'class="link" ':''}id="load-sample" aria-describedby="sample-note" ${busy?'disabled':''}>${esc(EXAMPLES_BUTTON)}</button>`;
 const sampleNote=`<span class="muted" id="sample-note">${esc(EXAMPLES_NOTE)}</span>`;
 // Visible, but second to the picker: the person can always write the first check themselves.
 const askHtml=()=>`
  <details class="rc-fold rc-fold-box rc-ask" id="rc-ask">
   <summary>Have a coding agent? Let it suggest checks</summary>
   <textarea id="agent-prompt" class="rc-prompt" readonly rows="2" aria-label="Prompt for your coding agent" aria-describedby="rc-ask-note">${esc(agentPrompt(s.issue?.key,MAX_CHECKS))}</textarea>
   <div class="actions">
    <button id="copy-prompt" ${busy?'disabled':''}>Copy prompt</button>
    <button id="check-suggestions" ${busy?'disabled':''}>Check for suggestions</button>
   </div>
   <p class="muted" id="rc-ask-note">Works with a coding agent that has ReadyCheck connected, such as Claude Code or Cursor. What it suggests appears here. Nothing is saved or run until you approve it.</p>
  </details>`;
 const listHtml=()=>`
  <section aria-labelledby="rc-checks-h">
   <div class="rc-head">${checksHeading}${!ed.ownWords&&shown.length>1?`<div class="actions"><button type="button" class="link" id="toggle-all-checks" ${busy?'disabled':''}>${shown.every(r=>r.keep)?'Untick all':'Tick all'}</button></div>`:''}</div>
   ${ed.agentNote?`<p class="muted">${esc(ed.agentNote)}</p>`:''}
   ${ed.ownWords?`
    <label for="criteria">Checks, one per line</label>
    <textarea id="criteria" rows="7" maxlength="24000" placeholder='See "3 products".&#10;From "3 products", click "Available only", then see "2 products".' ${busy?'disabled':''}>${esc(ed.ownText)}</textarea>
    <p class="muted">Example: Clicking "Add to cart" shows "Cart (1)"</p>
    <p class="muted">The browser confirms a check most reliably when it names the exact text in quotes, like the examples the picker below writes.</p>
    <p><button class="link" id="use-list" ${busy?'disabled':''}>Back to the tick list</button></p>`
   :shown.length?`<ol class="rc-list rc-picklist">${shown.map((r,i)=>`<li class="${r.keep?'':'is-off'}${r.optional?' is-optional':''}">
     <input type="checkbox" id="keep-${r.id}" data-keep="${r.id}" ${r.keep?'checked':''} ${busy?'disabled':''} aria-label="Keep check ${i+1}">
     <label class="rc-grow" for="keep-${r.id}" title="${esc(r.text)}">${esc(friendlyCheck(r.text))}${r.ai&&r.criterion?`<span class="rc-obs">${esc(aiSourceLine(r.criterion))}</span>`:''}</label>
     <span class="rc-tags">${tagFor(r)}${ownTag(r.text)}</span>
    </li>`).join('')}</ol>`
   :`<p class="rc-empty">No checks in the list yet. Pick text from the ticket or add the first check below.</p>`}
   ${!ed.ownWords&&shown.some(r=>ownWords(r.text)&&!r.optional)?'<p class="muted" id="own-note">Checks written in your own words are kept exactly as written. A browser run confirms a check most reliably when it comes from the picker below.</p>':''}
  </section>`;
 // The ticket's acceptance criteria in plain words. Each one stays listed until a check is made from it.
 const criteriaHtml=()=>ed.criteria.length?`
  <section aria-labelledby="rc-crit-h">
   <h3 id="rc-crit-h">Acceptance criteria in the ticket</h3>
   <ol class="rc-list rc-crit">${ed.criteria.map((c,i)=>{const done=criterionDone(c),on=ed.fromCriterion===c.id;return `<li class="${done?'is-done':''}${on?' is-active':''}">
     <span class="rc-num" aria-hidden="true">${i+1}</span><span class="rc-grow">${esc(c.text)}</span>
     ${done?`<span class="pill pill-pass">${esc(CRITERION_DONE)}</span>`:needsPerson(c.text)?`<span class="pill pill-neutral" title="${esc(NEEDS_PERSON_NOTE)}">${esc(NEEDS_PERSON_TAG)}</span>`:`<button type="button" data-criterion="${c.id}" aria-pressed="${on}" aria-label="${esc(CRITERION_BUTTON+': '+c.text)}" ${busy?'disabled':''}>${esc(CRITERION_BUTTON)}</button>`}
    </li>`;}).join('')}</ol>
   ${ed.criteria.some(c=>!criterionDone(c)&&needsPerson(c.text))?`<p class="muted">${esc(NEEDS_PERSON_TAG)}: ${esc(NEEDS_PERSON_NOTE)}</p>`:''}
   ${ed.criteriaCut?`<p class="muted">${esc(CRITERIA_CUT)}</p>`:''}
  </section>`:'';
 const fromCriterion=editor?openItem(ed.fromCriterion):null;
 const fromUnsure=Boolean(fromCriterion&&ed.unsure.includes(fromCriterion));
 const openCount=editor?openCriteria().length:0;
 const pickerHtml=()=>`
  <section class="rc-box rc-dashed" aria-labelledby="rc-builder-h">
   <div class="rc-head">
    <h3 id="rc-builder-h">Add a check</h3>
    <div class="rc-seg" role="group" aria-label="Type of check">${BUILDER_KINDS.map(([k,label])=>`<button type="button" data-kind="${k}" aria-pressed="${ed.kind===k}" ${busy?'disabled':''}>${esc(label)}</button>`).join('')}</div>
   </div>
   <div class="rc-builder">
    ${fromCriterion?`<p class="rc-from" id="rc-from"><span class="muted">${esc(fromUnsure?AI_UNSURE_TITLE+':':CRITERION_FROM)}</span> ${esc(fromCriterion.text)} <button type="button" class="link" id="criterion-clear" ${busy?'disabled':''}>Write a different check</button></p><p class="muted rc-from-hint">${esc(CRITERION_EXACT_HINT)}${targetHost&&safePreviewUrl(targetUrl)?` <button type="button" class="link" data-open="${esc(safePreviewUrl(targetUrl))}">Open ${esc(targetHost)}</button>`:''}</p>`:''}
    ${ed.kind!=='SEE'?'<p class="muted rc-from-hint">Checks run in order on one page, so a check can start where the one before it ended.</p>':''}
    <div class="${BUILDER_FIELDS[ed.kind].length>1?'rc-builder-grid':''}">
     ${BUILDER_FIELDS[ed.kind].map(([k,label,ph])=>`<div><label class="rc-field" for="builder-${k}">${esc(label)}</label><input type="text" id="builder-${k}" data-builder="${k}" list="rc-candidates" maxlength="200" placeholder="${esc(ph)}" value="${esc(ed.vals[k]??'')}" ${busy?'disabled':''}></div>`).join('')}
    </div>
    ${ed.kind!=='SEE'&&startCandidates.length?`<div class="rc-chips-bar"><span class="rc-chips-label">Reuse starting text:</span>${startCandidates.map(c=>`<button type="button" class="rc-quick-chip is-start" data-chip-field="before" data-chip-val="${esc(c)}" title="${esc(c)}" ${busy?'disabled':''}>${esc(c)}</button>`).join('')}</div>`:''}
    ${candidates.length?`<div class="rc-chips-bar"><span class="rc-chips-label">Click to fill:</span>${candidates.slice(0,10).map(c=>`<button type="button" class="rc-quick-chip" data-chip-val="${esc(c)}" title="${esc(c)}" ${busy?'disabled':''}>${esc(c)}</button>`).join('')}</div>`:''}
    <p class="rc-preview" aria-live="polite" ${builderPreview()?'':'hidden'}>Check: <span id="builder-preview">${esc(builderPreview())}</span></p>
    <div class="actions">
     <button id="builder-add" class="${cold&&keptCount===0?'primary':''}" ${busy?'disabled':''}>Add</button>
     ${ed.ownWords?'':`<button type="button" class="link" id="own-words" ${busy?'disabled':''}>Or write checks in your own words</button>`}
    </div>
   </div>
   <datalist id="rc-candidates">${candidates.map(c=>`<option value="${esc(c)}"></option>`).join('')}</datalist>
   ${ed.builderError?`<p class="error" role="alert">${esc(ed.builderError)}</p>`:''}
  </section>`;
 // AI draft checks. Shown only when the site has them switched on (s.aiDraft is absent otherwise), to someone who
 // can edit, on a ticket with acceptance criteria, and not while a draft is already in the list.
 const ai=editor&&s.canEdit&&s.aiDraft?.enabled===true?s.aiDraft:null;
 const aiPending=aiRun?.phase==='pending';
 const aiVisible=Boolean(ai)&&(aiPending||!['EDIT','CRITERIA'].includes(ai.blocked)&&!ed.aiShown);
 const aiLeft=ai?Math.max(0,Math.min(Number(ai.leftForVersion)||0,Number(ai.leftForSite)||0)):0;
 const aiHtml=()=>aiVisible?`
  <section class="rc-box rc-ai" aria-label="AI draft checks">
   ${aiPending?`<p class="rc-lead" role="status" id="ai-pending">${esc(AI_PENDING)}</p>
   <div class="rc-progress" role="progressbar" aria-label="AI draft in progress"><span></span></div>
   <p class="muted">You can keep writing checks yourself meanwhile.</p>`:`
   <div class="actions"><button id="ai-draft" aria-describedby="ai-note" ${busy||!ai.available?'disabled':''}>${esc(AI_BUTTON)}</button></div>
   <p class="muted" id="ai-note">${esc(AI_NOTE)} ${esc(ai.available?aiLeftLine(aiLeft):ai.blockedReason??'')}</p>
   ${aiRun?.phase==='failed'?`<p class="rc-reason" role="alert" id="ai-failed">${aiRun.timedOut?'':esc(AI_FAILED_LEAD)+' '}${esc(aiRun.reason)}</p>`:''}`}
  </section>`:'';
 const unsureHtml=()=>ed.unsure.length?`
  <section class="rc-box rc-uncovered" aria-labelledby="rc-unsure-h">
   <h3 id="rc-unsure-h">${esc(AI_UNSURE_TITLE)}</h3>
   <p class="muted">${esc(AI_UNSURE_NOTE)}</p>
   <ol class="rc-list rc-crit">${ed.unsure.map((q,i)=>{const done=criterionDone(q),on=ed.fromCriterion===q.id;return `<li class="${done?'is-done':''}${on?' is-active':''}">
     <span class="rc-num" aria-hidden="true">${i+1}</span><span class="rc-grow">${esc(q.text)}</span>
     ${done?`<span class="pill pill-pass">${esc(CRITERION_DONE)}</span>`:`<button type="button" data-unsure="${q.id}" aria-pressed="${on}" aria-label="${esc(CRITERION_BUTTON+': '+q.text)}" ${busy?'disabled':''}>${esc(CRITERION_BUTTON)}</button>`}
    </li>`;}).join('')}</ol>
  </section>`:'';
 // On a prose ticket with nothing suggested the picker comes first; the list appears once it has a row.
 const editorHtml=()=>`
  ${cold?criteriaHtml()+aiHtml()+(shown.length?listHtml():ed.agentNote?`<p class="muted">${esc(ed.agentNote)}</p>`:''):listHtml()+criteriaHtml()+aiHtml()}
  ${unsureHtml()}
  ${pickerHtml()}
  ${cold?`<div class="actions">${sampleButton(false)}${sampleNote}</div>${askHtml()}`:askHtml()}

  <details class="rc-fold" id="rc-notes" ${lines(ed.questions).length?'open':''}>
   <summary>Assumptions and open questions</summary>
   <label for="questions">Open questions, one per line. Approval waits until these are answered or removed.</label>
   <textarea id="questions" rows="2" maxlength="24000" ${busy?'disabled':''}>${esc(ed.questions)}</textarea>
   <label for="assumptions">Assumptions about the preview and its test data, one per line</label>
   <textarea id="assumptions" rows="2" maxlength="24000" ${busy?'disabled':''}>${esc(ed.assumptions)}</textarea>
  </details>

  <p class="muted" id="open-criteria-note" ${openCount&&!saveHidden()?'':'hidden'}>${esc(openCriteriaNote(openCount))}</p>
  <div class="actions" id="editor-actions" ${saveHidden()?'hidden':''}>
   <button class="primary" id="save" ${busy||problem?'disabled':''} ${saveHidden()?'hidden':''}>Save ${plural(keptCount,'check')}</button>
   ${ed.askAgent?'':`<button id="suggest" ${busy?'disabled':''}>${ed.drafted?'Draft again from the ticket':'Draft from the ticket'}</button>`}
   ${m?`<button id="cancel" ${busy?'disabled':''}>Cancel</button>`:''}
   <span class="muted" id="dirty">${dirty?'Unsaved changes':''}</span>
  </div>
  <p class="muted" id="save-hint" ${saveHidden()?'hidden':''}>${esc(problem)}</p>
  ${cold?'':`<p class="muted">Coding agents can suggest checks here. Only a person can approve them, and only approved checks can run. ${sampleButton(true)} ${sampleNote}</p>`}`;

 // Ticket criteria saved without a check. Shown wherever the checks are, so a pass is never read as covering them.
 const notCovered=notCoveredOf(s.current);
 // Lines of the ticket's current text with no exact check drawn from them, for the coverage note on a pass.
 const ticketCriteriaTotal=(()=>{try{const d=draftChecksFromTicket(String(s.issue?.description??''));return d.ticketCriteria?.length??0;}catch{return 0;}})();
 const notCoveredList=()=>`<ul class="rc-plain">${notCovered.map(t=>'<li>'+esc(t)+'</li>').join('')}</ul>`;
 const uncoveredHtml=()=>notCovered.length?`
  <section class="rc-box rc-uncovered" aria-labelledby="rc-unc-h">
   <h3 id="rc-unc-h">${esc(NOT_COVERED_TITLE)}</h3>
   <p class="muted">${esc(NOT_COVERED_NOTE)}</p>
   ${notCoveredList()}
  </section>`:'';
 const checksSection=(withEdit)=>`
  <section aria-labelledby="rc-checks-h">
   <div class="rc-head">${checksHeading}${withEdit?`<button id="edit" ${busy||!s.canEdit?'disabled':''}>Edit checks</button>`:''}</div>
   ${checkList(m.criteria)}
   ${m.assumptions.length?`<details class="rc-fold"><summary>Assumptions (${m.assumptions.length})</summary><ul class="rc-plain">${m.assumptions.map(a=>'<li>'+esc(a)+'</li>').join('')}</ul></details>`:''}
  </section>${uncoveredHtml()}`;
 const agentHint=pendingAgent.length?`<p class="rc-hint">${pill(agentTag(agentName(s.agentSuggestion)),'agent')} ${plural(pendingAgent.length,'more check')} suggested. ${s.canEdit?'Choose “Edit checks” to review them.':''}</p>`:staleAgent?'<p class="muted">An agent suggested checks for an older version of this ticket text, so they are not shown.</p>':'';

 const approvalBox=(again=false)=>s.canEdit?`
  <section class="rc-box rc-action" role="region" aria-label="Approval">
   ${again?`<p class="rc-lead">The checks are unchanged since version ${esc(V)} was approved. Approving again adds a new approval to the history under your Jira name; no new version is saved.</p>${checkList(m.criteria)}`:''}
   ${(k=>k?`<div class="rc-warnbox" role="note" id="loose-warning"><strong>${k===n?(n===1?'This check has':`None of these ${n} checks has`):`${k} of these ${n} checks ${k===1?'has':'have'}`} no exact text for the browser to click or look for.</strong> <span>${k===n?'A run would try nothing and come back “Not confirmed”, and it would still use a run.':`The browser cannot try ${k===1?'that one, so it comes':'those, so they come'} back “Not confirmed”.`} Use “Add a check” to rewrite ${k===1?'it':'them'} with the exact words on the page.</span> <button class="link" id="edit-loose" ${busy?'disabled':''}>Edit checks</button></div>`:'')(m.criteria.filter(c=>ownWords(c)).length)}
   <label class="rc-ack" for="ack-approval">
    <input id="ack-approval" type="checkbox" ${acknowledged?'checked':''} ${busy?'disabled':''}>
    <span>I have read ${n===1?'this 1 check and it describes':`these ${n} checks and they describe`} what this ticket should do.</span>
   </label>
   <div class="actions">
    <button class="primary" id="confirm-approval" aria-describedby="ack-hint" ${busy||!acknowledged?'disabled':''}>${again?`Approve v${esc(V)} again`:`Approve ${n===1?'this 1 check':`these ${n} checks`}`}</button>${again?`<button id="cancel-reapprove" ${busy?'disabled':''}>Cancel</button>`:''}
    <span class="muted" id="ack-hint">${acknowledged?'Recorded under your Jira name.':'Tick the box to approve'}</span>
   </div>
   <p class="muted">If the checks or the ticket change later, this approval is cancelled and you will be asked to approve again. ReadyCheck never moves the ticket to Done.</p>
   ${block&&['paused','used','billing'].includes(block.kind)?`<p class="muted">${esc(block.text)} Approving does not start a run or turn runs on.</p>`:''}
  </section>`:'<p class="rc-hint">You can read these checks. Approving them needs the Edit Issues permission on this ticket.</p>';

 // One Run button. When it cannot be pressed it has exactly one reason and one next step,
 // and nothing is said about what a run would cost.
 const runControls=(primary,again,duplicate=false,afterDeploy=false)=>customerConfirmation?`
   <section class="rc-confirm" role="region" aria-label="Confirm browser check">
    <h3>Start one browser check?</h3>
    <p>${own?`Runs on your own runner at ${esc(hostOf(customerConfirmation.previewUrl))}. The ${n===1?'1 approved check':`${n} approved checks`} will run on:`:`The ${n===1?'1 approved check':`${n} approved checks`} will run on:`}</p>
    <p class="source">${esc(customerConfirmation.previewUrl)}</p>
    ${own?`<p class="muted">ReadyCheck never contacts this address or sees a password. Your runner signs in and reports back: ${esc(OWN_EVIDENCE[own.evidencePolicy]??'')}${own.allowSubmissions?' Form submissions allowed.':''}</p>`:s.testAccount?`<p class="muted">Signs in first as ${esc(s.testAccount.usernameMasked)} on <code>${esc(s.testAccount.loginPath)}</code>${s.testAccount.allowSubmissions?'. Form submissions allowed.':''}</p>`:customerConfirmation.signInPath?`<p class="muted">Signs in first via <code>${esc(customerConfirmation.signInPath)}</code></p>`:''}
    ${own?'':repeatJob?`<p class="muted" id="confirm-repeat">These checks already ran on preview build ${esc(buildOf(repeatJob))}. If the preview is still on that build, this run is refused and no run is used. A run is used only if a new build is found (${esc(runsRemaining)} remaining).</p>`:`<p class="muted">This uses 1 of your ${esc(runsRemaining)} remaining ${runsRemaining===1?'run':'runs'}.</p>`}
    <p class="muted" id="run-policy">${own?'Runs are not retried automatically.':'Every run that starts counts, whatever its result, and is not retried automatically. A run that stops before trying any check can be run again on the same build; that uses another run.'} The approval is checked again before it starts.</p>
    <div class="actions"><button class="primary" id="confirm-customer-check" ${busy?'disabled':''}>Start the check</button><button id="cancel-customer-check" ${busy?'disabled':''}>Cancel</button></div>
   </section>`:expired&&reapproving&&s.canEdit?approvalBox(true):expired?`
   ${again?`<p class="rc-hint" role="status">${esc(moved?MOVED_TEXT:EXPIRED_TEXT)}</p>`:''}
   <div class="actions">
    <button class="${primary?'primary':''}" id="reapprove" ${busy||!s.canEdit?'disabled':''}>Approve again</button>
    <span class="muted">${s.canEdit?'You will be asked to read the checks and tick the box. No new version is saved, and nothing runs until you start it.':'Approving needs the Edit Issues permission on this ticket.'}</span>
   </div>${moreHtml}`:`
   <div class="actions">
    ${customer||!judge?`<button class="${afterDeploy?'link':primary&&!block&&!duplicate?'primary':''}" id="request-customer-check" ${block?'aria-describedby="run-reason"':allowanceLine?'aria-describedby="run-allowance"':''} ${busy||customerAttempted||!customer||!approved||block?'disabled':''}>${afterDeploy?'I deployed a new build: run again':'Run browser check'+(again?' again':'')}</button>`:''}
    ${judge?`<button class="${primary&&!customer?'primary':''}" id="request-judge-check" ${busy||!approved||!m?'disabled':''}>${customer?'Run on GitHub Actions instead':'Run browser check'+(again?' again':'')}</button>`:''}
    ${block?.kind==='connect'&&boardUrl()?`<button id="open-board" class="${primary?'primary':''}">Connect on the release board</button>`:''}
   </div>
   ${block?`<p class="rc-reason" id="run-reason">${esc(block.text)}${block.next?' '+esc(block.next):''}</p>${block.kind==='used'&&allowanceLine?`<p class="muted" id="run-allowance">${esc(allowanceLine)}</p>`:''}`
    :customerAttempted?'<p class="muted" id="run-allowance" role="status">A run may have been started from this page. Refresh to see it.</p>'
    :allowanceLine?`<p class="muted" id="run-allowance">${esc(allowanceLine)}</p>`:''}${block?'':offlineHtml}${moreHtml}`;
 // The ticket names a preview the project does not test: say which site the browser opens.
 const mismatch=own?null:previewMismatch(ctx.previews,targetUrl);
 const mismatchHtml=mismatch?`<p class="rc-hint" id="rc-preview-mismatch">${esc(mismatch.text)}</p>`:'';
 // Said before the click, because the panel cannot see which build the preview is on now.
 const duplicateNote=sameChecksRun&&!provedNothing(sameChecksRun,verdictOf(sameChecksRun))?`<p class="rc-hint">These checks already ran on preview build ${esc(buildOf(sameChecksRun))} (${esc(resultLabel(verdictOf(sameChecksRun)).toLowerCase())}, ${esc(when(sameChecksRun.result?.completedAt??sameChecksRun.startedAt))}). A second run on the same build is refused as a duplicate and uses no run. Deploy a new build to the preview before running again. If you have deployed a new build since, you can run the check.</p>`:'';
 const runBox=()=>`
  <section class="rc-box rc-action" aria-label="Run in a browser">
   ${expired?'':own?`<p class="rc-lead">Your own runner opens ${esc(targetHost)} in a browser inside your network, tries ${n===1?'the 1 check':`each of the ${n} checks`}, and sends back only the result.</p>`:`<p class="rc-lead">We open the preview in a real browser, try ${n===1?'the 1 check':`each of the ${n} checks`}, and save what we saw on this ticket.</p>`}
   ${customerConfirmation?'':mismatchHtml}
   ${customerConfirmation?'':duplicateNote}
   ${runControls(true,false,Boolean(duplicateNote))}
  </section>`;
 // The same checks already ran on the last known build: running again only makes sense after a new deploy
 // (admission refuses the repeat and it uses no run). The button stays, worded for that case and not as the next step.
 const sameBuildRepeat=Boolean(currentRun?.jobKind==='CUSTOMER'&&currentRun.build&&!provedNothing(currentRun,verdict)&&!own);
 const runAgain=()=>`
  <section class="rc-again" id="rc-run-again" aria-label="Run again">
   ${customerConfirmation?'':mismatchHtml}
   ${customerConfirmation||(own&&(expired||block))?'':`<p>${own?'Run again any time. Each run is recorded here.':verdict==='PASSED'?'Deploy a new build to run again.':provedNothing(currentRun,verdict)?'This run tried no check, so you can run again on the same build. It uses another run.':checkSide?esc(checkSideAdvice(perCheck)):'Fix the preview, deploy it, then run again.'}${currentRun?.jobKind==='CUSTOMER'&&currentRun.build&&!provedNothing(currentRun,verdict)&&!checkSide?` The same build (${esc(buildOf(currentRun))}) will not run twice.`:''}</p>`}
   ${checkSide&&!own&&!customerConfirmation?`<div class="actions"><button class="primary" id="edit-from-advice" ${busy||!s.canEdit?'disabled':''}>Edit checks</button></div>`:''}
   ${runControls(false,true,false,sameBuildRepeat)}
  </section>`;
 const viewChecks=()=>`
  <details class="rc-fold rc-fold-box" id="rc-view-checks">
   <summary>The ${n===1?'1 approved check':`${n} approved checks`}</summary>
   ${checkList(m.criteria)}
   ${m.assumptions.length?`<p class="muted">Assumptions: ${esc(m.assumptions.join('; '))}</p>`:''}
   <div class="actions"><button id="edit" ${busy||!s.canEdit?'disabled':''}>Edit checks</button><span class="muted">Editing needs a new approval before anything runs.</span></div>
  </details>`;

 const resultHtml=()=>{
  const ev=Array.isArray(currentRun.result?.evidence)?currentRun.result.evidence:[];
  const preview=safePreviewUrl(currentRun.previewUrl);
  const reason=runReason(currentRun);
  const dur=currentRun.result?.completedAt?durationText(currentRun.startedAt,currentRun.result.completedAt):'';
  return `
  <section aria-labelledby="rc-saw-h">
   <div class="rc-head"><h2 id="rc-saw-h">What the browser saw</h2>${preview?`<button class="link" data-open="${esc(preview)}">Open the tested preview</button>`:''}</div>
   <div class="rc-result-strip">
    <div class="rc-result-strip-meta">
     <strong>${esc(checkedByText(currentRun))}</strong>
     ${currentRun.build?`<span>· Build <code>${esc(buildOf(currentRun))}</code></span>`:''}
     ${dur?`<span>· ${esc(dur)}</span>`:''}
    </div>
   </div>
   ${!notCovered.length&&verdict==='PASSED'&&!checksFromExamples(s.current)&&ticketCriteriaTotal?`<p class="rc-hint" id="rc-coverage">${esc(coverageNote(ticketCriteriaTotal,n))}</p>`:''}
   ${notCovered.length?`<p class="rc-hint" id="rc-not-checked"><strong>${esc(notCheckedLine(notCovered.length))}</strong></p><details class="rc-fold rc-fold-box" id="rc-not-covered"><summary>${esc(NOT_COVERED_TITLE)} (${notCovered.length})</summary>${notCoveredList()}</details>`:''}
   ${reason&&(!perCheck||!['PASSED','FAILED'].includes(verdict))?`<p class="rc-hint">${esc(plainReason(reason))}</p>`:''}${verdict!=='PASSED'&&verdict!=='FAILED'?adviceHtml(reason,ev):''}
   ${perCheck?(()=>{
     const row=r=>`<li>${resultPill(r.status)}<span class="rc-grow"><span title="${esc(friendlyCheck(r.criterion))}">${esc(shortCheck(r.criterion))}</span>${r.status==='PASSED'?(read=>read?`<span class="rc-obs muted">${esc(read)}</span>`:'')(browserRead(r.criterion,currentRun.result)):`<span class="rc-obs">${esc(resultLine(r))}</span>`}</span></li>`;
     const ordered=orderResults(perCheck),open=ordered.filter(r=>r.status!=='PASSED'),passed=ordered.filter(r=>r.status==='PASSED');
     if(!open.length)return `<ol class="rc-list rc-results">${passed.map(row).join('')}</ol>`;
     return `<ol class="rc-list rc-results">${open.map(row).join('')}</ol>${passed.length?`<details class="rc-fold rc-fold-box" id="rc-passed"><summary>${passed.length===1?'1 passed check':`${passed.length} passed checks`}</summary><ol class="rc-list rc-results">${passed.map(row).join('')}</ol></details>`:''}`;
    })()
    :shownEvidence(ev).length?`<ol class="rc-list">${shownEvidence(ev).map((v,i)=>`<li><span class="rc-num" aria-hidden="true">${i+1}</span><span class="rc-grow">${esc(v)}</span></li>`).join('')}</ol>`
    :'<p class="muted">No observations were saved for this run.</p>'}
   ${technicalHtml(reason,ev,'rc-tech')}
   ${replayFrames(currentRun).length?replayHtml(currentRun,esc):currentRun.screenshot?.mime==='image/jpeg'&&/^[A-Za-z0-9+/]+=*$/.test(currentRun.screenshot.data??'')?`<details class="rc-fold rc-fold-box" id="rc-shot" open><summary>Screenshot of the last page</summary><img class="rc-shot" alt="The preview page as the browser left it at the end of this run" src="data:image/jpeg;base64,${currentRun.screenshot.data}"></details>`:''}
   ${(st=>st.length?`<details class="rc-fold rc-fold-box" id="rc-steps-done"><summary>What the browser did (${st.length} steps)</summary><ol class="rc-list">${st.map((v,i)=>`<li><span class="rc-num" aria-hidden="true">${i+1}</span><span class="rc-grow">${esc(v)}</span></li>`).join('')}</ol><p class="muted">${currentRun.result?.attestation==='OWN_RUNNER'?'Reported by your runner.':'Recorded by the browser during this run.'}</p></details>`:'')(browserSteps(currentRun.result))}
  </section>
  ${viewChecks()}
  ${runAgain()}`;
 };

 let body;
 if(editor)body=editorHtml();
 else if(s.status==='DRAFT'||s.status==='MODE_CHANGED')body=checksSection(true)+agentHint+approvalBox();
 else if(s.status==='NEEDS_CLARIFICATION')body=`
  <section class="rc-box rc-warn" aria-labelledby="rc-q-h">
   <h3 id="rc-q-h">Open questions</h3>
   <ul class="rc-plain">${m.questions.map(q=>'<li>'+esc(q)+'</li>').join('')}</ul>
   <div class="actions"><button class="primary" id="edit" ${busy||!s.canEdit?'disabled':''}>Edit checks</button><span class="muted">Answer each question in the checks, or remove it, then save.</span></div>
  </section>`+checksSection(false)+agentHint;
 else if(s.status==='STALE')body=`
  <div class="actions">
   <button class="primary" id="edit" ${busy||!s.canEdit?'disabled':''}>Review the checks</button>
   ${jobs.length?`<button id="see-last">See the last result</button>`:''}
  </div>`+checksSection(false)+agentHint;
 else if(!currentRun)body=runBox()+agentHint+uncoveredHtml()+viewChecks();
 else if(!hasResult)body=`
  <section class="rc-box rc-action" aria-label="Browser check in progress">
   <p class="rc-lead">${currentRun.location==='OWN_RUNNER'?'Waiting for your runner. It picks the run up the next time it checks in, and the result appears here when it finishes.':`A real browser is trying ${n===1?'the 1 check':`each of the ${n} checks`} on the preview. The result appears here when it finishes.`}</p>
   <div class="rc-progress" role="progressbar" aria-label="Browser check in progress"><span></span></div>
   <div class="actions"><span id="rc-started">Started ${esc(clock(currentRun.startedAt))} · ${currentRun.location==='OWN_RUNNER'?'on your runner':'usually about 2 minutes'}</span><button id="refresh-run" ${busy?'disabled':''}>Check now</button></div>
   <p class="muted">A run that does not report back within ${currentRun.location==='OWN_RUNNER'?30:15} minutes is marked as not confirmed.</p>
  </section>`+viewChecks();
 else body=resultHtml();

 // Version history: one card per version, with its save and its approvals together.
 const versions=[];
 for(const e of history){
  const v=versionOf(e.revision);let card=versions.find(x=>x.v===v);
  if(!card){card={v,saved:null,approvals:[],mission:e.mission};versions.push(card);}
  if(e.type==='APPROVED')card.approvals.push(e);else{card.saved=e;card.mission=e.mission;}
 }
 const who=e=>e.actor===s.viewer?'you':'a Jira reviewer';
 const versionCard=c=>`<div class="rc-run">
   <div class="rc-run-head"><strong>Version ${esc(c.v)}</strong>${c.approvals.length?pill('Approved','pass'):pill('Not approved','neutral')}<span class="muted">${esc(plural(c.mission.criteria.length,'check'))}</span></div>
   <ul class="rc-events">
    ${c.saved?`<li>Saved ${esc(when(c.saved.at))} by ${esc(who(c.saved))}, ${esc(c.saved.source==='ROVO'?'through a Rovo agent':'in this panel')}</li>`:''}
    ${c.approvals.map(a=>`<li>Approved ${esc(when(a.at))} by ${esc(who(a))}</li>`).join('')}
   </ul>
   <ol class="rc-plain">${c.mission.criteria.map(x=>'<li>'+esc(friendlyCheck(x))+'</li>').join('')}</ol>
   ${c.mission.questions.length?'<p class="muted">Open questions: '+esc(c.mission.questions.join('; '))+'</p>':''}
  </div>`;

 const setupHtml=()=>`<details class="rc-fold" id="rc-setup" ${block?.kind==='connect'||block?.kind==='setup'?'open':''}>
    <summary>Setup (${esc(setupCountText(setupRows))})</summary>
    <p class="muted">Checked ${esc(when(s.readiness.checkedAt))}.${whereLine?' '+esc(whereLine):''}</p>
    <ul class="rc-setup">${setupRows.map(r=>`<li><div class="rc-run-head"><strong>${esc(r.label)}</strong>${pill(...setupPill(r))}</div><p>${esc(r.detail)}</p>${r.status!=='ready'&&r.next?`<p class="muted">${esc(r.next)}</p>`:''}</li>`).join('')}</ul>
    ${s.readiness.path!=='CUSTOMER'?`<div class="actions"><button id="check-external" ${busy?'disabled':''}>Check GitHub and the preview</button>${external?`<span class="muted">Checked ${esc(when(external.checkedAt))} · ${esc(external.requests)} read-only requests</span>`:''}</div>`:''}
   </details>`;
 const active=document.activeElement?.id;
 // Sections the person opened stay open when the panel redraws.
 const wasOpen=new Set([...app.querySelectorAll('details[id][open]')].map(d=>d.id));
 app.innerHTML=`
  <header class="rc-top">
   <div class="rc-panel-bar">
    <div class="rc-brand"><span id="rc-pill" class="pill pill-${head.pill[1]}${currentRun&&verdict==='RUNNING'?' is-live':''}">${esc(head.pill[0])}</span>${s.canEdit?'':'<span class="muted">Read-only</span>'}</div>
    ${boardUrl()?`<button class="link" id="nav-board">Release board →</button>`:''}
   </div>
   <h1 id="rc-title">${esc(head.title)}</h1>
   <p class="rc-sub" id="rc-subline">${esc(head.sub)}</p>
  </header>
  ${trustChainHtml()}
  ${hasResult||s.status==='STALE'?'':stepsHtml(steps)}
  ${notice?`<p role="status" class="rc-notice ${noticeIsError?'is-error':''}">${esc(shownReason(notice))}</p>${noticeIsError?adviceHtml(notice):''}`:''}
  ${body}

  <div class="rc-more">
   ${olderRuns.length||execution.customerHistoryCursor?`<details class="rc-fold" id="earlier-runs">
    <summary>Earlier runs (${olderRuns.length})</summary>
    ${olderRuns.map(j=>runCard(j,versionOf,isCurrent(j))).join('')||'<p class="muted">No earlier runs are loaded.</p>'}
    ${execution.customerHistoryCursor?`<div class="actions"><button id="older-customer-history" ${busy?'disabled':''}>Load older runs</button></div>`:''}
   </details>`:''}

   ${setupBlocksRun?setupHtml():''}

   <details class="rc-fold" id="rc-history">
    <summary>Version history${versions.length?' ('+plural(versions.length,'version')+')':''}</summary>
    ${versions.slice().reverse().map(versionCard).join('')||'<p class="muted">Every saved version and every approval is listed here. Entries are never edited or removed.</p>'}
   </details>

   <details class="rc-fold" id="rc-more">
    <summary>Setup and details</summary>
    <div class="rc-more-inner">
   ${hasResult?`<p class="muted rc-about-result">${esc(checkedByText(currentRun))}${currentRun.build?` · preview build ${esc(buildOf(currentRun))}`:''}. This result counts only for version ${versionOf(currentRun.approvalRevision)}. If the checks or the ticket change, it is marked out of date. Moving the ticket to Done is still your decision.</p>`:''}
   ${quickUsable||latestInstant||olderInstant.length?`<details class="rc-fold" id="rc-quick">
    <summary>${quickUsable?'Quick page check':'Quick page check results'}</summary>
    ${quickUsable?`<p class="muted">A fast check that the preview page loads and has the right title. It does not open a browser, so it cannot confirm text on the page or clicks.${s.anyHost===true?' It works for *.vercel.app sites only.':''} ${quickCount} of the ${plural(n,'check')} can be answered this way.</p>
    <label for="preview-url">Preview address</label>
    <div class="rc-url-row">
     <input id="preview-url" type="url" placeholder="https://your-preview.vercel.app/" value="${esc(urlValue)}" ${busy?'disabled':''}>
     <button id="run-instant" ${busy?'disabled':''}>Run quick page check</button>
    </div>
    <div class="actions">
     ${ctx.previews.map(l=>`<button class="chip" data-pick-url="${esc(l.url)}" ${busy?'disabled':''}>Use ${esc(l.label)}</button>`).join('')}
     ${(s.demoPreviews??[]).map(p=>`<button class="chip" data-pick-url="${esc(p.url)}" ${busy?'disabled':''}>Use the example preview</button>`).join('')}
    </div>`:'<p class="muted">Saved results of the quick page check, which only looks at whether the page loads and at its title. New quick page checks are not available.</p>'}
    ${latestInstant?`<div class="rc-run">
     <div class="rc-run-head">${resultPill(latestInstant.verdict)}<strong>${esc(latestInstant.summary)}</strong></div>
     <p class="muted">Page-level only. Nothing was checked in a browser. <button class="link" data-open="${esc(latestInstant.previewUrl)}">${esc(shortUrl(latestInstant.previewUrl))}</button> · HTTP ${esc(latestInstant.httpStatus||'—')} · ${esc(latestInstant.elapsedMs)} ms · ${esc(when(latestInstant.at))}</p>
     <ul class="rc-plain">${(latestInstant.criteriaResults??[]).map(c=>`<li>${resultPill(c.status)} ${esc(friendlyCheck(c.criterion))}<span class="rc-obs">${esc(c.observation)}</span></li>`).join('')}</ul>
     <div class="actions"><button id="post-comment" ${busy?'disabled':''}>Post this summary as a Jira comment</button></div>
    </div>`:''}
    ${olderInstant.length?`<details class="rc-fold" id="rc-quick-earlier"><summary>Earlier quick page checks (${olderInstant.length})</summary>${olderInstant.slice().reverse().map(r=>`<div class="rc-run"><div class="rc-run-head">${resultPill(r.verdict)}<strong>${esc(r.summary)}</strong></div><p class="muted">${esc(shortUrl(r.previewUrl))} · version ${esc(versionOf(r.approvalRevision))} · ${esc(when(r.at))}</p></div>`).join('')}</details>`:''}
   </details>`:''}

   ${ctx.specs.length||ctx.pullRequests.length?`<details class="rc-fold" id="rc-links"><summary>Links found on this ticket (${ctx.specs.length+ctx.pullRequests.length})</summary><div class="actions">
    ${ctx.specs.map(l=>`<button class="chip" data-open="${esc(l.url)}">Spec: ${esc(l.label)}</button>`).join('')}
    ${ctx.pullRequests.map(l=>`<button class="chip" data-open="${esc(l.url)}">Pull request: ${esc(l.label)}</button>`).join('')}
   </div></details>`:''}

   <details class="rc-fold" id="rc-ticket">
    <summary>Ticket text the checks are compared with</summary>
    <h3>${esc(s.issue.title)}</h3>
    <p class="source">${esc(s.issue.description)||'The ticket has no description yet.'}</p>
   </details>

   ${s.readiness&&!setupBlocksRun?setupHtml():''}

   <details class="rc-fold" id="rc-example">
    <summary>Example: a bug a browser check caught, then confirmed fixed</summary>
    <p class="muted">Saved from our pilot. It is not a result for this ticket. The same approved checks ran on two builds: the first left a sold-out product on screen after filtering, the second fixed it.</p>
    <div class="rc-two">
     ${recorded.runs.map((r,i)=>`<article class="rc-run">
      <div class="rc-run-head">${resultPill(r.verdict)}<strong>${i===0?'Build with the bug':'Build with the fix'}</strong></div>
      <p>${esc(r.reason)}</p>
      <ul class="rc-plain">${r.evidence.map(v=>'<li>'+esc(v)+'</li>').join('')}</ul>
      <p class="muted">Build ${esc(r.commit.slice(0,12))}</p>
     </article>`).join('')}
    </div>
   </details>
    </div>
   </details>
  </div>

  <footer>
   ${currentRun&&!hasResult&&!editor?'':`<span class="rc-foot-link"><button class="link" id="refresh" ${busy?'disabled':''}>Refresh</button></span>`}
  </footer>
 `;
 for(const id of wasOpen){const d=document.getElementById(id);if(d)d.open=true;}
 if(active)document.getElementById(active)?.focus?.();

 bindReplay(currentRun&&hasResult?currentRun:null);
 const on=(id,fn)=>{const el=document.getElementById(id);if(el)el.onclick=fn;};
 const urlEl=document.getElementById('preview-url');
 if(urlEl)urlEl.oninput=()=>{previewInput=urlEl.value;};
 for(const el of app.querySelectorAll('[data-open]'))el.onclick=()=>router.open(el.dataset.open);
 for(const el of app.querySelectorAll('[data-pick-url]'))el.onclick=()=>{previewInput=el.dataset.pickUrl;say('Quick page check address set to '+previewInput);render();for(let d=document.getElementById('preview-url')?.closest('details');d;d=d.parentElement?.closest('details'))d.open=true;};
 syncPolling(Boolean(currentRun)&&!hasResult&&!editor);
 on('open-board',()=>{const url=boardUrl();if(url)router.open(url);});
 on('nav-board',()=>{const url=boardUrl();if(url)router.navigate(url);});
 on('check-external',async()=>{await perform(async()=>{external=await call('external');});});
 on('edit',()=>{editing=true;acknowledged=false;reapproving=false;ed=null;render();});
 on('edit-from-advice',()=>{editing=true;acknowledged=false;reapproving=false;ed=null;render();});
 on('edit-loose',()=>{editing=true;acknowledged=false;reapproving=false;ed=null;render();});
 on('cancel',()=>{if(!dirty||window.confirm('Discard unsaved changes?')){editing=false;dirty=false;ed=null;render();}});
 const refresh=()=>{if(!dirty||window.confirm('Discard unsaved changes and refresh?'))load();};
 on('refresh',refresh);on('refresh-run',refresh);
 on('check-suggestions',()=>{if(!dirty||window.confirm('Discard unsaved changes and check for suggestions?'))load(true);});
 // The clipboard can be blocked inside the Jira frame. Then the prompt is selected, ready to copy by hand.
 const selectPrompt=()=>{const el=document.getElementById('agent-prompt');if(el){el.focus();el.select();}return el;};
 on('copy-prompt',async()=>{
  const text=document.getElementById('agent-prompt')?.value??'';
  let copied=false;
  try{await navigator.clipboard.writeText(text);copied=true;}catch{}
  if(!copied&&selectPrompt()){try{copied=document.execCommand('copy');}catch{}}
  say(copied?'Copied. Paste the prompt into your coding agent.':'Copying is blocked here. The prompt is selected: press Ctrl+C or \u2318C to copy it.');
  render();
  if(copied)document.getElementById('copy-prompt')?.focus();else selectPrompt();
 });
 // Ask for more runs: open the box, copy the request, or open the person's email program. Nothing is sent from here.
 on('ask-more',()=>{askMoreOpen=!askMoreOpen;render();document.getElementById('ask-more')?.focus();});
 const selectRequest=()=>{const el=document.getElementById('ask-more-text');if(el)window.getSelection()?.selectAllChildren(el);return el;};
 on('copy-ask-more',async()=>{
  const text=document.getElementById('ask-more-text')?.textContent??'';
  let copied=false;
  try{await navigator.clipboard.writeText(text);copied=true;}catch{}
  if(!copied&&selectRequest()){try{copied=document.execCommand('copy');}catch{}}
  say(copied?'Request copied. Paste it into an email to info@simakk.co.za.':'Copying is blocked here. The request is selected: press Ctrl+C or \u2318C to copy it.');
  render();
  if(copied)document.getElementById('copy-ask-more')?.focus();else selectRequest();
 });
 on('email-ask-more',()=>{if(more)router.open(more.mailto);});
 // The whole prompt is readable without scrolling inside the box.
 const promptEl=document.getElementById('agent-prompt');
 // The prompt sits in a fold; a closed fold has no height to measure, so size it when the fold opens too.
 const sizePrompt=()=>{if(promptEl&&promptEl.scrollHeight)promptEl.style.height=promptEl.scrollHeight+2+'px';};
 sizePrompt();document.getElementById('rc-ask')?.addEventListener('toggle',sizePrompt);
 on('see-last',()=>{const d=document.getElementById('earlier-runs');if(d){d.open=true;d.scrollIntoView({block:'start'});}});

 // ---- Editor ----
 const syncEditor=()=>{
  if(!ed)return;
  const p=saveProblem(s),k=keptChecks().length,save=document.getElementById('save'),hint=document.getElementById('save-hint'),flag=document.getElementById('dirty'),pv=document.getElementById('builder-preview');
  if(save){save.textContent=`Save ${plural(k,'check')}`;save.disabled=busy||Boolean(p);save.hidden=saveHidden();}
  // On a prose ticket "Add" leads until there is a check to save.
  document.getElementById('builder-add')?.classList.toggle('primary',coldStart()&&k===0);
  if(hint){hint.textContent=p;hint.hidden=saveHidden();}
  const row=document.getElementById('editor-actions');if(row)row.hidden=saveHidden();
  const oc=document.getElementById('open-criteria-note'),openN=openCriteria().length;if(oc){oc.textContent=openCriteriaNote(openN);oc.hidden=!openN||saveHidden();}
  // With nothing saved yet the header counts what is ticked, so it follows each tick.
  if(!m){const h=draftHead(),set=(id,text)=>{const el=document.getElementById(id);if(el&&el.textContent!==text)el.textContent=text;};set('rc-title',h.title);set('rc-subline',h.sub);set('rc-pill',h.pill[0]);}
  if(flag)flag.textContent=dirty?'Unsaved changes':'';
  if(pv){pv.textContent=builderPreview();pv.parentElement.hidden=!pv.textContent;}
 };
 const touched=()=>{dirty=true;syncEditor();};
 for(const box of app.querySelectorAll('[data-keep]'))box.onchange=()=>{const row=ed.rows.find(r=>String(r.id)===box.dataset.keep);if(!row)return;row.keep=box.checked;
  // Unticking a check made from a criterion reopens that criterion.
  if(ed.criteria.some(c=>c.check===row.text)){dirty=true;render();document.getElementById('keep-'+row.id)?.focus();return;}
  box.closest('li').classList.toggle('is-off',!row.keep);touched();};
 on('toggle-all-checks',()=>{const vis=shownRows(),allOn=vis.every(r=>r.keep);for(const r of vis)r.keep=!allOn;dirty=true;render();});
 const bind=(id,key)=>{const el=document.getElementById(id);if(el)el.oninput=()=>{ed[key]=el.value;touched();};};
 bind('criteria','ownText');bind('questions','questions');bind('assumptions','assumptions');
 for(const b of app.querySelectorAll('.rc-seg [data-kind]'))b.onclick=()=>{if(ed.kind===b.dataset.kind)return;ed.kind=b.dataset.kind;ed.activeField='';ed.builderError='';render();document.getElementById('builder-'+BUILDER_FIELDS[ed.kind][0][0])?.focus();};
 const addFromBuilder=()=>{
  const p=builderProblem(ed.kind,ed.vals),sentence=canonicalCheck(ed.kind,ed.vals);
  if(p||!sentence){ed.builderError=p||'Fill in every box first.';render();return;}
  // A check that is already listed still counts for the criterion it was written for.
  const crit=openItem(ed.fromCriterion);
  if(ed.ownWords){if(lines(ed.ownText).includes(sentence)){if(!crit){ed.builderError='That check is already in the list.';render();return;}}else ed.ownText=[...lines(ed.ownText),sentence].join('\n');}
  else if(!addRow(sentence,'added')){const twin=ed.rows.find(r=>r.text===sentence);if(twin&&!twin.keep){twin.keep=true;twin.hidden=false;}else if(!crit){ed.builderError='That check is already in the list.';render();return;}}
  if(crit){crit.check=sentence;ed.fromCriterion=null;}
  ed.vals={};ed.activeField='';ed.builderError='';dirty=true;render();
  // From a criterion, move on to the next one still open.
  const next=crit&&app.querySelector('[data-criterion]');
  (next||document.getElementById('builder-'+BUILDER_FIELDS[ed.kind][0][0]))?.focus();
 };
 for(const input of app.querySelectorAll('[data-builder]')){
  input.onfocus=()=>{ed.activeField=input.dataset.builder;};
  input.oninput=()=>{ed.vals[input.dataset.builder]=input.value;const pv=document.getElementById('builder-preview');if(pv){pv.textContent=builderPreview();pv.parentElement.hidden=!pv.textContent;}};
  input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();addFromBuilder();}};
 }
 // One-click quick-fill chips: drop ticket text into focused (or next empty) builder field and advance focus.
 for(const chip of app.querySelectorAll('[data-chip-val]'))chip.onclick=()=>{
  const fields=BUILDER_FIELDS[ed.kind].map(f=>f[0]);
  const target=chip.dataset.chipField||(ed.activeField&&fields.includes(ed.activeField)&&!ed.vals[ed.activeField]?ed.activeField:fields.find(k=>!String(ed.vals[k]??'').trim()))||ed.activeField||fields[0];
  ed.vals[target]=chip.dataset.chipVal;
  const el=document.getElementById('builder-'+target);
  if(el)el.value=chip.dataset.chipVal;
  const nextEmpty=fields.find(k=>!String(ed.vals[k]??'').trim());
  ed.activeField=nextEmpty??target;
  const pv=document.getElementById('builder-preview');if(pv){pv.textContent=builderPreview();pv.parentElement.hidden=!pv.textContent;}
  (nextEmpty?document.getElementById('builder-'+nextEmpty):document.getElementById('builder-add'))?.focus();
 };
 on('builder-add',addFromBuilder);
 // "Make this a check": the builder opens on the tab the criterion's words suggest, with nothing filled in.
 for(const b of app.querySelectorAll('[data-criterion]'))b.onclick=()=>{
  const c=ed.criteria.find(x=>String(x.id)===b.dataset.criterion);if(!c)return;
  ed.fromCriterion=c.id;ed.kind=criterionKind(c.text);ed.vals=criterionPrefill(c.text,ed.kind);ed.activeField='';ed.builderError='';render();
  // The first field still empty gets the cursor; quoted words from the ticket are already filled in.
  const empty=BUILDER_FIELDS[ed.kind].map(f=>f[0]).find(k=>!String(ed.vals[k]??'').trim())??BUILDER_FIELDS[ed.kind][0][0];
  document.getElementById('rc-from')?.scrollIntoView({block:'nearest'});document.getElementById('builder-'+empty)?.focus();
 };
 // An open question from an AI draft: the builder starts from the starting text and control it names in quotes, if any.
 for(const b of app.querySelectorAll('[data-unsure]'))b.onclick=()=>{
  const q=ed.unsure.find(x=>String(x.id)===b.dataset.unsure);if(!q)return;
  const pre=questionPrefill(q.text);
  ed.fromCriterion=q.id;ed.kind=pre.before||pre.control?'CLICK_THEN_SEE':criterionKind(q.text);ed.vals=ed.kind==='CLICK_THEN_SEE'?{...pre}:{};ed.activeField='';ed.builderError='';render();
  const empty=BUILDER_FIELDS[ed.kind].map(f=>f[0]).find(k=>!String(ed.vals[k]??'').trim())??BUILDER_FIELDS[ed.kind][0][0];
  document.getElementById('rc-from')?.scrollIntoView({block:'nearest'});document.getElementById('builder-'+empty)?.focus();
 };
 on('criterion-clear',()=>{ed.fromCriterion=null;render();document.getElementById('builder-'+BUILDER_FIELDS[ed.kind][0][0])?.focus();});
 // Ticket prose that was not listed comes back here, as the ticket wrote it, so nothing is lost.
 on('own-words',()=>{ed.ownText=ed.rows.filter(r=>r.keep).map(r=>r.text).join('\n');ed.ownWords=true;render();document.getElementById('criteria')?.focus();});
 on('use-list',()=>{
  const typed=lines(ed.ownText),before=ed.rows;
  ed.rows=[];
  for(const t of typed){const old=before.find(r=>r.text===t);if(!ed.rows.some(r=>r.text===t))ed.rows.push(old?{...old,keep:true,hidden:false}:{id:++ed.seq,text:t,keep:true,source:'added',agent:''});}
  for(const old of before)if(!old.keep&&!ed.rows.some(r=>r.text===old.text))ed.rows.push(old);
  ed.ownWords=false;render();
 });
 on('suggest',async()=>{if(dirty&&!window.confirm('Replace your unsaved checks with checks drafted from the ticket?'))return;await perform(async()=>{applySuggestion(await call('suggest'));dirty=true;});});
 on('load-sample',()=>{if(dirty&&!window.confirm('Replace your unsaved checks with the example checks?'))return;dirty=true;ed.rows=[];ed.ownWords=false;ed.ownText='';ed.drafted=false;ed.askAgent=false;ed.ticketNote='';ed.criteria=[];ed.fromCriterion=null;for(const c of SAMPLE_CRITERIA)addRow(c,'example');ed.assumptions='Public HTTPS preview';ed.questions='';say(`Loaded ${SAMPLE_CRITERIA.length} checks for ReadyCheck\u2019s demo store. They are not about this ticket. Replace them with your own checks to test this ticket.`);render();});
 on('save',async()=>{
  if(saveProblem(s))return;
  const d=draft(),dismiss=ed.agentShown,shownAt=ed.agentAt;
  // Criteria not yet turned into checks are kept as open questions, never as checks.
  const notCovered=openCriteria().map(c=>c.text);
  // Marked as demo-store checks only when every kept check is one of them, and they came from the button or from a saved example version.
  const examples=onlyExampleChecks(d.criteria)&&(ed.rows.some(r=>r.source==='example')||checksFromExamples(s.current));
  // Marked as accepted from an AI draft when a kept check came from it, or from the AI-drafted version being edited.
  const fromAi=!examples&&(ed.rows.some(r=>r.ai&&kept(r.text))||checksFromAi(s.current)&&d.criteria.some(c=>s.current.mission.criteria.includes(c)));
  await perform(async()=>{
   // A failed save throws here, so nothing below runs and the suggestion stays for the next try.
   const saved=await call('save',{revision:s.revision,sourceHash:s.sourceHash,draft:d,...(examples?{examples:true}:{}),...(fromAi?{checksFrom:'AI_DRAFT'}:{}),...(notCovered.length?{notCovered}:{})});
   state={...saved,viewer:s.viewer};
   editing=false;dirty=false;acknowledged=false;ed=null;
   // Only now, with the save confirmed, has the person decided on the agent's suggestions
   // (kept or unticked). The backend deletes the suggestion only if it is still the one that
   // was shown, so a newer one that arrived meanwhile stays and is offered on this page.
   if(dismiss){try{await call('dismissSuggestion',{at:shownAt});}catch{}if(state.agentSuggestion?.at===shownAt)state.agentSuggestion=null;}
   say(state.status==='NEEDS_CLARIFICATION'?'Saved. Answer the open questions before approving.':'Saved. Read the checks, then approve them.');
  });
 });

 on('ai-draft',async()=>{
  if(busy||aiRun?.phase==='pending'||!s.aiDraft?.available)return;
  await perform(async()=>{
   aiRun=null;
   let st;
   try{st=await call('requestDraft');}catch(e){aiRun={phase:'failed',reason:e.message};return;}
   state.aiDraft={...state.aiDraft,...st};
   if(st.state==='failed')aiRun={phase:'failed',reason:st.reason};
   else startAiPoll();
  });
  document.getElementById(aiRun?.phase==='failed'?'ai-failed':'ai-pending')?.focus?.();
 });

 // ---- Approval: the explicit tick is required ----
 const ackEl=document.getElementById('ack-approval');
 if(ackEl)ackEl.onchange=()=>{acknowledged=ackEl.checked;const b=document.getElementById('confirm-approval'),h=document.getElementById('ack-hint');if(b)b.disabled=busy||!acknowledged;if(h)h.textContent=acknowledged?'Recorded under your Jira name.':'Tick the box to approve';};
 on('confirm-approval',async()=>{if(!acknowledged)return;await perform(async()=>{state={...await call('approve',{revision:s.revision,sourceHash:s.sourceHash,version:m.version,confirm:true}),viewer:s.viewer};acknowledged=false;reapproving=false;customerConfirmation=null;say('Approved under your Jira name. Approving does not start a run.');});});

 // ---- Runs ----
 on('run-instant',async()=>{const target=document.getElementById('preview-url')?.value??urlValue;previewInput=target;await perform(async()=>{const res=await call('instantCheck',{previewUrl:target});state={...res.state,viewer:s.viewer};say(`Quick page check finished: ${resultLabel(res.record.verdict)}. ${res.record.summary}`);});});
 on('older-customer-history',()=>perform(async()=>{
  const page=await call('customerHistory',{before:s.execution.customerHistoryCursor});
  const existing=s.execution.jobs??[],seen=new Set(existing.filter(j=>j.jobKind==='CUSTOMER').map(j=>j.slot));
  s.execution.jobs=[...existing,...page.items.filter(j=>!seen.has(j.slot))].sort((a,b)=>a.startedAt.localeCompare(b.startedAt));
  s.execution.customerHistoryCursor=page.nextCursor;
  reopen='earlier-runs';
 }));
 // A lapsed approval (older than 24 hours, or the run location changed) is approved again as it stands: the same version,
 // the same tick-box, and no new save. The backend records a new approval entry with who approved and when.
 on('reapprove',()=>{if(!expired||!s.canEdit||!m)return;reapproving=true;acknowledged=false;customerConfirmation=null;say('Read the checks, tick the box, then approve them again.');render();document.getElementById('ack-approval')?.focus();});
 on('cancel-reapprove',()=>{reapproving=false;acknowledged=false;render();document.getElementById('reapprove')?.focus();});
 // The 24 hours are measured when the button is pressed, not when the page was drawn.
 const expiredNow=()=>{if(!approvalTooOld(s.current?.at,serverNow()))return false;customerConfirmation=null;say(EXPIRED_TEXT,true);render();document.getElementById('reapprove')?.focus();return true;};
 on('request-customer-check',()=>{if(busy||customerAttempted||block||!s.customerExecutionAvailable||s.status!=='APPROVED'||expiredNow())return;customerConfirmation={confirm:true,revision:s.revision,version:m.version,sourceHash:s.sourceHash,previewUrl:own?own.targetUrl:s.projectConfig?.defaultPreviewUrl,signInPath:own?'':s.projectConfig?.signInPath??'',testAccountRevision:own?'':s.testAccount?.accountRevision??'',ownRunnerRevision:own?.revision??''};render();document.getElementById('confirm-customer-check')?.focus();});
 on('cancel-customer-check',()=>{customerConfirmation=null;render();document.getElementById('request-customer-check')?.focus();});
 on('confirm-customer-check',async()=>{
  const input=customerConfirmation;if(busy||customerAttempted||!input||expiredNow())return;
  if(!s.customerExecutionAvailable||s.status!=='APPROVED'||input.revision!==s.revision||input.version!==m?.version||input.sourceHash!==s.sourceHash||input.ownRunnerRevision!==(own?.revision??'')||input.previewUrl!==(own?own.targetUrl:s.projectConfig?.defaultPreviewUrl)||input.signInPath!==(own?'':s.projectConfig?.signInPath??'')||input.testAccountRevision!==(own?'':s.testAccount?.accountRevision??'')){customerConfirmation=null;say('The approved checks or the preview changed. Review them again before starting a run.',true);render();return;}
  customerAttempted=true;customerConfirmation=null;
  await perform(async()=>{
   let refusal=null;
   try{const r=await call('requestCustomerCheck',input);say(`Browser check ${String(r.status).toLowerCase()}. The result appears here when it finishes.`);}catch(e){refusal=e;}
   // Read what was actually recorded, whether or not the request was accepted.
   try{state={...await call('load'),viewer:s.viewer};}catch(e){if(!refusal)throw e;}
   if(refusal){
    // Admission refused before reserving anything: the button can be used again.
    // After any other failure a run may be reserved, so the button stays off until a refresh.
    if(nothingWasStarted(refusal.message))customerAttempted=false;
    if(isOutOfRuns(refusal.message))runsRefused=true; // Offer "Ask for more" under the Run button.
    throw Error(isDuplicateRun(refusal.message)?'These checks already ran on this build. No run was started and none was used. Deploy a new build to the preview, then run again.':refusal.message);
   }
  });
 });
 on('request-judge-check',async()=>{await perform(async()=>{const res=await call('requestJudgeCheck',{confirm:true,revision:s.revision,version:m.version,sourceHash:s.sourceHash});state={...await call('load'),viewer:s.viewer};say(`Browser check sent (${String(res.status).toLowerCase()}). The result appears here when it finishes.`);});});
 on('post-comment',async()=>{await perform(async()=>{await call('postComment',{checkId:latestInstant?.id});say('Summary posted as a Jira comment.');});});
 if(reopen){const d=document.getElementById(reopen);if(d)d.open=true;reopen='';}
}
let reopen='';
function say(text,isError=false){notice=text;noticeIsError=isError;}
function builderPreview(){
 if(!ed)return '';
 const sentence=canonicalCheck(ed.kind,ed.vals);
 return sentence?friendlyCheck(sentence):'';
}
// The criterion or AI open question the builder is writing a check for, while it is still open.
function openItem(id){return id==null||!ed?null:[...ed.criteria,...ed.unsure].find(c=>c.id===id&&!criterionDone(c))??null;}
function stopAi(){if(aiTimer){clearInterval(aiTimer);aiTimer=null;}}
function startAiPoll(){stopAi();aiRun={phase:'pending',until:Date.now()+AI_WAIT_MS};aiTimer=setInterval(aiPoll,AI_POLL_MS);}
// One status read. It redraws only when the draft is no longer pending, and gives up after 3 minutes.
async function aiPoll(){
 if(aiPolling||aiRun?.phase!=='pending')return;
 if(Date.now()>=aiRun.until){stopAi();aiRun={phase:'failed',reason:AI_TIMED_OUT,timedOut:true};render();return;}
 if(busy)return;
 aiPolling=true;
 try{
  const st=await call('draftStatus');
  if(aiRun?.phase!=='pending'||busy)return;
  if(st?.enabled!==true){stopAi();aiRun=null;delete state.aiDraft;render();return;}
  if(st.state==='pending'&&!st.stale)return;
  stopAi();
  state.aiDraft={...state.aiDraft,...st};
  if(st.state==='ready'&&!st.stale){aiRun=null;await aiArrived();return;}
  aiRun={phase:'failed',reason:st.state==='failed'?st.reason:st.stale?'The ticket changed while the draft was being made. Try again.':'The draft could not be made this time. Try again later.'};
  render();
 }catch{/* A failed status read is tried again on the next tick. */}
 finally{aiPolling=false;}
}
// The draft is in the suggestion slot: read it and put it in the editor without losing what the person wrote.
async function aiArrived(){
 try{state={...await call('load'),viewer:state.viewer};}catch(e){say(e.message,true);render();return;}
 if(ed){
  if(!dirty&&!state.current?.mission&&ed.lastSuggest)applySuggestion(ed.lastSuggest);
  else{mergeAgent(state);if(aiRowsShown())ed.askAgent=false;}
 }
 const a=state.agentSuggestion,n=isAiDraft(a)&&!a.stale?agentChecks(state).length:0,q=isAiDraft(a)&&!a.stale&&Array.isArray(a.openQuestions)?a.openQuestions.length:0;
 say(n||q?`AI draft ready: ${plural(n,'check')} to review${q?`, ${q} it could not draft`:''}. Nothing is saved until you save.`:'The AI draft has nothing to show. Write the checks yourself.');
 render();
}
function stopPolling(){if(pollTimer){clearInterval(pollTimer);pollTimer=null;}}
// Called on every draw: the timer exists only while a run for the approved checks is in progress.
function syncPolling(running){
 if(!running)stopPolling();
 else if(!pollTimer)pollTimer=setInterval(poll,POLL_MS);
}
// A quiet reload. It never touches the editor or the unsaved-changes flag, and it redraws
// only when the run is no longer in progress.
async function poll(){
 if(busy||polling||!pollTimer)return;
 polling=true;
 try{
  const next=await call('load');
  if(busy||!pollTimer||editing)return;
  const before=runningJob(state);
  state={...next,viewer:state.viewer};
  if(runningJob(state))return;
  const done=before?(state.execution?.jobs??[]).find(j=>j.jobKind===before.jobKind&&j.slot===before.slot&&j.id===before.id):null;
  if(done&&verdictOf(done)!=='RUNNING')say(`The browser check finished: ${resultLabel(verdictOf(done)).toLowerCase()}.`);
  render();
 }catch{/* A failed poll is tried again on the next tick. */}
 finally{polling=false;}
}
async function perform(fn){
 if(busy)return;
 busy=true;say('');
 app.querySelectorAll('button,textarea,input,select').forEach(b=>b.disabled=true);
 try{await fn();}catch(e){say(e.message,true);}
 finally{busy=false;render();}
}
async function load(checked=false){
 if(busy)return;
 const checkedForSuggestions=checked===true;
 customerConfirmation=null;stopPolling();stopAi();aiRun=null;
 app.innerHTML='<div class="rc-skel" role="status" aria-label="Loading ReadyCheck"><span></span><span></span><span></span></div>';
 try{
  const context=await view.getContext();panelContext=context;
  state={...await call('load'),viewer:context.accountId};
  editing=false;dirty=false;acknowledged=false;say('');external=null;ed=null;
  try{const r=await requestJira(`/rest/api/3/issue/${state.issue.key}/properties/simakk.readycheck.pilot`);evidence=r.ok?(await r.json()).value:null;}catch{evidence=null;}
  // With nothing saved yet, draft from the ticket straight away so the person starts from a list, not a blank box.
  if(state.status==='EMPTY'||!state.current?.mission){
   newEditor(state);
   try{applySuggestion(await call('suggest'));}catch{ed.ticketNote='The ticket could not be read to draft checks.';}
  }
  // A draft asked for earlier (or in another tab) is still being made: keep waiting for it here.
  if(state.aiDraft?.enabled===true&&state.aiDraft.state==='pending'&&!state.aiDraft.stale)startAiPoll();
  if(checkedForSuggestions){
   const found=agentChecks(state).length;
   say(found?`Your coding agent suggested ${plural(found,'check')}. Untick any that are wrong.`:state.agentSuggestion?.stale===true?'The only suggestion is for an older version of this ticket text. Ask your coding agent again.':'No suggestions yet. Give your coding agent the prompt, then check again.');
  }
  render();
  if(checkedForSuggestions)(document.getElementById('check-suggestions')??document.getElementById('rc-title'))?.focus?.();
 }catch(e){
  app.innerHTML='<h1>Unable to load ReadyCheck</h1><p role="alert" class="error">'+esc(e.message)+'</p><button id="retry">Try again</button>';
  document.getElementById('retry').onclick=()=>load();
 }
}
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
window.addEventListener('pagehide',()=>{stopPolling();stopAi();});
try{await view.theme.enable();}catch{}await load();
