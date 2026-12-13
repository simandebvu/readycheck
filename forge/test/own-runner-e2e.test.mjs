// End to end, in one process: the real runner (client, worker, executor, egress) against the real Jira side
// (web trigger handler, pairing service, admission), joined by a fake `fetch` that hands each request to the handler.
// Only the browser, the model and storage are fakes.
import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {pairedProject,memoryState,URL_OK} from './paired-project.mjs';
import {customerJobKey} from '../src/customer/history.mjs';
import {perCheckResults,browserSteps,checkedByText} from '../src/execution/presentation.mjs';
import {createOwnClient,CallError} from '../../runner/own/client.mjs';
import {createOwnExecutor} from '../../runner/own/executor.mjs';
import {cycle,RunnerRevoked} from '../../runner/own/worker.mjs';

const TARGET='https://staging.corp.internal:8443/app/',ORIGIN='https://staging.corp.internal:8443';
const SESSION='FAKE-session-cookie-value-123',EMAIL='alice@example.com',MODEL_KEY='FAKE-model-key-abcdef';
const CRITERIA=['See "Welcome"','See "Orders (3)"'];
const PAGE0='Welcome\nSigned in as '+EMAIL+'\nsid '+SESSION,PAGE1='Welcome\nOrders (0) for '+EMAIL+' sid '+SESSION;
// One Jira site (project ONE) and one runner process on the customer's side.
async function world({policy='REDACTED_LINES',allowedOrigins=ORIGIN,onAct=async()=>{}}={}){
 const fixture=await pairedProject({policy,targetUrl:TARGET,criteria:CRITERIA});
 const {call,pairing,clock,admins}=fixture,now=()=>clock.t;
 const browserLog=[];
 const browser=()=>({async open(u){browserLog.push('open '+u);},async observe(id){browserLog.push('observe');return id===0?{id,text:PAGE0,controls:[{id:'c0',role:'link',name:'Orders',actions:['click']}]}:{id,text:PAGE1,controls:[]};},
  async act(d){browserLog.push('act');await onAct({admins,clock});},blocked:()=>'',async close(){browserLog.push('close');}});
 const decisions=()=>{const list=[{action:'click',target:'c0',value:'',reason:'open orders',outcomes:[]},
  {action:'finish',target:'',value:'',reason:'done',outcomes:[{criterion:0,status:'PASSED',observation:1,quote:'Welcome'},{criterion:1,status:'FAILED',observation:1,quote:'Orders (0) for '+EMAIL+' sid '+SESSION}]}];let n=0;return {kind:'CUSTOMER_MODEL',decide:async()=>list[n++]};};
 const execute=createOwnExecutor({call,allowedOrigins,browserFactory:async()=>browser(),providerFactory:decisions,secrets:[MODEL_KEY,pairing.secret],now,
  signIn:async()=>({state:{cookies:[{name:'sid',value:SESSION}]},secrets:[SESSION],cleanup:async()=>{}})});
 const runnerState=memoryState();
 const once=()=>cycle({state:runnerState,call,execute});
 return {...fixture,execute,runnerState,browserLog,once};
}
const actions=w=>w.wire.map(c=>JSON.parse(c.body).action);

