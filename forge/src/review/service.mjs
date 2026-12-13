import {mapRequirementsToChecks} from './requirement-coverage.mjs';
import {assertPrivacyActive} from '../privacy/fence.mjs';
import {issueFingerprint,makeMission} from '../../../runner/integration/core.mjs';
import {parseSuggestedChecks,cleanAgentName,onlyExampleChecks} from './check-shapes.mjs';
import {draftChecksFromTicket} from './ticket-draft.mjs';
import {checksVersionOf,checksVersions} from './version.mjs';
import {APPROVAL_HOURS,approvalLapsed,suggestionSentence} from '../execution/presentation.mjs';
export {checksVersionOf,checksVersions};
export const LIMIT=50;
// One mutable slot per issue. A suggestion is not a version: it is never part of
// history, never changes status and never makes anything runnable.
export const suggestionKey=id=>`check-suggestion-v1:${id}`;
export function panelRequest(context,payload={}){
 const id=context.extension?.issue?.id;
 if(!context.accountId||!/^\d+$/.test(String(id??'')))throw Error('Open ReadyCheck on a Jira issue while signed in.');
 return {id:String(id),actor:context.accountId,input:{...payload,origin:'JIRA_PANEL'}};
}
// Drafting is deterministic: quoted ticket text placed in fixed sentences (ticket-draft.mjs).
// `sources[i]` is the ticket line that `criteria[i]` came from.
export function suggest(issue){
 const source=issue.description.trim();
 const {criteria,sources,ticketCriteria,ticketCriteriaCut}=draftChecksFromTicket(source);
 return {criteria,sources,ticketCriteria,ticketCriteriaCut,assumptions:[],questions:source?[]:['What should a person be able to do, and what should they see?'],sourceHash:issueFingerprint(issue),method:'Checks were drafted from the quoted text in the ticket, without AI. Lines with no quoted text are kept as written.'};
}
// Ticket criteria the person did not turn into checks. Kept beside the checks, never inside the
// mission: they never run, never change the checks version and never block approval.
export function cleanNotCovered(list){
 if(!Array.isArray(list))return [];
 const out=[];
 for(const v of list){const t=typeof v==='string'?v.trim().slice(0,2000):'';if(t&&!out.includes(t))out.push(t);}
 return out.slice(0,12);
}
export function statusOf(event,issue){
 if(!event)return 'EMPTY';
 if(event.mission.sourceHash!==issueFingerprint(issue))return 'STALE';
 return event.type==='APPROVED'?'APPROVED':event.mission.questions.length?'NEEDS_CLARIFICATION':'DRAFT';
}
// `runTarget(issue)` reads where this project's checks run (own-runner settings, or null). A change there after an approval
// lapses that approval, as admission does (customer/admission.mjs), so the same checks may be approved again.
export function createReviewService({store,readIssue,canEdit,executionMode=()=> 'REVIEW_ONLY',runTarget=async()=>null,approvalExpiry=async()=>APPROVAL_HOURS,clock=()=>new Date().toISOString()}){
 // Immutable, consecutive slots. FAIL_IF_EXISTS is the compare-and-create boundary.
 // No mutable head pointer: concurrent writers cannot silently overwrite a revision.
 const key=(id,n)=>`review-v1:${id}:${n}`;
 async function history(id){const events=[];for(let n=1;n<=LIMIT;n++){const e=await store.get(key(id,n));if(!e)break;events.push(e);}return events;}
 async function load(id){
  await assertPrivacyActive(store);
  let issue,events,savedSuggestion,editable;
  if(/^\d+$/.test(String(id??''))){
   const sid=String(id);
   [issue,events,savedSuggestion,editable]=await Promise.all([readIssue(id),history(sid),store.get(suggestionKey(sid)),canEdit(sid)]);
   if(String(issue.id)!==sid)[events,savedSuggestion,editable]=await Promise.all([history(issue.id),store.get(suggestionKey(issue.id)),canEdit(issue.id)]);
  }else{
   issue=await readIssue(id);
   [events,savedSuggestion,editable]=await Promise.all([history(issue.id),store.get(suggestionKey(issue.id)),canEdit(issue.id)]);
  }
  const current=events.at(-1),sourceHash=issueFingerprint(issue);
  return {issue,sourceHash,agentSuggestion:formatSuggestion(savedSuggestion,sourceHash),revision:events.length,checksVersion:checksVersionOf(events),checksVersions:checksVersions(events),status:statusOf(current,issue)==='APPROVED'&&current.executionMode!==executionMode()?'MODE_CHANGED':statusOf(current,issue),current:current??null,history:events,canEdit:editable,execution:'DISABLED'};
 }
 // Board read path: reuses the issue already fetched by project search so loading N rows does not issue 2*N extra Jira API calls.
 async function loadSummary(issue){
  await assertPrivacyActive(store);
  const [events,saved]=await Promise.all([history(issue.id),Promise.resolve().then(()=>store.get(suggestionKey(issue.id))).catch(()=>null)]);
  const current=events.at(-1),sourceHash=issueFingerprint(issue);
  const proposal=formatSuggestion(saved,sourceHash);
  // Expose only the number of distinct additions to the current ticket.
  const pendingCount=proposal&&!proposal.stale?new Set(proposal.checks.map(suggestionSentence).filter(text=>text&&!current?.mission?.criteria?.includes(text))).size:0;
  return {issue,sourceHash,pendingCount,revision:events.length,checksVersion:checksVersionOf(events),checksVersions:checksVersions(events),status:statusOf(current,issue)==='APPROVED'&&current.executionMode!==executionMode()?'MODE_CHANGED':statusOf(current,issue),current:current??null,history:events,execution:'DISABLED'};}
 // The panel sees the proposal and who (which agent name) sent it, never an account id.
 function formatSuggestion(saved,sourceHash){
  if(!saved||!Array.isArray(saved.checks))return null;
  const out={checks:saved.checks.filter(c=>typeof c?.kind==='string'&&typeof c?.text==='string').map(c=>({kind:c.kind,text:c.text,...(typeof c.source==='string'&&c.source.trim()?{source:c.source.trim().slice(0,300)}:{})})),agent:typeof saved.agent==='string'?saved.agent:null,at:saved.at??null,stale:saved.sourceHash!==sourceHash};
  // An AI draft (review/ai-draft.mjs) also says so, which ticket line each check is for, and what it could not draft.
  // Older suggestions and suggestions from coding agents have none of these, and the panel reads them as before.
  if(saved.checksFrom==='AI_DRAFT')out.checksFrom='AI_DRAFT';
  const questions=Array.isArray(saved.openQuestions)?saved.openQuestions.filter(t=>typeof t==='string'&&t.trim()).map(t=>t.trim().slice(0,300)).slice(0,8):[];
  if(questions.length)out.openQuestions=questions;
  return out;
 }
 // Whether a save may carry the AI draft mark: at least one saved check is one the AI draft for this ticket text
 // suggested, or one of the AI-drafted version it replaces (an edit, or the same checks saved again to re-approve).
 async function fromAiDraft(state,criteria){
  const saved=await store.get(suggestionKey(state.issue.id));
  const drafted=saved?.checksFrom==='AI_DRAFT'&&saved.sourceHash===state.sourceHash&&Array.isArray(saved.checks)?saved.checks.map(c=>c?.text):[];
  const earlier=state.current?.checksFrom==='AI_DRAFT'?state.current.mission?.criteria??[]:[];
  return criteria.some(c=>drafted.includes(c)||earlier.includes(c));
 }
 async function suggestChecks(id,input={},actor){
  // Validate the untrusted input before any Jira or storage access.
  const checks=parseSuggestedChecks(input.checks),agent=cleanAgentName(input.agent);
  const state=await load(id);
  if(input.issueKey!==undefined&&state.issue.key!==input.issueKey)throw Error('Use the current Jira key for this ticket. Its key changed, so nothing was saved.');
  if(state.canEdit!==true)throw Error('You need Edit Issues permission on this ticket to suggest checks. Nothing was saved.');
  const record={checks,agent,...(typeof actor==='string'&&/^[A-Za-z0-9:-]{1,128}$/.test(actor)?{actor}:{}),at:clock(),sourceHash:state.sourceHash};
  await assertPrivacyActive(store);await store.set(suggestionKey(state.issue.id),record);
  return {issueKey:state.issue.key,accepted:checks.length};
 }
 // The panel says which suggestion it showed (its `at`). Only that one is deleted: a newer
 // suggestion that arrived while the person was reviewing survives and shows on the next load.
 async function dismissSuggestion(id,actor,input={}){
  if(!actor)throw Error('Sign in to Jira before dismissing a suggestion.');
  const state=await load(id);
  if(state.canEdit!==true)throw Error('You need Edit Issues permission to dismiss suggested checks.');
  await assertPrivacyActive(store);
  const saved=await store.get(suggestionKey(state.issue.id));
  if(!saved||typeof input?.at!=='string'||saved.at!==input.at)return {dismissed:false};
  await store.delete(suggestionKey(state.issue.id));
  return {dismissed:true};
 }
 async function mutate(id,input,actor,type){
  if(!actor)throw Error('Sign in to Jira before changing a review.');
  const state=await load(id);
  if(!state.canEdit)throw Error('You need Edit Issues permission to save or approve these checks.');
  if(!Number.isInteger(input.revision)||input.revision!==state.revision)throw Error('Another reviewer changed these checks. Refresh before saving or approving. Your edits have not been saved.');
  if(state.revision>=LIMIT)throw Error('ReadyCheck keeps 50 history entries per ticket. Existing history is preserved.');
  if(input.sourceHash!==state.sourceHash)throw Error('The Jira ticket changed. Refresh and review its current requirements.');
  let mission;
  if(type==='APPROVED'){
   if(!state.current||state.status==='STALE'||state.current.mission.version!==input.version)throw Error('Save and review the current checks before approving.');
   // A current approval of this version is never recorded twice. One that has lapsed (older than the configured expiry window, or the run
   // target changed since) may be approved again without a new save: the approval stays bound to the same content hash.
   let target=null,expiryHours=APPROVAL_HOURS;
   if(state.status==='APPROVED'){
    try{target=await runTarget(state.issue);}catch{}
    try{expiryHours=await approvalExpiry(state.issue);}catch{}
   }
   if(state.status==='APPROVED'&&!approvalLapsed({at:state.current.at,target,now:Date.parse(clock()),expiryHours}))throw Error('This version is already approved.');
   if(state.current.mission.questions.length)throw Error('Resolve the open questions, then save before approving.');
   if(input.confirm!==true)throw Error('Explicit confirmation is required.');
   mission=state.current.mission;
  }else mission=makeMission(state.issue,input.draft);
  // Checks loaded from ReadyCheck's demo store are recorded as such, so the panel never says they matched the ticket.
  // A save is marked only when the panel says so and every check is one of the examples; an approval keeps the mark of the save it approves.
  // Entries saved before this mark existed have no checksFrom and read as the person's own checks.
  const fromExamples=type==='APPROVED'?state.current.checksFrom==='EXAMPLES':input.examples===true&&onlyExampleChecks(mission.criteria);
  // An approval keeps the list of the save it approves. Entries saved before this existed have none.
  const notCovered=type==='APPROVED'?cleanNotCovered(state.current.notCovered):cleanNotCovered(input.notCovered);
  // Explicit human confirmation that the checks cover all ticket requirements (never allowed when omissions or demo-only checks exist).
  // Older records and approvals made without confirming coverage omit this flag and read as coverage unknown.
  const coverageReviewed=!fromExamples&&!notCovered.length&&(type==='APPROVED'?(input.coverageReviewed===true||(input.coverageReviewed===undefined&&state.current.coverageReviewed===true)):input.coverageReviewed===true)
   &&mapRequirementsToChecks(state.issue.description,mission.criteria).items.every(item=>item.status==='matched');
  // Checks the panel accepted from an AI draft are recorded as such ("AI draft · reviewed by you"). Same rules as the examples mark.
  const fromAi=!fromExamples&&(type==='APPROVED'?state.current.checksFrom==='AI_DRAFT':input.checksFrom==='AI_DRAFT'&&await fromAiDraft(state,mission.criteria));
  const latest=await readIssue(state.issue.id);
  if(issueFingerprint(latest)!==state.sourceHash)throw Error('The Jira ticket changed while you were reviewing. Refresh and try again.');
  const event={revision:state.revision+1,type,mission,actor,at:clock(),...(type==='APPROVED'?{executionMode:executionMode()}:{}),subjectAccountIds:Array.isArray(state.issue.subjectAccountIds)?state.issue.subjectAccountIds:[],source:type==='DRAFT_SAVED'?(input.origin==='ROVO'?'ROVO':'JIRA_PANEL'):'JIRA_PANEL',...(fromExamples?{checksFrom:'EXAMPLES'}:fromAi?{checksFrom:'AI_DRAFT'}:{}),...(notCovered.length?{notCovered}:{}),...(coverageReviewed?{coverageReviewed:true}:{})};
  try{await assertPrivacyActive(store);await store.create(key(state.issue.id,event.revision),event);}catch{throw Error('The save could not be confirmed or another reviewer saved first. Refresh before retrying; your text remains in the editor.');}
  return load(state.issue.id);
 }
 return {load,loadSummary,suggestChecks,dismissSuggestion,suggest:async id=>suggest(await readIssue(id)),save:(id,input,actor)=>mutate(id,input,actor,'DRAFT_SAVED'),approve:(id,input,actor)=>mutate(id,input,actor,'APPROVED')};
}
