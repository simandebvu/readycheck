import {manualReason} from './review/manual-review.mjs';
import {relatedClick} from './review/behavior-intent.mjs';
import {DEMO_PREVIEWS,fieldStarter,fieldShops} from './shared/demos.mjs';
import {readableEvidence,earlierFailure} from './shared/evidence-language.mjs';
import {confirmDraft,openEvidenceDialog,openWorkflowExample} from './shared/review-dialogs.mjs';
import {previewPlan} from './review/preview-plan.mjs';
import {resultReason,executionLabel,resultLabel,resultTone,startingTextCandidates,builderProblem,canonicalCheck,friendlyCheck,suggestionSentence,quotedCandidates,perCheckResults,durationText,checksVersion,resultSummary,ownWords,OWN_WORDS_TAG,hasRunnerReady,agentPrompt,resultDetail,orderResults,resultCounts,checkedByText,APPROVAL_HOURS,approvalExpiryHoursOf,approvalExpiryLabel,approvalTooOld,approvalLapse,agentTag,mergeAgentRows,runBlock,allowanceLine as allowanceLineOf,nothingWasStarted,isDuplicateRun,shortCheck,resultLine,browserSteps,checksFromExamples,EXAMPLES_BUTTON,EXAMPLES_NOTE,ticketStep,checkSideOnly,checkSideAdvice,evidenceLine,isStopLine,criteriaIntro,CRITERION_BUTTON,CRITERION_DONE,CRITERION_FROM,openCriteriaNote,openCriteriaHead,CRITERIA_CUT,NOT_COVERED_TITLE,NOT_COVERED_NOTE,notCheckedLine,notCoveredOf,checksFromAi,isAiDraft,AI_BUTTON,AI_NOTE,aiLeftLine,AI_PENDING,AI_TIMED_OUT,AI_FAILED_LEAD,AI_TAG,AI_UNSURE_TITLE,AI_UNSURE_NOTE,AI_STALE,aiSourceLine,questionPrefill,criterionPrefill,CRITERION_EXACT_HINT,needsPerson,NEEDS_PERSON_TAG,NEEDS_PERSON_NOTE,coverageNote,previewMismatch,RUNNING_NOTE,draftOrigin,browserRead,orderedRunBlockers,partialDraftLines,addCheckToPartialItem,isPartialItemDone,evidenceProfile,friendlyLoadError,stageProgressSummary,telemetryLines} from './execution/presentation.mjs';
import {exportPlaywrightSpec,playwrightSpecFilename,sharesPreviousAction} from './review/playwright-export.mjs';
import {criterionKind,draftChecksFromTicket} from './review/ticket-draft.mjs';
import {isInitialRequirement,splitParagraphIntoBehaviors,evaluateRequirement,mapRequirementsToChecks,gapLine,suggestedMissingChecks} from './review/requirement-coverage.mjs';
import {uiBuildId} from './shared/build-info.mjs';
import {EXAMPLE_CHECKS,onlyExampleChecks,parseCheck} from './review/check-shapes.mjs';
import {adviceFor,isRawBrowserError,RAW_ERROR_SENTENCE,plainLine,plainReason,technicalDetail,isTechnicalReason} from './execution/advice.mjs';
import {askForMore,isOutOfRuns,MORE_RUNS_NOTE} from './execution/more-runs.mjs';
import {replayFrames,replayHtml,bindReplay,resultFrame} from './execution/replay.mjs';
import {view,invoke,router} from '@forge/bridge';
import {isSetupBlocker,setupPill,setupCountText,locationSentence,passBlocker,lastPassLine,decisionSummary} from './review/panel-status.mjs';
import recorded from '../../runner/agent/fixtures/recorded/recorded-results.json';
const app=document.getElementById('app');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let customerConfirmation=null,customerAttempted=false,confirmSameBuild=false;
// "Ask for more runs": whether its box is open, and whether a run was just refused for lack of free runs.
let askMoreOpen=false,runsRefused=false;
let state,busy=false,editing=false,dirty=false,acknowledged=false,coverageConfirmed=false,reapproving=false,notice='',noticeIsError=false,noticeWarning=false,external=null,previewInput='';
// Where the panel is shown (project, app). Used only to link to the release board.
let panelContext=null;
let testExport=null;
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
const BUILDER_KINDS=[['SEE','Page shows text'],['CLICK_THEN_SEE','Click something'],['FILL_THEN_SEE','Type something'],['CLICK_THEN_NO_LONGER_SEE','Click hides text'],['CLICK_THEN_STILL_SEE','Click keeps text'],['URL_CONTAINS','URL contains'],['CLICK_THEN_URL','Click opens URL'],['NO_CONSOLE_ERRORS','No JS errors'],['NO_FAILED_REQUESTS','No HTTP 4xx/5xx']];
// [key, visible label, example placeholder, muted suffix]. The starting text is required by the check grammar, so it comes first.
const BUILDER_HELP={
 SEE:'Start with one visible fact. Copy a short, distinctive phrase from the page, including its spelling and punctuation.',
 CLICK_THEN_SEE:'Describe one change: the text visible before, the button or link you click, and the text you expect afterwards.',
 FILL_THEN_SEE:'Use the field’s visible label. This checks the result of typing; add a separate click check if you must submit the form.',
 CLICK_THEN_NO_LONGER_SEE:'Choose text that is visible before the click and should disappear afterwards.',
 CLICK_THEN_STILL_SEE:'Choose text that should remain visible after the click.',
 URL_CONTAINS:'Use a distinctive part of the URL, such as /checkout. The browser checks its current address.',
 CLICK_THEN_URL:'Check navigation after a click. Use the button or link’s visible name and the expected URL path.',
 NO_CONSOLE_ERRORS:'Checks for JavaScript errors during this journey. Add visible page or action checks to exercise the behavior you care about.',
 NO_FAILED_REQUESTS:'Checks for HTTP 4xx and 5xx responses during this journey. Add page or action checks to exercise the requests you care about.'
};
const FIELD_HELP={before:'Text visible immediately before this action.',control:'The visible name of the button or link.',after:'The exact outcome you expect after this action.',field:'The label shown beside the input.',value:'Test data to enter; avoid real personal data.',text:'Use text from your app, not the example placeholder.'};
const BUILDER_FIELDS={
 SEE:[['text','The page shows','e.g. 3 products']],
 CLICK_THEN_SEE:[['before','Starting from the page showing','e.g. 3 products'],['control','When I click','e.g. Add to cart'],['after','the page shows','e.g. Cart (1)']],
 FILL_THEN_SEE:[['before','Starting from the page showing','e.g. Total $80.00'],['value','Type','e.g. SAVE10'],['field','into the field','e.g. Promo code'],['after','the page shows','e.g. Code ready: SAVE10']],
 // The text must be on the starting page too. The fill versions can be typed as sentences.
 CLICK_THEN_NO_LONGER_SEE:[['before','Starting from the page showing','e.g. 3 products'],['control','When I click','e.g. Available only'],['after','the page no longer shows','e.g. Camp Mug']],
 CLICK_THEN_STILL_SEE:[['before','Starting from the page showing','e.g. 3 products'],['control','When I click','e.g. Available only'],['after','the page still shows','e.g. Trail Backpack']],
 URL_CONTAINS:[['text','Browser URL path contains','e.g. /checkout']],
 CLICK_THEN_URL:[['before','Starting from the page showing','e.g. 3 products'],['control','When I click','e.g. Checkout'],['after','URL then contains','e.g. /checkout']],
 NO_CONSOLE_ERRORS:[],
 NO_FAILED_REQUESTS:[]
};

// The server's clock, as of its last answer, plus the time since: approval expiry is judged on server time, never on this browser's clock.
let clockSkew=0;const serverNow=()=>Date.now()+clockSkew;
async function call(name,payload={}){const r=await invoke('review.'+name,payload);if(!r.ok)throw Error(r.error);const at=Date.parse(r.data?.readiness?.checkedAt??r.data?.state?.readiness?.checkedAt);if(Number.isFinite(at))clockSkew=at-Date.now();return r.data;}

