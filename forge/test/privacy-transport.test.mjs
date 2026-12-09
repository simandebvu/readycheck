import test from 'node:test';import assert from 'node:assert/strict';
import {createPrivacyTransport,reportingCycle,retryDelay} from '../src/privacy/transport.mjs';
import {personalDataInventory,createPersonalDataReporter,reportKey} from '../src/privacy/reporting.mjs';
const at='2026-12-01T00:00:00Z',now=Date.parse('2026-12-07T00:00:00Z');
const accounts=[{accountId:'user-1',updatedAt:at}];
test('undated older content cannot be concealed by another dated record',()=>{
 const out=personalDataInventory([{key:'a',value:{actor:'user-1',at}},{key:'b',value:{actor:'user-1'}}]);
 assert.equal(out.accounts.length,0);assert.equal(out.identifiedSubjects,1);assert.equal(out.missingAgeSubjects,1);assert.equal(out.unresolved[0].reason,'MISSING_RETRIEVAL_TIME');
});
test('reporting cycle uses documented default; ambiguous units pause scheduling',()=>{
 assert.equal(reportingCycle(null).cycleMs,7*86400000);assert.equal(reportingCycle('P7D').cycleMs,7*86400000);
 assert.equal(reportingCycle('PT24H').cycleMs,86400000);
 for(const value of ['7','604800','P','P0D','P9999D'])assert.equal(reportingCycle(value).cycleSource,'REVIEW_REQUIRED');
});
test('transport projects only account identifiers and dates and preserves cycle header',async()=>{
 const report=createPrivacyTransport({request:async options=>{
 assert.deepEqual(JSON.parse(options.body),{accounts});assert.equal(options.method,'POST');
 return new Response(JSON.stringify({accounts:[{accountId:'user-1',status:'closed'}]}),{status:200,headers:{'Cycle-Period':'P2D'}});
 }});const result=await report([{...accounts[0],secret:'never send'}]);
 assert.equal(result.cycleMs,2*86400000);assert.equal(result.updates[0].status,'closed');
});
test('transport handles empty 204, rejects foreign and duplicate action IDs',async()=>{
 const empty=createPrivacyTransport({request:async()=>new Response(null,{status:204})});assert.deepEqual((await empty(accounts)).updates,[]);
 for(const updates of [[{accountId:'other',status:'closed'}],[{accountId:'user-1',status:'closed'},{accountId:'user-1',status:'closed'}]]){
 await assert.rejects(createPrivacyTransport({request:async()=>new Response(JSON.stringify({accounts:updates}),{status:200})})(accounts),/Invalid/);
 }
});
test('retry headers respect server delay and have a conservative fallback',async()=>{
 assert.equal(retryDelay('7200',now),7200000);assert.equal(retryDelay('Tue, 08 Dec 2026 00:00:00 GMT',now),86400000);
 assert.equal(retryDelay(null,now),3600000);
 const report=createPrivacyTransport({request:async()=>new Response('private body',{status:429,headers:{'Retry-After':'7200'}})});
 await assert.rejects(report(accounts),e=>e.status===429&&e.headers.get('Retry-After')==='7200'&&!e.message.includes('private'));
});
test('unknown reporting cycle never discards closure actions and never schedules ambiguous accounts again',async()=>{
 const data=new Map(),rows=[{key:'a',value:{actor:'user-1',at}},{key:'b',value:{actor:'user-2',at}}];let calls=0;
 const reporter=createPersonalDataReporter({store:{get:async k=>data.get(k),set:async(k,v)=>data.set(k,v)},list:async()=>rows,enabled:()=>true,now:()=>now,
 report:async()=>{calls++;return {updates:[{accountId:'user-1',status:'closed'}],cycleMs:null,cycleSource:'REVIEW_REQUIRED'};}});
 assert.equal((await reporter.run()).state,'ERASURE_REQUIRED');assert.equal(data.get(reportKey('user-1')).action,'closed');
 assert.equal(data.get(reportKey('user-2')).state,'CYCLE_REVIEW_REQUIRED');await reporter.run();assert.equal(calls,1);
});
