import test from 'node:test';import assert from 'node:assert/strict';
import {createGlobalBudget,budgetConfiguration} from '../../forge/src/execution/global-budget.mjs';
import {createGloballyBoundExecutor} from './global-gate.mjs';
import {createApprovedExecutor} from './executor.mjs';
import {createGateway,signature} from '../../forge/src/execution/transport.mjs';
import {fixture} from '../../forge/test/execution-fixture.mjs';
import {readFileSync} from 'node:fs';
function setup(cap=1){let time=1000;const data=new Map(),policy={enabled:true,maxRuns:cap,maxRequests:4,siteIds:['site-a','site-b']};const store={get:async k=>structuredClone(data.get(k)),create:async(k,v)=>{if(data.has(k))throw Error('Atomic collision');data.set(k,structuredClone(v));}};const make=()=>createGlobalBudget({store,configuration:()=>policy,now:()=>time});return {data,policy,store,make,budget:make(),advance:ms=>time+=ms};}
const job=(siteId='site-a',id='a')=>({siteId,jobId:id.repeat(64),missionVersion:'c'.repeat(64),approvalRevision:2,build:'d'.repeat(40)});
const leaseInput=l=>({slot:l.slot,token:l.token,siteId:l.siteId,jobId:l.jobId});
test('two judge slots extend nine historical reservations without resetting them',async()=>{
 const f=setup(9);
 for(let i=1;i<=9;i++)await f.budget.claim(job('site-a',i.toString(16)));
 const history=structuredClone([...f.data]);f.policy.maxRuns=11;
 await f.make().claim(job('site-a','a'));await f.make().claim(job('site-a','b'));
 await assert.rejects(f.make().claim(job('site-a','c')),/cap/);
 for(const [k,v] of history)assert.deepEqual(f.data.get(k),v);
 assert.equal((await f.make().status()).reserved,11);
});
test('campaign expiry denies new claims and outstanding model permits',async()=>{
 const f=setup(2);f.policy.expiresAt=2000;const lease=leaseInput(await f.budget.claim(job()));
 f.advance(1000);await assert.rejects(f.budget.request({...lease,request:1}),/expired/);
 await assert.rejects(f.budget.claim(job('site-a','b')),/expired/);
 assert.equal((await f.budget.status()).enabled,false);assert.equal(f.data.size,1);
});
test('disabled and invalid global budgets deny reservations',async()=>{for(const change of [{enabled:false},{maxRuns:0},{maxRuns:91},{maxRuns:NaN},{maxRequests:8}]){const f=setup();Object.assign(f.policy,change);await assert.rejects(f.budget.claim(job()),/disabled/);assert.equal(f.data.size,0);assert.equal((await f.budget.status()).enabled,false);}});
test('one global lifetime slot spans sites and persists across worker restarts',async()=>{const f=setup();await f.budget.claim(job());await assert.rejects(f.make().claim(job('site-b','b')),/cap/);await assert.rejects(f.make().claim(job()),/already/);f.advance(86400000);await assert.rejects(f.make().claim(job('site-b','b')),/cap/);assert.equal((await f.make().status()).reserved,1);});
test('concurrent sites cannot oversubscribe an atomic slot',async()=>{const f=setup();const r=await Promise.allSettled(Array.from({length:20},(_,i)=>f.make().claim(job(i%2?'site-a':'site-b',i%2?'a':'b'))));assert.equal(r.filter(x=>x.status==='fulfilled').length,1);assert.equal((await f.budget.status()).reserved,1);});
test('model request permits are one-use, capped at four and never refunded',async()=>{const f=setup(),l=leaseInput(await f.budget.claim(job()));const race=await Promise.allSettled([f.budget.request({...l,request:1}),f.budget.request({...l,request:1})]);assert.equal(race.filter(x=>x.status==='fulfilled').length,1);for(let request=2;request<=4;request++)await f.make().request({...l,request});await assert.rejects(f.budget.request({...l,request:5}),/cap/);await assert.rejects(f.budget.request({...l,request:1}),/collision/);});
test('kill switch, removed site, lease expiry and tampered credentials deny requests',async()=>{for(const reason of ['kill','site','expiry','token','job','slot']){const f=setup(),l=leaseInput(await f.budget.claim(job()));if(reason==='kill')f.policy.enabled=false;if(reason==='site')f.policy.siteIds=[];if(reason==='expiry')f.advance(600000);if(reason==='token')l.token='wrong';if(reason==='job')l.jobId='b'.repeat(64);if(reason==='slot')l.slot=2;await assert.rejects(f.budget.request({...l,request:1}));assert.equal(f.data.size,1);}});
test('storage failures and unknown sites fail closed',async()=>{const f=setup();await assert.rejects(f.budget.claim(job('unknown')),/Invalid/);const b=createGlobalBudget({configuration:()=>f.policy,store:{get:async()=>{throw Error('offline')},create:async()=>assert.fail('write')}});await assert.rejects(b.claim(job()),/offline/);});
test('budget gateway requires signed requests and exposes no execution or refund operation',async()=>{const f=setup(),secret='s'.repeat(40);const gateway=createGateway({service:f.budget,secret,actions:['claim','authorize','request','status'],now:()=>1000});const send=async(action,signed)=>{const body=JSON.stringify({action,...job()}),stamp='0000000001000';return gateway({method:'POST',body,headers:signed?{'x-readycheck-time':stamp,'x-readycheck-signature':signature(secret,stamp,body)}:{}})};assert.equal((await send('claim',false)).statusCode,401);assert.equal((await send('complete',true)).statusCode,400);assert.equal((await send('claim',true)).statusCode,200);});
test('Jira approval must exist before any global slot is consumed',async()=>{const f=setup();let started=0;const execute=createGloballyBoundExecutor({siteId:'site-a',call:async()=>{throw Error('Approve in Jira')},globalCall:(a,i)=>f.budget[a](i),makeExecutor:()=>{started++;}});await assert.rejects(execute({slot:1,token:'test'}),/Approve/);assert.equal(f.data.size,0);assert.equal(started,0);});
test('actual executor and recorded decisions traverse Jira and global gates without inference',async()=>{
 const f=setup(),jira=await fixture();const trace=JSON.parse(readFileSync(new URL('./fixtures/recorded/verified-filter-clear-live-trace.json',import.meta.url)));let state=0,decisions=0;const observations=trace.result.observations;
 const before=await jira.review.load('100');await jira.review.save('100',{revision:before.revision,sourceHash:before.sourceHash,draft:{criteria:trace.missionCriteria,questions:[]}},'judge');const draft=await jira.review.load('100');await jira.review.approve('100',{revision:draft.revision,sourceHash:draft.sourceHash,version:draft.current.mission.version,confirm:true},'judge');const j=await jira.claim();
 const browser={open:async()=>{},observe:async id=>({...observations[state],id}),act:async()=>{state++},close:async()=>{}};
 const provider={kind:'RECORDED',async decide(){decisions++;if(decisions<=2)return {action:'click',target:decisions===1?'c1':'c2',value:'',reason:'Recorded decision',outcomes:[]};return {action:'finish',target:'',value:'',reason:'Recorded response only',outcomes:trace.missionCriteria.map((_,criterion)=>({criterion,status:'PASSED',observation:criterion<4?0:criterion-3,quote:['Trail Backpack','Camp Mug','Rain Jacket','3 products','2 products','3 products'][criterion]}))}}};
 const receipt={synthetic:true,reset:'fresh-browser-context',origin:new URL(j.deployment.url).origin,fixtureHash:'stable'};
 const execute=createGloballyBoundExecutor({siteId:'site-a',call:(a,i)=>jira.service[a](i),globalCall:(a,i)=>f.budget[a](i),makeExecutor:({call,wrapProvider})=>createApprovedExecutor({call,verify:async()=>receipt,browserFactory:async()=>browser,providerFactory:()=>wrapProvider(provider)})});
 const result=await execute(j);assert.equal(result.verdict,'PASSED');assert.equal(result.provenance,'RECORDED_RESPONSES');assert.equal(decisions,3);assert.equal(state,2);assert.equal(f.data.size,4);
 // Never submit offline replay as live evidence. Existing worker rejects this provenance.
});
test('approval revoked between reservation and inference blocks provider',async()=>{const f=setup(),jira=await fixture(),j=await jira.claim();let calls=0;const execute=createGloballyBoundExecutor({siteId:'site-a',call:(a,i)=>jira.service[a](i),globalCall:async(a,i)=>{const r=await f.budget[a](i);if(a==='request')await jira.save();return r;},makeExecutor:({wrapProvider})=>async()=>wrapProvider({kind:'RECORDED',decide:async()=>{calls++;}}).decide({})});await assert.rejects(execute(j),/Approve|Approval/);assert.equal(calls,0);assert.equal(f.data.size,2);});
test('a provider error spends its request and never retries',async()=>{const f=setup(),jira=await fixture(),j=await jira.claim();let calls=0;const execute=createGloballyBoundExecutor({siteId:'site-a',call:(a,i)=>jira.service[a](i),globalCall:(a,i)=>f.budget[a](i),makeExecutor:({wrapProvider})=>async()=>wrapProvider({kind:'RECORDED',decide:async()=>{calls++;throw Error('timeout')}}).decide({})});await assert.rejects(execute(j),/timeout/);assert.equal(calls,1);assert.equal(f.data.size,2);await assert.rejects(execute(j),/already/);});
test('global gate allows at most four provider attempts even if a caller asks for five',async()=>{const f=setup(),jira=await fixture(),j=await jira.claim();let calls=0;const execute=createGloballyBoundExecutor({siteId:'site-a',call:(a,i)=>jira.service[a](i),globalCall:(a,i)=>f.budget[a](i),makeExecutor:({wrapProvider})=>async()=>{const provider=wrapProvider({kind:'RECORDED',decide:async()=>{calls++;return {}}});for(let n=0;n<5;n++)await provider.decide({});}});await assert.rejects(execute(j),/cap/);assert.equal(calls,4);assert.equal(f.data.size,5);});

