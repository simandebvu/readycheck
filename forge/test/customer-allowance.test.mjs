import test from 'node:test';import assert from 'node:assert/strict';
import {customerRunLimit} from '../src/customer/entitlement.mjs';
import {installationRunLimit} from '../src/customer/allowance.mjs';
import {createCustomerAdmission} from '../src/customer/admission.mjs';
const memory=()=>{const data=new Map();return {data,get:async k=>data.get(k),create:async(k,v)=>{if(data.has(k))throw Error('Collision');data.set(k,v);}};};
async function fixture(policy){const store=memory(),secrets=memory();let limit=1,enabled=true,approved=true,dispatches=0,fail=false;
for(const p of ['ONE','TWO'])await store.create(`hosted-setup-v1:${p}:1`,{operation:'CONNECT'});
const service=createCustomerAdmission({store,secrets,runLimit:()=>policy?customerRunLimit(policy.env,policy.context):limit,enabled:()=>enabled,review:{load:async id=>({status:approved?'APPROVED':'DRAFT',canEdit:true,revision:2,sourceHash:'source',issue:{projectKey:id==='1'?'ONE':'TWO',status:'QA'},current:{executionMode:'BROWSER_AGENT',at:new Date().toISOString(),actor:'reviewer',mission:{version:'mission-'+id,questions:[]}}})},projectConfig:{get:async()=>({defaultPreviewUrl:'https://test.vercel.app/',qaStatus:'QA'})},verifyTarget:async()=>({sha:'a'.repeat(40)}),remote:async()=>{dispatches++;if(fail)throw Error('Delivery unavailable');return {id:'job'};}});
return {service,secrets,request:(id='1',extra={})=>service.request(id,{confirm:true,revision:2,version:'mission-'+id,sourceHash:'source',previewUrl:'https://test.vercel.app/',...extra},'reviewer'),limit:v=>limit=v,disable:()=>enabled=false,unapprove:()=>approved=false,fail:()=>fail=true,dispatches:()=>dispatches};}
test('publisher map defaults closed',()=>{assert.equal(installationRunLimit('{"one":3}','one'),3);for(const raw of [undefined,'null','[]','bad','{"one":"3"}','{"one":-1}','{"one":10001}'])assert.equal(installationRunLimit(raw,'one'),0);assert.equal(installationRunLimit('{"one":3}','two'),0);});
test('all projects share allowance; payload cannot grant runs',async()=>{const f=await fixture();await f.request();await assert.rejects(f.request('2',{runLimit:100}),/No runs are left/);assert.equal(f.dispatches(),1);assert.equal((await f.service.allowance()).remaining,0);});
test('concurrent last-slot launches dispatch once',async()=>{const f=await fixture();const r=await Promise.allSettled([f.request('1'),f.request('2')]);assert.equal(r.filter(x=>x.status==='fulfilled').length,1);assert.equal(f.dispatches(),1);assert.equal((await f.service.allowance()).reserved,1);});
test('failed dispatch retains reservation',async()=>{const f=await fixture();f.fail();await assert.rejects(f.request(),/unavailable/);assert.equal((await f.service.allowance()).remaining,0);await assert.rejects(f.request('2'),/No runs are left/);});
test('disabled or unapproved consumes nothing',async()=>{for(const change of ['disable','unapprove']){const f=await fixture();f[change]();await assert.rejects(f.request(),/paused|approval/);assert.equal((await f.service.allowance()).reserved,0);assert.equal(f.dispatches(),0);}});
test('cap changes retain history and revoke pending authorization',async()=>{const f=await fixture();await f.request();f.limit(0);assert.equal((await f.service.allowance()).reserved,1);assert.equal((await f.service.allowance()).remaining,0);await assert.rejects(f.service.authorize({slot:1,token:f.secrets.data.get('customer-job-v1:1').token}),/revoked/);f.limit(2);assert.equal((await f.service.allowance()).remaining,1);});
test('installations isolated, no implicit grants',async()=>{const a=await fixture(),b=await fixture();await a.request();assert.equal((await b.service.allowance()).remaining,1);b.limit(undefined);await assert.rejects(b.request(),/No runs are left/);});

test('interrupted credential creation keeps usage and rejects missing token',async()=>{const f=await fixture();f.secrets.create=async()=>{throw Error('Secret unavailable');};await assert.rejects(f.request(),/Secret unavailable/);assert.equal((await f.service.allowance()).reserved,1);await assert.rejects(f.service.authorize({slot:1}),/credential/);assert.equal(f.dispatches(),0);});

const licensedPolicy=()=>({env:{READYCHECK_CUSTOMER_ACCESS_MODE:'MARKETPLACE',READYCHECK_CUSTOMER_TRIAL_RUNS:'1',READYCHECK_CUSTOMER_LICENSED_RUNS:'2'},context:{installationAri:{installationId:'site'},environmentType:'PRODUCTION',license:{active:true,isEvaluation:true}}});
test('trial exhaustion and paid conversion retain consumed reservation',async()=>{
 const p=licensedPolicy(),f=await fixture(p);await f.request();
 await assert.rejects(f.request('2',{license:{active:true,isEvaluation:false}}),/No runs are left/);
 p.context.license.isEvaluation=false;
 assert.equal((await f.service.allowance()).remaining,1);await f.request('2');
 assert.equal((await f.service.allowance()).reserved,2);assert.equal(f.dispatches(),2);
});
test('expired trial denies admission and authorization without losing history',async()=>{
 const p=licensedPolicy(),f=await fixture(p);await f.request();p.context.license.active=false;
 const input={slot:1,token:f.secrets.data.get('customer-job-v1:1').token};
 await assert.rejects(f.service.admit(input),/revoked/);
 await assert.rejects(f.service.authorize(input),/revoked/);
 await assert.rejects(f.request('2'),/No runs are left/);
 assert.equal((await f.service.allowance()).reserved,1);assert.equal(f.dispatches(),1);
});
test('eligible Marketplace trial still requires enablement and Jira approval',async()=>{
 for(const change of ['disable','unapprove']){const f=await fixture(licensedPolicy());f[change]();await assert.rejects(f.request(),/paused|approval/);assert.equal(f.dispatches(),0);assert.equal((await f.service.allowance()).reserved,0);}
});