// ---- Editor state ----
// Insert only the new assertion. Never reorder unrelated saved actions.
function placeAssertion(list,sentence,requirement){
 const text=x=>typeof x==='string'?x:x.text;
 const i=list.findIndex(x=>text(x)===sentence);
 if(i<0||!requirement)return;
 const shape=parseCheck(sentence);
 if(shape.kind==='SEE'&&isInitialRequirement(requirement)){
  const first=list.findIndex(x=>{const p=parseCheck(text(x));return p.click||p.fill;});
  if(first>=0&&i>first)list.splice(first,0,...list.splice(i,1));
 }else if(shape.click||shape.fill){
  const matches=list.flatMap((x,j)=>j!==i&&sharesPreviousAction([text(x),sentence],1)?[j]:[]);
  // Keep outcomes of one transition together. Repeated journeys need explicit positioning.
  if(matches.length&&matches.at(-1)<i&&matches.at(-1)-matches[0]+1===matches.length)
   list.splice(matches.at(-1)+1,0,...list.splice(i,1));
 }
}
function stageLabel(rows,index){
 for(let i=index;i>=0;i--){
  if(!rows[i].keep)continue;
  const p=parseCheck(rows[i].text);
  if(p.click||p.fill)return 'After '+(p.click?'clicking ':'filling ')+'“'+(p.click||p.fill)+'”';
 }
 return 'Initial page';
}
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
 ed={rows:[],seq:0,ownWords:false,ownText:'',assumptions:(m?.assumptions??[]).join('\n'),questions:(m?.questions??[]).join('\n'),kind:'SEE',vals:{},activeField:'',builderError:'',ticketNote:'',agentNote:'',agentShown:false,agentAt:null,drafted:false,askAgent:false,criteria:[],criteriaCut:false,partial:[],fromCriterion:null,unsure:[],aiShown:false,lastSuggest:null};
 // Split multi-sentence requirements into individual behaviors and map each to saved checks
 // so reviewers see specific uncovered behaviors rather than one monolithic paragraph.
 const savedNotCovered=notCoveredOf(s.current);
 if(s.current&&!checksFromExamples(s.current)){
  try{
   const cov=mapRequirementsToChecks(String(s.issue?.description??''),m?.criteria??[],savedNotCovered);
   for(const it of cov.items)ed.criteria.push({id:++ed.seq,text:it.text,check:'',reviewMatches:it.reviewMatches,recorded:it.recordedNotCovered,matchedChecks:it.matchedChecks,missingObligations:it.missingObligations??[],partial:it.status==='partial'});
   ed.criteriaCut=cov.cut===true;
  }catch{
   for(const t of savedNotCovered)ed.criteria.push({id:++ed.seq,text:t,check:'',matchedChecks:[],missingObligations:[],partial:false});
  }
 }else{
  for(const t of savedNotCovered)ed.criteria.push({id:++ed.seq,text:t,check:'',matchedChecks:[],missingObligations:[],partial:false});
 }
 for(const c of m?.criteria??[])addRow(c,'saved');
 mergeAgent(s);
 // An incoming proposal cannot silently extend an existing saved plan.
 if(m?.criteria?.length)for(const row of ed.rows){
  if(row.source==='agent'&&!row.ai){row.keep=false;row.optional=true;}
 }
 // The initial mapping only includes saved checks. Reconcile the draft after merging suggestions.
 if(ed.agentShown)refreshDraftCoverage();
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
 const plain=unsaved&&!suggested&&Array.isArray(d?.ticketCriteria)?d.ticketCriteria.filter(t=>typeof t==='string'&&t.trim()).flatMap(t=>splitParagraphIntoBehaviors(t)).slice(0,MAX_CHECKS):[];
 // Editing a saved version keeps the criteria it was saved with.
 if(unsaved){
  // Use obligation-level requirement mapping directly so first-use drafts show concrete missing items
  // ("Also verify Trail Backpack, Camp Mug, and Rain Jacket") instead of extraction jargon.
  const desc=String(state.issue?.description??'');
  const currentKept=ed.rows.filter(r=>r.keep&&!ownWords(r.text)).map(r=>r.text);
  const cov=!suggested&&desc?mapRequirementsToChecks(desc,currentKept):null;
  if(cov&&cov.items.length){
   ed.criteria=cov.items.map(it=>({id:++ed.seq,text:it.text,check:'',reviewMatches:it.reviewMatches,recorded:it.recordedNotCovered,matchedChecks:it.matchedChecks,missingObligations:it.missingObligations??[],partial:it.status==='partial'}));
   ed.criteriaCut=cov.cut===true;
   ed.partial=[];
  }else{
   ed.criteria=plain.map(t=>({id:++ed.seq,text:t,check:'',matchedChecks:[],missingObligations:[],partial:false}));
   ed.criteriaCut=plain.length>0&&d?.ticketCriteriaCut===true;
   const exactSources=fromTicket.map((c,i)=>!ownWords(c)?lineOf(i):'').filter(Boolean);
   ed.partial=!suggested?partialDraftLines(exactSources,plain).map(p=>({id:++ed.seq,text:p.line,remainder:p.remainder,addedChecks:[],dismissed:false})):[];
  }
 }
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
// Recalculate requirement coverage live against the current draft checks so adding or removing
// one check updates multi-obligation criteria accurately without hiding remaining gaps.
function refreshDraftCoverage(){
 if(!ed||!ed.criteria.length)return;
 const current=keptChecks();
 for(const c of ed.criteria){
  const ev=evaluateRequirement(c.text,current);
  if(c.recorded){
   c.reviewMatches=ev.status==='matched'?ev.matchedChecks:[];
   if(c.reviewMatches.length){c.matchedChecks=[];c.check='';continue;}
  }
  c.matchedChecks=ev.matchedChecks;
  c.missingObligations=ev.missingObligations;
  c.partial=ev.status==='partial';
  c.unmatched=ev.status==='unchecked'||ev.status==='needs_person';
  if(c.check&&!kept(c.check))c.check='';
 }
}
function prefillBuilderFor(c,missingOverride=''){
 const missing=missingOverride||(Array.isArray(c?.missingObligations)&&c.missingObligations[0])||'';
 if(missing&&/^hides\s+/i.test(missing)){
  ed.kind='CLICK_THEN_NO_LONGER_SEE';
  ed.vals={after:missing.replace(/^hides\s+/i,'').trim()};
 }else if(missing&&criterionKind(c.text)==='SEE'){
  ed.kind='SEE';
  ed.vals={text:missing};
 }else{
  ed.kind=criterionKind(c.text);
  ed.vals=criterionPrefill(c.text,ed.kind);
  if(missing&&ed.kind!=='SEE'){
   ed.vals.after=missing;
   const action=(c.matchedChecks??[]).map(m=>parseCheck(m.check)).find(p=>p.kind===ed.kind&&p.click===ed.vals.control);
   if(action?.from)ed.vals.before=action.from;
  }
 }
 const reuse=!missing&&relatedClick(c.text,keptChecks().map(line=>parseCheck(line)));
 if(reuse){
  ed.kind='CLICK_THEN_SEE';
  ed.vals={before:reuse.before,control:reuse.control,after:reuse.after};
 }
 if(ed.kind!=='SEE'&&!ed.vals.before){const current=startingTextCandidates(keptChecks());if(current.length===1&&current[0]!==ed.vals.after)ed.vals.before=current[0];}
 ed.activeField='';ed.builderError='';
}
// Or, for a ticket criterion, while a kept AI-drafted or fully matched (no missing obligations) saved check covers it.
// Partially matched multi-obligation criteria NEVER count as done while any obligation remains unchecked.
const criterionDone=c=>{
 if(c.unmatched||c.recorded&&c.reviewMatches?.length)return false;
 if(Array.isArray(c.missingObligations)&&c.missingObligations.length>0)return false;
 return Boolean(c.check&&kept(c.check))||Boolean(!c.partial&&Array.isArray(c.matchedChecks)&&c.matchedChecks.some(mc=>kept(mc.check)))||ed.rows.some(r=>r.ai&&r.criterion&&sameLine(r.criterion,c.text)&&kept(r.text));
};
function draftNote(n){
 const pending=ed?.criteria.filter(c=>c.recorded&&c.reviewMatches?.length).length;
 return pending?`Confirm the suggested links for ${plural(pending,'requirement')}. Unconfirmed links stay uncovered.`:openCriteriaNote(n);
}
const openPartial=()=>(ed?.partial??[]).filter(p=>!isPartialItemDone(p));
const openCriteria=()=>[...(ed?.criteria??[]).filter(c=>!criterionDone(c)),...openPartial()];
function keptChecks(){return ed.ownWords?lines(ed.ownText):ed.rows.filter(r=>r.keep).map(r=>r.text);}
// A prose ticket with nothing suggested: the person writes the first check with the picker.
const coldStart=()=>Boolean(ed?.askAgent&&!ed.ownWords);
// Header for the editor of a ticket with nothing saved. It counts only what would be saved now.
function draftHead(){
 const rows=shownRows(),k=keptChecks().length;
 const aiRows=rows.filter(r=>r.ai);
 if(aiRows.length&&!ed.ownWords){
  const open=openCriteria().length;
  return {pill:['Draft','neutral'],title:!k?'No checks are ticked':`Claude drafted ${plural(aiRows.length,'check')} for you`,sub:`From the ticket and your preview page. Review each outcome before saving. ${open?openCriteriaHead(open):'Nothing runs until you approve.'}`};
 }
 if(ed.askAgent){
  if(ed.ownWords)return {pill:['Draft','neutral'],title:'Write checks in your own words',sub:'One check per line. Put the exact words from the page in quotes, or the browser has nothing to click or look for.'};
  if(!k){const browserable=ed.criteria.filter(c=>!needsPerson(c.text)).length;
  if(ed.criteria.length&&!browserable)return {pill:['No checks','neutral'],title:'This ticket is for a person to test',sub:'Its acceptance criteria ask for testing a browser check cannot confirm. You can still add a check below if part of it shows on the page.'};
  return {pill:['No checks','neutral'],title:'Write the first check for this ticket',sub:browserable?criteriaIntro(browserable):'This ticket has no exact text to check yet. Say what the page should show. Start with one visible outcome, then build up the journey.'};}
  return {pill:['Draft','neutral'],title:`${plural(k,'check')} ready to save`,sub:'Add more, or save now. Nothing runs until you approve the checks.'};
 }
 if(rows.length||ed.ownWords&&k){
  const loose=rows.some(r=>r.optional&&ownWords(r.text));
  // Heading and origin from the kept rows' own sources (execution/presentation.mjs draftOrigin); with none kept, from the rows shown.
  const keptRows=ed.rows.filter(r=>r.keep),o=draftOrigin(keptRows.length?keptRows:rows);
  const untick=o.mine?'Untick any you no longer want.':'Review each outcome before saving.';
  const partialCount=openPartial().length,openTotal=openCriteria().length;
  const hasMissingSuggestions=!ed.ownWords&&k>0&&openTotal>0;
  return {pill:hasMissingSuggestions?['Draft · gaps open','warn']:['Draft','neutral'],title:!k?'No checks are ticked':ed.ownWords?`${plural(k,'check')} in your own words`:o.title,
   sub:hasMissingSuggestions?`Add the remaining items from the ticket below, or save as-is. Nothing runs until you approve.`
    :loose?`Unticked lines below need exact page text before a browser can verify them.`
    :`${o.lead} ${untick} ${partialCount?openCriteriaHead(openTotal):rows.some(r=>ownWords(r.text))?'Lines with no quoted text are kept as written.':'Review against the ticket before saving. Nothing runs until you approve.'}`.trim()};
 }
 return {pill:['No checks','neutral'],title:'No checks yet',sub:`${ed.ticketNote||'Nothing has been saved for this ticket.'} Add a check below by picking what the page should show.`};
}
function draft(){return {criteria:keptChecks(),assumptions:lines(ed.assumptions),questions:lines(ed.questions)};}
// Recover one generated assertion across a Jira iframe remount. Store only a
// criterion index and expiry under an opaque scope. Never persist free text.
let recoveryKey='';
async function recoveryScope(s,context){
 if(!s.canEdit||!s.viewer||!s.issue?.id||!s.sourceHash||!s.current?.mission?.version||
    s.status!=='STALE'||agentChecks(s).length)return '';
 try{
  const scope=JSON.stringify([context.cloudId,context.localId,s.viewer,s.issue.id,s.sourceHash,s.revision,s.current.mission.version,defaultUrlFor(s)]);
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(scope));
  return 'rc:outcome:'+Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
 }catch{return '';}
}
function forgetOutcome(){
 if(!recoveryKey)return;
 try{sessionStorage.removeItem(recoveryKey);}catch{}
}
function rememberOutcome(criterion,sentence){
 if(!recoveryKey||ed.ownWords||ed.agentShown)return;
 const m=state.current.mission,index=ed.criteria.indexOf(criterion);
 const action=relatedClick(criterion.text,m.criteria.map(line=>parseCheck(line)));
 if(index<0||!action||canonicalCheck('CLICK_THEN_SEE',action)!==sentence)return;
 const expected=[...m.criteria,sentence];
 placeAssertion(expected,sentence,criterion.text);
 if(JSON.stringify(expected)!==JSON.stringify(keptChecks())||
    ed.assumptions!==(m.assumptions??[]).join('\n')||ed.questions!==(m.questions??[]).join('\n'))return;
 try{sessionStorage.setItem(recoveryKey,JSON.stringify({index,until:Date.now()+600000}));}catch{}
}
function restoreOutcome(){
 if(!recoveryKey)return;
 try{
  const marker=JSON.parse(sessionStorage.getItem(recoveryKey));
  if(!marker)return;
  const {index,until}=marker;
  if(!Number.isInteger(index)||!Number.isFinite(until)||until<=Date.now())return;
  newEditor(state);
  const criterion=ed.criteria[index];
  if(!criterion||criterionDone(criterion)||criterion.recorded)return;
  const action=relatedClick(criterion.text,keptChecks().map(line=>parseCheck(line)));
  if(!action)return;
  const sentence=canonicalCheck('CLICK_THEN_SEE',action);
  if(!sentence||!addRow(sentence,'added'))return;
  placeAssertion(ed.rows,sentence,criterion.text);
  criterion.check=sentence;
  refreshDraftCoverage();
  if(openCriteria().length||saveProblem(state))return;
  ed.outcomeAdded=true;editing=true;dirty=true;
  say('Recovered your unsaved outcome. Review it before saving.');
 }catch{/* Storage may be unavailable in embedded browsers. */}
 finally{if(!editing){ed=null;forgetOutcome();}}
}
// Further edits are outside the single-outcome recovery contract.
app.addEventListener('input',()=>{if(ed?.outcomeAdded)forgetOutcome();},true);
app.addEventListener('click',event=>{
 if(ed?.outcomeAdded&&event.target.closest('button:not(#save,#cancel,#refresh)'))forgetOutcome();
},true);
function saveProblem(s){
 const n=keptChecks().length;
 if(!s.canEdit)return 'You need the Edit Issues permission on this ticket to save checks.';
 const pending=!dirty&&s.current?.mission?.criteria?.length&&ed?.kind==='CLICK_THEN_SEE'&&openItem(ed.fromCriterion);
 if(pending&&relatedClick(pending.text,keptChecks().map(line=>parseCheck(line))))return 'Add the outcome to your draft or select “Choose another requirement” before saving.';
 if(!dirty&&s.current?.mission?.criteria?.length&&ed?.rows.some(r=>r.source==='agent'&&!r.ai))return 'Choose an outcome to include or edit the draft before saving.';
 if(ed?.editingRow)return 'Apply or cancel the check edit before saving.';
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
const OWN_EVIDENCE={VERDICT_ONLY:'pass or fail for each check, nothing from the page.',REDACTED_LINES:'short lines with partial redaction. Sensitive text may remain.',FULL:'full evidence lines.'};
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
const expiredText=hours=>`Approval expired (${approvalExpiryLabel(hours)} limit, configurable in Setup). Approve again to enable reruns.`;
// Raw browser errors never reach the panel; each stop reason gets one "What to do" line (execution/advice.mjs).
const shownReason=r=>plainLine(r);
const adviceHtml=(reason,ev=[])=>{const a=adviceFor(reason)??adviceFor((Array.isArray(ev)?ev:[]).find(v=>typeof v==='string'&&v.startsWith('Execution stopped'))??'')??(isTechnicalReason(reason)?adviceFor('Execution stopped'):null);/* no advice when the message already ends with the same instruction */return a&&!String(reason??'').includes(a.next.split('. ').at(-1))?`<p class="rc-advice"><strong>What to do:</strong> ${esc(a.next)}</p>`:'';};
// A run's saved reason and "Execution stopped" lines, in the runner's own words, folded away under "Technical details".
// Raw browser errors and our own limits stay in plain words here too (plainLine).
function technicalHtml(reason,ev=[],id=''){
 const items=[technicalDetail(reason),...(Array.isArray(ev)?ev:[]).filter(isStopLine).map(plainLine)].map(t=>String(t??'').trim()).filter(t=>t&&t!=='Execution stopped:');
 const seen=new Set(),list=items.filter(t=>{const k=t.replace(/^Execution stopped:\s*/,'').trim();if(!k||seen.has(k))return false;seen.add(k);return true;});
 return list.length?`<details class="rc-fold rc-tech"${id?` id="${esc(id)}"`:''}><summary>Technical details</summary><ul class="rc-plain">${list.map(t=>'<li>'+esc(t)+'</li>').join('')}</ul></details>`:'';
}
// Saved evidence lines in plain words, without the runner's "Execution stopped" lines (those go under "Technical details").
const shownEvidence=ev=>(Array.isArray(ev)?ev:[]).filter(v=>!isStopLine(v)).map(v=>readableEvidence(plainLine(evidenceLine(v))));
const runReason=j=>resultReason(j.result)!=null?resultSummary(resultReason(j.result)):(j.status==='INCONCLUSIVE'?(j.stopped==='RUNNER_REVOKED'?'The runner was disconnected or replaced before it reported back. Pair a runner, then run again.':j.location==='OWN_RUNNER'?'Your runner did not report back within 30 minutes. It was not retried.':'The run did not report back within 15 minutes. It was not retried.'):j.status==='RUNNING'?'The run has started. The result has not arrived yet.':'');
// The run for the approved checks as they are now, if it has not finished.
function runningJob(s){
 const m=s?.current?.mission,jobs=Array.isArray(s?.execution?.jobs)?s.execution.jobs:[];
 if(s?.status!=='APPROVED'||!m)return null;
 const j=jobs.slice().reverse().find(j=>j.missionVersion===m.version&&j.approvalRevision===s.revision)??null;
 return j&&verdictOf(j)==='RUNNING'?j:null;
}

function firstBuilderField(){
 if(app.querySelector('#builder-before[readonly]'))return 'after';
 const fields=BUILDER_FIELDS[ed.kind];
 return fields.find(([k])=>!String(ed.vals[k]??'').trim())?.[0]??fields[0]?.[0];
}
// Keep the nested editor and its actions in view while moving to a prefilled field.
function focusBuilderField(id){
 const workspace=app.querySelector('.rc-editor-workspace'),field=document.getElementById(id);
 if(!workspace||!field)return;
 workspace.scrollTop=0;
 workspace.scrollIntoView({block:'center'});
 const area=workspace.getBoundingClientRect(),target=field.getBoundingClientRect();
 if(target.bottom>area.bottom-16)workspace.scrollTop+=target.bottom-area.bottom+16;
 field.focus({preventScroll:true});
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
 const cardHasReplay=replayFrames(j).length>0,cardHasShot=j.screenshot?.mime==='image/jpeg'&&/^[A-Za-z0-9+/]+=*$/.test(j.screenshot.data??'');
 const cardEv=evidenceProfile(j,[],{hasReplay:cardHasReplay,hasScreenshot:cardHasShot});
 if(j.jobKind==='CUSTOMER'&&!j.evidenceLoaded&&!cardHasReplay&&!cardHasShot)cardEv.badge='Evidence available on demand';
 return `<article class="rc-run">
  <div class="rc-run-head">${resultPill(verdictOf(j))}<strong>Version ${esc(versionOf(j.approvalRevision))}</strong>${cardEv.badge?pill(cardEv.badge,'neutral'):''}<span class="muted">${esc([when(ts),dur?'took '+dur:'',checkedByText(j)].filter(Boolean).join(' · '))}</span></div>
  ${reason?`<p>${esc(resultSummary(plainReason(reason)))}</p>`:''}${reason||ev.length?adviceHtml(reason,ev):''}
  ${(lines=>lines.length?`<ul class="rc-plain">${lines.map(v=>`<li>${esc(v)}</li>`).join('')}</ul>`:'')(shownEvidence(ev))}
  ${technicalHtml(reason,ev)}
  ${j.jobKind==='CUSTOMER'?`<button data-run-evidence="${esc(j.slot)}">Open full evidence for run ${esc(j.slot)}</button>`:''}
  <p class="muted">Requested ${esc(when(j.startedAt))} · ${j.requestedBy?`Requester: ${esc(j.requestedBy===state.viewer?'you':j.requestedBy)}`:'Requester not recorded for this older run'} · ${j.location==='OWN_RUNNER'?'No hosted allowance used':`${j.allowanceCost??1} hosted run reserved`}${j.previousRun?` · Follows run ${esc(j.previousRun)}`:''}</p>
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
 const savedTarget=s.projectConfig?.defaultPreviewUrl;
 const otherPreview=j=>j?.jobKind==='CUSTOMER'&&j.location!=='OWN_RUNNER'&&s.ownRunner?.executionMode!=='OWN_RUNNER'&&savedTarget&&j.previewUrl&&j.previewUrl!==savedTarget;
 const latestApprovedRun=ordered.find(isCurrent);
 const previousTargetRun=!editor&&otherPreview(latestApprovedRun)?latestApprovedRun:null;
 const currentRun=editor||previousTargetRun?null:latestApprovedRun??null;
 const verdict=verdictOf(currentRun);
 const hasResult=Boolean(currentRun)&&verdict!=='RUNNING';
 const perCheck=hasResult?perCheckResults(m.criteria,currentRun.result?.evidence):null;
 // Not confirmed only because of how the checks are written: the next step is to edit them, not the preview.
 const checkSide=hasResult&&checkSideOnly(verdict,perCheck);
 const olderRuns=ordered.filter(j=>j!==currentRun);
 const approver=s.current?.actor===s.viewer?'you':'a Jira reviewer';
 // Approval expiry respects the project's configured validity window (24h default, 72h, 7d, or 0 for no time expiry),
 // measured on server time. Run target changes still invalidate immediately in every mode.
 const expiryHours=approvalExpiryHoursOf(s.projectConfig?.approvalExpiryHours);
 const expLabel=approvalExpiryLabel(expiryHours);
 const lapse=approved&&!editor?approvalLapse({at:s.current?.at,target:{changedAt:s.runTargetChangedAt??s.ownRunner?.changedAt},now:serverNow(),expiryHours}):{};
 const moved=lapse.moved===true,expired=lapse.expired===true||moved;
 if(expired){customerConfirmation=null;confirmSameBuild=false;}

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
 // Admission refuses a second run of the same checks on the same preview build. The panel
 // cannot see the preview's current build, so it says which build already has a run.
 const sameChecksRun=m?ordered.find(j=>j.jobKind==='CUSTOMER'&&!otherPreview(j)&&j.missionVersion===m.version&&j.build)??null:null;
 const buildOf=j=>String(j?.build??'').slice(0,10)+buildName(j);
 // Mirrors the admission rule: a run that stopped before any check, or never reported back, may run again on the same build.
 const provedNothing=(run,verdict)=>{if(verdict!=='INCONCLUSIVE')return false;const ev=run?.result?.evidence;return !Array.isArray(ev)||!ev.length||ev.every(e=>typeof e==='string'&&e.startsWith('Execution stopped'));};
 // These checks already ran on the last known build (hosted runs only). A run on that build is refused and uses no run.
 const repeatJob=!own&&sameChecksRun&&!provedNothing(sameChecksRun,verdictOf(sameChecksRun))?sameChecksRun:null;
 // The same checks already ran on the last known build: running again only makes sense after a new deploy.
 const sameBuildRepeat=Boolean(currentRun?.jobKind==='CUSTOMER'&&currentRun.build&&!provedNothing(currentRun,verdict)&&!own);
 const block=s.serviceUnavailable&&!judge?{kind:'unavailable',text:'Run settings could not be confirmed. Saved checks and results are still available. Recheck status before changing settings.'}:runBlock({judge,customer,allowance,customerPath:onCustomerPath,setupBlockers,boardLink:Boolean(boardUrl()),dayText:ts=>day(ts)||ts});
 // What stops a run now, if anything. A passed result keeps its green headline only when this is null.
 const stopNow=approved&&!editor?passBlocker({expired,moved,sameBuildRepeat,repeatBuild:currentRun?.build?buildOf(currentRun):'',setupBlockers,block,qaStatus:s.readiness?.qaStatus,expiryHours}):null;
 // The single line under a Run button that can be pressed.
 const allowanceLine=own?'':allowanceLineOf({judge,customer,allowance,execution}); // Runs on your own runner do not use the site's run allowance.
 // An offline runner does not block the button: a run waits up to 30 minutes for it. The warning sits under the button.
 const ownOffline=own?setupRows.find(r=>r.id==='own-runner'&&r.status==='offline'):null;
 const statusBlock=setupBlockers.find(r=>r.id==='status');
 const readinessActions=ownOffline||statusBlock||block?.kind==='unavailable'||customerAttempted?`<div class="actions rc-recheck"><button type="button" id="refresh-readiness" ${busy?'disabled':''}>Recheck status and runner</button><span class="muted">Refresh only · No run used</span></div>`:'';
 const ownerLabel=r=>r?.id==='status'?`<strong>Ticket owner · ${esc(s.issue.status)} → ${esc(s.readiness.qaStatus||'required status')}</strong><br>`:'';
 const offlineHtml=ownOffline?`<p class="rc-hint" id="run-runner-offline"><strong>Runner owner</strong> · ${esc(ownOffline.detail)} ${esc(ownOffline.next)}<br>Use the existing configuration on the paired machine.</p>`:'';
 // Shown with 2 or fewer free runs left, or after a refusal for lack of runs. It opens a box here; it sends nothing.
 const more=customer||!judge?askForMore({allowance,own:Boolean(own),refused:runsRefused}):null;
 const moreHtml=more?`<p class="muted" id="more-runs">Need more runs? <button class="link" id="ask-more" aria-expanded="${askMoreOpen}">Ask for more</button></p>${askMoreOpen?`
   <div class="rc-pairing" role="region" aria-label="Ask for more runs">
    <p>${esc(MORE_RUNS_NOTE)}</p>
    <p class="source">${esc(more.email)}</p>
    <p class="source" id="ask-more-text">${esc(more.body)}</p>
    <div class="actions"><button id="copy-ask-more">Copy request</button><button id="email-ask-more">Open email</button></div>
   </div>`:''}`:'';
 const instantList=s.instantChecks??[];
 const latestInstant=instantList.slice().reverse().find(r=>r.missionVersion===m?.version&&r.approvalRevision===s.revision)??null;
 const olderInstant=instantList.filter(r=>r!==latestInstant);
 const quickCount=m?previewPlan(m.criteria).filter(c=>c.kind!=='BROWSER_REQUIRED').length:0;
 // Shown only when it can be started and would answer at least one check; saved results stay readable.
 const quickUsable=QUICK_CHECK_AVAILABLE&&quickCount>0;
 const urlValue=defaultUrlFor(s);
 const ctx={previews:[],pullRequests:[],specs:[],...(s.linkedContext??{})};
 const pendingAgent=editor?[]:[...new Set(agentChecks(s).filter(c=>!m?.criteria?.includes(c)))];
 const staleAgent=!editor&&s.agentSuggestion?.stale===true;

 // Ticket criteria saved without a check & requirement coverage breakdown (computed early for header, decision summary, and actions).
 const firstFailure=perCheck?.find(r=>r.status==='FAILED');
 const failureShape=firstFailure&&parseCheck(firstFailure.criterion);
 const newlyShown=firstFailure&&browserRead(firstFailure.criterion,currentRun.result)?.split('newly shown: ')[1];
 const failureTitle=failureShape?.kind==='CLICK_THEN_SEE'&&newlyShown&&newlyShown.length<80
  ?`${failureShape.click} showed ${newlyShown} · expected ${failureShape.see}`
  :firstFailure?`Failed · ${shortCheck(firstFailure.criterion)}`:'Browser check failed';
 const captures=hasResult?replayFrames(currentRun,m?.criteria??[]):[];
 const failureFrame=firstFailure?resultFrame(captures,m.criteria.indexOf(firstFailure.criterion)+1):null;
 const replayTarget=failureFrame?.after??failureFrame?.before??0;
 const replayLabel=failureFrame?(failureFrame.after===null?'Before action':'Show failed step'):'View replay';
 const notCovered=notCoveredOf(s.current);
 const reqCoverage=!editor&&m&&!checksFromExamples(s.current)?mapRequirementsToChecks(String(s.issue?.description??''),m.criteria,notCovered):null;
 const coverageGaps=reqCoverage?reqCoverage.items.filter(it=>it.status!=='matched'):[];
 const detectedGapCount=coverageGaps.length;
 const gapTotal=Math.max(detectedGapCount,notCovered.length);

 // ---- Header: crisp single-line status without repeating policy essays ----
 let head;
 if(editor){
  if(m)head={pill:['Editing','neutral'],title:s.status==='STALE'?'Review the checks against the new ticket text':'Edit the checks',sub:'Saving replaces the current checks. They need a new approval before anything runs.'};
  else head=draftHead();
 }else if(s.status==='DRAFT')head={pill:['Needs approval','warn'],title:n===1?'1 check waiting for approval':`${n} checks waiting for approval`,sub:`Version ${V} · nothing runs until approved.`};
 else if(s.status==='NEEDS_CLARIFICATION')head={pill:['Questions open','warn'],title:'Answer the open questions before approving',sub:`Saved with ${plural(m.questions.length,'open question')}.`};
 else if(s.status==='MODE_CHANGED'){
  const nowMode=MODE_WORDS[execution.mode],thenMode=s.current?.executionMode;
  const what=nowMode&&execution.mode!==thenMode?`Browser checks switched to ${nowMode}.`:'Browser check mode changed.';
  head={pill:['Needs approval','warn'],title:'Approve checks again',sub:`${what} Checks are unchanged.`};
 }else if(s.status==='STALE'){
  head={pill:['Out of date','warn'],title:'Ticket edited — review checks',sub:`${s.staleNotice?.detectedAt?'Edited '+when(s.staleNotice.detectedAt):'The ticket changed after review'}.`};
 }else if(!currentRun){
  const runBlocker=orderedRunBlockers({awaitingNewBuild:Boolean(repeatJob),repeatBuild:repeatJob?buildOf(repeatJob):'',expired,moved,expiryHours});
  head=runBlocker?{pill:runBlocker.pill,title:runBlocker.title,sub:`Version ${V} · approved by ${approver} on ${day(s.current.at)}.`}
   :{pill:['Approved','info'],title:block||customerAttempted?'Plan approved · Run blocked':ownOffline?'Plan approved · Runner offline':'Approved — ready to run',sub:`Version ${V} · approved by ${approver} on ${day(s.current.at)}.`};
 }
 else if(!hasResult)head={pill:[currentRun.executionPhase==='QUEUED'?'Queued':currentRun.executionPhase==='EXECUTING'?'Executing':'Running','info'],title:currentRun.executionPhase==='QUEUED'?'Browser check is queued':currentRun.executionPhase==='EXECUTING'?'Your runner is executing the checks':'Browser check is running',sub:RUNNING_NOTE};
 else{
  const ts=currentRun.result?.completedAt??currentRun.startedAt,dur=currentRun.result?.completedAt?durationText(currentRun.startedAt,currentRun.result.completedAt):'';
  const counted=perCheck?resultCounts(perCheck):'';
  const demoOnlyNow=checksFromExamples(s.current),coverageUnreviewed=!gapTotal&&!demoOnlyNow&&s.current?.coverageReviewed!==true;
  const durLabel=dur?(currentRun.location==='OWN_RUNNER'?`took ${dur}`:`turnaround ${dur}`):'';
  const meta=[`Version ${V}`,`run ${when(ts)}`,durLabel].filter(Boolean).join(' · ');
  const title=verdict==='PASSED'?(gapTotal?`${plural(n,'check')} passed · ${plural(gapTotal,'coverage gap')}`:coverageUnreviewed?`${plural(n,'check')} passed · coverage unconfirmed`:`All ${plural(n,'check')} passed`.replace('All 1 check','The 1 check'))
   :verdict==='FAILED'&&firstFailure?failureTitle
   :counted?counted.charAt(0).toUpperCase()+counted.slice(1)
   :verdict==='FAILED'?'Browser check failed'
   :verdict==='BLOCKED'?'Browser check was blocked'
   :'Browser check not confirmed';
  if(verdict==='PASSED'&&gapTotal)head={pill:['Coverage gaps','warn'],title,sub:meta};
  else if(verdict==='PASSED'&&stopNow)head={pill:[stopNow.pill,'warn'],title:stopNow.title,sub:meta};
  else if(verdict==='PASSED'&&demoOnlyNow)head={pill:['Demo passed','warn'],title,sub:meta};
  else if(verdict==='PASSED'&&coverageUnreviewed)head={pill:['Coverage unreviewed','warn'],title,sub:meta};
  else head={pill:[resultLabel(verdict),resultTone(verdict)],title,sub:meta};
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
   :!currentRun?{state:'current',title:'Run in a browser',sub:block?'Run blocked':ownOffline?'Runner offline':'You are here'}
   :!hasResult?{state:'current',title:'Run in a browser',sub:currentRun?.executionPhase==='QUEUED'?'Waiting for runner':'Running now'}
   :verdict==='PASSED'?{state:'done',title:'Run in a browser',sub:`Passed ${day(currentRun.result?.completedAt??currentRun.startedAt)}`}
   :{state:'current',title:'Run in a browser',sub:resultLabel(verdict)}
 ];

 // ---- Body pieces ----
 const candidates=editor?quotedCandidates([s.issue?.title,s.issue?.description,...ed.rows.map(r=>r.text),...lines(ed.ownText)]):[];
 // Starting-state texts already seen in saved/drafted See checks so users never have to retype "Starting from".
 const startCandidates=editor?startingTextCandidates(keptChecks()):[];
 const tagFor=r=>r.ai?`<span class="pill pill-agent" title="${esc(agentTag(r.agent))}">${esc(AI_TAG)}</span>`:r.source==='agent'?pill(agentTag(r.agent),'agent'):r.source==='ticket'?`<span class="pill pill-neutral"${r.from&&r.from!==r.text?` title="${esc('Ticket line: '+r.from)}"`:''}>From the ticket</span>`:r.source==='saved'?pill('Saved','neutral'):r.source==='example'?pill('Example','neutral'):pill('Added by you','info');
 const editFields=row=>{
  const p=parseCheck(row.text);
  const values={before:p.from,after:p.see??p.path,text:p.see??p.path,control:p.click,field:p.fill,value:p.value};
  return `<li class="rc-inline-editor"><form id="edit-check-form">
   ${BUILDER_FIELDS[p.kind].map(([key,label])=>`<label>${esc(label)}<input name="${key}" value="${esc(values[key]??'')}" required></label>`).join('')}
   <p role="alert" id="edit-error" class="rc-error" hidden></p>
   <div class="actions"><button class="primary" type="submit">Apply edit</button><button type="button" id="cancel-row">Cancel edit</button></div>
  </form></li>`;
 };
 const problem=editor?saveProblem(s):'';
 const keptCount=editor?keptChecks().length:0;

 // Compact 4-row Decision Summary (Finding #4): Browser result · Coverage · Approval · Next step.
 // A verdict applies only to the recorded build and approval. Availability for another
 // run is a separate question, and a passing demo never establishes ticket coverage.
 const stale=s.status==='STALE';
 const directGap=!editor&&stale&&!pendingAgent.length&&coverageGaps.length===1&&!coverageGaps[0].recordedNotCovered&&coverageGaps[0].status==='unchecked'&&!needsPerson(coverageGaps[0].text)&&relatedClick(coverageGaps[0].text,m.criteria.map(line=>parseCheck(line)));
 const editLabel=pendingAgent.length?'Review '+plural(pendingAgent.length,'agent suggestion'):directGap?'Add missing outcome':stale?'Review the checks':'Edit checks';
 const evidenceRun=stale?ordered[0]:currentRun;
 const resultScope=()=>{
  if(stale)return ['warn',jobs.length?'Previous evidence no longer applies':'The saved checks need a new review',s.canEdit?'Review the changed ticket, approve the revised checks and run them.':'Ask the ticket owner to review the changes and run newly approved checks.'];
  if(!hasResult)return null;
  if(checksFromExamples(s.current))return ['warn','Demo checks only','Replace the examples with checks for this ticket.'];
  if(verdict==='FAILED')return ['fail','',''];
  if(verdict!=='PASSED')return ['warn','Result unconfirmed','Check where the run stopped before relying on this result.'];
  if(gapTotal)return ['warn','',''];
  if(expired)return ['warn','',''];
  if(s.current?.coverageReviewed!==true)return ['warn','Coverage still needs review','Compare the approved checks with the ticket requirements.'];
  if(!currentRun.build)return ['warn','Build not recorded','Verify which build was tested before relying on this pass.'];
  return ['pass','Approval current · Coverage confirmed','Use this pass only if the tested build matches your release candidate.'];
 };
 const scope=editor?null:resultScope();
 // Match the current wording to the actual saved checks, including their starting state.
 // A textual match is not proof of execution or a renewed approval.
 const comparisonTable=(items,includeOther=false)=>{
  if(!items?.length)return '';
  const seen=new Set(),rows=items.map(item=>{
   const related=[...item.matchedChecks,...item.reviewMatches];
   const note=item.recordedNotCovered?'Marked uncovered · review required'
    :item.status==='needs_person'?'Manual review required. '+(item.reason||NEEDS_PERSON_NOTE)
    :item.status==='partial'?'Missing · '+item.missingObligations.join(', ')
    :item.status==='unchecked'?'No matching check':'';
   const checks=related.map(c=>{
    seen.add(c.num);
    return `<div title="${esc(c.check)}">#${c.num} · ${esc(friendlyCheck(c.check))} ${ownTag(c.check)}</div>`;
   }).join('');
   return `<tr${note?' class="rc-diff-gap"':''}><td>${esc(item.text)}</td><td>${checks}${note?`<strong>${esc(note)}</strong>`:''}</td></tr>`;
  });
  if(includeOther)m.criteria.forEach((check,i)=>{
   if(!seen.has(i+1))rows.push(`<tr><td>No automatic match</td><td title="${esc(check)}">#${i+1} · ${esc(friendlyCheck(check))} ${ownTag(check)}</td></tr>`);
  });
  return `<table class="rc-check-diff" aria-label="Ticket and check comparison"><thead><tr><th scope="col">Current requirement</th><th scope="col">${stale?'Previous':approved?'Approved':'Saved'} checks · v${esc(V)}</th></tr></thead><tbody>${rows.join('')}</tbody></table>`;
 };
 const comparePlan=()=>reqCoverage?.total?`${comparisonTable(reqCoverage.items,true)}
  <p class="muted">Check numbers show run order. Review automatic matches.${reqCoverage.cut?' Only part of the ticket was mapped. Review the full description.':''}</p>`:checkList(m.criteria);
 const decisionBanner=()=>{
  const [tone,title,next]=scope;
  const run=evidenceRun;
  const meta=run?[(stale?'Previous run ':'Run ')+(run.slot??''),stale?resultLabel(verdictOf(run)):'',run.build?'Build '+buildOf(run):''].filter(Boolean).join(' · '):'';
  const full=run?.jobKind==='CUSTOMER'&&run.result&&Number.isInteger(run.slot);
  // Never attribute a newer plan's final step to an older run, or infer it from a verdict alone.
  const showBoundary=run&&m.version&&run.missionVersion===m.version&&verdictOf(run)==='PASSED'
   &&!checksFromExamples(s.current)&&(stale||gapTotal||n>4);
  const rows=showBoundary?perCheckResults(m.criteria,run.result?.evidence):null;
  const last=rows?.length&&rows.every(row=>row.status==='PASSED')?rows.at(-1).criterion:null;
  const status=[moved?'Settings changed':expired?'Approval expired':'',gapTotal?(verdict==='PASSED'?'':plural(gapTotal,'coverage gap')):s.current?.coverageReviewed!==true?'Coverage unconfirmed':''].filter(Boolean).join(' · ');
  return `<section id="rc-scope" class="rc-scope is-${tone}${title?'':' is-compact'}" aria-label="Release review">
   ${title?`<strong>${esc(title)}</strong>`:''}
   ${last?`<p class="rc-boundary"><b>${stale?'Previous run':'Run '+esc(run.slot)} · Last passed check (#${n})</b><br>${esc(friendlyCheck(last))}</p>`:''}
  ${stale&&coverageGaps.length?`<div class="rc-missing"><strong>${esc(plural(coverageGaps.length,'requirement gap'))}</strong>
   ${comparisonTable(coverageGaps)}
  </div>`:''}
   ${next?`<p>${esc(next)}</p>`:''}
   ${tone==='pass'&&n<=4?`<ul class="rc-verified">${m.criteria.map(c=>`<li>${esc(shortCheck(c))}</li>`).join('')}</ul>`:''}
   ${meta?`<div class="rc-proof"><span>${esc([meta,!title?status:''].filter(Boolean).join(' · '))}</span>${full&&(stale||!firstFailure||!captures.length)?`<button type="button" class="link" data-run-evidence="${esc(run.slot)}">${stale?'View previous evidence':firstFailure&&captures.length?'Run details':'View full evidence'}</button>`:''}</div>`:''}
  </section>`;
 };
 const decisionSummaryHtml=(compact=false)=>{
  if(editor||!m)return '';
  const ds=decisionSummary({
   status:s.status,
   verdict:verdict??'',
   checksCount:n,
   passedCount:perCheck?perCheck.filter(r=>r.status==='PASSED').length:0,
   failedCount:perCheck?perCheck.filter(r=>r.status==='FAILED'||r.status==='BLOCKED').length:0,
   build:!compact&&currentRun?.build?buildOf(currentRun):'',
   runDay:!compact&&currentRun?day(currentRun.result?.completedAt??currentRun.startedAt):'',
   gapCount:detectedGapCount,
   notCoveredCount:notCovered.length,
   examplesOnly:checksFromExamples(s.current),
   coverageReviewed:!gapTotal&&s.current?.coverageReviewed===true,
   expired:lapse.expired===true,
   moved,
   expiryHours,
   setupBlocker:setupBlockers[0]??null,
   qaStatus:s.readiness?.qaStatus??'',
   hasRun:hasResult,
   executionPhase:currentRun?.executionPhase,
   running:Boolean(currentRun)&&!hasResult
  });
  if(compact&&scope)return decisionBanner();
  if(compact)return `<dl class="rc-review-facts" aria-label="Review status"><div><dt>Checks</dt><dd class="is-${ds.browser.tone}">${esc(ds.browser.value)}</dd></div><div><dt>Coverage</dt><dd class="is-${ds.coverage.tone}">${esc(ds.coverage.tone==='pass'?'Confirmed':ds.coverage.value)}</dd></div><div><dt>Approval</dt><dd class="is-${ds.approval.tone}">${esc(moved?'Settings changed':lapse.expired?'Expired':ds.approval.tone==='pass'?'Current':ds.approval.value)}</dd></div></dl>`;
  return `<details class="rc-fold rc-summary-details" id="rc-decision-details"><summary>Coverage, approval and result details</summary><dl class="rc-decision" id="rc-decision-summary" aria-label="Readiness summary">
   <div class="rc-decision-row"><dt>Checks</dt><dd class="is-${ds.browser.tone}">${esc(ds.browser.value)}</dd></div>
   <div class="rc-decision-row"><dt>Coverage</dt><dd class="is-${ds.coverage.tone}">${esc(ds.coverage.value)}</dd></div>
   <div class="rc-decision-row"><dt>Approval</dt><dd class="is-${ds.approval.tone}">${esc(ds.approval.value)}</dd></div>
   <div class="rc-decision-row"><dt>Next step</dt><dd class="is-${ds.next.tone}">${esc(ds.next.value)}</dd></div>
  </dl><p class="muted">Browser results confirm the approved checks on the tested preview. Coverage is reviewed by a person; release approval remains your team’s decision.</p></details>`;
 };

 const shown=editor?shownRows():[];
 const cold=editor&&coldStart();
 // Nothing to save yet on a prose ticket: the Save button waits for the first check.
 const saveHidden=()=>ed.askAgent&&keptChecks().length===0;
 const sampleButton=asLink=>`<button ${asLink?'class="link" ':''}id="load-sample" aria-describedby="sample-note" ${busy?'disabled':''}>${esc(EXAMPLES_BUTTON)}</button>`;
 const sampleNote=`<span class="muted" id="sample-note">${esc(EXAMPLES_NOTE)}</span>`;
 // Visible, but second to the picker: the person can always write the first check themselves.
 const askHtml=()=>`
  <details class="rc-fold rc-fold-box rc-ask" id="rc-ask">
   <summary>Suggest checks with Atlassian MCP</summary>
   <textarea id="agent-prompt" class="rc-prompt" readonly rows="2" aria-label="Prompt for your coding agent" aria-describedby="rc-ask-note">${esc(agentPrompt(s.issue?.key,MAX_CHECKS))}</textarea>
   <div class="actions">
    <button id="copy-prompt" ${busy?'disabled':''}>Copy prompt</button>
    <button id="check-suggestions" ${busy?'disabled':''}>Check for suggestions</button>
   </div>
   <p class="muted" id="rc-ask-note">Works with a coding agent that has ReadyCheck connected, such as Claude Code or Cursor. What it suggests appears here. You save the draft. Approval and execution are separate steps.</p>
  </details>`;
 // Separate appended proposals visually without changing the browser execution order.
 const savedCount=m?.criteria?.length??0;
 const splitProposal=editor&&ed.agentShown&&!ed.ownWords&&savedCount>0&&shown.length>savedCount
  &&m.criteria.every((text,i)=>shown[i].source==='saved'&&shown[i].text===text&&shown[i].keep)
  &&shown.slice(savedCount).every(r=>r.source==='agent'&&!r.ai);
 const checksHeading=`<h2 id="${splitProposal?'rc-saved-h':'rc-checks-h'}">What should be true on the preview</h2>${targetHost&&safePreviewUrl(targetUrl)?`<button class="link rc-host" data-open="${esc(safePreviewUrl(targetUrl))}" title="Open the preview in a new tab">${esc(targetHost)}</button>`:targetHost?`<span class="rc-host">${esc(targetHost)}</span>`:''}`;
 const proposedFor=r=>{
  if(r.keep)return ed.criteria.find(c=>c.matchedChecks?.some(mc=>mc.check===r.text))?.text;
  // Preview the link without marking the excluded outcome as covered.
  const preview=mapRequirementsToChecks(String(s.issue?.description??''),[...keptChecks(),r.text],notCovered);
  return preview.items.find(c=>c.matchedChecks?.some(mc=>mc.check===r.text))?.text;
 };
 const listHtml=(rows=shown,offset=0,proposed=false)=>`
  <section aria-labelledby="${splitProposal&&!proposed?'rc-saved-h':'rc-checks-h'}">
   <div class="rc-head">${proposed?`<h2 id="rc-checks-h">${plural(rows.length,'proposed change')} · ${savedCount} unchanged</h2>`:checksHeading}${!splitProposal&&!ed.ownWords&&shown.length>1?`<div class="actions"><button type="button" class="link" id="toggle-all-checks" ${busy?'disabled':''}>${shown.every(r=>r.keep)?'Untick all':'Tick all'}</button></div>`:''}</div>
   ${proposed?`<p class="rc-draft-count" aria-live="polite">${savedCount} saved → ${keptCount} in draft · Untested</p>`:''}
   ${ed.agentNote?`<p class="muted">${esc(ed.agentNote)}</p>`:''}
   ${ed.ownWords?`
    <label for="criteria">Checks, one per line</label>
    <textarea id="criteria" rows="7" maxlength="24000" placeholder='See "3 products".&#10;From "3 products", click "Available only", then see "2 products".' ${busy?'disabled':''}>${esc(ed.ownText)}</textarea>
    <p class="muted">Example: Clicking "Add to cart" shows "Cart (1)"</p>
    <p class="muted">The browser confirms a check most reliably when it names the exact text in quotes, like the examples the picker below writes.</p>
    <p><button class="link" id="use-list" ${busy?'disabled':''}>Back to the tick list</button></p>`
   :shown.length?`<ol class="rc-list rc-picklist">${rows.map((r,index)=>{const i=index+offset,requirement=proposed&&proposedFor(r);return `<li class="${proposed?'rc-proposal ':''}${r.keep?'':'is-off'}${r.optional?' is-optional':''}">
     ${proposed?`<div class="rc-proposal-source">${tagFor(r)}<span class="muted">Draft · ${r.keep?'Included':'Excluded'} · Untested</span>${requirement?`<strong>${esc(requirement)}</strong>`:''}</div>`:''}
     <input type="checkbox" id="keep-${r.id}" data-keep="${r.id}" ${r.keep?'checked':''} ${busy?'disabled':''} aria-label="Keep check ${i+1}">
     ${proposed?`<label class="rc-include" for="keep-${r.id}">Include in draft</label>`:''}
     <label class="rc-grow" for="keep-${r.id}" title="${esc(r.text)}">${r.keep&&!proposed?'<span class="rc-stage">'+esc(stageLabel(shown,i))+'</span>':''}${esc(friendlyCheck(r.text))}${r.keep&&sharesPreviousAction(keptChecks(),keptChecks().indexOf(r.text))?'<span class="rc-obs rc-shared-action">Additional outcome of the previous action — the browser does not click twice.</span>':''}${r.ai&&r.criterion?`<span class="rc-obs">${esc(aiSourceLine(r.criterion))}</span>`:''}</label>
     ${BUILDER_FIELDS[parseCheck(r.text).kind]?.length?`<button type="button" class="link" data-edit-row="${r.id}" aria-label="Edit check ${i+1}" ${busy||ed.editingRow?'disabled':''}>Edit</button>`:''}
     ${shown.length>1?`<span class="rc-reorder"><button type="button" data-move="-1" data-row="${r.id}" aria-label="Move check ${i+1} up" ${!i||busy||ed.editingRow?'disabled':''}>↑</button><button type="button" data-move="1" data-row="${r.id}" aria-label="Move check ${i+1} down" ${i===shown.length-1||busy||ed.editingRow?'disabled':''}>↓</button></span>`:''}
     <span class="rc-tags">${proposed?'':tagFor(r)}${ownTag(r.text)}</span>
    </li>${ed.editingRow===r.id?editFields(r):''}`}).join('')}</ol>`
   :`<p class="rc-empty">No checks in the list yet. Pick text from the ticket or add the first check below.</p>`}
   ${!ed.ownWords&&shown.some(r=>ownWords(r.text)&&!r.optional)?'<p class="muted" id="own-note">Checks written in your own words are kept exactly as written. A browser run confirms a check most reliably when it comes from the picker below.</p>':''}
  </section>`;
 // The ticket's acceptance criteria in plain words. Each one stays listed until a check is made from it.
 const criteriaHtml=()=>ed.criteria.length?`
  <section aria-labelledby="rc-crit-h">
   <h3 id="rc-crit-h">Acceptance criteria in the ticket</h3>
   <ol class="rc-list rc-crit">${ed.criteria.map((c,i)=>{const done=criterionDone(c),on=ed.fromCriterion===c.id,mapped=Array.isArray(c.matchedChecks)?c.matchedChecks.filter(mc=>kept(mc.check)):[],missing=Array.isArray(c.missingObligations)?c.missingObligations:[];return `<li class="${done?'is-done':''}${on?' is-active':''}">
     <span class="rc-num" aria-hidden="true">${i+1}</span><span class="rc-grow">${esc(c.text)}${!done&&manualReason(c.text)?`<span class="rc-obs">${esc(manualReason(c.text))}</span>`:''}${c.partial&&!done&&missing.length?`<span class="rc-obs">Partly matched (${mapped.map(mc=>'#'+mc.num).join(', ')}) · Not checked: ${esc(missing.join(', '))}</span>`:''}</span>
     ${c.recorded&&c.reviewMatches?.length?`<button type="button" data-reconcile="${c.id}">Use saved ${c.reviewMatches.length===1?'check':'checks'} ${c.reviewMatches.map(m=>'#'+m.num).join(', ')}</button>`:done?`<span class="pill pill-info">${esc(mapped.length>1||(mapped.length&&!c.check)?`Draft ${mapped.map(mc=>'#'+mc.num).join(', ')} · untested`:CRITERION_DONE)}</span>`:needsPerson(c.text)?`<span class="pill pill-neutral" title="${esc(NEEDS_PERSON_NOTE)}">${esc(NEEDS_PERSON_TAG)}</span>`:`<button type="button" data-criterion="${c.id}" aria-pressed="${on}" aria-label="${esc(CRITERION_BUTTON+': '+c.text)}" ${busy?'disabled':''}>${esc(CRITERION_BUTTON)}</button>`}
    </li>`;}).join('')}</ol>
   ${ed.criteria.some(c=>!criterionDone(c)&&needsPerson(c.text))?`<p class="muted">${esc(NEEDS_PERSON_TAG)}: ${esc(NEEDS_PERSON_NOTE)}</p>`:''}
   ${ed.criteriaCut?`<p class="muted">${esc(CRITERIA_CUT)}</p>`:''}
  </section>`:'';
 const fromCriterion=editor?openItem(ed.fromCriterion):null;
 const fromUnsure=Boolean(fromCriterion&&ed.unsure.includes(fromCriterion));
 const openCount=editor?openCriteria().length:0;
 const sharedOutcome=editor&&sharesPreviousAction([...keptChecks(),canonicalCheck(ed.kind,ed.vals)],keptChecks().length);
 const reuse=fromCriterion&&ed.kind==='CLICK_THEN_SEE'&&relatedClick(fromCriterion.text,keptChecks().map(line=>parseCheck(line)));
 const reusing=reuse&&ed.vals.before===reuse.before&&ed.vals.control===reuse.control;
 const builderHtml=()=>`
  <section class="rc-box rc-dashed ${reusing?'rc-attach':''}" aria-labelledby="rc-builder-h">
   <div class="rc-head">
    <h3 id="rc-builder-h">${reusing?'Add an outcome':'Add a check'}</h3>
    <div class="rc-seg" role="group" aria-label="Type of check">${BUILDER_KINDS.slice(0,3).map(([k,label])=>`<button type="button" data-kind="${k}" aria-pressed="${ed.kind===k}" ${busy?'disabled':''}>${esc(label)}</button>`).join('')}</div>
    <details class="rc-fold" id="builder-more-types" ${BUILDER_KINDS.slice(3).some(([k])=>k===ed.kind)?'open':''}><summary>More check types: visibility, navigation &amp; diagnostics</summary><div class="rc-seg" role="group" aria-label="Additional check types">${BUILDER_KINDS.slice(3).map(([k,label])=>`<button type="button" data-kind="${k}" aria-pressed="${ed.kind===k}" ${busy?'disabled':''}>${esc(label)}</button>`).join('')}</div></details>
   </div>
   <div class="rc-builder">
    ${fromCriterion?`<p class="rc-from" id="rc-from">${esc(fromCriterion.text)} <button type="button" class="link" id="criterion-clear" ${busy?'disabled':''}>Choose another requirement</button></p>`:''}
   ${reuse?`<div class="rc-reuse"><strong>${reusing?'Also verify after check '+reuse.number:'New action'}</strong>
    <p>${reusing?'From “'+esc(reuse.before)+'”, the browser clicks “'+esc(reuse.control)+'” once and verifies both outcomes.':'Enter the page state before the new click.'}</p>
    <button type="button" class="link" id="switch-action" ${busy?'disabled':''}>${reusing?'Add a new action instead':'Use the click from check '+reuse.number}</button></div>`:''}
   ${BUILDER_FIELDS[ed.kind].length?`<div class="${BUILDER_FIELDS[ed.kind].length>1?'rc-builder-grid':''}">
     ${BUILDER_FIELDS[ed.kind].map(([k,label,ph])=>`<div><label class="rc-field" for="builder-${k}">${reusing&&k==='after'?'Also expect to see':esc(label)}</label><input type="text" id="builder-${k}" data-builder="${k}" list="rc-candidates" aria-describedby="builder-help help-${k}${ed.invalidField===k&&ed.builderError?' builder-error':''}" maxlength="200" placeholder="${esc(ph)}" value="${esc(ed.vals[k]??'')}" ${reusing&&k!=='after'?'readonly':''} ${ed.invalidField===k&&ed.builderError?'aria-invalid="true"':''} ${busy?'disabled':''}><span class="rc-field-help" id="help-${k}">${esc(FIELD_HELP[k])}</span>${ed.invalidField===k&&ed.builderError?`<p id="builder-error" class="error" role="alert">${esc(ed.builderError)}</p>`:''}</div>`).join('')}
    </div>`:'<p class="muted rc-from-hint">Checks the whole browser journey.</p>'}
    <div class="actions">
     <button id="builder-add" class="primary" ${busy?'disabled':''}>${reusing?'Add verification':'Add check'}</button>
     ${ed.ownWords?'':`<button type="button" class="link" id="own-words" ${busy?'disabled':''}>Or write checks in your own words</button>`}
    </div>
    <p class="rc-preview" aria-live="polite" ${builderPreview()?'':'hidden'}>Check: <span id="builder-preview">${esc(builderPreview())}</span></p>
    <details class="rc-fold rc-builder-guidance"><summary>Help and text suggestions</summary>
    <p class="rc-builder-help" id="builder-help">${esc(BUILDER_HELP[ed.kind])}</p>
    ${safePreviewUrl(targetUrl)?`<button type="button" class="link rc-preview-link" data-open="${esc(safePreviewUrl(targetUrl))}">Open your test site to find the exact text ↗</button>`:''}
    ${!reusing&&!sharedOutcome&&!['SEE','URL_CONTAINS','NO_CONSOLE_ERRORS','NO_FAILED_REQUESTS'].includes(ed.kind)?'<p class="muted rc-from-hint">Checks share one browser session. Consecutive checks with the same starting text and action verify multiple outcomes of one action.</p>':''}
    ${!reusing&&sharedOutcome?'<p class="rc-shared-action">Add another outcome to the previous action. The starting state and click are shared; the browser does not repeat the action.</p>':''}
    ${!reusing&&!sharedOutcome&&!['SEE','URL_CONTAINS','NO_CONSOLE_ERRORS','NO_FAILED_REQUESTS'].includes(ed.kind)&&startCandidates.length?`<div class="rc-chips-bar"><span class="rc-chips-label">Reuse starting text:</span>${startCandidates.map(c=>`<button type="button" class="rc-quick-chip is-start" data-chip-field="before" data-chip-val="${esc(c)}" title="${esc(c)}" ${busy?'disabled':''}>${esc(c)}</button>`).join('')}</div>`:''}
    ${!reusing&&BUILDER_FIELDS[ed.kind].length&&candidates.length?`<div class="rc-chips-bar"><span class="rc-chips-label">Click to fill:</span>${candidates.slice(0,10).map(c=>`<button type="button" class="rc-quick-chip" data-chip-val="${esc(c)}" title="${esc(c)}" ${busy?'disabled':''}>${esc(c)}</button>`).join('')}</div>`:''}
    </details>
   </div>
   <datalist id="rc-candidates">${candidates.map(c=>`<option value="${esc(c)}"></option>`).join('')}</datalist>
   ${ed.builderError&&!ed.invalidField?`<p id="builder-error" class="error" role="alert">${esc(ed.builderError)}</p>`:''}
  </section>`;
 const pickerHtml=()=>!fromCriterion&&ed.outcomeAdded&&!ed.ownWords?`<details class="rc-fold" id="extra-check" ${ed.builderError||ed.moreChecks?'open':''}><summary>Add another check</summary>${builderHtml()}</details>`:builderHtml();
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
 // Concrete missing-check suggestions from ticket text (Finding #3):
 // Presents specific missing items ("Also verify Trail Backpack, Camp Mug, and Rain Jacket") with 1-click Add buttons.
 const joinItems=list=>list.length<=1?list[0]??'':list.length===2?`${list[0]} and ${list[1]}`:`${list.slice(0,-1).join(', ')}, and ${list.at(-1)}`;
 const missingSug=editor&&!ed.ownWords&&!ed.askAgent&&s.issue?.description?suggestedMissingChecks(String(s.issue.description),keptChecks()):{direct:[],guided:[]};
 const missingSuggestionsHtml=()=>{
  if(!missingSug.direct.length&&(!missingSug.guided.length||ed.criteria.length))return '';
  const directNames=missingSug.direct.map(d=>d.label);
  return `<section class="rc-box rc-suggest-box" id="rc-missing-suggestions" aria-labelledby="rc-sug-h">
   ${missingSug.direct.length?`<div class="rc-head">
    <h3 id="rc-sug-h">Also verify ${esc(joinItems(directNames))}</h3>
    ${missingSug.direct.length>=2?`<button type="button" class="primary" id="add-all-suggested" ${busy?'disabled':''}>Add all ${missingSug.direct.length}</button>`:''}
   </div>
   <div class="rc-suggest-chips" role="group" aria-label="Add suggested checks">${missingSug.direct.map(d=>`<button type="button" class="rc-quick-chip rc-suggest-add" data-add-suggested="${esc(d.sentence)}" ${busy?'disabled':''}>+ ${esc(d.label)}</button>`).join('')}</div>`:`<h3 id="rc-sug-h">Additional behaviors to verify</h3>`}
   ${!ed.criteria.length&&missingSug.guided.length?`<ul class="rc-gap-list rc-suggest-guided">${missingSug.guided.map(g=>`<li><span>${esc(g.label)}</span> <button type="button" class="link" data-guide-req="${esc(g.reqText)}" data-guide-missing="${esc(g.missing||'')}" ${busy?'disabled':''}>Set up check</button></li>`).join('')}</ul>`:''}
  </section>`;
 };
 // Fallback only when a line has unextracted prose not parsed into concrete obligations.
 const partialDraftHtml=()=>ed.partial?.length&&!ed.ownWords?`
  <section class="rc-box rc-partial-draft" id="rc-partial-draft" aria-labelledby="rc-partial-h">
   <h3 id="rc-partial-h">Additional ticket details to check</h3>
   <ol class="rc-list rc-crit">${ed.partial.map((p,i)=>{const done=isPartialItemDone(p),on=ed.fromCriterion===p.id,added=(p.addedChecks??[]).filter(kept).length;return `<li class="${done?'is-done':''}${on?' is-active':''}">
     <span class="rc-num" aria-hidden="true">${i+1}</span><span class="rc-grow"><span>${esc(p.text)}</span>${added?`<span class="rc-obs">${plural(added,'check')} added</span>`:''}</span>
     ${done?`<span class="actions"><span class="pill pill-pass">Covered</span><button type="button" class="link" data-reopen-partial="${p.id}" ${busy?'disabled':''}>Undo</button></span>`:`<span class="actions"><button type="button" data-partial="${p.id}" aria-pressed="${on}" aria-label="${esc((added?'Add another check':CRITERION_BUTTON)+': '+p.text)}" ${busy?'disabled':''}>${esc(added?'Add another check':'Add check')}</button><button type="button" class="link" data-dismiss-partial="${p.id}" ${busy?'disabled':''}>Skip</button></span>`}
    </li>`;}).join('')}</ol>
  </section>`:'';
 // On a prose ticket with nothing suggested the picker comes first; the list appears once it has a row.
 // Secondary authoring methods sit behind progressive disclosure so editing existing checks stays focused.
 const starter=editor&&cold&&!shown.length&&!dirty&&!s.current&&!own&&s.canEdit&&(targetUrl===DEMO_PREVIEWS[0].url||Object.values(fieldShops).includes(targetUrl))&&
  fieldStarter(s.issue?.description);
 const starterCount=starter?.length===3?'three':'four';
 const aiOptions=()=>aiVisible?`<details class="rc-fold" id="rc-ai-options" ${aiPending||aiRun?.phase==='failed'?'open':''}><summary>Draft checks with AI (optional)</summary>${aiHtml()}</details>`:'';
 const gapsFirst=editor&&stale&&openCount&&!ed.ownWords&&!ed.agentShown&&!dirty;
 const draftContent=()=>{
  if(cold)return criteriaHtml()+(shown.length?listHtml():ed.agentNote?`<p class="muted">${esc(ed.agentNote)}</p>`:'');
  const suggestions=missingSuggestionsHtml()+partialDraftHtml();
  if(splitProposal)return listHtml(shown.slice(savedCount),savedCount,true)+
   `<details class="rc-fold" id="rc-saved-checks" ${shown.slice(0,savedCount).some(r=>ed.editingRow===r.id)?'open':''}>
    <summary>Review ${plural(savedCount,'unchanged check')} · ${esc(targetHost)}</summary>${listHtml(shown.slice(0,savedCount))}</details>`+suggestions+criteriaHtml();
  if(addedOutcome&&savedCount&&shown.length===savedCount+1&&shown.at(-1)===addedOutcome&&
     m.criteria.every((line,i)=>shown[i].keep&&shown[i].text===line)){
   return `<details class="rc-fold" id="rc-saved-checks" ${ed.editingRow?'open':''}>
    <summary>Review all ${keptCount} checks · ${savedCount} unchanged</summary>${listHtml()}</details>`+suggestions+criteriaHtml();
  }
  if(!gapsFirst)return listHtml()+suggestions+criteriaHtml();
  return criteriaHtml()+`<details class="rc-fold" id="rc-saved-checks" ${ed.editingRow?'open':''}>
    <summary>Review ${plural(keptCount,'saved check')}</summary>${listHtml()}</details>`+suggestions;
 };
 const addedOutcomes=editor&&ed.outcomeAdded&&!ed.ownWords?shown.filter(row=>row.source==='added'&&row.keep):[];
 const addedOutcome=addedOutcomes.length===1?addedOutcomes[0]:null;
 const editorHtml=()=>`
  <section class="rc-editor-workspace" aria-label="Check editor" tabindex="0">
  ${addedOutcome?`<div class="rc-agent-summary" id="rc-new-outcome"><strong>Added to draft · Untested</strong><p>${esc(friendlyCheck(addedOutcome.text))}</p>${sharesPreviousAction(keptChecks(),keptChecks().indexOf(addedOutcome.text))?'<span class="muted">Same action · One additional assertion</span>':''}</div>`:''}
  <div class="actions" id="editor-actions" ${saveHidden()?'hidden':''}>
   <button type="button" class="${fromCriterion&&!dirty?'':'primary'}" id="save" ${busy||problem?'disabled':''} ${saveHidden()?'hidden':''}>Save ${plural(keptCount,'check')}</button>
   ${m?`<button type="button" id="cancel" ${busy?'disabled':''}>Cancel</button>`:''}
   <button type="button" class="pill pill-warn" id="rc-unresolved" ${openCount?'':'hidden'}>${openCount} unresolved</button>
   <span class="muted" id="dirty">${dirty?'Unsaved changes':''}</span>
  </div>
  ${fromCriterion?pickerHtml():''}
  ${starter?`<div class="rc-reuse"><strong>Field Supply starter</strong><p>This ticket matches the sample. Review ${starterCount} checks before saving.</p><button type="button" class="primary" id="field-starter" ${busy?'disabled':''}>Review ${starterCount} sample checks</button></div>`:''}
  ${draftContent()}
  ${aiOptions()}
  ${unsureHtml()}

  ${fromCriterion?'':pickerHtml()}
  ${askHtml()}

  <p class="muted" id="open-criteria-note" ${openCount&&!saveHidden()?'':'hidden'}>${esc(draftNote(openCount))}</p>

  <p class="muted" id="save-hint" ${saveHidden()?'hidden':''}>${esc(problem)}</p>

  <details class="rc-fold rc-fold-box" id="rc-other-methods" ${lines(ed.questions).length?'open':''}>
   <summary>More drafting options &amp; notes</summary>
   <div class="rc-more-inner">
    ${ed.askAgent?'':`<div class="actions"><button type="button" id="suggest" ${busy?'disabled':''}>${ed.drafted?'Draft again from the ticket':'Draft from the ticket'}</button><span class="muted">Re-reads quoted text from the Jira description.</span></div>`}
    <div class="actions">${sampleButton(false)} ${sampleNote}</div>

    <details class="rc-fold" id="rc-notes" ${lines(ed.questions).length?'open':''}>
     <summary>Assumptions and open questions</summary>
     <label for="questions">Open questions, one per line. Approval waits until these are answered or removed.</label>
     <textarea id="questions" rows="2" maxlength="24000" ${busy?'disabled':''}>${esc(ed.questions)}</textarea>
     <label for="assumptions">Assumptions about the preview and its test data, one per line</label>
     <textarea id="assumptions" rows="2" maxlength="24000" ${busy?'disabled':''}>${esc(ed.assumptions)}</textarea>
    </details>
   </div>
  </details></section>`;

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
 const agentHint=pendingAgent.length?`<div class="rc-agent-summary">${pill(agentTag(agentName(s.agentSuggestion)),'agent')} <strong>${plural(pendingAgent.length,'pending suggestion')}</strong><p>${esc(friendlyCheck(pendingAgent[0]))}</p></div>`:staleAgent?'<p class="muted">An agent suggested checks for an older version of this ticket text, so they are not shown.</p>':'';

 const approvalBox=(again=false)=>s.canEdit?`
  <section class="rc-box rc-action" id="rc-approval-form" role="region" aria-label="Approval">
   ${again?`<h3>Re-approve version ${esc(V)}</h3><p class="rc-lead">The checks are unchanged since version ${esc(V)} was approved. Approving again adds a new approval to the history under your Jira name; no new version is saved.</p>${checkList(m.criteria)}`:''}
   ${(k=>k?`<div class="rc-warnbox" role="note" id="loose-warning"><strong>${k===n?(n===1?'This check has':`None of these ${n} checks has`):`${k} of these ${n} checks ${k===1?'has':'have'}`} no exact text for the browser to click or look for.</strong> <span>${k===n?'A run would try nothing and come back “Not confirmed”, and it would still use a run.':`The browser cannot try ${k===1?'that one, so it comes':'those, so they come'} back “Not confirmed”.`} Use “Add a check” to rewrite ${k===1?'it':'them'} with the exact words on the page.</span> <button type="button" class="link" id="edit-loose" ${busy?'disabled':''}>Edit checks</button></div>`:'')(m.criteria.filter(c=>ownWords(c)).length)}
   <label class="rc-ack" for="ack-approval">
    <input id="ack-approval" type="checkbox" ${acknowledged?'checked':''} ${busy?'disabled':''}>
    <span>I have read ${n===1?'this 1 check and it describes':`these ${n} checks and they describe`} what this ticket should do.</span>
   </label>
   ${!notCovered.length&&!detectedGapCount&&!checksFromExamples(s.current)?`<label class="rc-ack rc-ack-sub" for="ack-coverage">
    <input id="ack-coverage" type="checkbox" ${coverageConfirmed?'checked':''} ${busy?'disabled':''}>
    <span>I compared these checks against the ticket requirements and confirmed nothing is left uncovered. <span class="muted">(Optional — leave unticked if coverage is partial or unreviewed.)</span></span>
   </label>`:reqCoverage?.needsPersonCount?`<p class="muted" id="rc-coverage-blocked-note">${plural(reqCoverage.needsPersonCount,'manual review')} needed. Record separate evidence in Jira. Approving browser checks leaves coverage partial.</p>`:notCovered.length?`<p class="muted" id="rc-coverage-blocked-note">${notCovered.length} requirement ${notCovered.length===1?'is':'are'} uncovered — approving here records partial coverage (“Partly checked”).</p>`:detectedGapCount?`<p class="muted" id="rc-coverage-blocked-note">${detectedGapCount===1?'1 requirement gap is':`${detectedGapCount} requirement gaps are`} open — approving here records partial coverage (edit checks to cover them first, or proceed deliberately).</p>`:''}
   <div class="actions">
    <button type="button" class="primary" id="confirm-approval" aria-describedby="ack-hint" ${busy||!acknowledged?'disabled':''}>${gapTotal?'Approve partial coverage':again?`Approve v${esc(V)} again`:`Approve ${n===1?'this 1 check':`these ${n} checks`}`}</button>${again?`<button type="button" id="cancel-reapprove" ${busy?'disabled':''}>Cancel</button>`:''}
    <span class="muted" id="ack-hint">${acknowledged?'Recorded under your Jira name.':'Tick the box to approve'}</span>
   </div>
   <p class="muted">If the checks or the ticket change later, this approval is cancelled and you will be asked to approve again. ReadyCheck never moves the ticket to Done.</p>
   ${block&&['paused','used','billing'].includes(block.kind)?`<p class="muted">${esc(block.text)} Approving does not start a run or turn runs on.</p>`:''}
  </section>`:'<p class="rc-hint">You can read these checks. Approving them needs the Edit Issues permission on this ticket.</p>';

 // One Run button. Supports controlled same-build reruns via explicit opt-in without forcing artificial deploys.
 const testedBuildRef=!own&&(repeatJob||sameBuildRepeat)?buildOf(repeatJob||currentRun):'';
 const runControls=(primary,again,duplicate=false)=>customerConfirmation?`
   <section class="rc-confirm" role="region" aria-label="Confirm browser check">
    <h3>Start one browser check?</h3>
    <p>${own?`Runs on your own runner at ${esc(hostOf(customerConfirmation.previewUrl))}. The ${n===1?'1 approved check':`${n} approved checks`} will run on:`:`The ${n===1?'1 approved check':`${n} approved checks`} will run on:`}</p>
    <p class="source">${esc(customerConfirmation.previewUrl)}</p>
    ${own?`<p class="muted">ReadyCheck never contacts this address or sees a password. Your runner signs in and reports back: ${esc(OWN_EVIDENCE[own.evidencePolicy]??'')}${own.allowSubmissions?' Form submissions allowed.':''}</p>`:s.testAccount?`<p class="muted">Signs in first as ${esc(s.testAccount.usernameMasked)} on <code>${esc(s.testAccount.loginPath)}</code>${s.testAccount.allowSubmissions?'. Form submissions allowed.':''}</p>`:customerConfirmation.signInPath?`<p class="muted">Signs in first via <code>${esc(customerConfirmation.signInPath)}</code></p>`:''}
    ${!own&&testedBuildRef?`
    <label class="rc-ack" for="ack-same-build">
     <input type="checkbox" id="ack-same-build" ${confirmSameBuild?'checked':''} ${busy?'disabled':''}>
     <span>Re-run on the same unchanged build (<code>${esc(testedBuildRef)}</code>) — uses 1 of ${esc(runsRemaining)} remaining ${runsRemaining===1?'run':'runs'}</span>
    </label>
    <p class="muted" id="confirm-repeat">${confirmSameBuild?'Will verify the current build immediately even if nothing was redeployed.':'Leave unticked to run only if a newer build is live (uses 0 runs if the build has not changed).'}</p>`:own?'':`<p class="muted">This uses 1 of your ${esc(runsRemaining)} remaining ${runsRemaining===1?'run':'runs'}.</p>`}
    <p class="muted" id="run-data">${own?'Your runner receives the ticket key, approved checks and target. Sessions and screenshots stay local. If configured, your model provider can receive page text.':`Simakk’s hosted browser receives the approved checks, notes, identifiers and preview details.${s.testAccount?' It also receives saved test credentials.':customerConfirmation.signInPath?' It also receives the sign-in link.':''} Jira stores the results${s.testAccount||customerConfirmation.signInPath?' without screenshots':' and may include screenshots'}.`}</p>
    <details class="rc-fold"><summary>AI and evidence retention</summary><p class="muted">${own?'Your runner can enforce a stricter evidence limit.':'Structured checks need no AI. Assisted checks can send instructions, page text and control names to Anthropic. Hosted results are scheduled for cleanup 30 days after job expiry.'} Saved Jira evidence has no automatic expiry. For removal, see Privacy and data removal on the release board.</p></details>
    <p class="muted" id="run-policy">${own?'Runs are not retried automatically.':'Every run that starts counts and is not retried automatically. Approval is verified again before starting.'}</p>
    <div class="actions"><button class="primary" id="confirm-customer-check" ${busy?'disabled':''}>${confirmSameBuild?'Start rerun on current build':'Start the check'}</button><button id="cancel-customer-check" ${busy?'disabled':''}>Cancel</button></div>
   </section>`:expired&&reapproving&&s.canEdit?approvalBox(true):expired?`
   ${again?`<p class="rc-hint" role="status">${esc(moved?MOVED_TEXT:expiredText(expiryHours))}</p>`:''}
   <div class="actions">
    <button type="button" class="${primary?'primary':''}" id="reapprove" ${busy||!s.canEdit?'disabled':''}>${gapTotal?'Approve partial coverage':'Approve again'}</button>
    <span class="muted">${s.canEdit?'Opens confirmation right here. Nothing runs until you start it.':'Approving needs Edit Issues permission.'}</span>
   </div>${moreHtml}`:`
   <div class="actions">
    ${customer||!judge?`<button class="${primary&&!block?'primary':''}" id="request-customer-check" ${block?`aria-describedby="run-reason${ownOffline?' run-runner-offline':''}"`:allowanceLine?'aria-describedby="run-allowance"':''} ${busy||customerAttempted||!customer||!approved||block?'disabled':''}>${ownOffline&&!block?'Queue check — runner offline':again||duplicate?'Run browser check again':'Run browser check'}</button>`:''}
    ${judge?`<button class="${primary&&!customer?'primary':''}" id="request-judge-check" ${busy||!approved||!m?'disabled':''}>${customer?'Run on GitHub Actions instead':'Run browser check'+(again?' again':'')}</button>`:''}
    ${block?.kind==='connect'&&boardUrl()?`<button id="open-board" class="${primary?'primary':''}">Connect on the release board</button>`:''}
   </div>
   ${block?`<p class="rc-reason" id="run-reason">${block.kind==='setup'?ownerLabel(setupBlockers[0]):''}${esc(block.text)}${block.next?' '+esc(block.next):''}</p>${block.kind==='setup'?setupBlockers.slice(1).map(r=>`<p class="rc-reason">${ownerLabel(r)}${esc(r.detail)} ${esc(r.next||'')}</p>`).join(''):''}${block.kind==='used'&&allowanceLine?`<p class="muted" id="run-allowance">${esc(allowanceLine)}</p>`:''}`
    :customerAttempted?'<p class="muted" id="run-allowance" role="status">A run may have been started from this page. Refresh to see it.</p>'
    :allowanceLine?`<p class="muted" id="run-allowance">${esc(allowanceLine)}</p>`:''}${offlineHtml}${readinessActions}${moreHtml}`;
 // The ticket names a preview the project does not test: say which site the browser opens.
 const mismatch=own?null:previewMismatch(ctx.previews,targetUrl);
 const mismatchHtml=mismatch?`<p class="rc-hint" id="rc-preview-mismatch">${esc(mismatch.text)}</p>`:'';
 // Concise evidence note when checks already ran on the latest known build (no forced deploy message).
 const duplicateNote=sameChecksRun&&!provedNothing(sameChecksRun,verdictOf(sameChecksRun))?`<p class="muted" id="rc-same-build-note">Last run on build <code>${esc(buildOf(sameChecksRun))}</code> (${esc(resultLabel(verdictOf(sameChecksRun)).toLowerCase())}, ${esc(day(sameChecksRun.result?.completedAt??sameChecksRun.startedAt))}). You can test a new build or confirm a rerun on the same build.</p>`:'';
 const prioritizeSetup=approved&&!editor&&!currentRun&&!expired&&!customerConfirmation&&Boolean(block?.kind==='setup'||ownOffline);
 const runBox=()=>{
  if(expired&&!reapproving){
   return `<section class="rc-box rc-action" aria-label="Next action">
    ${mismatchHtml}
    ${gapTotal?`<p class="rc-lead">${gapTotal===1?'1 requirement gap is':`${gapTotal} requirement gaps are`} open. ${moved?'Run settings changed. Approve again.':`Approval expired (${esc(expLabel)} limit).`}</p>`:`<p class="rc-lead">${esc(moved?MOVED_TEXT:expiredText(expiryHours))}</p>`}
    <div class="actions">
     ${gapTotal&&s.canEdit?`<button type="button" class="primary" id="edit-coverage-top" ${busy?'disabled':''}>Review ${gapTotal} coverage ${gapTotal===1?'gap':'gaps'}</button>`:''}
     <button type="button" class="${gapTotal?'':'primary'}" id="reapprove" ${busy||!s.canEdit?'disabled':''}>${gapTotal?'Approve partial coverage':'Approve again'}</button>
    </div>
    ${moreHtml}
   </section>`;
  }
  return `
  <section class="rc-box rc-action" aria-label="Run in a browser">
   ${expired||prioritizeSetup?'':own?`<p class="rc-lead">Your own runner opens ${esc(targetHost)} and runs ${n===1?'1 check':`${n} checks`}.</p>`:`<p class="rc-lead">ReadyCheck’s browser opens ${esc(targetHost||'your preview')} and runs ${n===1?'1 check':`${n} checks`}.</p>`}
   ${customerConfirmation?'':mismatchHtml}
   ${customerConfirmation?'':duplicateNote}
   ${runControls(true,false,Boolean(duplicateNote))}
   ${prioritizeSetup?`<p class="muted">${esc(plural(n,'check'))} · ${esc(targetHost||'Project preview')} · ${own?'Your runner':'Hosted browser'}</p>`:''}
  </section>`;
 };
 const runAgain=()=>`
  <section class="rc-again" id="rc-run-again" aria-label="Run again">
   ${customerConfirmation?'':mismatchHtml}
   ${checkSide&&!own&&!customerConfirmation?`<p>${esc(checkSideAdvice(perCheck))}</p><div class="actions"><button type="button" class="primary" id="edit-from-advice" ${busy||!s.canEdit?'disabled':''}>Edit checks</button></div>`:''}
   ${expired?`<p class="muted">${esc(moved?'Run settings changed — review the new target and approve again.':gapTotal?'Approval expired — review coverage gaps or renew approval before running again.':'Approval expired — renew approval before running again.')}</p>`:`${runControls(false,true,sameBuildRepeat)}`}
  </section>`;
 const viewChecks=()=>`
  <div class="actions"><button type="button" id="preview-playwright" ${busy?'disabled':''}>Export Playwright test</button><span class="muted">Version ${esc(V)} · Download or copy the saved checks</span></div>
  <details class="rc-fold rc-fold-box" id="rc-view-checks">
   <summary>The ${n===1?'1 approved check':`${n} approved checks`}${reqCoverage?.total?' · Compare with ticket':''}</summary>
   ${comparePlan()}
   ${m.assumptions.length?`<p class="muted">Assumptions: ${esc(m.assumptions.join('; '))}</p>`:''}
   <div class="actions"><button type="button" id="edit" ${busy||!s.canEdit?'disabled':''}>Edit checks</button><button type="button" id="copy-playwright" ${busy?'disabled':''}>Copy Playwright test</button><span class="muted">Editing needs a new approval before anything runs.</span></div>
  </details>
  ${testExport?`<section class="rc-box rc-export-panel" aria-label="Export saved test"><div class="section-head"><h3>${esc(testExport.file)}</h3><div class="actions"><button type="button" class="primary" id="download-playwright">Download .spec.ts</button><button type="button" id="copy-playwright-again">Copy</button><button type="button" id="close-test-export">Close</button></div></div>${testExport.status?`<p role="status" class="rc-inline-note ${testExport.ok?'is-ok':''}" id="test-export-status">${esc(testExport.status)}</p>`:''}<p class="muted">Saved checks only. Configure test authentication and PREVIEW_URL before running in CI.</p><textarea id="test-export-code" aria-label="Playwright test" readonly rows="10">${esc(testExport.spec)}</textarea></section>`:''}`;

 // Single consolidated top action card (Findings #5 & #6):
 // Prioritizes "Review N coverage gaps" as the primary CTA whenever gaps exist, with explicit secondary partial-coverage approval.
 const attentionCardHtml=()=>{
  if(expired&&reapproving&&s.canEdit){
   return `<section class="rc-attention" id="rc-attention" aria-labelledby="rc-att-h">
    <h2 id="rc-att-h">Renew approval</h2>
    ${approvalBox(true)}
   </section>`;
  }
  const hasCoverageGap=gapTotal>0;
  const needsCoverageReview=verdict==='PASSED'&&!checksFromExamples(s.current)&&s.current?.coverageReviewed!==true;
  if(!expired&&verdict==='PASSED'&&!hasCoverageGap&&!needsCoverageReview)return '';
  const gapItems=coverageGaps.slice(0,4).map(g=>`<li><span>${esc(g.reviewMatches?.length?'Previously marked uncovered · '+g.text:gapLine(g.text,g.missingObligations))}</span>${g.status==='needs_person'?'. '+esc(g.reason||NEEDS_PERSON_NOTE):s.canEdit?` <button type="button" class="link" data-fix-gap="${esc(g.text)}" ${g.missingObligations?.length?`data-fix-missing="${esc(g.missingObligations[0])}"`:''} ${busy?'disabled':''}>${g.reviewMatches?.length?'Review match':'Add check'}</button>`:''}</li>`).join('');
  if(verdict!=='PASSED'){
   const failure=perCheck?.find(r=>r.status==='FAILED');
   const shape=failure&&parseCheck(failure.criterion);
   const read=failure&&browserRead(failure.criterion,currentRun.result);
   const observed=read?.split('newly shown: ')[1]||read||failure&&resultLine(failure);
   const expected=shape?.kind?.endsWith('_THEN_SEE')?shape.see:failure&&shortCheck(failure.criterion);
   return `<section class="rc-attention" id="rc-attention" aria-labelledby="rc-att-h">
    <h2 id="rc-att-h">${failure?esc(shape.click?'Click “'+shape.click+'”':shape.fill?'Fill “'+shape.fill+'”':'First failed check'):'Next action'}</h2>
    ${failureFrame?.after===null?'<p class="muted">No result image was captured for this action. The screenshot shows the starting state.</p>':''}
    ${failure?`<dl class="rc-compare"><div><dt>Expected</dt><dd>${esc(expected)}</dd></div><div><dt>${read?.includes('newly shown: ')?'Newly visible':'Observed'}</dt><dd>${esc(observed)}</dd></div></dl>`:`<p>${esc(checkSide?checkSideAdvice(perCheck):'The browser could not confirm this journey. Read where it stopped before deciding whether to edit the checks or run again.')}</p>`}
    <div class="actions">
     ${captures.length?'':'<button type="button" class="primary" id="inspect-result">Review browser evidence</button>'}
     ${s.canEdit?`<button type="button" id="edit-coverage-top" ${busy?'disabled':''}>Edit checks</button>`:''}<button type="button" id="jump-run-again">Rerun options</button>
    </div>
    ${s.canEdit?coverageGaps.filter(g=>g.reviewMatches?.length).map(g=>`<p class="rc-hint">Previously marked uncovered. Confirm whether this check covers the requirement. <button class="link" data-fix-gap="${esc(g.text)}">Review saved check #${g.reviewMatches[0].num}</button></p>`).join(''):''}
   </section>`;
  }
  if(hasCoverageGap){
   return `<section class="rc-attention" id="rc-attention" aria-labelledby="rc-att-h">
    <h2 id="rc-att-h">Resolve ${gapTotal===1?'1 coverage gap':`${gapTotal} coverage gaps`}</h2>
    ${reqCoverage?.needsPersonCount?`<p>${plural(reqCoverage.needsPersonCount,'manual review')} needed. Record the evidence separately in Jira. These requirements stay outside browser coverage.</p>`:''}
    ${gapItems?`<ul class="rc-gap-list">${gapItems}</ul>`:`<p>${esc(notCheckedLine(notCovered.length))}</p>`}
    <div class="actions">
     ${s.canEdit?`<button type="button" class="primary" id="edit-coverage-top" ${busy?'disabled':''}>Review ${gapTotal} coverage ${gapTotal===1?'gap':'gaps'}</button>`:''}
     ${expired?`<button type="button" id="reapprove" ${busy||!s.canEdit?'disabled':''}>Approve partial coverage</button>`:''}
    </div>
    ${!s.canEdit?`<p class="muted">Ask the ticket owner to review the gaps, approve updated checks and run them.</p>`:''}
    ${expired&&s.canEdit?`<p class="muted">${moved?'Run settings changed; approval is no longer valid.':`Approval expired (${esc(expLabel)} limit).`} Add missing checks first, or explicitly approve partial coverage to re-run as-is.</p>`:''}
   </section>`;
  }
  if(expired){
   return `<section class="rc-attention" id="rc-attention" aria-labelledby="rc-att-h">
    <h2 id="rc-att-h">Renew approval</h2>
    <p>${esc(moved?MOVED_TEXT:`Approval expired (${expLabel} limit, configurable in Setup). Renew here to run on a new build or confirm a rerun on the current build.`)}</p>
    <div class="actions">
     <button type="button" class="primary" id="reapprove" ${busy||!s.canEdit?'disabled':''}>Approve again</button>
     ${s.canEdit&&needsCoverageReview?`<button type="button" class="link" id="edit-coverage-top" ${busy?'disabled':''}>Review checks &amp; coverage</button>`:''}
    </div>
   </section>`;
  }
  return `<section class="rc-attention" id="rc-attention" aria-labelledby="rc-att-h">
   <h2 id="rc-att-h">Confirm coverage</h2>
   <p>${esc(ticketCriteriaTotal?coverageNote(ticketCriteriaTotal,n):`Confirm that these ${plural(n,'check')} cover every requirement in this ticket.`)}</p>
   <div class="actions">
    ${s.canEdit?`<button type="button" class="primary" id="edit-coverage-top" ${busy?'disabled':''}>Review checks &amp; coverage</button>`:''}
   </div>
  </section>`;
 };

 const coverageMapHtml=()=>{
  if(!reqCoverage||!reqCoverage.total)return '';
  const parts=[
   reqCoverage.needsPersonCount?plural(reqCoverage.needsPersonCount,'manual review')+' needed':'',
   reqCoverage.matchedCount?`${reqCoverage.matchedCount} matched`:'',
   reqCoverage.partialCount?`${reqCoverage.partialCount} partly matched`:'',
   reqCoverage.uncheckedCount?`${reqCoverage.uncheckedCount} ${reqCoverage.items.some(i=>i.reviewMatches.length)?'to review':'not checked'}`:''
  ].filter(Boolean).join(' · ');
  // Keep collapsed by default when gaps are already summarized in the top attention card to reduce repetition.
  return `<details class="rc-fold rc-fold-box" id="rc-coverage-map">
   <summary>Requirement-by-requirement coverage (${parts||`${reqCoverage.total} requirements`})</summary>
   <ol class="rc-list rc-results">${reqCoverage.items.map(it=>`<li>
    ${it.reviewMatches.length?`<span class="pill pill-warn">Review needed</span>`:it.status==='matched'?`<span class="pill pill-pass">Matched</span>`:it.status==='partial'?`<span class="pill pill-warn">Partly matched</span>`:it.status==='needs_person'?`<span class="pill pill-neutral">${esc(NEEDS_PERSON_TAG)}</span>`:`<span class="pill pill-warn">Not checked</span>`}
    <span class="rc-grow">
     <span>${esc(it.status==='unchecked'&&!it.reviewMatches.length?gapLine(it.text):it.text)}</span>
     <span class="rc-obs muted">${it.reviewMatches.length?`Previously marked uncovered. Review saved ${it.reviewMatches.map(mc=>'check #'+mc.num).join(', ')} before saving a new version.`:it.status==='matched'?`Related ${it.matchedChecks.length===1?'check':'checks'}: ${it.matchedChecks.map(mc=>`#${mc.num}`).join(', ')}`:it.status==='partial'?`Related ${it.matchedChecks.length===1?'check':'checks'}: ${it.matchedChecks.map(mc=>`#${mc.num}`).join(', ')} · Missing: ${it.missingObligations.join(', ')}`:it.status==='needs_person'?esc(it.reason||NEEDS_PERSON_NOTE):'No saved check matches this yet.'}</span>
    </span>
    ${(it.status==='unchecked'||it.status==='partial')&&s.canEdit?`<button type="button" class="link" data-fix-gap="${esc(it.text)}" ${it.missingObligations?.length?`data-fix-missing="${esc(it.missingObligations[0])}"`:''} ${busy?'disabled':''}>${it.reviewMatches?.length?'Review match':'Add check'}</button>`:''}
   </li>`).join('')}</ol>
  </details>`;
 };

 const resultHtml=()=>{
  const ev=Array.isArray(currentRun.result?.evidence)?currentRun.result.evidence:[];
  const preview=safePreviewUrl(currentRun.previewUrl);
  const reason=runReason(currentRun);
  const dur=currentRun.result?.completedAt?durationText(currentRun.startedAt,currentRun.result.completedAt):'';
  const hasReplay=replayFrames(currentRun).length>0;
  const hasShot=currentRun.screenshot?.mime==='image/jpeg'&&/^[A-Za-z0-9+/]+=*$/.test(currentRun.screenshot.data??'');
  const evProfile=evidenceProfile(currentRun,perCheck??[],{hasReplay,hasScreenshot:hasShot});
  const stageProg=stageProgressSummary(currentRun.result,m.criteria);
  const diagLines=telemetryLines(ev);
  const comparison=earlierFailure(currentRun,jobs);
  return `
  ${attentionCardHtml()}
  ${comparison?`<section class="rc-box" aria-label="Failure and repair comparison"><h3>Earlier failure → current pass</h3><p>The same saved checks on the same target failed in run ${esc(comparison.slot)} and passed in run ${esc(currentRun.slot)}. This verifies the checked outcomes; it does not establish why the application changed.</p><p>Earlier: ${esc(resultSummary(comparison.result.reason))}<br>Now: ${esc(resultSummary(currentRun.result.reason))}</p><button data-run-evidence="${esc(comparison.slot)}">Open full evidence for run ${esc(comparison.slot)}</button></section>`:''}
  ${scope[0]==='pass'?'<details class="rc-fold rc-fold-box" id="rc-run-detail"><summary>Inspect checks and browser evidence</summary>':''}
  <section aria-labelledby="rc-saw-h">
   <div class="rc-head"><h2 id="rc-saw-h" tabindex="-1">What the browser saw</h2>${preview?`<button type="button" class="link" data-open="${esc(preview)}">Open the tested preview</button>`:''}</div>
   ${currentRun.location==='OWN_RUNNER'&&perCheck?.length?`<details class="rc-fold rc-fold-box" id="rc-runner-order"><summary>Review ${plural(perCheck.length,'check')} in plan order</summary>
    <p class="muted">Approved expectations and runner verdicts. A verdict alone cannot show what appeared on the page.</p>
    <ol class="rc-list">${perCheck.map((r,i)=>`<li><span class="rc-num">${i+1}</span><span class="rc-grow">${esc(friendlyCheck(r.criterion))}</span>${resultPill(r.status)}</li>`).join('')}</ol>
   </details>`:''}
   <div class="rc-result-strip">
    <div class="rc-result-strip-meta">
     <strong>${esc(checkedByText(currentRun))}</strong>
     ${stageProg&&stageProg.total>1&&stageProg.passed<stageProg.total?`<span class="pill ${stageProg.failed?'pill-fail':stageProg.inconclusive||gapTotal||s.current?.coverageReviewed!==true?'pill-warn':'pill-pass'}" id="rc-stage-progress">${stageProg.passed} of ${stageProg.total} checks passed${gapTotal?`; ${gapTotal} requirement ${gapTotal===1?'gap remains':'gaps remain'}`:s.current?.coverageReviewed!==true?'; requirement coverage unconfirmed':''}</span>`:''}
     ${currentRun.build?`<span class="rc-meta-item">Tested app build <code>${esc(buildOf(currentRun))}</code></span>`:''}
     ${dur?`<span class="rc-meta-item" title="${own?'Total run time on your runner':'End-to-end hosted turnaround including sandbox startup and signed delivery'}">${esc(own?dur:`Turnaround ${dur}`)}</span>`:''}
     ${currentRun.sameBuildRerun?'<span class="pill pill-info">Controlled rerun</span>':''}
    </div>
    ${evProfile.items.length?`<details class="rc-ev-line" id="rc-evidence-profile"><summary>Evidence collected</summary>${esc(evProfile.items.join(' · '))}</details>`:''}
    ${evProfile.note?`<p class="muted rc-ev-note" id="rc-evidence-note">${esc(evProfile.note)}</p>`:''}
   </div>
   ${diagLines.length?`<section class="rc-box rc-warn" id="rc-telemetry-diag" aria-label="Browser diagnostics"><strong>Browser diagnostics captured</strong><ul class="rc-plain">${diagLines.map(l=>`<li>${esc(l)}</li>`).join('')}</ul></section>`:''}
   ${reason&&(!perCheck||!['PASSED','FAILED'].includes(verdict))?`<p class="rc-hint">${esc(resultSummary(plainReason(reason)))}</p>`:''}${verdict!=='PASSED'&&verdict!=='FAILED'?adviceHtml(reason,ev):''}
   ${perCheck?(()=>{
     const frames=replayFrames(currentRun,m.criteria);
     const row=r=>{const read=browserRead(r.criterion,currentRun.result);
      const frame=resultFrame(frames,m.criteria.indexOf(r.criterion)+1);
      const jump=frame&&!(r===firstFailure&&failureFrame)?`<button class="link" data-jump-frame="${frame.after??frame.before}">${frame.after===null?'Before action · no result image':'See result'}</button>`:'';
      return `<li tabindex="-1" data-result-status="${esc(r.status)}">${resultPill(r.status)}<span class="rc-grow"><span title="${esc(friendlyCheck(r.criterion))}">${esc(shortCheck(r.criterion))}</span> ${jump}${r.status==='PASSED'?(read?`<details class="rc-observation"><summary>Observed text changes</summary><span class="rc-obs muted">${esc(read)}</span></details>`:''):`<span class="rc-obs">${esc(resultLine(r))}</span>${read?`<span class="rc-obs muted">${esc(read)}</span>`:''}`}</span></li>`;};
     const ordered=orderResults(perCheck),open=ordered.filter(r=>r.status!=='PASSED'),passed=ordered.filter(r=>r.status==='PASSED');
     if(!open.length)return `<ol class="rc-list rc-results">${passed.map(row).join('')}</ol>`;
     return `<ol class="rc-list rc-results">${open.map(row).join('')}</ol>${passed.length?`<details class="rc-fold rc-fold-box" id="rc-passed"><summary>${passed.length===1?'1 passed check':`${passed.length} passed checks`}</summary><ol class="rc-list rc-results">${passed.map(row).join('')}</ol></details>`:''}`;
    })()
    :shownEvidence(ev).length?`${ev.some(line=>typeof line==='string'&&line.includes('[hidden]'))?'<p class="muted">Some evidence was hidden for privacy. <button type="button" class="link" id="view-approved-checks">View approved checks</button> to compare the expected behavior.</p>':''}<ol class="rc-list">${shownEvidence(ev).map((v,i)=>`<li><span class="rc-num" aria-hidden="true">${i+1}</span><span class="rc-grow">${esc(v)}</span></li>`).join('')}</ol>`
    :'<p class="muted">No observations were saved for this run.</p>'}
   ${currentRun.jobKind==='CUSTOMER'&&scope[0]!=='pass'?`<details class="rc-fold"><summary>Run details and full evidence</summary><p>Tested target: ${esc(currentRun.previewUrl??'Not recorded')}${moved?` · Current configured target: ${esc(targetUrl)}`:''}</p><p>Run ${esc(currentRun.slot)} · requested ${esc(when(currentRun.startedAt))} · ${currentRun.requestedBy?esc(currentRun.requestedBy===s.viewer?'you':currentRun.requestedBy):'Requester not recorded for this older run'} · ${own?'No hosted allowance used':`${currentRun.allowanceCost??1} hosted run reserved`}${currentRun.previousRun?` · Follows run ${esc(currentRun.previousRun)}`:''}</p><button data-run-evidence="${esc(currentRun.slot)}">Open full evidence for run ${esc(currentRun.slot)}</button></details>`:''}
   ${coverageMapHtml()}
   ${technicalHtml(reason,ev,'rc-tech')}
   ${replayFrames(currentRun).length?replayHtml(currentRun,esc,m.criteria,firstFailure?failureTitle:'',browserSteps(currentRun.result).length):currentRun.screenshot?.mime==='image/jpeg'&&/^[A-Za-z0-9+/]+=*$/.test(currentRun.screenshot.data??'')?`<details class="rc-fold rc-fold-box" id="rc-shot"><summary>Screenshot of the last page</summary><img class="rc-shot" alt="The preview page as the browser left it at the end of this run" src="data:image/jpeg;base64,${currentRun.screenshot.data}"></details>`:''}
   ${(st=>st.length?`<details class="rc-fold rc-fold-box" id="rc-steps-done"><summary>What the browser did (${st.length} steps)</summary><ol class="rc-list">${st.map((v,i)=>`<li><span class="rc-num" aria-hidden="true">${i+1}</span><span class="rc-grow">${esc(v)}</span></li>`).join('')}</ol><p class="muted">${currentRun.result?.attestation==='OWN_RUNNER'?'Reported by your runner.':'Recorded by the browser during this run.'}</p></details>`:'')(browserSteps(currentRun.result))}
  </section>
  ${scope[0]==='pass'?'</details>':''}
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
 else if(stale)body=agentHint+`
  <div class="actions">
   ${s.canEdit?`<button class="primary" id="edit" ${directGap?`data-fix-gap="${esc(coverageGaps[0].text)}"`:''} ${busy?'disabled':''}>${editLabel}</button>`:''}
   ${jobs.length&&!(evidenceRun?.jobKind==='CUSTOMER'&&evidenceRun.result&&Number.isInteger(evidenceRun.slot))?`<button id="see-last">See the last result</button>`:''}
  </div>
  <details class="rc-fold" id="rc-stale-plan"><summary>Compare with previous checks · Version ${esc(V)} (${n})</summary>
   ${comparePlan()}${m.assumptions.length?`<p class="muted">Assumptions · ${esc(m.assumptions.join('; '))}</p>`:''}${uncoveredHtml()}</details>`;
 else if(prioritizeSetup)body=agentHint+uncoveredHtml()+viewChecks();
 else if(!currentRun)body=runBox()+agentHint+uncoveredHtml()+viewChecks();
 else if(!hasResult)body=`
  <section class="rc-box rc-action" aria-label="Browser check in progress">
   <p class="rc-lead">${currentRun.location==='OWN_RUNNER'?(currentRun.executionPhase==='EXECUTING'?'Your runner has picked up this run and is executing the approved checks. The result appears here when it finishes.':'Waiting for your runner to pick up this run. The status updates automatically when it does.'):`A real browser is trying ${n===1?'the 1 check':`each of the ${n} checks`} on the preview. The result appears here when it finishes.`}</p>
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
 const planChanges=c=>{
  const prev=versions.find(x=>x.v===c.v-1);
  if(!prev)return '';
  const before=prev.mission.criteria,after=c.mission.criteria;
  const changes=(label,a,b)=>a.filter(x=>!b.includes(x)).map(x=>`<li><strong>${label}</strong> · ${esc(friendlyCheck(x))}</li>`).join('');
  const diff=changes('Added',after,before)+changes('Removed',before,after);
  return `<div class="rc-changes"><strong>Version ${esc(prev.v)} → ${esc(c.v)}</strong><ul class="rc-plain">${diff||(before.join('|')===after.join('|')?'<li>Check text unchanged</li>':'<li>Check order changed</li>')}</ul>${prev.approvals.length?'<p>Earlier approval and evidence apply only to the previous plan.</p>':''}</div>`;
 };
 const historyStatus=c=>c.v!==V?pill(c.approvals.length?'Previously approved · Superseded':'Superseded','neutral')
  :s.status==='STALE'?pill('Out of date · Ticket changed','warn')
  :expired?pill(moved?'Settings changed':'Approval expired','warn')
  :approved?pill(currentRun?'Current plan':'Current plan · Not run','info'):pill('Needs approval','neutral');
 const versionCard=c=>`<div class="rc-run">
   <div class="rc-run-head"><strong>Version ${esc(c.v)}</strong>${historyStatus(c)}<span class="muted">${esc(plural(c.mission.criteria.length,'check'))}</span></div>
   ${planChanges(c)}
   <ul class="rc-events">
    ${c.saved?`<li>Saved ${esc(when(c.saved.at))} by ${esc(who(c.saved))}, ${esc(c.saved.source==='ROVO'?'through a Rovo agent':'in this panel')}</li>`:''}
    ${c.approvals.map(a=>`<li>Approved ${esc(when(a.at))} by ${esc(who(a))}</li>`).join('')}
   </ul>
   <ol class="rc-plain">${c.mission.criteria.map(x=>'<li>'+esc(friendlyCheck(x))+'</li>').join('')}</ol>
   ${c.mission.questions.length?'<p class="muted">Open questions: '+esc(c.mission.questions.join('; '))+'</p>':''}
  </div>`;

 const setupHtml=()=>`<details class="rc-fold" id="rc-setup" ${block?.kind==='connect'?'open':''}>
    <summary>Setup (${esc(setupCountText(setupRows))})${ownOffline?' · Runner offline':''}</summary>
    <p class="muted">Checked ${esc(when(s.readiness.checkedAt))}.${whereLine?' '+esc(whereLine):''}</p>
    <ul class="rc-setup">${setupRows.map(r=>`<li><div class="rc-run-head"><strong>${esc(r.label)}</strong>${pill(...setupPill(r))}</div><p>${esc(r.detail)}</p>${r.status!=='ready'&&r.next?`<p class="muted">${esc(r.next)}</p>`:''}</li>`).join('')}</ul>
    ${s.readiness.path!=='CUSTOMER'?`<div class="actions"><button id="check-external" ${busy?'disabled':''}>Check GitHub and the preview</button>${external?`<span class="muted">Checked ${esc(when(external.checkedAt))} · ${esc(external.requests)} read-only requests</span>`:''}</div>`:''}
   </details>`;
 const active=document.activeElement?.id;
 const previousEditor=app.querySelector('.rc-editor-workspace');
 const editorScroll=previousEditor?.scrollTop??0;
 // Sections the person opened stay open when the panel redraws.
 const wasOpen=new Set([...app.querySelectorAll('details[id][open]')].map(d=>d.id));
 app.innerHTML=`
  <header class="rc-top">
   <div class="rc-panel-bar">
    <div class="rc-brand">${String(panelContext?.localId??'').includes('83212451-da57-4dad-8dff-67739c26869d')?'<span class="muted">Judge copy</span>':''}<span id="rc-pill" class="pill pill-${head.pill[1]}${currentRun&&verdict==='RUNNING'?' is-live':''}">${esc(head.pill[0])}</span>${s.canEdit?'':'<span class="muted">Read-only</span>'}</div>
    ${boardUrl()?`<button class="link" id="nav-board">Release board →</button>`:''}
   </div>
   <div class="section-head"><h1 id="rc-title">${esc(head.title)}</h1>${!editor&&hasResult&&replayFrames(currentRun).length?`<button type="button" class="primary" data-jump-frame="${replayTarget}">${replayLabel}</button>`:''}</div>
   <p class="rc-sub" id="rc-subline">${esc(head.sub)}</p>
   ${previousTargetRun?`<p id="target-changed"><strong>Preview changed.</strong> Build ${esc(buildOf(previousTargetRun))} belongs to the previous URL. See Earlier runs for its evidence. Run the checks on <b>${esc(shortUrl(savedTarget))}</b>.</p>`:''}
   ${boardUrl()&&!s.projectConfig?.defaultPreviewUrl?'<p class="muted">New project? Add the board before opening it.</p>':''}
   ${boardUrl()?`<details id="board-help" class="rc-fold"><summary>Board missing or showing 404?</summary>In the Jira project tabs, open <b>+</b> and scroll past the views to <b>Apps</b>. Select <b>ReadyCheck Board${String(panelContext.localId).includes('83212451-da57-4dad-8dff-67739c26869d')?' (Judge copy)':''}</b> → <b>Add to navigation</b>. Reload the project.</details>`:''}
  </header>
    ${prioritizeSetup?runBox():hasResult||s.status==='STALE'||(editor&&m)?'':stepsHtml(steps)}
  ${editor&&!jobs.length&&!m&&!ed.agentShown?`<aside class="rc-example-invite"><span>New to browser checks?</span> <button type="button" class="link" id="show-worked-example">See workflow example</button><span class="muted">Three checks passed on the wrong products. No run used.</span></aside>`:''}
  ${notice?`<p role="status" class="rc-notice ${noticeIsError?'is-error':noticeWarning?'is-warning':''}">${esc(shownReason(notice))}</p>${noticeIsError?adviceHtml(notice):''}`:''}
  ${prioritizeSetup?'':decisionSummaryHtml(true)}
  ${!editor&&!stale&&pendingAgent.length&&currentRun&&!prioritizeSetup?agentHint+(s.canEdit?`<button type="button" id="review-proposal" ${busy?'disabled':''}>${editLabel}</button>`:''):''}
  ${!editor&&s.status!=='STALE'&&!hasResult&&versions.some(c=>c.v===V)?planChanges(versions.find(c=>c.v===V)):''}
  ${body}
  ${scope?.[0]==='pass'||(!editor&&stale)?'':decisionSummaryHtml()}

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

   ${!jobs.length?`<details class="rc-fold" id="rc-example">
    <summary>Additional example · A broken availability filter</summary>
    ${editor?'<button type="button" class="link" id="return-to-builder">Back to your check</button>':''}
    <p class="muted">Recorded synthetic example. These results belong to a different ticket. The same approved checks ran on two builds: the first left a sold-out product on screen after filtering, the second fixed it.</p>
    <div class="rc-two">
     ${recorded.runs.map((r,i)=>`<article class="rc-run">
      <div class="rc-run-head">${resultPill(r.verdict)}<strong>${i===0?'Build with the bug':'Build with the fix'}</strong></div>
      <p>${esc(r.reason)}</p>
      <ul class="rc-plain">${r.evidence.map(v=>'<li>'+esc(v)+'</li>').join('')}</ul>
      <p class="muted">Build ${esc(r.commit.slice(0,12))}</p>
     </article>`).join('')}
    </div>
   </details>`:''}
    </div>
   </details>
  </div>

  <footer>
   ${currentRun&&!hasResult&&!editor?'':`<span class="rc-foot-link"><button type="button" class="link" id="refresh" ${busy?'disabled':''}>Refresh</button></span>`}
   <span class="rc-build-id muted" id="rc-build-id" data-build="${esc(uiBuildId())}">ReadyCheck UI ${esc(uiBuildId())}</span>
  </footer>
 `;
 for(const id of wasOpen){const d=document.getElementById(id);if(d)d.open=true;}
 if(editor&&previousEditor){const workspace=app.querySelector('.rc-editor-workspace');if(workspace)workspace.scrollTop=editorScroll;}
 if(active)document.getElementById(active)?.focus?.({preventScroll:Boolean(editor&&previousEditor)});
 if(editor&&editing&&!previousEditor&&gapsFirst){
  const gap=app.querySelector('[data-criterion], [data-reconcile]');
  (gap??app.querySelector('.rc-editor-workspace'))?.focus();
 }else if(splitProposal&&!previousEditor){app.querySelector('.rc-proposal [data-keep]')?.focus();}
 else if(editor&&editing&&!previousEditor){const save=document.getElementById('save');(save&&!save.disabled&&!save.hidden?save:app.querySelector('.rc-editor-workspace'))?.focus?.();}

 bindReplay(currentRun&&hasResult?currentRun:null,m?.criteria);
 const on=(id,fn)=>{const el=document.getElementById(id);if(el)el.onclick=fn;};
 for(const button of app.querySelectorAll('[data-run-evidence]'))button.onclick=async()=>{
  const label=button.textContent;button.disabled=true;button.textContent='Loading evidence…';
  try{const run=await call('customerEvidence',{slot:Number(button.dataset.runEvidence)});openEvidenceDialog(run,esc,when,stale?'The ticket changed. This run only covers the previous requirements.':Number(button.dataset.runEvidence)!==currentRun?.slot?'Earlier run. Compare it with the current plan and build.':'');}
  catch(e){say(e.message,true);render();}
  finally{button.disabled=false;button.textContent=label;}
 };
 const urlEl=document.getElementById('preview-url');
 if(urlEl)urlEl.oninput=()=>{previewInput=urlEl.value;};
 for(const el of app.querySelectorAll('[data-open]'))el.onclick=()=>router.open(el.dataset.open);
 for(const el of app.querySelectorAll('[data-pick-url]'))el.onclick=()=>{previewInput=el.dataset.pickUrl;say('Quick page check address set to '+previewInput);render();for(let d=document.getElementById('preview-url')?.closest('details');d;d=d.parentElement?.closest('details'))d.open=true;};
 syncPolling(Boolean(currentRun)&&!hasResult&&!editor);
 on('open-board',()=>{const url=boardUrl();if(url)router.open(url);});
 on('show-worked-example',()=>openWorkflowExample('Back to your check'));
 on('return-to-builder',()=>{const fold=document.getElementById('extra-check');if(fold)fold.open=true;document.getElementById('rc-builder-h')?.scrollIntoView?.({block:'start'});(document.getElementById('builder-'+BUILDER_FIELDS[ed.kind][0]?.[0])??document.getElementById('builder-add'))?.focus();});
 on('nav-board',()=>{const url=boardUrl();if(url)router.navigate(url);});
 on('check-external',async()=>{await perform(async()=>{external=await call('external');});});
 const enterEdit=()=>{dirty=false;editing=true;acknowledged=false;coverageConfirmed=false;reapproving=false;ed=null;notice='';noticeIsError=false;testExport=null;};
 on('rc-unresolved',()=>{
  const target=app.querySelector('[data-reconcile], [data-criterion], [data-partial], [data-unsure]')??document.getElementById('open-criteria-note');
  if(target){target.scrollIntoView({block:'center'});target.focus({preventScroll:true});}
 });
 on('review-proposal',()=>{enterEdit();render();});
 on('edit',()=>{enterEdit();render();});
 on('edit-from-advice',()=>{enterEdit();render();});
 on('edit-from-repeat',()=>{enterEdit();render();});
 on('edit-uncovered',()=>{enterEdit();render();});
 on('edit-coverage',()=>{enterEdit();render();});
 for(const b of app.querySelectorAll('[data-reconcile]'))b.onclick=()=>{
  const c=ed.criteria.find(item=>item.id===Number(b.dataset.reconcile));
  if(!c?.reviewMatches?.length)return;
  c.recorded=false;refreshDraftCoverage();dirty=true;
  say('Saved check linked in this draft. Save and approve a new version to confirm.');render();
  document.getElementById('save')?.focus();
 };
 for(const b of app.querySelectorAll('[data-edit-row]'))b.onclick=()=>{
  ed.editingRow=Number(b.dataset.editRow);render();
  document.querySelector('#edit-check-form input')?.focus();
 };
 const editForm=document.getElementById('edit-check-form');
 if(editForm){
  const row=ed.rows.find(r=>r.id===ed.editingRow);
  const finish=()=>{ed.editingRow=null;render();document.getElementById('keep-'+row.id)?.focus();};
  on('cancel-row',finish);
  editForm.oninput=()=>{dirty=true;};
  editForm.onsubmit=e=>{
   e.preventDefault();
   const kind=parseCheck(row.text).kind,vals=Object.fromEntries(new FormData(editForm));
   const next=canonicalCheck(kind,vals);
   const error=builderProblem(kind,vals)||(!next?'Check the fields.':ed.rows.some(r=>r!==row&&r.text===next)?'That check already exists.':'');
   if(error){const msg=document.getElementById('edit-error');msg.hidden=false;msg.textContent=error;return;}
   if(next!==row.text){
    Object.assign(row,{text:next,keep:true,source:'added',ai:false,agent:'',criterion:''});
    refreshDraftCoverage();dirty=true;say('Check updated in the draft. Save to create a new version.');
   }
   finish();
  };
 }
 on('edit-coverage-top',()=>{enterEdit();render();});
 on('edit-loose',()=>{enterEdit();render();});
 on('view-approved-checks',()=>{const checks=document.getElementById('rc-view-checks');if(checks){checks.open=true;checks.scrollIntoView?.({block:'start'});}});
 on('inspect-result',()=>{const target=app.querySelector('[data-result-status]:not([data-result-status="PASSED"])')??document.getElementById('rc-saw-h');target?.scrollIntoView?.({block:'center'});target?.focus?.();});
 on('jump-run-again',()=>{document.getElementById('rc-run-again')?.scrollIntoView?.({block:'start'});document.getElementById('request-customer-check')?.focus?.();});
 for(const b of app.querySelectorAll('[data-fix-gap]'))b.onclick=()=>{
  const targetText=b.dataset.fixGap||'',missingItem=b.dataset.fixMissing||'';
  enterEdit();newEditor(s);
  const match=ed.criteria.find(c=>sameLine(c.text,targetText))??ed.criteria.find(c=>!criterionDone(c))??null;
  if(match?.reviewMatches?.length){
   render();document.querySelector('[data-reconcile="'+match.id+'"]')?.focus();return;
  }
  if(match){
   ed.fromCriterion=match.id;
   prefillBuilderFor(match,missingItem);
  }
  render();
  if(match){
   const empty=firstBuilderField();
   focusBuilderField('builder-'+empty);
  }
 };
 on('cancel',async()=>{if(!dirty||await confirmDraft('Discard unsaved changes?')){forgetOutcome();editing=false;dirty=false;ed=null;notice='';noticeIsError=false;render();}});
 const refresh=async()=>{if(!dirty||await confirmDraft('Discard unsaved changes and refresh?')){forgetOutcome();return load();}};
 on('refresh',refresh);on('refresh-run',refresh);on('refresh-readiness',async()=>{
  await refresh();
  const target=document.getElementById('refresh-readiness')??document.getElementById('request-customer-check')??document.getElementById('rc-title');
  target?.focus({preventScroll:true});target?.scrollIntoView({block:'center'});
 });
 on('check-suggestions',async()=>{if(!dirty||await confirmDraft('Discard unsaved changes and check for suggestions?'))load(true);});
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
 on('close-test-export',()=>{testExport=null;render();document.getElementById('preview-playwright')?.focus();});
 const copySpecToClipboard=async(file,spec)=>{
  testExport={file,spec,ok:false,status:''};
  render();
  const codeEl=document.getElementById('test-export-code');
  let copied=false;
  try{await navigator.clipboard.writeText(spec);copied=true;}catch{}
  if(!copied&&codeEl){codeEl.focus();codeEl.select();try{copied=document.execCommand('copy');}catch{}}
  testExport={file,spec,ok:copied,status:copied?`Copied ${file}.`:'Selected below — press ⌘C or Ctrl+C, or use Download .spec.ts.'};
  render();
  const el=document.getElementById('test-export-code');
  el?.scrollIntoView?.({block:'nearest'});
  if(!copied&&el){el.focus();el.select();}
 };
 const showSpec=async(copy)=>{
  if(!m?.criteria?.length)return;
  const spec=exportPlaywrightSpec({issueKey:s.issue?.key||'TICKET',title:s.issue?.title||'',version:versionOf(s.revision),previewUrl:targetUrl||safePreviewUrl(currentRun?.previewUrl)||'',criteria:m.criteria});
  const file=playwrightSpecFilename(s.issue?.key||'TICKET');
  if(copy)return copySpecToClipboard(file,spec);
  testExport={file,spec,status:''};render();document.getElementById('download-playwright')?.focus();
 };
 on('preview-playwright',()=>showSpec(false));
 on('copy-playwright',()=>showSpec(true));
 on('copy-playwright-again',async()=>{if(testExport)await copySpecToClipboard(testExport.file,testExport.spec);});
 on('download-playwright',()=>{
  if(!testExport)return;
  const url=URL.createObjectURL(new Blob([testExport.spec],{type:'text/plain;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download=testExport.file;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 });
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
  document.getElementById('builder-add')?.classList.add('primary');
  if(hint){hint.textContent=p;hint.hidden=saveHidden();}
  const row=document.getElementById('editor-actions');if(row)row.hidden=saveHidden();
  const oc=document.getElementById('open-criteria-note'),openN=openCriteria().length;
  const badge=document.getElementById('rc-unresolved');
  if(badge){badge.textContent=openN+' unresolved';badge.hidden=!openN;}
  if(oc){oc.textContent=draftNote(openN);oc.hidden=!openN||saveHidden();}
  // With nothing saved yet the header counts what is ticked, so it follows each tick.
  if(!m){const h=draftHead(),set=(id,text)=>{const el=document.getElementById(id);if(el&&el.textContent!==text)el.textContent=text;};set('rc-title',h.title);set('rc-subline',h.sub);set('rc-pill',h.pill[0]);}
  if(flag)flag.textContent=dirty?'Unsaved changes':'';
  if(pv){pv.textContent=builderPreview();pv.parentElement.hidden=!pv.textContent;}
 };
 const touched=()=>{dirty=true;syncEditor();};
 for(const box of app.querySelectorAll('[data-keep]'))box.onchange=()=>{const row=ed.rows.find(r=>String(r.id)===box.dataset.keep);if(!row)return;row.keep=box.checked;
  // Recalculate requirement coverage live against the current draft after every tick/untick.
  if(splitProposal||ed.criteria.length||ed.partial?.some(p=>(p.addedChecks??[]).includes(row.text))){refreshDraftCoverage();dirty=true;render();document.getElementById('keep-'+row.id)?.focus();return;}
  box.closest('li').classList.toggle('is-off',!row.keep);touched();};
 on('toggle-all-checks',()=>{const vis=shownRows(),allOn=vis.every(r=>r.keep);for(const r of vis)r.keep=!allOn;refreshDraftCoverage();dirty=true;render();});
 const bind=(id,key)=>{const el=document.getElementById(id);if(el)el.oninput=()=>{ed[key]=el.value;if(key==='ownText')refreshDraftCoverage();touched();};};
 bind('criteria','ownText');bind('questions','questions');bind('assumptions','assumptions');
 for(const b of app.querySelectorAll('.rc-seg [data-kind]'))b.onclick=()=>{if(ed.kind===b.dataset.kind)return;ed.kind=b.dataset.kind;ed.activeField='';ed.builderError='';render();(document.getElementById('builder-'+BUILDER_FIELDS[ed.kind][0]?.[0])??document.getElementById('builder-add'))?.focus();};
 on('switch-action',()=>{
  if(!reuse)return;
  ed.vals={before:reusing?'':reuse.before,control:reusing?'':reuse.control,after:ed.vals.after};
  ed.invalidField=null;ed.builderError='';render();focusBuilderField(reusing?'builder-before':'builder-after');
 });
 const addFromBuilder=()=>{
  const p=builderProblem(ed.kind,ed.vals),sentence=canonicalCheck(ed.kind,ed.vals);
  if(p||!sentence){ed.builderError=p||'Review the check fields.';const missing=BUILDER_FIELDS[ed.kind].find(([k])=>!String(ed.vals[k]??'').trim())?.[0];ed.invalidField=missing;render();document.getElementById('builder-'+missing)?.focus();return;}
  // A check that is already listed still counts for the criterion it was written for.
  const crit=openItem(ed.fromCriterion);
  if(ed.ownWords){if(lines(ed.ownText).includes(sentence)){if(!crit){ed.builderError='That check is already in the list.';render();return;}}else ed.ownText=[...lines(ed.ownText),sentence].join('\n');}
  else if(!addRow(sentence,'added')){const twin=ed.rows.find(r=>r.text===sentence);if(twin&&!twin.keep){twin.keep=true;twin.hidden=false;}else if(!crit){ed.builderError='That check is already in the list.';render();return;}}
  if(crit){
   const list=ed.ownWords?lines(ed.ownText):ed.rows;
   placeAssertion(list,sentence,crit.text);
   if(ed.ownWords)ed.ownText=list.join('\n');
  }
  const isPartialCrit=Boolean(crit&&ed.partial?.includes(crit));
  let stillHasMissing=false;
  if(isPartialCrit){
   const idx=ed.partial.indexOf(crit);
   ed.partial[idx]=addCheckToPartialItem(crit,sentence);
  }else if(crit){
   crit.check=sentence;
   refreshDraftCoverage();
   stillHasMissing=Array.isArray(crit.missingObligations)&&crit.missingObligations.length>0;
   if(stillHasMissing){
    // Keep targeting this multi-obligation requirement and prefill the next missing item.
    ed.fromCriterion=crit.id;
    prefillBuilderFor(crit);
   }else{
    ed.fromCriterion=null;
   }
  }else{
   refreshDraftCoverage();
  }
  if(!stillHasMissing){ed.vals={};ed.activeField='';ed.builderError='';}
  const remaining=openCriteria();
  const unresolved=crit&&remaining.find(item=>item.id===crit.id);
  const count=plural(keptChecks().length,'check');
  if(unresolved){
   say(`Check added. Requirement still uncovered — ${unresolved.text} Review the draft before saving.`,false,true);
  }else if(remaining.length){
   say(`Check added. ${plural(remaining.length,'requirement')} still unresolved. You can save a partial draft.`,false,true);
  }else if(crit&&criterionDone(crit)){
   say(`Check added. Requirement linked in this draft. ${count} ready to save.`);
  }else say(`Check added. ${count} ready to save. Saving comes before approval and running.`);
  if(reusing&&crit&&!remaining.length&&criterionDone(crit)){
   ed.outcomeAdded=true;ed.moreChecks=false;
   rememberOutcome(crit,sentence);
   dirty=true;render();
   const summary=document.getElementById('rc-new-outcome');
   document.getElementById('save')?.focus();
   summary?.scrollIntoView({block:'nearest'});
   return;
  }
  dirty=true;render();
  // From a completed single criterion, move on to the next one still open; when remaining obligations stay missing, focus the prefilled builder.
  const next=(unresolved&&app.querySelector(`[data-criterion="${unresolved.id}"]`))||!isPartialCrit&&!stillHasMissing&&crit&&app.querySelector('[data-criterion]');
  (next||(document.getElementById('builder-'+BUILDER_FIELDS[ed.kind][0]?.[0])??document.getElementById('builder-add')))?.focus();
 };
 for(const input of app.querySelectorAll('[data-builder]')){
  input.onfocus=()=>{ed.activeField=input.dataset.builder;};
  input.oninput=()=>{ed.vals[input.dataset.builder]=input.value;if(ed.invalidField===input.dataset.builder){ed.builderError='';ed.invalidField=null;input.removeAttribute('aria-invalid');input.setAttribute('aria-describedby','builder-help help-'+input.dataset.builder);document.getElementById('builder-error')?.remove();}const pv=document.getElementById('builder-preview');if(pv){pv.textContent=builderPreview();pv.parentElement.hidden=!pv.textContent;}};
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
 const extraCheck=document.getElementById('extra-check');
 if(extraCheck)extraCheck.ontoggle=()=>{if(ed&&extraCheck.isConnected)ed.moreChecks=extraCheck.open;};
 for(const b of app.querySelectorAll('[data-move]'))b.onclick=()=>{
  const rows=shownRows(),i=rows.findIndex(r=>r.id===Number(b.dataset.row)),other=rows[i+Number(b.dataset.move)];
  if(i<0||!other)return;
  const a=ed.rows.indexOf(rows[i]),z=ed.rows.indexOf(other);
  [ed.rows[a],ed.rows[z]]=[ed.rows[z],ed.rows[a]];
  refreshDraftCoverage();dirty=true;say('Order changed. Review the starting state of each check.');render();
  document.getElementById('keep-'+rows[i].id)?.focus();
 };
 // One-click concrete missing-check suggestions (Finding #3).
 on('add-all-suggested',()=>{
  if(!missingSug.direct.length)return;
  let added=0;
  for(const d of missingSug.direct){
   if(addRow(d.sentence,'ticket'))added++;
   else{const twin=ed.rows.find(r=>r.text===d.sentence);if(twin&&!twin.keep){twin.keep=true;twin.hidden=false;added++;}}
   placeAssertion(ed.rows,d.sentence,d.reqText);
  }
  if(added){refreshDraftCoverage();dirty=true;render();}
 });
 for(const b of app.querySelectorAll('[data-add-suggested]'))b.onclick=()=>{
  const sentence=b.dataset.addSuggested||'';if(!sentence)return;
  if(!addRow(sentence,'ticket')){const twin=ed.rows.find(r=>r.text===sentence);if(twin){twin.keep=true;twin.hidden=false;}}
  placeAssertion(ed.rows,sentence,missingSug.direct.find(d=>d.sentence===sentence)?.reqText);
  refreshDraftCoverage();dirty=true;render();
 };
 for(const b of app.querySelectorAll('[data-guide-req]'))b.onclick=()=>{
  const reqText=b.dataset.guideReq||'',missingItem=b.dataset.guideMissing||'';
  const match=ed.criteria.find(c=>sameLine(c.text,reqText))??ed.criteria.find(c=>!criterionDone(c))??null;
  if(match){ed.fromCriterion=match.id;prefillBuilderFor(match,missingItem);}
  else{ed.kind=missingItem&&/^hides\s+/i.test(missingItem)?'CLICK_THEN_NO_LONGER_SEE':criterionKind(reqText);ed.vals=missingItem?{after:missingItem.replace(/^hides\s+/i,'').trim()}:criterionPrefill(reqText,ed.kind);}
  render();
  const empty=firstBuilderField();
  focusBuilderField('builder-'+empty);
 };
 // "Make this a check": the builder opens on the tab the criterion's words suggest, with nothing filled in.
 for(const b of app.querySelectorAll('[data-criterion]'))b.onclick=()=>{
  const c=ed.criteria.find(x=>String(x.id)===b.dataset.criterion);if(!c)return;
  ed.fromCriterion=c.id;prefillBuilderFor(c);render();
  // The first field still empty gets the cursor; quoted words or missing items are already filled in.
  const empty=firstBuilderField();
  focusBuilderField('builder-'+empty);
 };
 // "Make this a check" on a partially-extracted ticket line: opens builder for the remaining unquoted text.
 for(const b of app.querySelectorAll('[data-partial]'))b.onclick=()=>{
  const p=ed.partial?.find(x=>String(x.id)===b.dataset.partial);if(!p)return;
  ed.fromCriterion=p.id;ed.kind=criterionKind(p.remainder||p.text);ed.vals={};ed.activeField='';ed.builderError='';render();
  const empty=BUILDER_FIELDS[ed.kind].map(f=>f[0])[0];
  focusBuilderField('builder-'+empty);
 };
 for(const b of app.querySelectorAll('[data-dismiss-partial]'))b.onclick=()=>{
  const p=ed.partial?.find(x=>String(x.id)===b.dataset.dismissPartial);if(!p)return;
  p.dismissed=true;if(ed.fromCriterion===p.id)ed.fromCriterion=null;dirty=true;render();
 };
 for(const b of app.querySelectorAll('[data-reopen-partial]'))b.onclick=()=>{
  const p=ed.partial?.find(x=>String(x.id)===b.dataset.reopenPartial);if(!p)return;
  p.dismissed=false;dirty=true;render();
 };
 // An open question from an AI draft: the builder starts from the starting text and control it names in quotes, if any.
 for(const b of app.querySelectorAll('[data-unsure]'))b.onclick=()=>{
  const q=ed.unsure.find(x=>String(x.id)===b.dataset.unsure);if(!q)return;
  const pre=questionPrefill(q.text);
  ed.fromCriterion=q.id;ed.kind=pre.before||pre.control?'CLICK_THEN_SEE':criterionKind(q.text);ed.vals=ed.kind==='CLICK_THEN_SEE'?{...pre}:{};ed.activeField='';ed.builderError='';render();
  const empty=firstBuilderField();
  focusBuilderField('builder-'+empty);
 };
 on('criterion-clear',()=>{ed.fromCriterion=null;ed.builderError='';render();(document.getElementById('builder-'+BUILDER_FIELDS[ed.kind][0]?.[0])??document.getElementById('builder-add'))?.focus();});
 // Ticket prose that was not listed comes back here, as the ticket wrote it, so nothing is lost.
 on('own-words',()=>{ed.ownText=ed.rows.filter(r=>r.keep).map(r=>r.text).join('\n');ed.ownWords=true;ed.builderError='';render();document.getElementById('criteria')?.focus();});
 on('use-list',()=>{
  const typed=lines(ed.ownText),before=ed.rows;
  ed.rows=[];
  for(const t of typed){const old=before.find(r=>r.text===t);if(!ed.rows.some(r=>r.text===t))ed.rows.push(old?{...old,keep:true,hidden:false}:{id:++ed.seq,text:t,keep:true,source:'added',agent:''});}
  for(const old of before)if(!old.keep&&!ed.rows.some(r=>r.text===old.text))ed.rows.push(old);
  ed.ownWords=false;ed.builderError='';refreshDraftCoverage();render();
 });
 on('suggest',async()=>{if(dirty&&!await confirmDraft('Replace your unsaved checks with checks drafted from the ticket?', 'Replace draft'))return;await perform(async()=>{ed.builderError='';applySuggestion(await call('suggest'));dirty=true;});});
 on('field-starter',()=>{
  if(!starter||dirty||busy)return;
  for(const check of starter)addRow(check,'added');
  ed.askAgent=false;ed.fromCriterion=null;ed.vals={};refreshDraftCoverage();dirty=true;
  say(starter.length+' sample checks added to your draft. Review the checked outcomes before saving.');render();
  app.querySelector('[data-keep]')?.focus();
 });
 on('load-sample',async()=>{if(dirty&&!await confirmDraft('Replace your unsaved checks with the example checks?', 'Replace draft'))return;dirty=true;ed.rows=[];ed.ownWords=false;ed.ownText='';ed.drafted=false;ed.askAgent=false;ed.ticketNote='';ed.builderError='';ed.partial=[];ed.criteria=[];ed.fromCriterion=null;for(const c of SAMPLE_CRITERIA)addRow(c,'example');ed.assumptions='Public HTTPS preview';ed.questions='';say(`Loaded ${SAMPLE_CRITERIA.length} checks for ReadyCheck\u2019s demo store. They are not about this ticket. Replace them with your own checks to test this ticket.`);render();});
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
   forgetOutcome();
   state={...saved,viewer:s.viewer};
   editing=false;dirty=false;acknowledged=false;coverageConfirmed=false;ed=null;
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
 const covEl=document.getElementById('ack-coverage');
 if(covEl)covEl.onchange=()=>{coverageConfirmed=covEl.checked;};
 on('confirm-approval',async()=>{if(!acknowledged)return;await perform(async()=>{state={...await call('approve',{revision:s.revision,sourceHash:s.sourceHash,version:m.version,confirm:true,coverageReviewed:coverageConfirmed&&!notCovered.length&&!detectedGapCount&&!checksFromExamples(s.current)}),viewer:s.viewer};acknowledged=false;coverageConfirmed=false;reapproving=false;customerConfirmation=null;say('Approved under your Jira name. Approving does not start a run.');});});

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
 on('reapprove',()=>{if(!expired||!s.canEdit||!m)return;reapproving=true;acknowledged=false;coverageConfirmed=false;customerConfirmation=null;say('Review the checks below, tick the box, then click Approve again.');render();document.getElementById('rc-approval-form')?.scrollIntoView?.({block:'nearest'});document.getElementById('ack-approval')?.focus?.();});
 on('cancel-reapprove',()=>{reapproving=false;acknowledged=false;coverageConfirmed=false;say('');render();document.getElementById('reapprove')?.focus?.();});
 // Approval validity is measured against the project's configured expiry window on server time.
 const expiredNow=()=>{if(!approvalTooOld(s.current?.at,serverNow(),expiryHours))return false;customerConfirmation=null;confirmSameBuild=false;say(expiredText(expiryHours),true);render();document.getElementById('reapprove')?.focus();return true;};
 on('request-customer-check',()=>{if(busy||customerAttempted||block||!s.customerExecutionAvailable||s.status!=='APPROVED'||expiredNow())return;confirmSameBuild=false;customerConfirmation={confirm:true,revision:s.revision,version:m.version,sourceHash:s.sourceHash,previewUrl:own?own.targetUrl:s.projectConfig?.defaultPreviewUrl,signInPath:own?'':s.projectConfig?.signInPath??'',testAccountRevision:own?'':s.testAccount?.accountRevision??'',ownRunnerRevision:own?.revision??''};render();document.getElementById('confirm-customer-check')?.focus();});
 const sameBuildEl=document.getElementById('ack-same-build');
 if(sameBuildEl)sameBuildEl.onchange=()=>{confirmSameBuild=sameBuildEl.checked;render();document.getElementById('ack-same-build')?.focus();};
 on('cancel-customer-check',()=>{customerConfirmation=null;confirmSameBuild=false;render();document.getElementById('request-customer-check')?.focus();});
 on('confirm-customer-check',async()=>{
  const input=customerConfirmation?{...customerConfirmation,...(testedBuildRef&&confirmSameBuild?{allowSameBuildRerun:true}:{})}:null;if(busy||customerAttempted||!input||expiredNow())return;
  if(!s.customerExecutionAvailable||s.status!=='APPROVED'||input.revision!==s.revision||input.version!==m?.version||input.sourceHash!==s.sourceHash||input.ownRunnerRevision!==(own?.revision??'')||input.previewUrl!==(own?own.targetUrl:s.projectConfig?.defaultPreviewUrl)||input.signInPath!==(own?'':s.projectConfig?.signInPath??'')||input.testAccountRevision!==(own?'':s.testAccount?.accountRevision??'')){customerConfirmation=null;confirmSameBuild=false;say('The approved checks or the preview changed. Review them again before starting a run.',true);render();return;}
  customerAttempted=true;customerConfirmation=null;confirmSameBuild=false;
  await perform(async()=>{
   let refusal=null;
   try{const r=await call('requestCustomerCheck',input);say(`Browser check requested. Status and results update automatically.`);}catch(e){refusal=e;}
   // Read what was actually recorded, whether or not the request was accepted.
   try{state={...await call('load'),viewer:s.viewer};}catch(e){if(!refusal)throw Error('Run accepted. Recheck status to see progress before starting another run.');}
   if(refusal){
    // Admission refused before reserving anything: the button can be used again.
    // After any other failure a run may be reserved, so the button stays off until a refresh.
    if(nothingWasStarted(refusal.message))customerAttempted=false;
    if(isOutOfRuns(refusal.message))runsRefused=true; // Offer "Ask for more" under the Run button.
    if(customerAttempted&&!isOutOfRuns(refusal.message))throw Error('Run status unconfirmed. Recheck status before starting another run. No automatic retry.');
    throw Error(isDuplicateRun(refusal.message)?'These checks already ran on this build (no run was used). Tick "Re-run on the same unchanged build" to verify it again, or deploy a new build.':refusal.message);
   }
  });
 });
 on('request-judge-check',async()=>{await perform(async()=>{const res=await call('requestJudgeCheck',{confirm:true,revision:s.revision,version:m.version,sourceHash:s.sourceHash});state={...await call('load'),viewer:s.viewer};say(`Browser check sent (${String(res.status).toLowerCase()}). The result appears here when it finishes.`);});});
 on('post-comment',async()=>{await perform(async()=>{await call('postComment',{checkId:latestInstant?.id});say('Summary posted as a Jira comment.');});});
 if(reopen){const d=document.getElementById(reopen);if(d)d.open=true;reopen='';}
}
let reopen='';
function say(text,isError=false,warning=false){notice=text;noticeIsError=isError;noticeWarning=warning;}
function builderPreview(){
 if(!ed)return '';
 const sentence=canonicalCheck(ed.kind,ed.vals);
 return sentence?friendlyCheck(sentence):'';
}
// The criterion, partially-extracted ticket line, or AI open question the builder is writing a check for, while it is still open.
function openItem(id){return id==null||!ed?null:[...ed.criteria.filter(c=>!criterionDone(c)),...openPartial(),...ed.unsure.filter(c=>!criterionDone(c))].find(c=>c.id===id)??null;}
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
// when the execution phase changes or the run finishes.
async function poll(){
 if(busy||polling||!pollTimer)return;
 polling=true;
 try{
  const next=await call('load');
  if(busy||!pollTimer||editing)return;
  const before=runningJob(state);
  state={...next,viewer:state.viewer};
  const active=runningJob(state);
  if(active){if(active.executionPhase!==before?.executionPhase){say('');render();}return;}
  customerAttempted=false;
  const done=before?(state.execution?.jobs??[]).find(j=>j.jobKind===before.jobKind&&j.slot===before.slot&&j.id===before.id):null;
  if(done&&verdictOf(done)!=='RUNNING')say(`The browser check finished: ${resultLabel(verdictOf(done)).toLowerCase()}.`);
  render();
 }catch{/* A failed poll is tried again on the next tick. */}
 finally{polling=false;}
}
async function perform(fn){
 if(busy)return;
 busy=true;say('');
 const activeBtn=document.activeElement;
 if(activeBtn?.id==='save')activeBtn.textContent='Saving…';
 else if(activeBtn?.id==='confirm-approval')activeBtn.textContent='Approving…';
 else if(activeBtn?.id==='confirm-customer-check'){
  activeBtn.textContent='Starting…';
  document.getElementById('rc-title').textContent='Starting browser check…';
  document.getElementById('rc-pill').textContent='Starting';
  document.getElementById('rc-pill').className='pill pill-info is-live';
  document.getElementById('rc-subline').textContent='Checking approval and reserving one run. Previous evidence remains below until the new result arrives.';
  document.getElementById('rc-title').setAttribute('role','status');
  document.getElementById('rc-title').scrollIntoView?.({block:'start'});
 }
 app.querySelectorAll('button,textarea,input,select').forEach(b=>b.disabled=true);
 try{await fn();}catch(e){say(e.message,true);}
 finally{busy=false;render();}
}
async function load(checked=false){
 if(busy)return;
 testExport=null;
 const checkedForSuggestions=checked===true;
 customerConfirmation=null;stopPolling();stopAi();aiRun=null;
 app.innerHTML='<div class="rc-skel" role="status" aria-label="Loading ReadyCheck"><span></span><span></span><span></span></div>';
 try{
  const context=await view.getContext();panelContext=context;
  state={...await call('load'),viewer:context.accountId};
  customerAttempted=false;
  recoveryKey=await recoveryScope(state,context);
  editing=false;dirty=false;acknowledged=false;coverageConfirmed=false;reapproving=false;say('');external=null;ed=null;
  // With nothing saved yet, draft from the ticket straight away so the person starts from a list, not a blank box.
  if(state.status==='EMPTY'||!state.current?.mission){
   newEditor(state);
   try{applySuggestion(await call('suggest'));}catch{ed.ticketNote='The ticket could not be read to draft checks.';}
  }
  if(!checkedForSuggestions)restoreOutcome();
  // A draft asked for earlier (or in another tab) is still being made: keep waiting for it here.
  if(state.aiDraft?.enabled===true&&state.aiDraft.state==='pending'&&!state.aiDraft.stale)startAiPoll();
  if(checkedForSuggestions){
   const found=agentChecks(state).length;
   if(found&&state.current?.mission&&state.canEdit)editing=true;
   say(found?`Your coding agent suggested ${plural(found,'check')}. Review each outcome before saving.`:state.agentSuggestion?.stale===true?'The only suggestion is for an older version of this ticket text. Ask your coding agent again.':'No suggestions yet. Give your coding agent the prompt, then check again.');
  }
  render();
  if(checkedForSuggestions){
   const prompt=document.getElementById('rc-ask');
   if(prompt&&!agentChecks(state).length)prompt.open=true;
   (app.querySelector('.rc-proposal [data-keep]')??app.querySelector('[data-keep]')??document.getElementById('check-suggestions')??document.getElementById('rc-title'))?.focus?.();
  }
 }catch(e){
  const err=friendlyLoadError(e?.message);
  if(state){say(err.summary,true);render();return;}
  app.innerHTML=`<section class="card" aria-label="Unable to load ReadyCheck"><h1>Unable to load ReadyCheck</h1><p role="alert">${esc(err.summary)}</p><div class="actions"><button class="primary" id="retry">Try again</button></div>${err.detail?`<details class="rc-fold"><summary>Technical details</summary><p class="source">${esc(err.detail)}</p></details>`:''}</section>`;
  document.getElementById('retry').onclick=()=>load();
 }
}
let lastFocusCheck=0,focusChecking=false;
async function checkFreshness(){
 if(busy||editing||dirty||focusChecking||!state||runningJob(state))return;
 if(Date.now()-lastFocusCheck<8000)return;
 lastFocusCheck=Date.now();focusChecking=true;
 try{
  const next=await call('load');
  if(busy||editing||dirty)return;
  if(next.status!==state.status||next.sourceHash!==state.sourceHash||next.revision!==state.revision){
   const updated={...next,viewer:state.viewer};
   const nextKey=await recoveryScope(updated,panelContext);
   if(busy||editing||dirty)return;
   state=updated;recoveryKey=nextKey;customerAttempted=false;render();
  }
 }catch{}finally{focusChecking=false;}
}
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
window.addEventListener('pagehide',()=>{stopPolling();stopAi();});
window.addEventListener('focus',()=>{checkFreshness();});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')checkFreshness();});
try{await view.theme.enable();}catch{}await load();
