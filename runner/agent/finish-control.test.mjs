import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import Ajv from 'ajv';
import {runBrowserLoop} from './loop.mjs';import {modelInput,decisionSchemaFor,verdictFor} from './protocol.mjs';import {createGeminiAdapter} from './gemini.mjs';import {recordedProvider} from './replay.mjs';
const trace=JSON.parse(await readFile(new URL('./fixtures/recorded/revised-mission-incomplete-trace.json',import.meta.url)));
const mission={criteria:trace.missionCriteria,questions:[]};const initial=trace.result.observations[0];
// Reconstruct the finish fields from the saved outcomes/evidence (not a new model response).
const early={action:'finish',target:'',value:'',reason:trace.result.reason,outcomes:['Trail Backpack','Camp Mug','Rain Jacket','3 products','3 products','3 products'].map((quote,criterion)=>({criterion,status:criterion<4?'PASSED':'INCONCLUSIVE',observation:0,quote}))};
const click=target=>({action:'click',target,value:'',reason:'Exercise approved transition.',outcomes:[]});
function browser({noOp=false}={}){let state=0;return {get actions(){return state;},observe:async id=>({...structuredClone(initial),id,text:state===1&&!noOp?'Trail Backpack\nRain Jacket\n2 products':initial.text}),act:async()=>{state++;}};}
const validFinish=()=>({...early,reason:'Untrusted all-good prose',outcomes:early.outcomes.map((o,i)=>({...o,status:'PASSED',observation:i===4?1:i===5?2:0,quote:i===4?'2 products':o.quote}))});
test('saved early finish cannot override checked outcome summary',()=>{
 const r=verdictFor(mission,early,[initial],[]);assert.equal(r.verdict,'INCONCLUSIVE');assert.match(r.reason,/4\/6 criteria verified/);assert.match(r.reason,/2 inconclusive/);assert.doesNotMatch(r.reason,/All criteria met/);
});
test('initial request excludes finish and supplies the actual available approved control',()=>{
 const input=modelInput(mission,[initial],[],4);assert.equal(input.progress.canFinish,false);assert.deepEqual(input.progress.readyActions.map(a=>[a.criterion,a.target]),[[4,'c1']]);
 const validate=new Ajv({strict:true}).compile(decisionSchemaFor(input));assert.equal(validate(early),false);assert.equal(validate(click('c1')),true);
});
test('noncompliant saved finish stops safely with no corrective model call or action',async()=>{
 const b=browser(),provider=recordedProvider([early]);const r=await runBrowserLoop({mission,browser:b,provider,authorize:async()=>{}});
 assert.equal(r.verdict,'INCONCLUSIVE');assert.equal(r.stopCode,'PREMATURE_FINISH');assert.deepEqual(r.pendingCriteria,[4]);assert.equal(b.actions,0);assert.equal(provider.responsesConsumed,1);assert.equal(provider.calls,0);assert.doesNotMatch(r.reason,/All criteria met/);
});
test('mocked Gemini transport follows filter, clear, finish within three requests',async()=>{
 let calls=0;const replies=[click('c1'),click('c2'),validFinish()];const flags=[];
 const provider=createGeminiAdapter({enabled:true,freeTierConfirmed:true,apiKey:'fake-test-key',model:'gemini-test',maxCalls:4,fetcher:async(_url,o)=>{
  const body=JSON.parse(o.body),input=JSON.parse(body.contents[0].parts[0].text),decision=replies[calls++];flags.push(input.progress.canFinish);
  assert.equal(new Ajv({strict:true}).compile(body.generationConfig.responseJsonSchema)(decision),true);
  return {ok:true,text:async()=>JSON.stringify({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify(decision)}]}}]})};
 }});
 const r=await runBrowserLoop({mission,browser:browser(),provider,authorize:async()=>{}});assert.equal(r.verdict,'PASSED');assert.equal(r.history.length,2);assert.equal(calls,3);assert.deepEqual(flags,[false,false,true]);assert.match(r.reason,/6\/6 criteria verified/);
});
test('failed or unavailable transition allows honest stop without automatically retrying actions',()=>{
 const h=[{observation:0,action:'click',target:'c1',value:''}];const noOp={...initial,id:1};assert.equal(modelInput(mission,[initial,noOp],h,3).progress.canFinish,true);
 const unavailable={...initial,controls:[]};assert.equal(modelInput(mission,[unavailable],[],4).progress.canFinish,true);
 assert.equal(modelInput(mission,[initial],[],1).progress.canFinish,true);
});
test('all terminal summaries derive from outcomes, including contradictory failure prose',()=>{
 for(const status of ['FAILED','BLOCKED','INCONCLUSIVE']){const d=structuredClone(early);d.outcomes[0].status=status;const r=verdictFor(mission,d,[initial],[]);assert.doesNotMatch(r.reason,/All criteria met/);assert.ok(r.reason.startsWith(r.verdict+':'));}
});
test('revoked approval prevents an otherwise permitted action',async()=>{
 const b=browser();let valid=true;const p={kind:'RECORDED',decide:async()=>{valid=false;return click('c1');}};
 await assert.rejects(runBrowserLoop({mission,browser:b,provider:p,authorize:async()=>{if(!valid)throw Error('Approval revoked');}}),/revoked/);assert.equal(b.actions,0);
});
test('observation exhaustion does not turn the bounded loop into a retry mechanism',async()=>{
 const b=browser();const provider=recordedProvider([click('c1')]);const r=await runBrowserLoop({mission,browser:b,provider,authorize:async()=>{},maxSteps:1});assert.equal(r.verdict,'INCONCLUSIVE');assert.equal(b.actions,0);assert.equal(provider.responsesConsumed,1);
});
