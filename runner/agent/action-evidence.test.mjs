import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {verdictFor} from './protocol.mjs';import {checkPassEvidence} from './action-evidence.mjs';import {runBrowserLoop} from './loop.mjs';import {recordedProvider} from './replay.mjs';
const trace=JSON.parse(await readFile(new URL('./fixtures/recorded/gemini-clear-filter-false-positive.json',import.meta.url)));
const criteria=['See "3 products".','From "3 products", click "Available only", then see "2 products".','From "2 products", click "Clear filter", then see "3 products".','See "2 products".'];
const outcomes=[0,1,0,1].map((observation,criterion)=>({criterion,status:'PASSED',observation,quote:observation===0?'3 products':'2 products'}));
const decision={action:'finish',target:'',value:'',reason:trace.result.reason,outcomes};
const observations=trace.result.observations,history=trace.result.history;
test('actual saved false positive is inconclusive under unchanged vague criteria',()=>{
 const r=verdictFor({criteria:trace.missionCriteria},decision,observations,history);
 assert.equal(r.verdict,'INCONCLUSIVE');assert.equal(r.evidenceChecks[2].code,'CRITERION_NEEDS_OBSERVABLE_REQUIREMENT');
});
test('same saved trace fails even with explicit approved transition requirements',()=>{
 const r=verdictFor({criteria},decision,observations,history);
 assert.equal(r.verdict,'INCONCLUSIVE');assert.equal(r.evidenceChecks[2].code,'MISSING_COMPLETED_ACTION');assert.equal(r.evidenceChecks[1].reviewedStatus,'PASSED');
});
test('successful observed clear action supports the result; unrelated or unexecuted actions do not',()=>{
 const seen=[...structuredClone(observations),{...structuredClone(observations[0]),id:2}];
 const actions=[...history,{observation:1,action:'click',target:'c2',value:''}];
 const d=structuredClone(decision);d.outcomes[2].observation=2;
 assert.equal(verdictFor({criteria},d,seen,actions).verdict,'PASSED');
 for(const wrong of [[],history,[...history,{...actions[1],target:'c0'}],[...history,{...actions[1],action:'fill'}]])assert.equal(verdictFor({criteria},d,seen,wrong).verdict,'INCONCLUSIVE');
});
test('initial state, stale results, unchanged output and ambiguous controls cannot prove a transition',()=>{
 const rule=criteria[2],o={observation:2,quote:'3 products'};
 const seen=[...structuredClone(observations),{...structuredClone(observations[0]),id:2}];
 const actions=[...history,{observation:1,action:'click',target:'c2',value:''}];
 for(const mutate of [s=>s[1].text='3 products',s=>s[1].text='12 products',s=>s[2].text='13 products',s=>s[1].controls.push({...s[1].controls[2],id:'c99'})]){const copy=structuredClone(seen);mutate(copy);assert.equal(checkPassEvidence(rule,o,copy,actions).supported,false);}
 assert.equal(checkPassEvidence(rule,{...o,observation:3},[...seen,{...seen[2],id:3}],actions).supported,false);
});
test('fill transitions require the approved value and a subsequent changed state',()=>{
 const s=[{id:0,text:'Name: empty',controls:[{id:'c0',name:'Name',actions:['fill']}]},{id:1,text:'Name: Ada',controls:[]}];const h=[{observation:0,action:'fill',target:'c0',value:'Ada'}];const rule='From "Name: empty", fill "Name" with "Ada", then see "Name: Ada".';
 assert.equal(checkPassEvidence(rule,{observation:1,quote:'Name: Ada'},s,h).supported,true);
 assert.equal(checkPassEvidence(rule,{observation:1,quote:'Name: Ada'},s,[{...h[0],value:'Eve'}]).supported,false);
});
test('full loop rejects saved premature finish without adding actions or calls',async()=>{
 let index=0;const provider=recordedProvider([{action:'click',target:'c1',value:'',reason:'Filter.',outcomes:[]},decision]);
 const r=await runBrowserLoop({mission:{criteria},provider,authorize:async()=>{},browser:{observe:async()=>structuredClone(observations[index]),act:async()=>{index++;}}});
 assert.equal(r.verdict,'INCONCLUSIVE');assert.equal(r.history.length,1);assert.equal(provider.responsesConsumed,2);assert.equal(provider.calls,0);
});
test('a throwing action is never saved as successful evidence',async()=>{
 let observations=0;await assert.rejects(runBrowserLoop({mission:{criteria},provider:recordedProvider([{action:'click',target:'c1',value:'',reason:'Filter.',outcomes:[]}]),authorize:async()=>{},browser:{observe:async id=>{observations++;return {...trace.result.observations[0],id};},act:async()=>{throw Error('Click failed');}}}),/Click failed/);assert.equal(observations,1);
});
test('a missing starting text and an already-shown result give different reasons',()=>{
 const obs=[{id:0,text:'2 products\nRain Jacket',controls:[{id:'c1',role:'button',name:'Available only',actions:['click']}]},{id:1,text:'2 products\nRain Jacket',controls:[]}];
 const hist=[{observation:0,action:'click',target:'c1',value:''}];
 const missing=checkPassEvidence('From "3 products", click "Available only", then see "Rain Jacket".',{observation:1,quote:'Rain Jacket'},obs,hist);
 assert.deepEqual(missing,{supported:false,code:'STARTING_STATE_NOT_ESTABLISHED'});
 const shown=structuredClone(obs);shown[0].text='3 products\nRain Jacket';
 assert.deepEqual(checkPassEvidence('From "3 products", click "Available only", then see "Rain Jacket".',{observation:1,quote:'Rain Jacket'},shown,hist),{supported:false,code:'RESULT_ALREADY_SHOWN'});
});
