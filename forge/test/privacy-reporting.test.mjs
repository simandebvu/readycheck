import test from 'node:test';import assert from 'node:assert/strict';
import {personalDataInventory,createPersonalDataReporter,reportKey} from '../src/privacy/reporting.mjs';
const at='2026-12-01T00:00:00Z';
function fixture(n=1){let clock=Date.parse('2026-12-07T00:00:00Z'),calls=0,fail=false;const data=new Map();const rows=Array.from({length:n},(_,i)=>({key:`review-v1:${i}:1`,value:{actor:`user-${i}`,at,mission:{title:'Unidentified third person'}}}));
 const store={get:async k=>data.get(k),set:async(k,v)=>data.set(k,v)};
 const make=(updates=[],enabled=true)=>createPersonalDataReporter({store,list:async()=>rows,enabled:()=>enabled,now:()=>clock,report:async accounts=>{calls++;assert.ok(accounts.length<=90);if(fail)throw Error('offline outage');return updates;}});
 return {data,rows,make,advance:ms=>clock+=ms,calls:()=>calls,fail:()=>fail=true};
}
test('inventory keeps oldest retrieval age and never assigns prose to its author',()=>{
 const out=personalDataInventory([{key:'review-v1:1:1',value:{actor:'a',at,mission:{criteria:['Alice and Bob']}}},{key:'review-v1:1:2',value:{actor:'a',at:'2026-12-02T00:00:00Z'}},{key:'x',value:{actor:'unknown',at}}]);
 assert.deepEqual(out.accounts,[{accountId:'a',updatedAt:'2026-12-01T00:00:00.000Z'}]);assert.equal(out.unresolved.length,2);
 assert.equal(personalDataInventory([{key:'x',value:{actor:'a'}}]).accounts.length,0);
});
test('disabled does no reporting; batches resume and do not repeatedly report accounts within a week',async()=>{
 const f=fixture(95);assert.equal((await f.make([],false).run()).state,'DISABLED');assert.equal(f.calls(),0);
 assert.equal((await f.make().run()).reported,90);assert.equal((await f.make().run()).reported,5);assert.equal((await f.make().run()).reported,0);
 f.advance(7*86400000);assert.equal((await f.make().run()).reported,90);
});
test('closed and updated actions persist, remain pending, and are not falsely marked erased',async()=>{
 const f=fixture(2);const result=await f.make([{accountId:'user-0',status:'closed'},{accountId:'user-1',status:'updated'}]).run();
 assert.equal(result.state,'ERASURE_REQUIRED');assert.equal(f.data.get(reportKey('user-0')).state,'ERASURE_REQUIRED');
 f.advance(8*86400000);assert.equal((await f.make().run()).reported,0);
});
test('outage uses persistent backoff; unknown subjects in API response cannot enter the erasure queue',async()=>{
 const f=fixture();await assert.rejects(f.make([{accountId:'outsider',status:'closed'}]).run(),/Invalid/);assert.equal(f.data.size,0);
 f.fail();assert.equal((await f.make().run()).state,'RETRY_LATER');assert.equal((await f.make().run()).state,'BACKOFF');
});

test('duplicate scheduled invocation cannot report the same batch concurrently',async()=>{
 const f=fixture();const store={get:async k=>f.data.get(k),set:async(k,v)=>f.data.set(k,v),create:async(k,v)=>{if(f.data.has(k))throw Error('exists');f.data.set(k,v);}};let calls=0;
 const reporter=createPersonalDataReporter({store,list:async()=>f.rows,enabled:()=>true,now:()=>Date.parse('2026-12-07T00:00:00Z'),report:async()=>{calls++;return [];}});
 await Promise.all([reporter.run(),reporter.run()]);assert.equal(calls,1);
});

import {structuredSubjects} from '../src/privacy/reporting.mjs';
test('Jira mention IDs are retained without guessing identities from plain text',()=>{
 assert.deepEqual(structuredSubjects({content:[{type:'mention',attrs:{id:'abc:123',text:'Alice'}},{type:'text',text:'Bob'}]}),['abc:123']);
});

test('project editor is included with its recorded save date but arbitrary issue update time is not retrieval proof',()=>{
 const known=personalDataInventory([{key:'project-config-v1:DEMO',value:{updatedBy:'user-1',updatedAt:at}}]);
 assert.equal(known.accounts[0].accountId,'user-1');assert.equal(known.accounts[0].updatedAt,new Date(at).toISOString());
 const unknown=personalDataInventory([{key:'other',value:{actor:'user-1',updatedAt:at}}]);
 assert.equal(unknown.accounts.length,0);assert.equal(unknown.missingAgeSubjects,1);
});
