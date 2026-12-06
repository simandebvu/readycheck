import {PartialExecutionError} from '../agent/partial-evidence.mjs';
// The protocol orchestration has no model dependency. Only the injected execute
// adapter can invoke a browser agent, after both independent budgets authorize it.
export async function runOnce({issueId,call,discover,verify,execute,ledger,save,maxRuns,allowAgent=false}){
 if(!Number.isInteger(maxRuns)||maxRuns<0||maxRuns>10||!Array.isArray(ledger.runs))throw Error('Invalid persistent run allowance.');
 if(!allowAgent)return {status:'DISABLED',reason:'Agent execution was not enabled. No requests or runs were made.'};
 if(ledger.runs.length>=maxRuns)return {status:'DISABLED',reason:'Existing run allowance reached. No requests or runs were made.'};
 const source=await call('mission',{issueId});
 if(source.execution.mode!=='BROWSER_AGENT')throw Error('Agent worker requires the Forge agent endpoint.');
 if(!source.execution.enabled||source.execution.remaining<1)return {status:'DISABLED',reason:source.execution.reason};
 const found=await discover(source.issue.key);
 if(found.status!=='RESOLVED')return {status:'WAITING',reason:found.reason??'No matching preview is ready.'};
 const preflight=await verify(found.deployment);
 if(preflight.synthetic!==true)throw Error('Only verified synthetic previews are supported.');
 const job=await call('claim',{issueId,deployment:found.deployment});
 if(job.mode!=='BROWSER_AGENT'||job.mission.version!==source.mission.version||job.deployment.sha!==found.deployment.sha)throw Error('Forge reservation does not match the approved agent mission and build.');
 const run={id:job.id,slot:job.slot,issueId,missionVersion:job.mission.version,deployment:job.deployment,startedAt:job.startedAt,verdict:'RUNNING',authority:'FORGE_NATIVE'};
 // Count reservations, including interruptions. Never refund automatically.
 ledger.runs.push(run);await save(ledger);
 let result;
 try{
  await call('authorize',{slot:job.slot,token:job.token});
  result=await execute(job);
  if(result.provenance==='RECORDED_RESPONSES')throw Error('Recorded responses cannot be published as a live agent result.');
 }catch(e){result={...(e instanceof PartialExecutionError && e.partial.provenance!=='RECORDED_RESPONSES'?e.partial:{}),verdict:'INCONCLUSIVE',reason:e.message,evidence:['Execution stopped: '+String(e.message).slice(0,1500)],integrity:false};}
 const payload={...result,jobId:job.id,missionVersion:job.mission.version,build:job.deployment.sha,mode:'BROWSER_AGENT'};
 run.pendingCompletion={slot:job.slot,token:job.token,result:payload};
 run.verdict='AWAITING_RESULT_DELIVERY';await save(ledger);
 const recorded=await call('complete',run.pendingCompletion);
 delete run.pendingCompletion;Object.assign(run,recorded);await save(ledger);
 return {status:recorded.verdict,jobId:job.id};
}
export async function deliverPending({ledger,save,call}){
 let delivered=0;
 for(const run of ledger.runs){if(!run.pendingCompletion)continue;const recorded=await call('complete',run.pendingCompletion);delete run.pendingCompletion;Object.assign(run,recorded);await save(ledger);delivered++;}
 return delivered;
}
