import test from 'node:test';import assert from 'node:assert/strict';
import {runBrowserLoop} from './loop.mjs';import {PartialExecutionError} from './partial-evidence.mjs';import {createApprovedExecutor} from './executor.mjs';import {runOnce,deliverPending} from '../native/worker.mjs';
const mission={version:1,criteria:['See "Ready"'],questions:[]};
const click=target=>({action:'click',target,value:'',reason:'Recorded decision',outcomes:[]});
function setup({texts=['Ready','Changed','Ready'],ids=['c1','c2','c1'],timeout=false,actError=false}={}){
 let actions=0,calls=0;const browser={observe:async id=>({id,text:texts[id],controls:[{id:ids[id],role:'button',name:id===1?'Clear':'Filter',actions:['click']}]}),act:async()=>{actions++;if(actError)throw Error('Action interrupted');}};
 const provider={kind:'GEMINI',decide:async()=>{const i=calls++;if(timeout&&i===2)throw Error('Request timed out');return click(ids[i]);}};
 return {browser,provider,get actions(){return actions;},get calls(){return calls;}};
}
const run=(s,extra={})=>runBrowserLoop({mission,browser:s.browser,provider:s.provider,authorize:async()=>{},...extra});
test('timeout retains three observations and two completed actions without retry',async()=>{
 const s=setup({timeout:true});await assert.rejects(run(s),e=>{assert.ok(e instanceof PartialExecutionError);assert.equal(e.partial.observations.length,3);assert.equal(e.partial.history.length,2);assert.equal(e.partial.decisions.length,2);assert.equal(e.partial.verdict,'INCONCLUSIVE');assert.equal(e.partial.integrity,false);return true;});assert.equal(s.calls,3);assert.equal(s.actions,2);
});
test('completed cycle cannot repeat its first action even with a new DOM id',async()=>{
 const s=setup({ids:['c1','c2','c9']});await assert.rejects(run(s),e=>{assert.equal(e.partial.stopCode,'REPEATED_ACTION');assert.equal(e.partial.decisions.length,3);return true;});assert.equal(s.actions,2);assert.equal(s.calls,3);
});
test('no-op repeat is blocked before second browser action',async()=>{
 const s=setup({texts:['Ready','Ready'],ids:['c1','c9']});s.browser.observe=async id=>({id,text:'Ready',controls:[{id:id?'c9':'c1',name:'Filter',role:'button',actions:['click']}]});await assert.rejects(run(s),/Repeated action/);assert.equal(s.actions,1);
});
test('same control on a different page state is allowed',async()=>{
 const s=setup();s.browser.observe=async id=>({id,text:'Step '+id,controls:[{id:'c1',name:'Next',role:'button',actions:['click']}]});s.provider.decide=async()=>click('c1');const result=await run(s,{maxSteps:3});assert.equal(s.actions,2);assert.equal(result.verdict,'INCONCLUSIVE');
});
test('interrupted action is retained as attempted, never completed',async()=>{
 const s=setup({actError:true});await assert.rejects(run(s),e=>{assert.equal(e.partial.history.length,0);assert.equal(e.partial.actionAttempts[0].status,'STARTED');return true;});assert.equal(s.actions,1);
});
test('revocation retains observation and decision but performs no action',async()=>{
 const s=setup();let gates=0;await assert.rejects(run(s,{authorize:async()=>{if(++gates===3)throw Error('Approval revoked');}}),e=>{assert.equal(e.partial.observations.length,1);assert.equal(e.partial.decisions.length,1);return true;});assert.equal(s.actions,0);
});
test('oversized Unicode trace is bounded and truncation explicit',()=>{
 const e=new PartialExecutionError(Error('Stopped'),{observations:Array.from({length:8},(_,id)=>({id,text:'😀'.repeat(14000)}))});assert.ok(Buffer.byteLength(JSON.stringify(e.partial))<48000);assert.ok(e.partial.truncation.omittedObservations>0);
});
test('post-run integrity failure and browser close failure preserve original trace',async()=>{
 const s=setup({timeout:true});s.browser.open=async()=>{};s.browser.close=async()=>{throw Error('Close failed');};const job={id:'job',slot:1,token:'test',mode:'BROWSER_AGENT',mission,deployment:{url:'https://example.test',sha:'build'}};
 const execute=createApprovedExecutor({call:async()=>({authorized:true,jobId:'job',missionVersion:1,build:'build'}),verify:async()=>({synthetic:true,reset:'fresh-browser-context',origin:'https://example.test',fixtureHash:'hash'}),browserFactory:async()=>s.browser,providerFactory:()=>s.provider});await assert.rejects(execute(job),e=>{assert.match(e.message,/timed out/);assert.equal(e.partial.history.length,2);return true;});
});
test('worker preserves partial trace through failed delivery and delivery-only retry',async()=>{
 const ledger={runs:[]},deployment={sha:'build'},job={id:'job',slot:1,token:'private',mission,mode:'BROWSER_AGENT',deployment};let payload,executions=0;
 const call=async action=>{if(action==='mission')return {execution:{mode:'BROWSER_AGENT',enabled:true,remaining:1},mission,issue:{key:'TEST-1'}};if(action==='claim')return job;if(action==='complete')throw Error('Delivery offline');return {};};
 await assert.rejects(runOnce({issueId:'1',call,discover:async()=>({status:'RESOLVED',deployment}),verify:async()=>({synthetic:true}),execute:async()=>{executions++;return run(setup({timeout:true}));},ledger,save:async()=>{},maxRuns:1,allowAgent:true}),/Delivery offline/);
 assert.equal(ledger.runs[0].pendingCompletion.result.history.length,2);
 await deliverPending({ledger,save:async()=>{},call:async(_a,p)=>{payload=p;return {verdict:p.result.verdict};}});assert.equal(payload.result.observations.length,3);assert.equal(payload.result.verdict,'INCONCLUSIVE');assert.equal(executions,1);
});

