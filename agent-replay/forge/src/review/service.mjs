import {issueFingerprint,makeMission} from '../../../runner/integration/core.mjs';
export const LIMIT=50;
export function panelRequest(context,payload={}){
 const id=context.extension?.issue?.id;
 if(!context.accountId||!/^\d+$/.test(String(id??'')))throw Error('Open ReadyCheck on a Jira issue while signed in.');
 return {id:String(id),actor:context.accountId,input:{...payload,origin:'JIRA_PANEL'}};
}
export function suggest(issue){
 const source=issue.description.trim();
 const lines=source.split(/\n+/).map(s=>s.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim()).filter(Boolean);
 return {criteria:lines.slice(0,12).map(s=>s.slice(0,2000)),assumptions:[],questions:source?[]:['What should a person be able to do, and what should they see?'],sourceHash:issueFingerprint(issue),method:'Ticket text copied for your review. No AI was invoked.'};
}
export function statusOf(event,issue){
 if(!event)return 'EMPTY';
 if(event.mission.sourceHash!==issueFingerprint(issue))return 'STALE';
 return event.type==='APPROVED'?'APPROVED':event.mission.questions.length?'NEEDS_CLARIFICATION':'DRAFT';
}
export function createReviewService({store,readIssue,canEdit,executionMode=()=> 'REVIEW_ONLY',clock=()=>new Date().toISOString()}){
 // Immutable, consecutive slots. FAIL_IF_EXISTS is the compare-and-create boundary.
 // No mutable head pointer: concurrent writers cannot silently overwrite a revision.
 const key=(id,n)=>`review-v1:${id}:${n}`;
 async function history(id){const events=[];for(let n=1;n<=LIMIT;n++){const e=await store.get(key(id,n));if(!e)break;events.push(e);}return events;}
 async function load(id){const issue=await readIssue(id);const events=await history(issue.id);const current=events.at(-1);return {issue,sourceHash:issueFingerprint(issue),revision:events.length,status:statusOf(current,issue)==='APPROVED'&&current.executionMode!==executionMode()?'MODE_CHANGED':statusOf(current,issue),current:current??null,history:events,canEdit:await canEdit(issue.id),execution:'DISABLED'};}
 async function mutate(id,input,actor,type){
  if(!actor)throw Error('Sign in to Jira before changing a review.');
  const state=await load(id);
  if(!state.canEdit)throw Error('You need Edit Issues permission to save or approve this mission.');
  if(!Number.isInteger(input.revision)||input.revision!==state.revision)throw Error('Another reviewer changed this mission. Refresh before saving or approving. Your edits have not been saved.');
  if(state.revision>=LIMIT)throw Error('This pilot supports 50 history entries per issue. Existing history is preserved.');
  if(input.sourceHash!==state.sourceHash)throw Error('The Jira ticket changed. Refresh and review its current requirements.');
  let mission;
  if(type==='APPROVED'){
   if(!state.current||state.status==='STALE'||state.current.mission.version!==input.version)throw Error('Save and review the current mission before approving.');
   if(state.status==='APPROVED')throw Error('This mission is already approved.');
   if(state.current.mission.questions.length)throw Error('Resolve the open questions, then save before approving.');
   if(input.confirm!==true)throw Error('Explicit confirmation is required.');
   mission=state.current.mission;
  }else mission=makeMission(state.issue,input.draft);
  const latest=await readIssue(state.issue.id);
  if(issueFingerprint(latest)!==state.sourceHash)throw Error('The Jira ticket changed while you were reviewing. Refresh and try again.');
  const event={revision:state.revision+1,type,mission,actor,at:clock(),...(type==='APPROVED'?{executionMode:executionMode()}:{}),source:type==='DRAFT_SAVED'?(input.origin==='ROVO'?'ROVO':'JIRA_PANEL'):'JIRA_PANEL'};
  try{await store.create(key(state.issue.id,event.revision),event);}catch{throw Error('The save could not be confirmed or another reviewer saved first. Refresh before retrying; your text remains in the editor.');}
  return load(state.issue.id);
 }
 return {load,suggest:async id=>suggest(await readIssue(id)),save:(id,input,actor)=>mutate(id,input,actor,'DRAFT_SAVED'),approve:(id,input,actor)=>mutate(id,input,actor,'APPROVED')};
}
