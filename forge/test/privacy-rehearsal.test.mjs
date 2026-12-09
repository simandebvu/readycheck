import test from 'node:test';import assert from 'node:assert/strict';
import {createPrivacyRehearsal,TEST_ACCOUNTS} from '../src/privacy/rehearsal.mjs';
function fixture(){const m=new Map();return {m,store:{get:async k=>m.get(k),set:async(k,v)=>m.set(k,v),create:async(k,v)=>{if(m.has(k))throw Error('already attempted');m.set(k,v);}}};}
test('only designated accounts are reported, erasure uses memory fixture and receipt prevents repeated API calls',async()=>{
 const f=fixture();let calls=0;
 const run=createPrivacyRehearsal({store:f.store,environmentType:'DEVELOPMENT',canAdminister:async()=>true,executionDisabled:()=>true,report:async accounts=>{calls++;assert.deepEqual(accounts.map(a=>a.accountId).sort(),Object.values(TEST_ACCOUNTS).sort());return [{accountId:TEST_ACCOUNTS.closed,status:'closed'}];}});
 const result=await run('admin');assert.equal(result.state,'PASSED');assert.equal(result.reservationPreserved,true);assert.equal(f.m.size,1);await run('admin');assert.equal(calls,1);
});
test('production, non-admin, active execution and failures cannot start or automatically repeat reporting',async()=>{
 for(const patch of [{environmentType:'PRODUCTION'},{canAdminister:async()=>false},{executionDisabled:()=>false}]){
  const f=fixture();await assert.rejects(createPrivacyRehearsal({store:f.store,environmentType:'DEVELOPMENT',canAdminister:async()=>true,executionDisabled:()=>true,report:()=>{throw Error('must not call');},...patch})('admin'),/administrator/);assert.equal(f.m.size,0);
 }
 const f=fixture();let calls=0;const run=createPrivacyRehearsal({store:f.store,environmentType:'DEVELOPMENT',canAdminister:async()=>true,executionDisabled:()=>true,report:async()=>{calls++;throw Error('outage');}});
 await assert.rejects(run('admin'));await assert.rejects(run('admin'));assert.equal(calls,1);assert.equal(f.m.get('privacy-rehearsal-v2').state,'FAILED');
});

test('new transport receipt preserves earlier proof and records schedule verification',async()=>{
 const f=fixture();f.m.set('privacy-rehearsal-v1',{state:'PASSED'});let calls=0;
 const run=createPrivacyRehearsal({store:f.store,environmentType:'DEVELOPMENT',canAdminister:async()=>true,executionDisabled:()=>true,
 report:async()=>{calls++;return {updates:[{accountId:TEST_ACCOUNTS.closed,status:'closed'}],cycleSource:'DEFAULT',cycleMs:604800000};}});
 const result=await run('admin');assert.equal(calls,1);assert.equal(result.scheduleVerified,true);assert.equal(result.transport,'APP_REQUEST_V2');assert.equal(f.m.get('privacy-rehearsal-v1').state,'PASSED');
});
