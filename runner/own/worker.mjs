import {CallError} from './client.mjs';
import {buildResult,effectivePolicy} from './egress.mjs';
export const VERSION='0.1.0';
export class RunnerRevoked extends Error{constructor(){super('This runner was revoked in Jira, or a new runner was paired in its place. Pair it again from Setup.');this.name='RunnerRevoked';}}
const VERDICTS=['PASSED','FAILED','BLOCKED','INCONCLUSIVE'];
// Sends a saved result. A lost reply is retried later with the identical body (Jira treats it as the same result);
// a firm refusal is dropped, because sending it again cannot change the answer. The job is never run again either way.
export async function deliverPending({state,call,log=()=>{}}){
 const pending=await state.pending();if(!pending)return {state:'NONE'};
 try{
  const recorded=await call('complete',pending);await state.clearPending();
  const verdict=VERDICTS.includes(recorded?.verdict)?recorded.verdict:pending.result.verdict;
  log({event:'result-delivered',jobId:pending.result.jobId,verdict});return {state:'DELIVERED',verdict};
 }catch(e){
  if(e instanceof CallError&&e.revoked)throw new RunnerRevoked();
  if(e instanceof CallError&&e.final){await state.clearPending();log({event:'result-refused',jobId:pending.result.jobId,status:e.status});return {state:'REFUSED'};}
  log({event:'result-delivery-waiting',jobId:pending.result.jobId});return {state:'WAITING'};
 }
}
// A job that was started but never finished (crash, power loss) is reported as inconclusive. It is not run again.
export async function recoverInterrupted({state,log=()=>{}}){
 const started=await state.started();if(!started)return false;
 if(!await state.pending()){
  const job={id:started.jobId,mission:{version:started.missionVersion,criteria:Array.from({length:Math.min(12,Math.max(1,Number(started.criteria)||1))},()=>'')}};
  await state.savePending({slot:started.slot,token:started.token,result:buildResult({job,failure:'RUNNER_INTERRUPTED',policy:effectivePolicy(started.policy,started.policy)})});
  log({event:'interrupted-run-reported',jobId:started.jobId});
 }
 await state.clearStarted();return true;
}
// One pass: finish old business, say hello, take at most one job, run it, report it.
export async function cycle({state,call,execute,localPolicy,log=()=>{}}){
 await recoverInterrupted({state,log});
 const old=await deliverPending({state,call,log});
 if(old.state==='WAITING')return {status:'DELIVERY_PENDING'};
 let job;
 try{await call('heartbeat',{version:VERSION});job=(await call('next',{}))?.job??null;}
 catch(e){if(e instanceof CallError&&e.revoked)throw new RunnerRevoked();throw e;}
 if(!job)return {status:'IDLE'};
 log({event:'job-claimed',jobId:job.id,issueKey:typeof job.issueKey==='string'?job.issueKey.slice(0,40):undefined});
 await state.saveStarted({slot:job.slot,token:job.token,jobId:job.id,missionVersion:job.mission?.version,criteria:job.mission?.criteria?.length,policy:effectivePolicy(job.evidencePolicy,localPolicy)});
 const result=await execute(job);
 if(!result){await state.clearStarted();log({event:'job-unreadable'});return {status:'INCONCLUSIVE'};}
 await state.savePending({slot:job.slot,token:job.token,result});await state.clearStarted();
 const sent=await deliverPending({state,call,log});
 return {status:sent.state==='DELIVERED'?sent.verdict:sent.state==='WAITING'?'DELIVERY_PENDING':'INCONCLUSIVE'};
}
export const exitCode=status=>status==='PASSED'?0:status==='FAILED'?1:2;
// Keeps polling. With once=true it returns after the first finished job, or when the time allowance runs out.
export async function run({state,call,execute,localPolicy,once=false,onceMinutes=10,pollMs=20000,sleep=ms=>new Promise(r=>setTimeout(r,ms)),now=Date.now,log=()=>{},stopped=()=>false}){
 const deadline=now()+onceMinutes*60000;let wait=pollMs,last='IDLE';
 while(!stopped()){
  try{
   const {status}=await cycle({state,call,execute,localPolicy,log});last=status;wait=pollMs;
   if(once&&VERDICTS.includes(status))return {status,code:exitCode(status)};
  }catch(e){
   if(e instanceof RunnerRevoked)throw e;
   wait=Math.min(wait*2,300000);log({event:e instanceof CallError&&e.unauthorized?'not-accepted-check-clock':'poll-failed',retryInSeconds:Math.round(wait/1000)}); // No error text: it could carry an address or a header.
  }
  if(once&&now()+wait>=deadline)return {status:last==='DELIVERY_PENDING'?last:'NONE',code:2};
  await sleep(wait);
 }
 return {status:'STOPPED',code:2};
}
