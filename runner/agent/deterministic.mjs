import {PartialExecutionError} from './partial-evidence.mjs';
import {evidenceRequirement,evaluateDeterministicRule,missionProgress} from './action-evidence.mjs';

// RobotArena-inspired deterministic execution: compile/approve check rules once,
// then execute and score every run directly against privileged Playwright browser state
// with zero LLM calls at runtime.
export function canRunDeterministically(criteria){
 return Array.isArray(criteria)&&criteria.length>=1&&criteria.length<=12&&criteria.every(c=>typeof c==='string'&&Boolean(evidenceRequirement(c)));
}

function formatTelemetryDiagnostics(telemetry,limit=3){
 if(!telemetry||typeof telemetry!=='object')return [];
 const out=[];
 for(const req of (telemetry.failedRequests??[]).slice(0,limit)){
  if(req&&typeof req.path==='string'&&Number.isInteger(req.status))out.push(`Telemetry: ${String(req.method||'GET')} ${req.path} returned HTTP ${req.status}`);
 }
 const errs=[...(telemetry.pageErrors??[]),...(telemetry.consoleErrors??[])];
 for(const err of errs.slice(0,limit)){
  if(typeof err==='string'&&err.trim())out.push(`Telemetry: browser error — ${err.trim().slice(0,180)}`);
 }
 return out;
}

export async function runDeterministicLoop({mission,browser,authorize,maxSteps=12,save=async()=>{}}){
 if(!Number.isInteger(maxSteps)||maxSteps<1||maxSteps>16)throw Error('Invalid step allowance.');
 if(!Array.isArray(mission?.criteria)||!mission.criteria.length||mission.criteria.length>12||mission.criteria.some(c=>typeof c!=='string'||!c.trim()||c.length>2000)||mission.questions?.length)throw Error('A complete approved mission is required.');
 if(!canRunDeterministically(mission.criteria))throw Error('Mission contains criteria that require a model loop.');

 const provenance='DETERMINISTIC';
 const observations=[],history=[],actionAttempts=[],attemptedStates=new Set();
 const shot=async step=>{try{const s=await browser.screenshot?.();return s?.mime==='image/jpeg'&&typeof s.data==='string'&&s.data.length>0&&s.data.length<=180000&&/^[A-Za-z0-9+/]+=*$/.test(s.data)?{screenshot:{mime:s.mime,data:s.data},screenshotObservation:step}:{};}catch{return {};}};

 try{
  for(let step=0;step<maxSteps;step++){
   await authorize();
   const seen=await browser.observe(step);
   if(seen.id!==step||typeof seen.text!=='string'||seen.text.length>14000||!Array.isArray(seen.controls))throw Error('Invalid browser observation.');
   observations.push(seen);
   await save({type:'observation',value:seen});
   await authorize();

   const progress=missionProgress(mission,observations,history,maxSteps-step);
   if(!progress.readyActions.length||step===maxSteps-1)break;

   let chosen=null,chosenTarget=null;
   for(const candidate of progress.readyActions){
    const target=seen.controls.find(c=>c.id===candidate.target);
    if(!target||!target.actions.includes(candidate.action))continue;
    const sig=JSON.stringify([seen.text,target.role,target.name,candidate.action,candidate.value]);
    if(attemptedStates.has(sig))continue;
    chosen={action:candidate.action,target:candidate.target,value:candidate.value};
    chosenTarget={target,sig};
    break;
   }
   if(!chosen)break;

   attemptedStates.add(chosenTarget.sig);
   const attempt={observation:step,action:chosen.action,target:chosen.target,value:chosen.value,status:'STARTED'};
   actionAttempts.push(attempt);
   await save({type:'action-attempt',value:{...attempt}});
   await browser.act(chosen);
   attempt.status='COMPLETED';
   history.push({observation:step,action:chosen.action,target:chosen.target,value:chosen.value});
  }

  await authorize();
  const telemetry=typeof browser.telemetry==='function'?browser.telemetry():null;
  const evaluated=mission.criteria.map((text,criterion)=>({criterion,text,...evaluateDeterministicRule(text,observations,history,telemetry)}));

  const passed=evaluated.filter(e=>e.status==='PASSED').length;
  const failed=evaluated.filter(e=>e.status==='FAILED').length;
  const inconclusive=evaluated.filter(e=>e.status==='INCONCLUSIVE').length;
  const total=evaluated.length;
  const verdict=failed>0?'FAILED':inconclusive>0?'INCONCLUSIVE':'PASSED';
  const percent=total?Math.round((passed/total)*100):0;

  const evidence=evaluated.map(e=>`${e.status}: ${e.text} [observation ${e.observation}] ${e.quote}${e.status!=='PASSED'&&e.code?' ['+e.code+']':''}`);
  // Surface privileged browser diagnostics on non-passing runs (capped well under 24 lines).
  if(verdict!=='PASSED'){
   const diagnostics=formatTelemetryDiagnostics(telemetry,3);
   for(const d of diagnostics)if(evidence.length<24)evidence.push(d);
  }

  const evidenceChecks=evaluated.map(e=>({
   criterion:e.criterion,
   reportedStatus:e.status,
   reviewedStatus:e.status,
   supported:e.status==='PASSED',
   ...(e.kind?{kind:e.kind}:{}),
   ...(e.code?{code:e.code}:{}),
   ...(e.before!==undefined?{before:e.before}:{}),
   ...(e.after!==undefined?{after:e.after}:{}),
   ...(e.action?{action:e.action}:{}),
   ...(e.control?{control:e.control}:{})
  }));

  const stageProgress={
   passed,failed,inconclusive,total,percent,
   stages:evaluated.map(e=>({criterion:e.criterion,status:e.status,kind:e.kind??'unknown',...(e.code?{code:e.code}:{})}))
  };

  const reason=`${verdict}: ${passed}/${total} criteria verified (${percent}%, 0 AI calls); ${failed} failed, 0 blocked, ${inconclusive} inconclusive.`;
  const lastStep=Math.max(0,observations.length-1);
  return {
   verdict,reason,evidence,evidenceChecks,stageProgress,
   ...(telemetry?{telemetry}:{}),
   provenance,modelCalls:0,observations,history,
   ...await shot(lastStep)
  };
 }catch(error){
  throw new PartialExecutionError(error,{provenance,observations,history,actionAttempts});
 }
}