test('actual saved VPS repeat decisions are blocked on completed and broken journeys',async()=>{
 const {readFile}=await import('node:fs/promises');const cases=JSON.parse(await readFile(new URL('./fixtures/recorded/vps-benchmark-cases.json',import.meta.url))).cases;
 for(const index of [2,3]){
  const c=cases[index],saved=JSON.parse(await readFile(new URL(`./fixtures/recorded/vps-benchmark/result-${index+1}.json`,import.meta.url)));
  const responses=[...c.history.map(h=>click(h.target)),JSON.parse(saved.response.message.content)];let actions=0,requests=0;
  await assert.rejects(runBrowserLoop({mission:c.input.mission,browser:{observe:async id=>structuredClone(c.observations[id]),act:async()=>{actions++;}},provider:{kind:'RECORDED',decide:async()=>responses[requests++]},authorize:async()=>{}}),e=>{assert.equal(e.partial.stopCode,'REPEATED_ACTION');return true;});
  assert.equal(actions,c.history.length);assert.equal(requests,c.history.length+1);
 }
});

test('preview mutation after a supported finish downgrades pass and retains observations',async()=>{
 let checks=0;const job={id:'job',slot:1,token:'test',mode:'BROWSER_AGENT',mission,deployment:{url:'https://example.test',sha:'build'}};
 const execute=createApprovedExecutor({call:async()=>({authorized:true,jobId:'job',missionVersion:1,build:'build'}),verify:async()=>({synthetic:true,reset:'fresh-browser-context',origin:'https://example.test',fixtureHash:String(++checks)}),browserFactory:async()=>({open:async()=>{},close:async()=>{},observe:async id=>({id,text:'Ready',controls:[]})}),providerFactory:()=>({kind:'RECORDED',decide:async()=>({action:'finish',target:'',value:'',reason:'Done',outcomes:[{criterion:0,status:'PASSED',observation:0,quote:'Ready'}]})})});
 await assert.rejects(execute(job),e=>{assert.match(e.message,/Preview changed/);assert.equal(e.partial.verdict,'INCONCLUSIVE');assert.equal(e.partial.integrity,false);assert.equal(e.partial.observations.length,1);return true;});
});

test('worker never publishes recorded partial evidence or arbitrary error-attached evidence as live',async()=>{
 for(const error of [new PartialExecutionError(Error('Replay stopped'),{provenance:'RECORDED_RESPONSES',observations:[{id:0,text:'Recorded'}]}),Object.assign(Error('Untrusted'),{partial:{verdict:'PASSED',observations:[{id:0,text:'Invented'}]}})]){
  const deployment={sha:'build'},job={id:'job',slot:1,token:'private',mission,mode:'BROWSER_AGENT',deployment};let delivered;
  await runOnce({issueId:'1',call:async(a,p)=>a==='mission'?{execution:{mode:'BROWSER_AGENT',enabled:true,remaining:1},mission,issue:{key:'TEST-1'}}:a==='claim'?job:a==='complete'?(delivered=p.result,{verdict:p.result.verdict}):{},discover:async()=>({status:'RESOLVED',deployment}),verify:async()=>({synthetic:true}),execute:async()=>{throw error;},ledger:{runs:[]},save:async()=>{},maxRuns:1,allowAgent:true});
  assert.equal(delivered.verdict,'INCONCLUSIVE');assert.equal(delivered.integrity,false);assert.equal(delivered.observations,undefined);
 }
});
