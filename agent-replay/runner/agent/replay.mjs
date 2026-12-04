import {validateDecision} from './protocol.mjs';
export function recordedProvider(responses){let index=0;return {kind:'RECORDED',get calls(){return 0;},get responsesConsumed(){return index;},async decide(){if(index>=responses.length)throw Error('Recorded response tape exhausted.');return validateDecision(structuredClone(responses[index++]));}};}
// Preserve the old pilot decisions as evidence, but never infer a new verdict
// from their old prose. A new evidence-backed finish response is still required.
export function legacyClick(decision,observation){
 if(decision.action!=='click'||decision.verdict!=='PENDING')throw Error('Only saved click actions can be migrated automatically.');
 const matches=observation.controls.filter(c=>c.role===decision.role&&c.name===decision.name);
 if(matches.length!==1)throw Error('Saved action does not match one visible control.');
 return {action:'click',target:matches[0].id,value:'',reason:decision.reason,outcomes:[]};
}