test('only the canonical Forge installation can enable the central ledger',()=>{const env={READYCHECK_GLOBAL_ENABLED:'true',READYCHECK_GLOBAL_INSTALLATION_ID:'canonical',READYCHECK_GLOBAL_MAX_RUNS:'1',READYCHECK_GLOBAL_SITE_IDS:'site-a'};assert.equal(budgetConfiguration(env,'canonical').enabled,true);assert.equal(budgetConfiguration(env,'other-install').enabled,false);assert.equal(budgetConfiguration({...env,READYCHECK_GLOBAL_INSTALLATION_ID:''},'').enabled,false);});

test('customer installation enrollment requires a separate operator switch and shares the same cap',async()=>{
 const f=setup(1),siteId='11111111-1111-1111-1111-111111111111';
 await assert.rejects(f.budget.claim(job(siteId)),/Invalid/);
 f.policy.allowCustomerInstallations=true;
 // The switch alone admits no unlisted site: the limits for unlisted sites default to closed.
 await assert.rejects(f.budget.claim(job(siteId)),/Invalid/);assert.equal(f.data.size,0);
 Object.assign(f.policy,{siteMaxRuns:3,maxSites:5,reservedSlots:0});await f.budget.claim(job(siteId));
 await assert.rejects(f.budget.claim(job('22222222-2222-2222-2222-222222222222','b')),/cap/);
 assert.equal((await f.budget.status()).reserved,1);
});