for(const policy of ['VERDICT_ONLY','REDACTED_LINES','FULL'])test('end to end at '+policy+': pair, heartbeat, request, claim, authorize, run, complete, and what the ticket panel shows',async()=>{
 const w=await world({policy});
 assert.equal(w.pairing.projectKey,'ONE');assert.match(w.pairing.runnerId,/^[a-f0-9]{16}$/);
 assert.equal((await w.once()).status,'IDLE','nothing requested yet');
 const seen=await w.admins.status('ONE');assert.equal(seen.state,'PAIRED');assert.equal(seen.version,'0.1.0');assert.ok(seen.lastSeen);
 await w.request();
 assert.equal((await w.ticket()).status,'RUNNING');
 assert.equal((await w.once()).status,'FAILED');
 const order=actions(w);
 assert.deepEqual(order.slice(0,5),['pair','heartbeat','next','heartbeat','next']);assert.equal(order.at(-1),'complete');assert.ok(order.filter(a=>a==='authorize').length>=8,'approval re-checked throughout');
 assert.ok(w.wire.every(c=>c.status===200),JSON.stringify(w.wire.filter(c=>c.status!==200)));
 assert.equal(w.browserLog[0],'open '+TARGET);assert.equal(w.browserLog.at(-1),'close');
 // What Jira stored, and what the ticket panel reads.
 const run=await w.ticket(),r=run.result,all=JSON.stringify(r);
 assert.equal(run.status,'COMPLETED');assert.equal(run.location,'OWN_RUNNER');assert.equal(r.attestation,'OWN_RUNNER');assert.equal(checkedByText(run),'Verified by your runner');
 assert.equal(r.verdict,'FAILED');assert.deepEqual(r.counts,{passed:1,failed:1,total:2});assert.equal(r.integrity,true);assert.equal(r.provenance,'CUSTOMER_MODEL');
 assert.equal('observations' in r,false);assert.equal('history' in r,false);assert.equal('screenshot' in r,false);
 for(const secret of [SESSION,MODEL_KEY,w.pairing.secret])assert.ok(!all.includes(secret),'a secret reached Jira at '+policy);
 const rows=perCheckResults(CRITERIA,r.evidence),steps=browserSteps(r);
 assert.deepEqual(rows?.map(x=>[x.criterion,x.status]),[[CRITERIA[0],'PASSED'],[CRITERIA[1],'FAILED']],'one row per approved check');
 assert.ok(steps.length>=3&&steps.every(s=>typeof s==='string'&&s),'the panel has steps to show');
 if(policy==='VERDICT_ONLY'){
  assert.deepEqual(r.evidence,['PASSED: check 1','FAILED: check 2']);assert.equal(r.reason,'At least one check failed on your runner.','Jira writes its own fixed reason');
  assert.ok(!all.includes(EMAIL)&&!all.includes('Orders')&&!all.includes('Welcome'),'no page text or control names');
  assert.deepEqual(steps,['Opened the target page','Used the saved session','Clicked a control','Read the page']);
 }else if(policy==='REDACTED_LINES'){
  assert.ok(!all.includes(EMAIL),'emails are masked');assert.ok(rows[1].seen.includes('Orders (0) for [hidden]'));
  assert.ok(steps.includes('Clicked “Orders”'));
 }else{
  assert.ok(all.includes(EMAIL),'FULL keeps page text the model quoted');assert.ok(rows[1].seen.includes('Orders (0) for '+EMAIL));
  assert.ok(steps.includes('Clicked “Orders”'));
 }
 // The claimed job is never handed out again, and nothing is left on the runner's disk.
 assert.deepEqual(await w.call('next',{}),{job:null});assert.equal((await w.once()).status,'IDLE');assert.deepEqual(w.runnerState.m,{});
});

test('a replayed request (same nonce and signature) is refused, and the runner sends a fresh one instead',async()=>{
 const w=await world();await w.call('heartbeat',{version:'0.1.0'});
 const sent=w.wire.at(-1);assert.equal(sent.status,200);
 const again=await w.handler({method:'POST',headers:sent.headers,body:sent.body});
 assert.equal(again.statusCode,401);assert.deepEqual(JSON.parse(again.body),{ok:false,error:'Request already used.'});
 // A client stuck on one nonce is refused once, then gets through with a new nonce.
 let n=0;const stuck=createOwnClient({url:URL_OK,runnerId:w.pairing.runnerId,secret:w.pairing.secret,fetcher:w.fetcher,now:()=>w.clock.t,nonce:()=>'n'.repeat(22)+(n++<2?'':String(n))});
 await stuck('heartbeat',{version:'0.1.0'});const before=w.wire.length;
 assert.equal((await stuck('heartbeat',{version:'0.1.0'})).projectKey,'ONE');
 assert.deepEqual(w.wire.slice(before).map(c=>c.status),[401,200]);
 // A clock that is wrong stays wrong: three tries, then a plain 401 that is not "revoked".
 const late=createOwnClient({url:URL_OK,runnerId:w.pairing.runnerId,secret:w.pairing.secret,fetcher:w.fetcher,now:()=>w.clock.t+120000}),from=w.wire.length;
 await assert.rejects(()=>late('next',{}),e=>e instanceof CallError&&e.status===401&&e.unauthorized&&!e.revoked);
 assert.equal(w.wire.length-from,3);
 const state=memoryState();await assert.rejects(()=>cycle({state,call:late,execute:w.execute}),e=>e instanceof CallError&&!(e instanceof RunnerRevoked));
});

test('second `next`: a claimed job is not handed out twice',async()=>{
 const w=await world();await w.request();
 const first=await w.call('next',{});assert.equal(first.job.issueKey,'ONE-101');assert.equal(first.job.target.url,TARGET);
 assert.deepEqual(await w.call('next',{}),{job:null});
});

