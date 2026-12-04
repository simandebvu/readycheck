export function explainExecution(review,execution){
 const current=(execution.jobs??[]).filter(j=>review.status==='APPROVED'&&j.missionVersion===review.current?.mission.version&&j.approvalRevision===review.revision);
 const latest=current.at(-1);
 if(!latest)return {status:review.status==='STALE'?'STALE':'NOT_TESTED',summary:'There is no browser result for the current approved review.',excludedOlderRuns:(execution.jobs??[]).length,nextStep:review.status==='APPROVED'?execution.reason:'Review the current criteria and approve them in the Jira panel.'};
 return {mode:latest.mode,status:latest.result?.verdict??latest.status,summary:latest.result?.reason??(latest.status==='INCONCLUSIVE'?'The runner did not return before its deadline.':'The authorized browser check has not returned a result.'),missionVersion:latest.missionVersion,build:latest.build,observations:latest.result?.evidence??[],excludedOlderRuns:execution.jobs.length-current.length,nextStep:'Review the recorded evidence in Jira. A person decides the ticket status; this does not prove other builds work.'};
}
