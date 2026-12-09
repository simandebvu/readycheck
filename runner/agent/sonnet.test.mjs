import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {createSonnetAdapter} from './sonnet.mjs';import {runBrowserLoop} from './loop.mjs';
const a={jira:{token:'test'},global:{token:'test'}};
const reply=i=>{const r=JSON.parse(fs.readFileSync(new URL(`./fixtures/recorded/paid-vps-benchmark/result-${i}.json`,import.meta.url)));return {ok:true,model:'claude-sonnet-5-5',content:r.response.choices[0].message.content,finishReason:'stop'};};
test('Sonnet is inert by default even with a transport',async()=>{const p=createSonnetAdapter({transport:()=>assert.fail('No transport')});await assert.rejects(p.decide({},a),/disabled/);assert.equal(p.calls,0);});
test('Sonnet requires both authorization gates',async()=>{const p=createSonnetAdapter({enabled:true,transport:()=>assert.fail('No transport')});await assert.rejects(p.decide({}),/authorization/);assert.equal(p.calls,0);});
test('Sonnet caps at four attempts and never retries transport failure',async()=>{let n=0;const p=createSonnetAdapter({enabled:true,transport:async()=>{n++;throw Error('timeout')}});for(let i=0;i<5;i++)await assert.rejects(p.decide({},a));assert.equal(n,4);});
test('Sonnet rejects partial, wrong-model and invented-schema replies',async()=>{for(const r of [{...reply(5),finishReason:'length'},{...reply(5),model:'other'},{...reply(5),content:'{}'},{ok:false,code:'EXECUTION_DISABLED'}])await assert.rejects(createSonnetAdapter({enabled:true,transport:async()=>r}).decide({},a));});
test('saved Sonnet decisions drive general loop with host-verified success and failure',async()=>{
 const cases=JSON.parse(fs.readFileSync(new URL('./fixtures/recorded/vps-benchmark-cases.json',import.meta.url))).cases;
 for(const [ci,final,expected] of [[2,7,'PASSED'],[3,8,'FAILED']]){
  let calls=0,actions=0;const p=createSonnetAdapter({enabled:true,transport:async()=>reply([5,6,final][calls++])});
  // Mock transport only: label replay correctly rather than sending it to a live worker.
  const provider={kind:'RECORDED',decide:input=>p.decide(input,a)};
  const result=await runBrowserLoop({mission:cases[ci].input.mission,browser:{observe:async id=>cases[ci].observations[id],act:async()=>{actions++;}},provider,authorize:async()=>{}});
  assert.equal(result.verdict,expected);assert.equal(result.provenance,'RECORDED_RESPONSES');assert.equal(actions,2);assert.equal(calls,3);
 }
});
