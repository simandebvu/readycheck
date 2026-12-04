import {issueKey,normalizeIssue,contextFor,validateDraft,explainSaved} from './domain.mjs';
// Dependency injection exposes reads only. Production binds these to asUser GET requests.
export function createActions(reader) {
  async function selected(payload) {
    const key=issueKey(payload);
    const issue=normalizeIssue(await reader.issue(key));
    if(issue.key!==key) throw Error('Issue identity changed. Select its current Jira key.');
    return issue;
  }
  return {
    context:async payload=>contextFor(await selected(payload)),
    draft:async payload=>{
      const issue=await selected(payload);
      const proposal=validateDraft(issue,payload.draftJson);
      return {status:'DRAFT_ONLY',proposal,criteriaJson:JSON.stringify(proposal,null,2),nextStep:'Review this proposal. If the user requests saving, use Save review draft with the current reviewRevision. Then open ReadyCheck on the Jira ticket to edit or explicitly approve. This check action did not save, approve, or run it.'};
    },
    explain:async payload=>{
      const issue=await selected(payload);
      return explainSaved(issue,await reader.snapshot(issue.key));
    }
  };
}
