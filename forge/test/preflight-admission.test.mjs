import test from 'node:test';import assert from 'node:assert/strict';
import {createCustomerAdmission,PREFLIGHT_MESSAGE} from '../src/customer/admission.mjs';
import {createReviewService} from '../src/review/service.mjs';
import {adviceFor} from '../src/execution/advice.mjs';
const NOW=Date.parse('2026-12-08T09:00:00.000Z');
async function setup(preflight){
 const data=new Map(),secrets=new Map(),created=[],calls={verify:0,remote:0};
 const store={get:async k=>structuredClone(data.get(k)),set:async(k,v)=>{data.set(k,structuredClone(v));},create:async(k,v)=>{created.push(k);if(data.has(k))throw Error('exists');data.set(k,structuredClone(v));}};
 const issue={id:'100',key:'APP-1',projectKey:'APP',title:'T',description:'Shows "3 products".',status:'Ready for QA'};
 const review=createReviewService({store,readIssue:async()=>({...issue}),canEdit:async()=>true,executionMode:()=>'BROWSER_AGENT',clock:()=>new Date(NOW).toISOString()});
 let s=await review.load('100');s=await review.save('100',{revision:s.revision,sourceHash:s.sourceHash,draft:{criteria:['See "3 products".'],assumptions:[],questions:[]}},'u');
 s=await review.approve('100',{revision:s.revision,sourceHash:s.sourceHash,version:s.current.mission.version,confirm:true},'u');
 data.set('hosted-setup-v1:APP:1',{revision:1,operation:'CONNECT'});
 const admission=createCustomerAdmission({store,secrets:{get:async k=>secrets.get(k),create:async(k,v)=>{secrets.set(k,v);}},review,projectConfig:{get:async()=>({defaultPreviewUrl:'https://app.vercel.app/',qaStatus:'Ready for QA'})},enabled:()=>true,runLimit:()=>5,remote:async()=>{calls.remote++;return {id:'r'};},verifyTarget:async()=>{calls.verify++;return {sha:'a'.repeat(40)};},now:()=>NOW,...(preflight?{preflight}:{})});
 const request=()=>admission.request('100',{confirm:true,revision:s.revision,version:s.current.mission.version,sourceHash:s.sourceHash,previewUrl:'https://app.vercel.app/'},'u');
 return {admission,request,created,calls,jobKeys:()=>created.filter(k=>k.startsWith('customer-'))};
}
const CODES=Object.keys(PREFLIGHT_MESSAGE);
test('the ten messages are fixed and each ends by saying nothing was used',()=>{assert.equal(CODES.length,10);for(const c of CODES)assert.ok(PREFLIGHT_MESSAGE[c].endsWith(' Nothing was started and no run was used.'));
 assert.equal(PREFLIGHT_MESSAGE.PREFLIGHT_GLOBAL_DISABLED,"ReadyCheck's browser is paused. Nothing was started and no run was used.");
 assert.equal(PREFLIGHT_MESSAGE.PREFLIGHT_UNAVAILABLE,'ReadyCheck could not confirm that its browser is ready. Try again in a minute. Nothing was started and no run was used.');});
