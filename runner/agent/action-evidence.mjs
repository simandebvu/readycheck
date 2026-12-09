// Parse only explicit evidence requirements from the APPROVED criterion text.
// Never infer a requirement from the model's finish prose or browser instructions.
// Unsupported natural language fails closed; this is not a general semantic verifier.
export function evidenceRequirement(criterion){
 const text=criterion.trim();
 let m=/^See "([^"\n]+)"\.?$/.exec(text);
 if(m)return {kind:'state',after:m[1]};
 m=/^From "([^"\n]+)", click "([^"\n]+)", then see "([^"\n]+)"\.?$/.exec(text);
 if(m)return {kind:'transition',before:m[1],action:'click',control:m[2],value:'',after:m[3]};
 m=/^From "([^"\n]+)", fill "([^"\n]+)" with "([^"\n]*)", then see "([^"\n]+)"\.?$/.exec(text);
 if(m)return {kind:'transition',before:m[1],action:'fill',control:m[2],value:m[3],after:m[4]};
 return null;
}
const line=(text,expected)=>typeof text==='string'&&text.split('\n').some(l=>l.trim()===expected.trim());
export function checkPassEvidence(criterion,outcome,observations,history){
 const rule=evidenceRequirement(criterion);
 if(!rule)return {supported:false,code:'CRITERION_NEEDS_OBSERVABLE_REQUIREMENT'};
 const after=observations.find(o=>o.id===outcome.observation);
 if(!after||!line(after.text,rule.after)||outcome.quote.trim()!==rule.after.trim())return {supported:false,code:'EXPECTED_RESULT_NOT_CITED'};
 if(rule.kind==='state')return {supported:true,kind:'state',after:after.id};
 // The next observation is the result of this successfully completed runner action.
 // Reusing observation zero or a later unrelated screenshot cannot establish causality.
 const action=history.find(h=>h.observation+1===after.id);
 const before=action&&observations.find(o=>o.id===action.observation);
 if(!action||!before)return {supported:false,code:'MISSING_COMPLETED_ACTION'};
 const matches=before.controls.filter(c=>c.name===rule.control&&c.actions.includes(rule.action));
 if(matches.length!==1||matches[0].id!==action.target||action.action!==rule.action||action.value!==rule.value)return {supported:false,code:'REQUIRED_ACTION_NOT_PERFORMED'};
 if(!line(before.text,rule.before))return {supported:false,code:'STARTING_STATE_NOT_ESTABLISHED'};
 // The expected text was already showing, so the click or typing cannot be what made it appear.
 if(line(before.text,rule.after))return {supported:false,code:'RESULT_ALREADY_SHOWN'};
 return {supported:true,kind:'transition',before:before.id,after:after.id,action:action.action,control:rule.control};
}

// Progress comes from runner-owned observations/history, never model claims.
export function missionProgress(mission,observations,history,remainingDecisions=4){
 const latest=observations.at(-1),ready=[];
 for(const [criterion,text] of mission.criteria.entries()){
  const rule=evidenceRequirement(text);if(rule?.kind!=='transition')continue;
  const supported=observations.some(o=>checkPassEvidence(text,{observation:o.id,quote:rule.after},observations,history).supported);
  if(supported)continue;
  // An attempted transition is not automatically retried, including a no-op.
  const attempted=history.some(h=>{
   const before=observations.find(o=>o.id===h.observation);
   const control=before?.controls.find(c=>c.id===h.target);
   return h.action===rule.action&&control?.name===rule.control&&h.value===rule.value&&line(before.text,rule.before);
  });
  if(attempted||!latest||!line(latest.text,rule.before)||line(latest.text,rule.after))continue;
  const matches=latest.controls.filter(c=>c.name===rule.control&&c.actions.includes(rule.action));
  if(matches.length===1)ready.push({criterion,action:rule.action,target:matches[0].id,value:rule.value,expectedResult:rule.after});
 }
 return {remainingDecisions,readyActions:ready,canFinish:remainingDecisions<=1||ready.length===0};
}
