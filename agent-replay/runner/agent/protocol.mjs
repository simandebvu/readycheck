export const decisionSchema={type:'object',additionalProperties:false,required:['action','target','value','reason','outcomes'],properties:{action:{type:'string',enum:['click','fill','finish']},target:{type:'string'},value:{type:'string'},reason:{type:'string'},outcomes:{type:'array',items:{type:'object',additionalProperties:false,required:['criterion','status','observation','quote'],properties:{criterion:{type:'integer'},status:{type:'string',enum:['PASSED','FAILED','BLOCKED','INCONCLUSIVE']},observation:{type:'integer'},quote:{type:'string'}}}}}};
export function validateDecision(d){
 const keys=['action','target','value','reason','outcomes'];
 if(!d||typeof d!=='object'||Array.isArray(d)||Object.keys(d).some(k=>!keys.includes(k))||keys.some(k=>!(k in d))||!['click','fill','finish'].includes(d.action)||typeof d.target!=='string'||d.target.length>30||typeof d.value!=='string'||d.value.length>500||typeof d.reason!=='string'||!d.reason.trim()||d.reason.length>1000||!Array.isArray(d.outcomes)||d.outcomes.length>12)throw Error('Invalid model decision.');
 for(const o of d.outcomes)if(!o||Object.keys(o).sort().join(',')!=='criterion,observation,quote,status'||!Number.isInteger(o.criterion)||!Number.isInteger(o.observation)||!['PASSED','FAILED','BLOCKED','INCONCLUSIVE'].includes(o.status)||typeof o.quote!=='string'||!o.quote.trim()||o.quote.length>1000)throw Error('Invalid criterion evidence.');
 if(d.action==='finish'){if(d.target||d.value)throw Error('Finish cannot perform an action.');}
 else if(!/^c\d+$/.test(d.target)||d.outcomes.length||(d.action==='click'&&d.value))throw Error('Invalid browser action.');
 return d;
}
export function verdictFor(mission,decision,observations){
 const outcomes=decision.outcomes;
 if(outcomes.length!==mission.criteria.length||new Set(outcomes.map(o=>o.criterion)).size!==mission.criteria.length)throw Error('Every criterion requires one evidence-backed outcome.');
 for(const o of outcomes){const seen=observations.find(x=>x.id===o.observation);if(o.criterion<0||o.criterion>=mission.criteria.length||!seen||!seen.text.includes(o.quote))throw Error('Criterion cites missing or invented browser evidence.');}
 const verdict=outcomes.some(o=>o.status==='FAILED')?'FAILED':outcomes.some(o=>o.status==='INCONCLUSIVE')?'INCONCLUSIVE':outcomes.some(o=>o.status==='BLOCKED')?'BLOCKED':'PASSED';
 return {verdict,reason:decision.reason,evidence:outcomes.map(o=>`${o.status}: ${mission.criteria[o.criterion]} [observation ${o.observation}] ${o.quote}`)};
}
export function modelInput(mission,observations,history){
 return {mission:{criteria:mission.criteria,assumptions:mission.assumptions??[],questions:mission.questions??[]},observations,history};
}
