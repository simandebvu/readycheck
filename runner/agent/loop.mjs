import {PartialExecutionError} from './partial-evidence.mjs';
import {modelInput,validateDecision,verdictFor} from './protocol.mjs';
export async function runBrowserLoop({mission,browser,provider,authorize,maxSteps=4,save=async()=>{}}){
 if(!Number.isInteger(maxSteps)||maxSteps<1||maxSteps>8)throw Error('Invalid step allowance.');
 if(!Array.isArray(mission.criteria)||!mission.criteria.length||mission.criteria.length>12||mission.criteria.some(c=>typeof c!=='string'||!c.trim()||c.length>2000)||mission.questions?.length)throw Error('A complete approved mission is required.');
 if(!['GEMINI','SONNET','RECORDED','CUSTOMER_MODEL'].includes(provider.kind))throw Error('Unknown decision provider.');
 const observations=[],history=[],decisions=[],actionAttempts=[],attemptedStates=new Set();
 const provenance=provider.kind==='RECORDED'?'RECORDED_RESPONSES':provider.kind;
 // Optional picture of the last observed state. Any failure yields no picture, never an error.
 const shot=async step=>{try{const s=await browser.screenshot?.();return s?.mime==='image/jpeg'&&typeof s.data==='string'&&s.data.length>0&&s.data.length<=180000&&/^[A-Za-z0-9+/]+=*$/.test(s.data)?{screenshot:{mime:s.mime,data:s.data},screenshotObservation:step}:{};}catch{return {};}};
 try {
 for(let step=0;step<maxSteps;step++){
  await authorize();
  const seen=await browser.observe(step);if(seen.id!==step||typeof seen.text!=='string'||seen.text.length>14000||!Array.isArray(seen.controls))throw Error('Invalid browser observation.');
  observations.push(seen);await save({type:'observation',value:seen});
  await authorize();
  const input=modelInput(mission,observations,history,maxSteps-step);
  const decision=validateDecision(await provider.decide(input));
  decisions.push({observation:step,...decision});await save({type:'decision',value:decision});
  await authorize(); // A delayed model response cannot revive a revoked approval.
  if(decision.action==='finish'){
   const result=verdictFor(mission,decision,observations,history);
   if(!input.progress.canFinish&&result.verdict!=='FAILED')return {...result,verdict:'INCONCLUSIVE',reason:'INCONCLUSIVE: stopped before an available approved action was attempted. No automatic corrective request.',stopCode:'PREMATURE_FINISH',pendingCriteria:input.progress.readyActions.map(a=>a.criterion),provenance,observations,history,...await shot(step)};
   return {...result,provenance,observations,history,...await shot(step)};
  }
  const target=seen.controls.find(c=>c.id===decision.target);
  if(!target||!target.actions.includes(decision.action))throw Error('Decision references an unavailable or unsupported control.');
  if(step===maxSteps-1)break;
  // IDs are observation-local. Deduplicate by semantic control and page state.
  const signature=JSON.stringify([seen.text, target.role, target.name, decision.action, decision.value]);
  if(attemptedStates.has(signature)){
   const error=new Error('Repeated action blocked: this control action was already attempted in the same observed state.');
   throw new PartialExecutionError(error,{provenance,stopCode:'REPEATED_ACTION',observations,history,decisions,actionAttempts});
  }
  attemptedStates.add(signature);
  const attempt={observation:step,action:decision.action,target:decision.target,value:decision.value,status:'STARTED'};
  actionAttempts.push(attempt);await save({type:'action-attempt',value:{...attempt}});
  await browser.act(decision);attempt.status='COMPLETED';history.push({observation:step,action:decision.action,target:decision.target,value:decision.value});
 }
 return {verdict:'INCONCLUSIVE',reason:'Observation budget exhausted without a complete supported verdict.',evidence:['The approved mission was not fully established by the observed browser states.'],provenance,observations,history,...await shot(observations.length-1)};
 }catch(error){throw new PartialExecutionError(error,{provenance,observations,history,decisions,actionAttempts});}
}
