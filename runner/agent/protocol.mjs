import {checkPassEvidence,evidenceRequirement,missionProgress} from './action-evidence.mjs';
const statuses=['PASSED','FAILED','BLOCKED','INCONCLUSIVE'];
const outcomeSchema={type:'object',additionalProperties:false,required:['criterion','status','observation','quote'],properties:{criterion:{type:'integer',minimum:0,description:'Zero-based approved criterion index.'},status:{type:'string',enum:statuses},observation:{type:'integer',minimum:0,description:'An existing observation ID.'},quote:{type:'string',description:'Nonblank exact quote from that observation; at most 1000 characters.'}}};
const empty={type:'string',enum:['']};
const branch=action=>({type:'object',additionalProperties:false,required:['action','target','value','reason','outcomes'],properties:{
 action:{type:'string',enum:[action]},
 target:action==='finish'?empty:{type:'string',description:'Exact visible control ID matching c followed by digits, at most 30 characters. Never a label or selector.'},
 value:action==='fill'?{type:'string',description:'Synthetic text to fill, at most 500 characters.'}:empty,
 reason:{type:'string',description:'Nonblank reason, at most 1000 characters.'},
 outcomes:{type:'array',maxItems:action==='finish'?12:0,items:outcomeSchema,description:action==='finish'?'One evidence-backed outcome for every approved criterion.':'Must be empty; outcomes are reported only when finishing.'}
}});
// Use supported union/enum/array constraints. String limits remain explicit
// instructions plus local validation: the provider supports only a schema subset.
export const decisionSchema={anyOf:['click','fill','finish'].map(branch)};
export function decisionSchemaFor(input){
 return input?.progress?.canFinish===false?{anyOf:decisionSchema.anyOf.filter(b=>b.properties.action.enum[0]!=='finish')}:decisionSchema;
}
export class DecisionValidationError extends Error {
 constructor(code){super(`Invalid model decision [${code}].`);this.name='DecisionValidationError';this.code=code;}
}
export function validateDecision(d){
 const fail=code=>{throw new DecisionValidationError(code);};
 const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
 const keys=['action','target','value','reason','outcomes'];
 if(!object(d))fail('DECISION_OBJECT');
 if(Object.keys(d).some(k=>!keys.includes(k))||keys.some(k=>!Object.hasOwn(d,k)))fail('DECISION_KEYS');
 if(!['click','fill','finish'].includes(d.action))fail('ACTION');
 if(typeof d.target!=='string'||d.target.length>30)fail('TARGET_TYPE_OR_LENGTH');
 if(typeof d.value!=='string'||d.value.length>500)fail('VALUE_TYPE_OR_LENGTH');
 if(typeof d.reason!=='string'||!d.reason.trim()||d.reason.length>1000)fail('REASON');
 if(!Array.isArray(d.outcomes)||d.outcomes.length>12)fail('OUTCOMES');
 for(const o of d.outcomes){
  if(!object(o)||Object.keys(o).sort().join(',')!=='criterion,observation,quote,status')fail('OUTCOME_KEYS');
  if(!Number.isSafeInteger(o.criterion)||o.criterion<0)fail('CRITERION_INDEX');
  if(!Number.isSafeInteger(o.observation)||o.observation<0)fail('OBSERVATION_ID');
  if(!statuses.includes(o.status))fail('OUTCOME_STATUS');
  if(typeof o.quote!=='string'||!o.quote.trim()||o.quote.length>1000)fail('EVIDENCE_QUOTE');
 }
 if(d.action==='finish'){if(d.target||d.value)fail('FINISH_HAS_ACTION');}
 else {
  if(!/^c\d+$/.test(d.target))fail('CONTROL_ID');
  if(d.outcomes.length)fail('ACTION_HAS_OUTCOMES');
  if(d.action==='click'&&d.value)fail('CLICK_HAS_VALUE');
 }
 return d;
}
export function verdictFor(mission,decision,observations,history=[]){
 const outcomes=decision.outcomes;
 if(outcomes.length!==mission.criteria.length||new Set(outcomes.map(o=>o.criterion)).size!==mission.criteria.length)throw Error('Every criterion requires one evidence-backed outcome.');
 for(const o of outcomes){const seen=observations.find(x=>x.id===o.observation);if(o.criterion<0||o.criterion>=mission.criteria.length||!seen||!seen.text.includes(o.quote))throw Error('Criterion cites missing or invented browser evidence.');}
 const checks=outcomes.map(o=>o.status==='PASSED'?checkPassEvidence(mission.criteria[o.criterion],o,observations,history):null);
 const reviewed=outcomes.map((o,i)=>({...o,status:checks[i]&&!checks[i].supported?'INCONCLUSIVE':o.status}));
 const verdict=reviewed.some(o=>o.status==='FAILED')?'FAILED':reviewed.some(o=>o.status==='INCONCLUSIVE')?'INCONCLUSIVE':reviewed.some(o=>o.status==='BLOCKED')?'BLOCKED':'PASSED';
 const counts=Object.fromEntries(statuses.map(status=>[status,reviewed.filter(o=>o.status===status).length]));
 const reason=`${verdict}: ${counts.PASSED}/${reviewed.length} criteria verified; ${counts.FAILED} failed, ${counts.BLOCKED} blocked, ${counts.INCONCLUSIVE} inconclusive.`;
 return {verdict,reason,
  evidence:reviewed.map((o,i)=>`${o.status}: ${mission.criteria[o.criterion]} [observation ${o.observation}] ${o.quote}${checks[i]&&!checks[i].supported?' ['+checks[i].code+']':''}`),
  evidenceChecks:outcomes.map((o,i)=>({criterion:o.criterion,reportedStatus:o.status,reviewedStatus:reviewed[i].status,...(checks[i]??{})}))};
}
export function modelInput(mission,observations,history,remainingDecisions=4){
 return {mission:{criteria:mission.criteria,assumptions:mission.assumptions??[],questions:mission.questions??[],evidenceRequirements:mission.criteria.map(evidenceRequirement)},observations,history,progress:missionProgress(mission,observations,history,remainingDecisions)};
}