test('a runner revoked in the middle of a run is told so, stops, and its result is never stored as a pass',async()=>{
 const w=await world({onAct:async({admins})=>{await admins.revoke('ONE','admin');}});
 await w.request();
 await assert.rejects(()=>w.once(),RunnerRevoked);
 const refused=w.wire.filter(c=>c.status!==200);
 assert.ok(refused.length>=2);assert.ok(refused.every(c=>c.status===403&&JSON.parse(c.reply).error==='Runner revoked'),JSON.stringify(refused.map(c=>[c.status,c.reply])));
 assert.equal(JSON.parse(w.wire.at(-1).body).action,'complete');
 const run=await w.ticket();assert.equal(run.result,null);assert.equal(w.store.data.has(customerJobKey(run.slot)+':result'),false);
 // The runner built an INCONCLUSIVE result (approval could not be re-checked) and kept it; it was not a pass.
 assert.equal(w.runnerState.m.pending.result.verdict,'INCONCLUSIVE');assert.match(w.runnerState.m.pending.result.reason,/APPROVAL_CHANGED/);
 // Jira shows the run as running until it expires (30 minutes), then as not confirmed.
 assert.equal(run.status,'INCONCLUSIVE','a revoked runner can never report, so the ticket shows the run as ended at once');
});

for(const policy of ['VERDICT_ONLY','REDACTED_LINES','FULL'])test('a target outside the runner\'s own list is refused by the runner and the ticket ends INCONCLUSIVE at once ('+policy+')',async()=>{
 const w=await world({policy,allowedOrigins:'https://other.corp.internal'});
 await w.request();
 assert.equal((await w.once()).status,'INCONCLUSIVE');
 assert.deepEqual(w.browserLog,[],'no browser was started');assert.ok(!actions(w).includes('authorize'));
 assert.ok(w.wire.every(c=>c.status===200),JSON.stringify(w.wire.filter(c=>c.status!==200).map(c=>c.reply)));
 const run=await w.ticket();
 assert.equal(run.status,'COMPLETED','not left running until expiry');assert.equal(run.result.verdict,'INCONCLUSIVE');assert.equal(run.result.integrity,false);assert.deepEqual(run.result.counts,{passed:0,failed:0,total:2});
 if(policy==='VERDICT_ONLY')assert.equal(run.result.reason,'The run did not finish on your runner.');else assert.match(run.result.reason,/TARGET_NOT_ALLOWED/);
 assert.ok(Array.isArray(run.result.evidence)&&run.result.evidence.length>0);
 assert.deepEqual(await w.call('next',{}),{job:null});
});

test('Setup: the copyable docker command matches the runner README, and re-pairing warns that the current runner is disconnected',async()=>{
 const ui=await readFile(new URL('../src/dashboard/app.js',import.meta.url),'utf8'),readme=await readFile(new URL('../../runner/own/README.md',import.meta.url),'utf8'),docker=await readFile(new URL('../../runner/own/Dockerfile',import.meta.url),'utf8');
 const line=/const DOCKER_LINE='([^']+)'/.exec(ui)?.[1]??'',buildLine=/const BUILD_LINE='([^']+)'/.exec(ui)?.[1]??'';
 // Settings travel in a private file, never as -e arguments (which end up in shell history and process lists).
 assert.equal(line,'docker run --rm --read-only --tmpfs /tmp --env-file runner.env -v readycheck-state:/state readycheck-runner');
 assert.doesNotMatch(line,/ -e |READYCHECK_/);
 assert.ok(readme.includes('--env-file runner.env')&&readme.includes('-v readycheck-state:/state')&&readme.includes(buildLine)&&buildLine.endsWith('-t readycheck-runner .')&&docker.includes('READYCHECK_STATE_DIR=/state'));
 const env=/const envLines=p=>\[([^\]]+)\]/.exec(ui)?.[1]??'';
 const names=[...env.matchAll(/(READYCHECK_[A-Z_]+)=/g)].map(m=>m[1]);
 assert.deepEqual(names,['READYCHECK_URL','READYCHECK_PAIRING_CODE','READYCHECK_ALLOWED_ORIGINS','READYCHECK_MODEL_KIND','READYCHECK_EVIDENCE']);
 // The model key and name are placeholders the admin fills in on their own machine; Jira never holds them.
 assert.ok(env.includes("'READYCHECK_MODEL_KIND=deterministic'"));
 for(const name of names)assert.ok(readme.includes('| `'+name+'` |'),name+' is documented');
 // Every setting the README marks as always required is in the file lines (the state folder is set inside the image).
 const required=[...readme.matchAll(/^\| `(READYCHECK_[A-Z_]+)` \| yes \|/gm)].map(m=>m[1]);
 for(const name of required)assert.ok(names.includes(name),name+' is required by the runner');
 assert.ok(ui.includes('Pairing a new runner disconnects the current one immediately.'));
 assert.equal(/<[a-z][^>]*\sstyle=/.test(ui),false,'no inline style attributes');
});
