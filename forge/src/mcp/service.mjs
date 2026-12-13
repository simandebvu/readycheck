import {mapRequirementsToChecks} from '../review/requirement-coverage.mjs';
import {relatedClick} from '../review/behavior-intent.mjs';
import {parseCheck} from '../review/check-shapes.mjs';
import {issueKey} from '../../../rovo/src/domain.mjs';
import {extractPreviewContext} from '../review/project-config.mjs';
import {explainExecution} from '../execution/explain.mjs';
import {checksVersionOf} from '../review/version.mjs';
import {CHECK_SHAPES,MAX_CHECKS,MAX_CHECK_LENGTH,classifyCheck} from '../review/check-shapes.mjs';
import {exportPlaywrightSpec,playwrightSpecFilename} from '../review/playwright-export.mjs';
// Plain sentence for the stored status enum; the enum itself is unchanged.
export function versionStatusText(status,version){
 return ({
  EMPTY:'No checks have been saved for this ticket yet.',
  DRAFT:`Version ${version} is saved but not approved yet.`,
  NEEDS_CLARIFICATION:`Version ${version} is saved but has open questions, so it cannot be approved yet.`,
  APPROVED:`Version ${version} is approved.`,
  STALE:`Version ${version} is out of date: the ticket changed after it was saved.`,
  MODE_CHANGED:`Version ${version} was approved for a different kind of run and needs approval again.`
 })[status]??`Version ${version}: ${status}.`;
}
export function createMcpService({review,instantChecks,executionStatus,dashboard,projectConfig,readRemoteLinks}){
 async function resolveIssue(payload){
  const key=issueKey(payload);
  const state=await review.load(key);
  if(state.issue.key!==key)throw Error('Use the current Jira key for this ticket. Its key changed.');
  return state;
 }
 async function context(payload){
  const state=await resolveIssue(payload);
  const pKey=state.issue.projectKey??state.issue.key.split('-')[0];
  const [links,cfg]=await Promise.all([
   readRemoteLinks(state.issue.id).catch(()=>[]),
   projectConfig.get(pKey).catch(()=>null)
  ]);
  const linkedContext=extractPreviewContext(state.issue,links);
  return {
   issueKey:state.issue.key,
   title:state.issue.title,
   description:state.issue.description,
   jiraStatus:state.issue.status,
   sourceHash:state.sourceHash,
   reviewRevision:state.revision,
   reviewStatus:state.status,
   version:state.checksVersion??checksVersionOf(state.history,state.revision),
   approved:state.status==='APPROVED',
   versionStatus:versionStatusText(state.status,state.checksVersion??checksVersionOf(state.history,state.revision)),
   currentCheckKinds:(state.current?.mission?.criteria??[]).map(classifyCheck),
   pendingSuggestion:state.agentSuggestion??null,
   checkShapes:CHECK_SHAPES,
   suggestionLimits:{maxChecks:MAX_CHECKS,maxCheckLength:MAX_CHECK_LENGTH},
   howToSuggest:'Phrase each check in one of the checkShapes and send them with the suggest tool. Prefer SEE and the CLICK_THEN_ and FILL_THEN_ kinds: a browser run cannot confirm NOT_SEE yet, so a NOT_SEE suggestion is shown to the reviewer unticked. To check that text goes away, use a NO_LONGER_SEE kind from a page that shows it. FILL_THEN_SEE types a value into a named field; use harmless test values only, never a password, card number, key or token. A suggestion is only a draft for a person to review in the ReadyCheck panel on the Jira ticket; agents cannot approve a version or start a run.',
   currentCriteria:state.current?.mission?.criteria??[],
   openQuestions:state.current?.mission?.questions??[],
   linkedContext,
   defaultPreviewUrl:cfg?.defaultPreviewUrl||linkedContext.previews[0]?.url||'',
   ...((state.current?.mission?.criteria?.length)?{
    playwrightSpecFile:playwrightSpecFilename(state.issue.key),
    playwrightSpec:exportPlaywrightSpec({
     issueKey:state.issue.key,
     title:state.issue.title,
     version:state.checksVersion??checksVersionOf(state.history,state.revision),
     previewUrl:cfg?.defaultPreviewUrl||linkedContext.previews[0]?.url||'',
     criteria:state.current.mission.criteria
    })
   }:{})
  };
 }
 async function explain(payload){
  const state=await resolveIssue(payload);
  const [exec,instant]=await Promise.all([
   executionStatus(state.issue.id).catch(()=>({jobs:[]})),
   instantChecks.list(state.issue.id).catch(()=>[])
  ]);
  const currentVersion=state.current?.mission?.version??null;
  const latestInstant=instant.slice().reverse().find(r=>r.missionVersion===currentVersion&&r.approvalRevision===state.revision)??null;
  const hosted=explainExecution(state,exec);
  if(state.status==='STALE'){
   // Expose the same coverage gaps as the Jira review without writing a suggestion.
   const checks=state.current?.mission?.criteria??[];
   const actions=checks.map(check=>parseCheck(check));
   const coverage=mapRequirementsToChecks(state.issue.description??'',checks,state.current?.notCovered??[]);
   const gaps=coverage.items.filter(c=>c.status==='unchecked'||c.status==='partial').map(c=>{
    const action=relatedClick(c.text,actions);
    return {requirement:c.text,missing:c.missingObligations,...(action?{proposedOutcome:action}:{})};
   });
   return {
    issueKey:state.issue.key,
    status:'STALE',
    gaps,
    summary:'These checks are out of date: the ticket changed after the last saved version. Earlier results no longer cover this ticket.',
    hosted,
    latestInstantCheck:latestInstant,
    nextStep:'Review the updated ticket, save a new version of the checks, and approve it again in Jira.'
   };
  }
  if(latestInstant){
   return {
    issueKey:state.issue.key,
    status:latestInstant.verdict,
    summary:latestInstant.summary,
    previewUrl:latestInstant.previewUrl,
    httpStatus:latestInstant.httpStatus,
    checkedAt:latestInstant.at,
    criteriaResults:latestInstant.criteriaResults,
    hosted:hosted.status!=='NOT_TESTED'?hosted:null,
    nextStep:latestInstant.verdict==='FAILED'
     ?'Fix what the failed checks describe on the preview branch, redeploy the preview, and check again.'
     :latestInstant.verdict==='PARTIAL'
      ?'Run a browser check to confirm the remaining checks, which need a real browser.'
      :'The result is ready for a person to read in Jira. ReadyCheck never moves a ticket to Done.'
   };
  }
  return {...hosted,issueKey:state.issue.key,latestInstantCheck:null};
 }
 async function projectReadiness(payload){
  const key=String(payload?.projectKey??payload?.context?.jira?.projectKey??'').trim().toUpperCase();
  if(!/^[A-Z][A-Z0-9_]{0,19}$/.test(key))throw Error('Provide a valid Jira project key such as PROJ.');
  const board=await dashboard.loadBoard(key);
  return {
   projectKey:board.projectKey,
   shipConfidence:board.shipConfidence,
   counts:board.counts,
   blockers:board.blockers,
   tickets:board.rows.slice(0,15).map(r=>({key:r.key,title:r.title,jiraStatus:r.jiraStatus,readyCheckStatus:r.bucket,coverage:r.coverage,manualCount:r.manualCount??0,notCoveredCount:r.notCoveredCount,detectedGapCount:r.detectedGapCount,awaitingNewBuild:r.awaitingNewBuild,latestVerdict:r.latestVerdict,latestSummary:r.latestSummary}))
  };
 }
 // Write-like, but only into the suggestion slot. There is deliberately no path
 // from here to save, approve or run: review.suggestChecks cannot create a version.
 async function suggestChecks(payload,invocation){
  const key=issueKey({issueKey:payload?.issueKey});
  const actor=invocation?.accountId??invocation?.principal?.accountId??null;
  const saved=await review.suggestChecks(key,{issueKey:key,checks:payload?.checks,agent:payload?.agent},actor);
  return {issueKey:saved.issueKey,accepted:saved.accepted,status:'SUGGESTED',nextStep:'A person must review and save these checks in the ReadyCheck panel on the Jira ticket, then approve that version. This tool cannot approve or run.'};
 }
 return {context,explain,projectReadiness,suggestChecks};
}
