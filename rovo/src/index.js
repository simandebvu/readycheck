import {asUser, route} from '@forge/api';
import {createActions} from './actions.mjs';
import {PROPERTY,validateDraft} from './domain.mjs';
import {executionStatus} from '../../forge/src/execution/backend.js';
import {explainExecution} from '../../forge/src/execution/explain.mjs';
import {service} from '../../forge/src/review/backend.js';
async function read(path,optional=false) {
  const response=await asUser().requestJira(path,{method:'GET',headers:{Accept:'application/json'}});
  if(optional && response.status===404) return null;
  if(!response.ok) throw Error(`Cannot read this issue or its saved review (Jira ${response.status}). Check access in Jira; no changes were made.`);
  return response.json();
}
const actions=createActions({
  issue:key=>read(route`/rest/api/3/issue/${key}?fields=summary,description,status`),
  snapshot:async key=>(await read(route`/rest/api/3/issue/${key}/properties/${PROPERTY}`,true))?.value??null
});
export const context=async payload=>{const source=await actions.context(payload);const review=await service.load(source.issueKey);return {...source,reviewRevision:review.revision,reviewStatus:review.status};};
export const draft=payload=>actions.draft(payload);
export const explain=async payload=>{const source=await actions.context(payload);const review=await service.load(source.issueKey);if(!review.current)return actions.explain(payload);return explainExecution(review,await executionStatus(review.issue.id));};

// Rovo may save a proposal, but there is deliberately no approval or execution action.
export const saveDraft=async(payload,context)=>{
 if(!context?.accountId)throw Error('A signed-in reviewer is required.');
 const source=await actions.context(payload);
 const review=await service.load(source.issueKey);
 const draft=validateDraft(review.issue,payload.draftJson);
 const result=await service.save(review.issue.id,{revision:payload.revision,sourceHash:draft.sourceHash,draft,origin:'ROVO'},context.accountId);
 return {status:result.status,revision:result.revision,criteria:result.current.mission.criteria,questions:result.current.mission.questions,nextStep:'Open the ReadyCheck panel on this Jira issue. Review, edit if needed, and explicitly approve there. Nothing has run.'};
};
