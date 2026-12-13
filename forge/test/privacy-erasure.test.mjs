import test from 'node:test';
import assert from 'node:assert/strict';
import {classify,eraseRecords} from '../src/privacy/records.mjs';
import {createCustomerHistory} from '../src/customer/history.mjs';
import {periodAllowance} from '../src/customer/allowance.mjs';
import {createReviewService} from '../src/review/service.mjs';
import {createProjectConfigService} from '../src/review/project-config.mjs';
import {createStaleTriggerService} from '../src/trigger/issue-updated.mjs';
const at='2026-12-07T12:00:00.000Z';
function fixture(){
 const map=new Map([
 ['review-v1:1:1',{actor:'person',mission:{criteria:['Private name']}}],
 ['customer-job-v1:1',{slot:1,id:'stable-id',jobKind:'CUSTOMER',issueId:'1',startedAt:at,mission:{title:'private'},approval:{actor:'person'},deployment:{url:'https://secret.vercel.app/'},allowance:{period:'UTC_MONTH',limit:10}}],
 ['customer-job-v1:1:result',{evidence:['private result']}],
 ['execution-v1:1',{slot:1,id:'legacy-id',startedAt:at,tokenHash:'secret',mission:{title:'private'}}],
 ['execution-v1:result:1',{evidence:['private legacy result']}],
 ['hosted-setup-v1:DEMO:1',{actor:'person',operation:'CONNECT'}],
 ['global-budget-v1:1',{request:4,reserved:0.25}]
 ]),secrets=new Map([['customer-job-v1:1',{token:'secret'}],['hosted-callback-v1:DEMO:1',{secret:'secret'}]]);
 const store={get:async k=>map.get(k),set:async(k,v)=>map.set(k,v),delete:async k=>map.delete(k),deleteSecret:async k=>secrets.delete(k),create:async(k,v)=>{if(map.has(k))throw Error('exists');map.set(k,v);}};
 return {map,secrets,store,records:()=>[...map].map(([key,value])=>({key,value}))};
}
test('erasure removes content and credentials without refunding slots/monthly usage or touching global records',async()=>{
 const f=fixture(),before=periodAllowance({period:'UTC_MONTH',limit:10},await createCustomerHistory(f.store).all(),false,at);
 await eraseRecords({records:f.records(),store:f.store,executionDisabled:true,hostedErased:true,confirm:'ERASE READYCHECK CONTENT',at});
 const jobs=await createCustomerHistory(f.store).all();
 assert.equal(jobs.length,1);assert.equal(jobs[0].id,'stable-id');assert.equal(jobs[0].slot,1);
 assert.deepEqual(periodAllowance({period:'UTC_MONTH',limit:10},jobs,false,at),before);
 assert.equal(f.secrets.size,0);assert.equal(f.map.has('review-v1:1:1'),false);
 assert.equal(f.map.has('execution-v1:result:1'),false);
 assert.deepEqual(f.map.get('global-budget-v1:1'),{request:4,reserved:0.25});
 assert.equal(JSON.stringify([...f.map]).includes('private'),false);
 assert.equal(f.map.get('privacy-erasure-v1').state,'ERASED');
});
test('missing consent, active execution or unconfirmed hosted cleanup leaves everything untouched',async()=>{
 for(const override of [{executionDisabled:false},{hostedErased:false},{confirm:'yes'}]){
 const f=fixture(),before=JSON.stringify([...f.map]);
 await assert.rejects(eraseRecords({records:f.records(),store:f.store,executionDisabled:true,hostedErased:true,confirm:'ERASE READYCHECK CONTENT',...override}));
 assert.equal(JSON.stringify([...f.map]),before);
 }
});
test('corrupt reservation is rejected before any mutation',async()=>{
 const f=fixture();f.map.set('customer-job-v1:1',{id:'x',slot:2});
 await assert.rejects(eraseRecords({records:f.records(),store:f.store,executionDisabled:true,hostedErased:true,confirm:'ERASE READYCHECK CONTENT'}),/Invalid reservation/);
 assert.equal(f.map.has('privacy-erasure-v1'),false);
});
test('failure retains blocking fence; explicit repeat completes without creating slots',async()=>{
 const f=fixture(),del=f.store.delete;let once=true;
 f.store.delete=async k=>{if(once){once=false;throw Error('storage outage');}return del(k);};
 const args={store:f.store,executionDisabled:true,hostedErased:true,confirm:'ERASE READYCHECK CONTENT'};
 await assert.rejects(eraseRecords({...args,records:f.records()}));
 assert.equal(f.map.get('privacy-erasure-v1').state,'ERASING');
 await eraseRecords({...args,records:f.records()});
 assert.equal(await createCustomerHistory(f.store).tail(),1);
});
test('privacy fence blocks new reviews, settings and stale-trigger writes without Jira reads',async()=>{
 const f=fixture();f.map.set('privacy-erasure-v1',{state:'ERASING'});let reads=0;
 const review=createReviewService({store:f.store,readIssue:async()=>{reads++;},canEdit:async()=>true});
 await assert.rejects(review.load('1'),/data removal/);
 const cfg=createProjectConfigService({store:f.store,canAdminister:async()=>true});
 await assert.rejects(cfg.save('DEMO',{},'person'),/data removal/);
 const trigger=createStaleTriggerService({store:f.store,readIssue:async()=>{reads++;}});
 assert.equal((await trigger.handleIssueUpdated({issue:{id:'1'}})).reason,'privacy_erasure');assert.equal(reads,0);
});
test('classification never treats global budgets or unrelated app records as erasable content',()=>{
 for(const k of ['global-v1:1','global-budget-v1:1','privacy-erasure-v1','anything'])assert.equal(classify(k),'PRESERVE');
});

