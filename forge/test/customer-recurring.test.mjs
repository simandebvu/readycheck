import test from 'node:test';
import assert from 'node:assert/strict';
import {customerRunPolicy} from '../src/customer/entitlement.mjs';
import {periodAllowance,allowanceWindow} from '../src/customer/allowance.mjs';
import {createCustomerAdmission} from '../src/customer/admission.mjs';
const memory=()=>{const data=new Map();return {data,get:async k=>data.get(k),create:async(k,v)=>{if(data.has(k))throw Error('Collision');data.set(k,v);}};};
async function fixture(){
 const store=memory(),secrets=memory();let clock=Date.parse('2026-12-31T23:58:00Z'),enabled=true,approved=true,dispatches=0,fail=false;
 const env={READYCHECK_CUSTOMER_ACCESS_MODE:'MARKETPLACE',READYCHECK_CUSTOMER_ALLOWANCE_PERIOD:'UTC_MONTH',READYCHECK_CUSTOMER_TRIAL_RUNS:'1',READYCHECK_CUSTOMER_LICENSED_RUNS:'2'};
 const context={installationAri:{installationId:'site'},environmentType:'PRODUCTION',license:{active:true,isEvaluation:false}};
 await store.create('hosted-setup-v1:ONE:1',{operation:'CONNECT'});
 const service=createCustomerAdmission({store,secrets,now:()=>clock,runPolicy:()=>customerRunPolicy(env,context),enabled:()=>enabled,review:{load:async id=>({status:approved?'APPROVED':'DRAFT',canEdit:true,revision:1,sourceHash:'source',issue:{projectKey:'ONE',status:'QA'},current:{executionMode:'BROWSER_AGENT',at:new Date(clock).toISOString(),actor:'reviewer',mission:{version:'mission-'+id,questions:[]}}})},projectConfig:{get:async()=>({defaultPreviewUrl:'https://test.vercel.app/',qaStatus:'QA'})},verifyTarget:async()=>({sha:'a'.repeat(40)}),remote:async()=>{dispatches++;if(fail)throw Error('Dispatch failed');return {id:'job'};}});
 return {env,context,store,secrets,service,request:(id,extra={})=>service.request(id,{confirm:true,revision:1,version:'mission-'+id,sourceHash:'source',previewUrl:'https://test.vercel.app/',...extra},'reviewer'),at:date=>clock=Date.parse(date),disable:()=>enabled=false,unapprove:()=>approved=false,fail:()=>fail=true,dispatches:()=>dispatches,credential:slot=>({slot,token:secrets.data.get('customer-job-v1:'+slot)?.token})};
}
test('monthly rollover preserves all old jobs and reopens only period allowance',async()=>{
 const f=await fixture();await f.request('1');await f.request('2');
 assert.equal((await f.service.allowance()).remaining,0);
 const old=structuredClone(f.store.data.get('customer-job-v1:1'));
 f.at('2027-01-01T00:00:00Z');const summary=await f.service.allowance();
 assert.equal(summary.remaining,2);assert.equal(summary.lifetimeReserved,2);assert.equal(summary.resetsAt,'2027-02-01T00:00:00.000Z');
 await f.request('3');assert.equal((await f.service.allowance()).reserved,1);
 assert.deepEqual(f.store.data.get('customer-job-v1:1'),old);
 assert.equal(f.store.data.get('customer-job-v1:3').allowance.startsAt,'2027-01-01T00:00:00.000Z');
});
test('changing the cap or trial/paid state never resets current-month attempts',async()=>{
 const f=await fixture();f.context.license.isEvaluation=true;await f.request('1');
 f.context.license.isEvaluation=false;assert.equal((await f.service.allowance()).remaining,1);await f.request('2');
 f.env.READYCHECK_CUSTOMER_LICENSED_RUNS='1';assert.equal((await f.service.allowance()).remaining,0);
 await assert.rejects(f.service.authorize(f.credential(2)),/revoked/);
 f.env.READYCHECK_CUSTOMER_LICENSED_RUNS='3';assert.equal((await f.service.allowance()).remaining,1);
});
test('trial and ambiguous-license allowances never renew',async()=>{
 for(const trial of [true,undefined]){const f=await fixture();f.context.license.isEvaluation=trial;await f.request('1');f.at('2027-01-01T00:00:00Z');const s=await f.service.allowance();assert.equal(s.period,'LIFETIME');assert.equal(s.remaining,0);}
});
test('late in-flight authorization retains original month but still checks license',async()=>{
 const f=await fixture();await f.request('1');await f.request('2');f.at('2027-01-01T00:01:00Z');await f.request('3');
 assert.equal((await f.service.authorize(f.credential(2))).authorized,true);
 assert.equal((await f.service.allowance()).reserved,1);
 f.context.license.active=false;await assert.rejects(f.service.admit(f.credential(2)),/revoked/);
});
test('period rollover never bypasses expiry or approval or execution disable',async()=>{
 const f=await fixture();await f.request('1');f.at('2027-01-01T00:14:00Z');await assert.rejects(f.service.authorize(f.credential(1)),/expired/);
 for(const change of ['disable','unapprove']){const x=await fixture();x.at('2027-01-01T00:01:00Z');x[change]();await assert.rejects(x.request('1'),/paused|approval/);assert.equal(x.dispatches(),0);assert.equal((await x.service.allowance()).lifetimeReserved,0);}
});
test('concurrent last-slot requests reserve and dispatch once',async()=>{
 const f=await fixture();f.env.READYCHECK_CUSTOMER_LICENSED_RUNS='1';const result=await Promise.allSettled([f.request('1'),f.request('2')]);assert.equal(result.filter(r=>r.status==='fulfilled').length,1);assert.equal(f.dispatches(),1);assert.equal((await f.service.allowance()).remaining,0);
});
test('failed dispatch and forged client period cannot refund or renew allowance',async()=>{
 const f=await fixture();f.fail();await assert.rejects(f.request('1'),/Dispatch failed/);
 assert.equal((await f.service.allowance()).reserved,1);f.env.READYCHECK_CUSTOMER_LICENSED_RUNS='1';
 await assert.rejects(f.request('2',{period:'2027-01',runLimit:99,license:{active:true}}),/No runs are left/);
});
test('same mission/build is not retried in a new period',async()=>{
 const f=await fixture();await f.request('1');f.at('2027-01-01T00:00:00Z');await assert.rejects(f.request('1'),/duplicate/);assert.equal(f.dispatches(),1);
});
test('legacy and trial attempts in the same month count toward the monthly plan',async()=>{
 const f=await fixture();f.env.READYCHECK_CUSTOMER_ALLOWANCE_PERIOD='LIFETIME';await f.request('1');
 delete f.store.data.get('customer-job-v1:1').allowance;
 f.env.READYCHECK_CUSTOMER_ALLOWANCE_PERIOD='UTC_MONTH';assert.equal((await f.service.allowance()).reserved,1);
});
test('calendar windows handle leap years, UTC offsets and December rollover',()=>{
 const p={period:'UTC_MONTH'};
 assert.equal(allowanceWindow(p,Date.parse('2028-02-29T23:59:59Z')).resetsAt,'2028-03-01T00:00:00.000Z');
 assert.equal(allowanceWindow(p,Date.parse('2027-01-01T01:00:00+02:00')).startsAt,'2026-12-01T00:00:00.000Z');
 assert.throws(()=>allowanceWindow(p,NaN),/clock/);
});
test('invalid policy fails closed; manual map remains lifetime',async()=>{
 const f=await fixture();f.env.READYCHECK_CUSTOMER_ALLOWANCE_PERIOD='MONTHLY';assert.equal((await f.service.allowance()).remaining,0);
 f.env.READYCHECK_CUSTOMER_ALLOWANCE_PERIOD='UTC_MONTH';f.env.READYCHECK_CUSTOMER_ACCESS_MODE='MANUAL';f.env.READYCHECK_CUSTOMER_RUN_LIMITS='{"site":2}';assert.equal((await f.service.allowance()).period,'LIFETIME');
});
test('old history does not block a new month and undated jobs are counted',()=>{
 const p={limit:2,period:'UTC_MONTH'},at=Date.parse('2027-01-01T00:00:00Z');
 assert.equal(periodAllowance(p,[{slot:1}],false,at).remaining,1);
 const history=Array.from({length:100},(_,i)=>({slot:i+1,startedAt:'2026-12-01T00:00:00Z'}));
 const s=periodAllowance(p,history,false,at);assert.equal(s.remaining,2);assert.equal(s.historyLimitReached,undefined);assert.equal(s.reserved,0);assert.equal(s.lifetimeReserved,100);
});

