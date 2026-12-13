import test from 'node:test';
import assert from 'node:assert/strict';
import {createHostedSetup,statusForTarget} from '../src/review/hosted-setup.mjs';
function harness(options={}){
 const data=new Map();let remoteCalls=0,writes=0;
 const store={get:async k=>data.get(k),create:async(k,v)=>{if(data.has(k))throw Error('Concurrent update');data.set(k,v);writes++;}};
 const service=createHostedSetup({store,projectConfig:{permissions:async()=>({canConfigure:true}),get:async()=>({defaultPreviewUrl:'https://demo.vercel.app/'})},enabled:()=>true,remote:async()=>{remoteCalls++;return {state:'CONNECTED_PAUSED',previewUrl:'https://demo.vercel.app/',executionEnabled:false,approvalRequired:true,remainingRuns:0,setupRevision:1};},...options});
 return {service,data,counts:()=>({remoteCalls,writes})};
}
test('default hosted setup is disabled, with zero writes or remote calls',async()=>{
 const h=harness({enabled:()=>false});await assert.rejects(h.service.connect('APP','admin'),/not available/);assert.deepEqual(h.counts(),{remoteCalls:0,writes:0});
});
test('non-admin, failed permissions and invalid previews never reach the remote',async()=>{
 for(const projectConfig of [{permissions:async()=>({canConfigure:false})},{permissions:async()=>{throw Error('Unavailable');}},{permissions:async()=>({canConfigure:true}),get:async()=>({defaultPreviewUrl:'https://internal.local'})}]){
  const h=harness({projectConfig});await assert.rejects(h.service.connect('APP','viewer'));assert.equal(h.counts().remoteCalls,0);
 }
});
test('ambiguous and privilege-escalating remote responses remain unconfirmed, with no retry',async()=>{
 for(const remote of [async()=>{throw Error('timeout');},async()=>({state:'CONNECTED_PAUSED',executionEnabled:true,approvalRequired:false,remainingRuns:100})]){
  const h=harness({remote});await assert.rejects(h.service.connect('APP','admin'));assert.equal(h.data.size,1);assert.equal((await h.service.status('APP')).state,'SETUP_UNCONFIRMED');
 }
});
test('connection status reflects remote revocation and never trusts cached connected state',async()=>{
 let revoked=false;
 const h=harness({remote:async()=>({state:revoked?'REVOKED':'CONNECTED_PAUSED',previewUrl:'https://demo.vercel.app/',executionEnabled:false,approvalRequired:true,remainingRuns:0,setupRevision:1})});
 await h.service.connect('APP','admin');revoked=true;assert.equal((await h.service.status('APP')).state,'REVOKED');
});
test('concurrent setup attempts allocate only one revision; no implicit retries',async()=>{
 const h=harness();const results=await Promise.allSettled([h.service.connect('APP','admin'),h.service.connect('APP','admin')]);
 assert.equal(results.filter(r=>r.status==='fulfilled').length,1);assert.equal(h.data.size,2);
});

test('changing the saved preview requires a new connection, never shows the old target as connected',async()=>{
 let preview='https://demo.vercel.app/';
 const h=harness({projectConfig:{permissions:async()=>({canConfigure:true}),get:async()=>({defaultPreviewUrl:preview})}});
 await h.service.connect('APP','admin');preview='https://changed.vercel.app/';
 assert.equal((await h.service.status('APP')).state,'PREVIEW_CHANGED');
});

test('new connection records preserve their actual identity retrieval time without rewriting old records',async()=>{
 const h=harness({now:()=> '2026-12-07T20:00:00.000Z'});
 await h.service.connect('APP','admin');
 assert.equal(h.data.get('hosted-setup-v1:APP:1').retrievedAt,'2026-12-07T20:00:00.000Z');
 assert.equal(h.data.get('hosted-setup-v1:APP:1').actor,'admin');
});

test('private or unreadable targets skip remote status, hosted status recovers without a write',async()=>{
 let requests=0;
 const read=async()=>{requests++;if(requests===1)throw Error('offline');return {state:'CONNECTED_PAUSED'};};
 assert.equal((await statusForTarget(Promise.resolve({executionMode:'OWN_RUNNER'}),read)).state,'PRIVATE');
 assert.equal((await statusForTarget({unavailable:true},read)).state,'SETUP_UNCONFIRMED');
 assert.equal(requests,0);
 assert.equal((await statusForTarget(null,read)).state,'SETUP_UNCONFIRMED');
 assert.equal((await statusForTarget(null,read)).state,'CONNECTED_PAUSED');
 assert.equal(requests,2);
});
