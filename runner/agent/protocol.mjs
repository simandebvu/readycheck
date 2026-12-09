import {anchoredEvidence,checkPassEvidence,evidenceRequirement,missionProgress} from './action-evidence.mjs';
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
 // Text that must be gone cannot be quoted from the read after it. For "no longer see X" a quote of X itself is
 // accepted when X is in some read of this run (it is still not invented); every other quote must be in the cited read.
 const goneQuote=o=>{const r=evidenceRequirement(mission.criteria[o.criterion]);return r?.kind==='absence'&&o.quote.trim()===r.absent.trim()&&observations.some(x=>x.text.includes(o.quote));};
 for(const o of outcomes){const seen=observations.find(x=>x.id===o.observation);if(o.criterion<0||o.criterion>=mission.criteria.length||!seen||!(seen.text.includes(o.quote)||goneQuote(o)))throw Error('Criterion cites missing or invented browser evidence.');}
 // "no longer see" and "still see" are decided by the runner whatever the model reported (anchoredEvidence). When the
 // run cannot decide, the check is INCONCLUSIVE (or BLOCKED, if the model says so): the model's PASSED or FAILED never counts.
 const anchored=outcomes.map(o=>anchoredEvidence(mission.criteria[o.criterion],observations,history));
 const checks=outcomes.map((o,i)=>anchored[i]?(anchored[i].status==='PASSED'?{supported:true,...anchored[i]}:{supported:false,...anchored[i]}):o.status==='PASSED'?checkPassEvidence(mission.criteria[o.criterion],o,observations,history):null);
 const reviewed=outcomes.map((o,i)=>({...o,status:anchored[i]?anchored[i].status??(o.status==='BLOCKED'?'BLOCKED':'INCONCLUSIVE'):checks[i]&&!checks[i].supported?'INCONCLUSIVE':o.status}));
 // The evidence recorded for a decided anchored check is the runner's, not the model's quote: the read after the action
 // and what it shows. "no longer see" also names the read before that showed X, since X cannot be quoted after.
 const shown=(o,i)=>{const a=anchored[i],r=a?.status&&evidenceRequirement(mission.criteria[o.criterion]);if(!r)return null;
  return r.kind==='absence'?(a.status==='PASSED'?{observation:a.after,quote:`not shown; observation ${a.before} showed ${r.absent}`}:{observation:a.after,quote:r.absent}):{observation:a.after,quote:a.status==='PASSED'?r.after:''};};
 const verdict=reviewed.some(o=>o.status==='FAILED')?'FAILED':reviewed.some(o=>o.status==='INCONCLUSIVE')?'INCONCLUSIVE':reviewed.some(o=>o.status==='BLOCKED')?'BLOCKED':'PASSED';
 const counts=Object.fromEntries(statuses.map(status=>[status,reviewed.filter(o=>o.status===status).length]));
 const reason=`${verdict}: ${counts.PASSED}/${reviewed.length} criteria verified; ${counts.FAILED} failed, ${counts.BLOCKED} blocked, ${counts.INCONCLUSIVE} inconclusive.`;
 return {verdict,reason,
  evidence:reviewed.map((o,i)=>{const s=shown(o,i)??o;return `${o.status}: ${mission.criteria[o.criterion]} [observation ${s.observation}] ${s.quote}${checks[i]&&!checks[i].supported?' ['+checks[i].code+']':''}`;}),
  evidenceChecks:outcomes.map((o,i)=>({criterion:o.criterion,reportedStatus:o.status,reviewedStatus:reviewed[i].status,...(checks[i]??{})}))};
}
// The text a "no longer see" check needs gone is left out of what the model reads as a requirement: it is never asked to find it.
const forModel=r=>{if(r?.kind!=='absence')return r;const {absent,...rest}=r;return rest;};
export function modelInput(mission,observations,history,remainingDecisions=4){
 return {mission:{criteria:mission.criteria,assumptions:mission.assumptions??[],questions:mission.questions??[],evidenceRequirements:mission.criteria.map(c=>forModel(evidenceRequirement(c)))},observations,history,progress:missionProgress(mission,observations,history,remainingDecisions)};
}