test('cancellation pending period-end follows active license, then denies without deleting evidence',async()=>{
 const f=await fixture();f.context.license.subscriptionEndDate='2027-01-01T00:00:00.000Z';
 await f.request('1');const job=await f.service.admit(f.credential(1));
 const result={jobId:job.id,missionVersion:job.mission.version,build:job.deployment.sha,mode:'BROWSER_AGENT',provenance:'SONNET',verdict:'PASSED',reason:'offline fixture',evidence:['saved fixture'],integrity:true};
 await f.service.complete({...f.credential(1),result});
 const snapshot=structuredClone([...f.store.data]);f.context.license.active=false;
 assert.equal((await f.service.allowance()).remaining,0);await assert.rejects(f.request('2'),/No runs are left/);
 assert.equal((await f.service.status('1'))[0].result.verdict,'PASSED');
 assert.deepEqual([...f.store.data],snapshot);
});
test('reactivation in same month preserves usage; annual licenses still use monthly service windows',async()=>{
 const f=await fixture();f.context.license.billingPeriod='ANNUAL';await f.request('1');
 f.context.license.active=false;assert.equal((await f.service.allowance()).remaining,0);
 f.context.license.active=true;assert.equal((await f.service.allowance()).remaining,1);
 f.at('2027-01-01T00:01:00Z');assert.equal((await f.service.allowance()).remaining,2);assert.equal((await f.service.allowance()).lifetimeReserved,1);
});
test('suspension during execution makes late evidence inconclusive and keeps the reservation',async()=>{
 const f=await fixture();await f.request('1');const job=await f.service.admit(f.credential(1));f.context.license.active=false;
 const result=await f.service.complete({...f.credential(1),result:{jobId:job.id,missionVersion:job.mission.version,build:job.deployment.sha,mode:'BROWSER_AGENT',provenance:'SONNET',verdict:'PASSED',reason:'offline fixture',evidence:['partial fixture'],integrity:true}});
 assert.equal(result.verdict,'INCONCLUSIVE');assert.match(result.reason,/revoked/);assert.equal((await f.service.allowance()).lifetimeReserved,1);
});
test('renewal cannot reactivate an inactive license, and losing evaluation metadata cannot grant monthly access',async()=>{
 const f=await fixture();await f.request('1');f.context.license.active=false;f.at('2027-01-01T00:00:00Z');
 await assert.rejects(f.request('2'),/No runs are left/);f.context.license.active=true;delete f.context.license.isEvaluation;
 assert.equal((await f.service.allowance()).period,'LIFETIME');assert.equal((await f.service.allowance()).remaining,0);
});