test('every message has advice',()=>{for(const c of CODES)assert.ok(adviceFor(PREFLIGHT_MESSAGE[c]),c);});
for(const code of CODES)test('a refusal with '+code+' reserves nothing and never contacts the target',async()=>{
 const seen=[];const f=await setup(async i=>{seen.push(i);return {accepting:false,code,globalRemaining:0};});
 const before=(await f.admission.allowance()).reserved,createdBefore=f.created.length;
 await assert.rejects(f.request(),e=>e.message===PREFLIGHT_MESSAGE[code]);
 assert.deepEqual(seen,[{projectKey:'APP',setupRevision:1}]);
 assert.equal(f.created.length,createdBefore,'store.create never called');assert.equal((await f.admission.allowance()).reserved,before);assert.equal(f.calls.verify,0);assert.equal(f.calls.remote,0);
});
test('a rejected or malformed preflight fails closed as PREFLIGHT_UNAVAILABLE',async()=>{
 for(const pf of [async()=>{throw Error('Preflight unavailable');},async()=>undefined,async()=>({accepting:'yes',code:'OK'}),async()=>({accepting:false,code:'SOMETHING_NEW'})]){
  const f=await setup(pf),createdBefore=f.created.length;
  await assert.rejects(f.request(),e=>e.message===PREFLIGHT_MESSAGE.PREFLIGHT_UNAVAILABLE);
  assert.equal(f.created.length,createdBefore);assert.equal((await f.admission.allowance()).reserved,0);assert.equal(f.calls.verify,0);
 }
});
test('an accepting preflight reserves the run as before',async()=>{
 const f=await setup(async()=>({accepting:true,code:'OK',globalRemaining:3}));
 assert.deepEqual(await f.request(),{status:'QUEUED',id:'r'});assert.equal((await f.admission.allowance()).reserved,1);assert.equal(f.calls.verify,1);
});
test('without a preflight dependency behaviour is unchanged',async()=>{
 const f=await setup();assert.deepEqual(await f.request(),{status:'QUEUED',id:'r'});assert.equal((await f.admission.allowance()).reserved,1);
});
test('earlier refusals come first: preflight is not asked when the run was not confirmed',async()=>{
 let asked=0;const f=await setup(async()=>{asked++;return {accepting:true,code:'OK'};});
 await assert.rejects(f.admission.request('100',{confirm:false},'u'),/run was not confirmed/);assert.equal(asked,0);
});
import {nothingWasStarted} from '../src/execution/presentation.mjs';
test('the shared free-run limits have plain messages with a next step, and the Run button stays usable',()=>{
 const END=' Nothing was started and no run was used.';
 assert.equal(PREFLIGHT_MESSAGE.PREFLIGHT_SITE_FULL,'This Jira site has used all its free hosted runs. Ask for more runs, or use your own runner to keep testing.'+END);
 assert.equal(PREFLIGHT_MESSAGE.PREFLIGHT_SITES_FULL,'The free hosted runs for this review period are all taken. Ask for more runs, or use your own runner to keep testing.'+END);
 assert.equal(PREFLIGHT_MESSAGE.PREFLIGHT_RESERVED,PREFLIGHT_MESSAGE.PREFLIGHT_SITES_FULL);
 assert.equal(PREFLIGHT_MESSAGE.PREFLIGHT_GLOBAL_FULL,"ReadyCheck's browser has no runs available right now. Try again later, or use your own runner."+END);
 assert.equal(PREFLIGHT_MESSAGE.PREFLIGHT_SITE_NOT_ALLOWED,"This Jira site is not enabled for ReadyCheck's browser. Use your own runner, or contact support to have this site enabled."+END);
 for(const c of CODES)assert.equal(nothingWasStarted(PREFLIGHT_MESSAGE[c]),true,c);
 for(const c of ['PREFLIGHT_SITE_FULL','PREFLIGHT_SITES_FULL','PREFLIGHT_RESERVED','PREFLIGHT_GLOBAL_FULL','PREFLIGHT_SITE_NOT_ALLOWED']){const a=adviceFor(PREFLIGHT_MESSAGE[c]);assert.equal(a.kind,'LIMIT',c);assert.match(a.next,/own runner/,c);}
 // The budget's own wording, saved when a run is refused after it was queued, gets the same advice.
 assert.equal(adviceFor('Global judge run cap reached for this site.').next,'This Jira site has used all its free hosted runs. Ask for more runs, or use your own runner to keep testing.');
 for(const m of ['Global judge run cap reached for new sites.','Global judge run cap reached: the remaining slots are reserved.'])assert.equal(adviceFor(m).next,'The free hosted runs for this review period are all taken. Ask for more runs, or use your own runner to keep testing.');
 assert.match(adviceFor('Global judge run cap reached.').next,/not taking runs right now/);
});