// Sites outside the allow-list ("unlisted sites"): runs per site, number of sites, and slots kept back for listed sites.
const U=n=>`${String(n).padStart(8,'0')}-1111-4111-8111-111111111111`;
const uj=(siteId,n)=>({...job(siteId),jobId:n.toString(16).padStart(64,'0')});
const open=(cap,over={})=>{const f=setup(cap);Object.assign(f.policy,{allowCustomerInstallations:true,siteMaxRuns:3,maxSites:3,reservedSlots:0,...over});return f;};
const state=async(f,siteId)=>(await f.budget.status({siteId})).state;
test('an unlisted site holds at most its own lifetime runs, and status says SITE_FULL before anything is reserved',async()=>{
 const f=open(10);
 for(let i=1;i<=3;i++){assert.equal(await state(f,U(1)),'OK');await f.budget.claim(uj(U(1),i));}
 assert.deepEqual(await f.budget.status({siteId:U(1)}),{enabled:true,reserved:3,remaining:7,maxRequestsPerRun:4,state:'SITE_FULL',expiresAt:null,siteRemaining:0});
 await assert.rejects(f.make().claim(uj(U(1),4)),/cap reached for this site/);
 f.advance(400*86400000);await assert.rejects(f.make().claim(uj(U(1),5)),/cap reached for this site/);
 assert.equal(f.data.size,3);assert.equal(await state(f,U(2)),'OK');await f.budget.claim(uj(U(2),6));
 f.policy.siteMaxRuns=1;assert.equal(await state(f,U(2)),'SITE_FULL');
 // A full budget does not hide a site's own limit, and an allow-listed site is never limited per site.
 const g=open(3);for(let i=1;i<=3;i++)await g.budget.claim(uj(U(1),i));
 assert.equal(await state(g,U(1)),'SITE_FULL');assert.equal(await state(g,U(2)),'FULL');assert.equal(await state(g,'site-a'),'FULL');
 const h=open(10,{siteMaxRuns:1});for(let i=1;i<=5;i++)await h.budget.claim(uj('site-a',i));assert.equal(await state(h,'site-a'),'OK');
});
test('only a bounded number of distinct unlisted sites ever hold a slot; a site already in may continue',async()=>{
 const f=open(20,{maxSites:2});
 await f.budget.claim(uj(U(1),1));await f.budget.claim(uj(U(2),2));
 assert.equal(await state(f,U(3)),'SITES_FULL');await assert.rejects(f.budget.claim(uj(U(3),3)),/cap reached for new sites/);
 assert.equal(await state(f,U(1)),'OK');await f.budget.claim(uj(U(1),4));
 // Allow-listed sites do not count as one of the sites and are not held back by the limit.
 await f.budget.claim(uj('site-a',5));await f.budget.claim(uj('site-b',6));assert.equal(await state(f,'site-a'),'OK');
 assert.equal(await state(f,U(3)),'SITES_FULL');assert.equal(f.data.size,5);
 f.policy.maxSites=3;assert.equal(await state(f,U(3)),'OK');
});
test('reserved slots are kept for allow-listed sites',async()=>{
 const f=open(5,{reservedSlots:2,maxSites:5});
 for(let i=1;i<=3;i++){assert.equal((await f.budget.status({siteId:U(i)})).siteRemaining,3-i+1);await f.budget.claim(uj(U(i),i));}
 assert.deepEqual(await f.budget.status({siteId:U(4)}),{enabled:true,reserved:3,remaining:2,maxRequestsPerRun:4,state:'RESERVED',expiresAt:null,siteRemaining:0});
 assert.equal(await state(f,U(1)),'RESERVED');await assert.rejects(f.budget.claim(uj(U(1),4)),/remaining slots are reserved/);
 assert.deepEqual(await f.budget.status({siteId:'site-a'}),{enabled:true,reserved:3,remaining:2,maxRequestsPerRun:4,state:'OK',expiresAt:null});
 await f.budget.claim(uj('site-a',5));await f.budget.claim(uj('site-b',6));
 await assert.rejects(f.budget.claim(uj('site-a',7)),/^Error: Global judge run cap reached\.$/);
 assert.equal(await state(f,'site-a'),'FULL');assert.equal(await state(f,U(4)),'FULL');assert.equal(f.data.size,5);
});
test('parallel claims from many unlisted sites cannot pass the site count, the reserve or a site\'s own limit',async()=>{
 // Every claimant retries after losing a slot race, as a later request would; the limits must still hold.
 const drive=async(f,jobs)=>{await Promise.all(jobs.map(async j=>{for(let n=0;n<40;n++){try{await f.make().claim(j);return;}catch(e){if(!/collision/.test(e.message))return;}}}));return [...f.data.values()];};
 let f=open(30,{maxSites:3,siteMaxRuns:1}),held=await drive(f,Array.from({length:25},(_,i)=>uj(U(i+1),i+1)));
 assert.equal(held.length,3);assert.equal(new Set(held.map(j=>j.siteId)).size,3);
 f=open(10,{maxSites:50,siteMaxRuns:1,reservedSlots:4});held=await drive(f,Array.from({length:25},(_,i)=>uj(U(i+1),i+1)));
 assert.equal(held.length,6);assert.equal((await f.budget.status()).remaining,4);
 await f.budget.claim(uj('site-a',90));assert.equal((await f.budget.status()).reserved,7);
 f=open(30,{maxSites:2,siteMaxRuns:3});held=await drive(f,Array.from({length:24},(_,i)=>uj(U(i%4+1),i+1)));
 assert.equal(new Set(held.map(j=>j.siteId)).size,2);assert.equal(held.length,6);
 for(const site of new Set(held.map(j=>j.siteId)))assert.equal(held.filter(j=>j.siteId===site).length,3);
 // Unlisted sites racing listed ones: the listed sites still get the reserved slots.
 f=open(6,{maxSites:50,reservedSlots:2});held=await drive(f,[...Array.from({length:20},(_,i)=>uj(U(i+1),i+1)),...Array.from({length:6},(_,i)=>uj('site-a',100+i))]);
 assert.equal(held.length,6);assert.ok(held.filter(j=>j.siteId!=='site-a').length<=4);
});
test('missing, zero or invalid limits shut unlisted sites out and leave allow-listed sites alone',async()=>{
 const ok={siteMaxRuns:3,maxSites:3,reservedSlots:0};
 for(const bad of [{siteMaxRuns:undefined},{maxSites:undefined},{reservedSlots:undefined},{maxSites:0},{siteMaxRuns:0},{siteMaxRuns:21},{maxSites:51},{reservedSlots:91},{reservedSlots:-1},{siteMaxRuns:NaN},{maxSites:NaN},{reservedSlots:NaN},{siteMaxRuns:'3'},{maxSites:1.5}]){
  const f=open(5,{...ok,...bad});
  assert.equal(await state(f,U(1)),'SITE_NOT_ALLOWED',JSON.stringify(bad));await assert.rejects(f.budget.claim(job(U(1))),/Invalid/);assert.equal(f.data.size,0);
  assert.deepEqual(await f.budget.status({siteId:'site-a'}),{enabled:true,reserved:0,remaining:5,maxRequestsPerRun:4,state:'OK',expiresAt:null});
  const lease=leaseInput(await f.budget.claim(job()));assert.equal((await f.budget.request({...lease,request:1})).authorized,true);
 }
 // Closing the door later also stops a run an unlisted site already started.
 const f=open(5),lease=leaseInput(await f.budget.claim(job(U(1))));f.policy.maxSites=0;
 await assert.rejects(f.budget.request({...lease,request:1}),/invalid or expired/);
});
test('with customer installations off the new limits change nothing',async()=>{
 const f=setup(2);Object.assign(f.policy,{siteMaxRuns:1,maxSites:1,reservedSlots:2});
 assert.deepEqual(await f.budget.status({siteId:'site-a'}),{enabled:true,reserved:0,remaining:2,maxRequestsPerRun:4,state:'OK',expiresAt:null});
 await f.budget.claim(job('site-a','a'));await f.budget.claim(job('site-a','b'));
 await assert.rejects(f.budget.claim(job('site-b','c')),/^Error: Global judge run cap reached\.$/);
 assert.equal(await state(f,U(1)),'SITE_NOT_ALLOWED');await assert.rejects(f.budget.claim(job(U(1),'d')),/Invalid/);
});
test('the limits for unlisted sites come from three settings, with closed defaults',()=>{
 const base={READYCHECK_GLOBAL_ENABLED:'true',READYCHECK_GLOBAL_INSTALLATION_ID:'canonical',READYCHECK_GLOBAL_MAX_RUNS:'10',READYCHECK_GLOBAL_SITE_IDS:'site-a',READYCHECK_CUSTOMER_GLOBAL_ENABLED:'true'};
 const read=over=>{const {siteMaxRuns,maxSites,reservedSlots}=budgetConfiguration({...base,...over},'canonical');return [siteMaxRuns,maxSites,reservedSlots];};
 assert.deepEqual(read({}),[3,0,0]);
 assert.deepEqual(read({READYCHECK_GLOBAL_SITE_MAX_RUNS:'3',READYCHECK_GLOBAL_MAX_SITES:'3',READYCHECK_GLOBAL_RESERVED_SLOTS:'2'}),[3,3,2]);
 assert.deepEqual(read({READYCHECK_GLOBAL_SITE_MAX_RUNS:'20',READYCHECK_GLOBAL_MAX_SITES:'50',READYCHECK_GLOBAL_RESERVED_SLOTS:'90'}),[20,50,90]);
 for(const bad of ['','abc','-1','1.5','03','1e1',' 3','999'])assert.deepEqual(read({READYCHECK_GLOBAL_SITE_MAX_RUNS:bad,READYCHECK_GLOBAL_MAX_SITES:bad,READYCHECK_GLOBAL_RESERVED_SLOTS:bad}).map(Number.isNaN),[true,true,true],bad);
 const rest=({siteMaxRuns,maxSites,reservedSlots,...r})=>r;
 assert.deepEqual(rest(budgetConfiguration(base,'canonical')),{enabled:true,maxRuns:10,maxRequests:4,allowCustomerInstallations:true,siteIds:['site-a']});
});
test('defaults and bad settings deny unlisted sites end to end; the documented settings admit them',async()=>{
 const base={READYCHECK_GLOBAL_ENABLED:'true',READYCHECK_GLOBAL_INSTALLATION_ID:'canonical',READYCHECK_GLOBAL_MAX_RUNS:'10',READYCHECK_GLOBAL_SITE_IDS:'site-a',READYCHECK_CUSTOMER_GLOBAL_ENABLED:'true'};
 const make=env=>{const data=new Map();return createGlobalBudget({store:{get:async k=>data.get(k),create:async(k,v)=>{if(data.has(k))throw Error('Atomic collision');data.set(k,v);}},configuration:()=>budgetConfiguration(env,'canonical'),now:()=>1000});};
 for(const env of [base,{...base,READYCHECK_GLOBAL_MAX_SITES:'0'},{...base,READYCHECK_GLOBAL_MAX_SITES:'3',READYCHECK_GLOBAL_SITE_MAX_RUNS:'21'},{...base,READYCHECK_GLOBAL_MAX_SITES:'3',READYCHECK_GLOBAL_RESERVED_SLOTS:'91'},{...base,READYCHECK_GLOBAL_MAX_SITES:'many'}]){
  const b=make(env);assert.equal((await b.status({siteId:U(1)})).state,'SITE_NOT_ALLOWED');await assert.rejects(b.claim(job(U(1))),/Invalid/);
  assert.equal((await b.status({siteId:'site-a'})).state,'OK');await b.claim(job('site-a'));
 }
 const b=make({...base,READYCHECK_GLOBAL_MAX_SITES:'3',READYCHECK_GLOBAL_RESERVED_SLOTS:'2'});
 for(let s=1;s<=3;s++)for(let i=1;i<=3;i++){if(s===3&&i===3)break;await b.claim(uj(U(s),s*10+i));}
 assert.equal((await b.status({siteId:U(3)})).state,'RESERVED');assert.equal((await b.status({siteId:U(1)})).state,'SITE_FULL');assert.equal((await b.status({siteId:U(4)})).state,'SITES_FULL');
 await b.claim(uj('site-a',98));await b.claim(uj('site-a',99));assert.equal((await b.status()).remaining,0);
});
test('the ceiling is 90 slots: 85 runs, 6 per new site, 10 new sites, 6 kept back for listed sites',async()=>{
 const f=open(85,{siteMaxRuns:6,maxSites:10,reservedSlots:6});let n=0;
 for(let s=1;s<=10;s++){for(let i=0;i<6;i++)await f.budget.claim(uj(U(s),++n));assert.equal(await state(f,U(s)),'SITE_FULL');}
 assert.equal(await state(f,U(11)),'SITES_FULL');await assert.rejects(f.budget.claim(uj(U(11),++n)),/new sites/);assert.equal(f.data.size,60);
 // Listed sites take the rest, up to the configured total and never past it.
 for(let i=0;i<25;i++)await f.budget.claim(uj('site-a',++n));
 assert.deepEqual((({reserved,remaining,state})=>({reserved,remaining,state}))(await f.budget.status({siteId:'site-a'})),{reserved:85,remaining:0,state:'FULL'});
 await assert.rejects(f.budget.claim(uj('site-a',++n)),/^Error: Global judge run cap reached\.$/);
 f.policy.maxRuns=90;for(let i=0;i<5;i++)await f.budget.claim(uj('site-b',++n));assert.equal((await f.budget.status()).reserved,90);
 await assert.rejects(f.budget.claim(uj('site-b',++n)),/cap reached/);
 f.policy.maxRuns=91;await assert.rejects(f.budget.claim(uj('site-b',++n)),/disabled/);assert.equal(f.data.size,90);
});
test('the reserve holds at the new sizes: new sites stop when only the kept-back slots are left',async()=>{
 const f=open(20,{siteMaxRuns:20,maxSites:10,reservedSlots:6});
 for(let i=1;i<=14;i++)await f.budget.claim(uj(U(1),i));
 assert.equal(await state(f,U(1)),'RESERVED');await assert.rejects(f.budget.claim(uj(U(1),15)),/reserved/);
 for(let i=0;i<6;i++)await f.budget.claim(uj('site-a',100+i));assert.equal((await f.budget.status()).remaining,0);
});