import {createPrivacyService} from '../src/privacy/service.mjs';
test('administrative erasure requires current admin, exact installation, two-minute freeze, hosted proof and unchanged inventory',async()=>{
 const f=fixture();let admin=true,hosted=false,clock=Date.parse(at);
 const svc=createPrivacyService({store:f.store,list:f.records,canAdminister:async()=>admin,executionDisabled:()=>true,hostedErased:()=>hosted,installationId:'test-installation',now:()=>clock});
 admin=false;await assert.rejects(svc.inspect('user'),/administrator/);admin=true;
 await assert.rejects(svc.freeze('admin',{confirm:'yes'}),/confirmation/);
 let plan=await svc.freeze('admin',{confirm:'FREEZE test-installation'});
 await assert.rejects(svc.erase('admin',{confirm:'ERASE test-installation',digest:plan.digest}),/hosted cleanup/);
 assert.equal(plan.freezeElapsed,false);
 hosted=true;await assert.rejects(svc.erase('admin',{confirm:'ERASE test-installation',digest:plan.digest}),/two minutes/);
 clock+=120001;f.map.set('review-v1:2:1',{mission:{criteria:['new']}});
 await assert.rejects(svc.erase('admin',{confirm:'ERASE test-installation',digest:plan.digest}),/Inventory changed/);
 plan=await svc.inspect('admin');assert.equal(plan.freezeElapsed,true);admin=false;
 await assert.rejects(svc.erase('admin',{confirm:'ERASE test-installation',digest:plan.digest}),/administrator/);admin=true;
 const result=await svc.erase('admin',{confirm:'ERASE test-installation',digest:plan.digest});
 assert.equal(result.state,'ERASED');assert.equal(result.retainedReservations,2);
});

test('unknown records block erasure before any write and are not silently called erased',async()=>{
 const f=fixture();f.map.set('future-content-v2:1',{text:'private'});const before=JSON.stringify([...f.map]);
 const svc=createPrivacyService({store:f.store,list:f.records,canAdminister:async()=>true,executionDisabled:()=>true,hostedErased:()=>true,installationId:'site'});
 assert.equal((await svc.inspect('admin')).counts.unknown,1);
 await assert.rejects(eraseRecords({records:f.records(),store:f.store,executionDisabled:true,hostedErased:true,confirm:'ERASE READYCHECK CONTENT'}),/Unclassified/);
 assert.equal(JSON.stringify([...f.map]),before);
});

test('late unknown content prevents a completed removal status and keeps the fence',async()=>{
 const f=fixture();let scans=0;f.map.set('privacy-erasure-v1',{state:'FROZEN',at});
 const svc=createPrivacyService({store:f.store,list:async()=>{if(++scans===3)f.map.set('new-content-v2:1',{private:true});return f.records();},canAdminister:async()=>true,executionDisabled:()=>true,hostedErased:()=>true,installationId:'site',now:()=>Date.parse(at)+120001});
 const plan=await svc.inspect('admin');
 await assert.rejects(svc.erase('admin',{confirm:'ERASE site',digest:plan.digest}),/Cleanup not yet confirmed/);
 assert.equal(f.map.get('privacy-erasure-v1').state,'REVIEW_REQUIRED');
 assert.equal((await createCustomerHistory(f.store).all()).length,1);
});
test('recognized legacy decision snapshots are content, while unknown legacy shapes still block removal',async()=>{
 const f=fixture();for(const part of ['run','question','answer','result','revoked'])f.map.set('decision:legacy-id:'+part,{createdAt:at,creator:'person',text:'legacy private snapshot'});
 await eraseRecords({records:f.records(),store:f.store,executionDisabled:true,hostedErased:true,confirm:'ERASE READYCHECK CONTENT',at});
 assert.equal([...f.map.keys()].some(k=>k.startsWith('decision:')),false);
 assert.equal(classify('decision:legacy-id:future'),'PRESERVE');
 assert.deepEqual(f.map.get('global-budget-v1:1'),{request:4,reserved:0.25});
});
