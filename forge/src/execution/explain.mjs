import {stageProgressSummary,telemetryLines} from './presentation.mjs';
// execution.reason is a fixed value that the runner connection also reads; reword it only here.
const REASONS={'Execution disabled: zero additional runs authorized.':'Browser checks are paused: no runs are available on this site.','Run allowance reached.':'No runs are left on this site.','Waiting for approved checks and a verified preview.':'Waiting for approved checks and a preview that has been checked.'};
export function explainExecution(review,execution){
 const current=(execution.jobs??[]).filter(j=>review.status==='APPROVED'&&j.missionVersion===review.current?.mission.version&&j.approvalRevision===review.revision);
 const latest=current.at(-1);
 if(!latest)return {status:review.status==='STALE'?'STALE':'NOT_TESTED',summary:'There is no browser check result for the current approved version.',excludedOlderRuns:(execution.jobs??[]).length,nextStep:review.status==='APPROVED'?(REASONS[execution.reason]??execution.reason):'Review the current checks and approve them in the ReadyCheck panel on the Jira ticket.'};
 const progress=stageProgressSummary(latest.result,review.current?.mission?.criteria??[]);
 const telemetry=telemetryLines(latest.result?.evidence);
 return {
  mode:latest.mode,
  ...(latest.result?.provenance?{provenance:latest.result.provenance}:{}),
  status:latest.result?.verdict??latest.status,
  summary:latest.result?.reason??(latest.status==='INCONCLUSIVE'?(latest.stopped==='RUNNER_REVOKED'?'The runner was disconnected or replaced before it reported back. Pair a runner, then run again.':latest.location==='OWN_RUNNER'?'Your runner did not report back within 30 minutes. It was not retried.':'The run did not report back within 15 minutes. It was not retried.'):'The run has started. The result has not arrived yet.'),
  missionVersion:latest.missionVersion,
  build:latest.build,
  observations:latest.result?.evidence??[],
  ...(progress?{stageProgress:progress}:{}),
  ...(telemetry.length?{telemetryDiagnostics:telemetry}:{}),
  excludedOlderRuns:execution.jobs.length-current.length,
  nextStep:'Read what the browser saw in the ReadyCheck panel on the Jira ticket. A person decides the ticket status. This result is for one build only.'
 };
}
