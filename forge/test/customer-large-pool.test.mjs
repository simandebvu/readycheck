import test from 'node:test';import assert from 'node:assert/strict';
import {createCustomerAdmission} from '../src/customer/admission.mjs';
import {customerRunLimit} from '../src/customer/entitlement.mjs';
import {installationRunLimit} from '../src/customer/allowance.mjs';
test('125-run monthly pool admits beyond 100; upgrade, downgrade, rollover preserve history',async()=>{
 const data=new Map([['hosted-setup-v1:ONE:1',{operation:'CONNECT'}]]),secrets=new Map();
 const adapter=map=>({get:async k=>map.get(k),create:async(k,v)=>{if(map.has(k))throw Error('Collision');map.set(k,v);}});
 let limit=125,enabled=true,approved=true,clock=Date.parse('2026-12-07T00:00:00Z'),dispatches=0;
 const service=createCustomerAdmission({store:adapter(data),secrets:adapter(secrets),now:()=>clock,enabled:()=>enabled,runPolicy:async()=>({limit,period:'UTC_MONTH'}),review:{load:async id=>({status:approved?'APPROVED':'DRAFT',canEdit:true,revision:1,sourceHash:'s',issue:{projectKey:'ONE',status:'QA'},current:{actor:'reviewer',executionMode:'BROWSER_AGENT',at:new Date(clock).toISOString(),mission:{version:id,questions:[]}}})},projectConfig:{get:async()=>({qaStatus:'QA',defaultPreviewUrl:'https://test.vercel.app/'})},verifyTarget:async()=>({sha:'a'.repeat(40)}),remote:async()=>{dispatches++;return {id:'job'};}});
 const request=id=>service.request(String(id),{confirm:true,revision:1,version:String(id),sourceHash:'s',previewUrl:'https://test.vercel.app/'},'reviewer');
 for(let i=1;i<=125;i++)await request(i);
 assert.equal(dispatches,125);await assert.rejects(request(126),/No runs are left/);
 const original=structuredClone(data.get('customer-job-v1:1'));
 limit=255;assert.equal((await service.allowance()).remaining,130);await request(126);
 limit=100;assert.equal((await service.allowance()).remaining,0);
 await assert.rejects(service.authorize({slot:126,token:secrets.get('customer-job-v1:126').token}),/revoked/);
 clock=Date.parse('2027-01-01T00:00:00Z');assert.equal((await service.allowance()).remaining,100);
 assert.deepEqual(data.get('customer-job-v1:1'),original);
 enabled=false;await assert.rejects(request(127),/paused/);enabled=true;approved=false;await assert.rejects(request(127),/approval/);
 assert.equal(dispatches,126);
});
test('all configured cap readers accept bounded large pools and still default to zero',()=>{
 const ctx={installationAri:{installationId:'site'},environmentType:'PRODUCTION',license:{active:true,isEvaluation:false}};
 for(const n of [0,100,125,255,7082,10000]){
  assert.equal(customerRunLimit({READYCHECK_CUSTOMER_ACCESS_MODE:'MARKETPLACE',READYCHECK_CUSTOMER_LICENSED_RUNS:String(n)},ctx),n);
  assert.equal(installationRunLimit(JSON.stringify({site:n}),'site'),n);
 }
 for(const n of [-1,10001,1.5])assert.equal(installationRunLimit(JSON.stringify({site:n}),'site'),0);
});
