import test from 'node:test';import assert from 'node:assert/strict';
import {checkExternal} from '../src/review/external-readiness.mjs';
const policy={repository:'demo/app',vercelProject:'demo',vercelTeam:'team'};
const sha='a'.repeat(40),bot={login:'vercel[bot]',type:'Bot'};
const contract={protocol:'readycheck-browser-v1',synthetic:true,reset:'fresh-browser-context',persistence:'browser-only'};
const pr={state:'open',number:1,base:{repo:{full_name:'demo/app'}},head:{repo:{full_name:'demo/app'},ref:'feature/QA-1',sha}};
function harness({status=200,prs=[pr],host='demo-abc-team.vercel.app',mismatch=false,redirect=false,privateRepo=false}={}){
 const calls=[];
 return {calls,fetcher:async(url,opts)=>{
 calls.push({url,opts});assert.equal(opts.method,'GET');assert.equal(opts.redirect,'manual');assert.equal(opts.headers.Authorization,undefined);
 let data;
 if(url==='https://api.github.com/repos/demo/app')data={private:privateRepo,full_name:'demo/app'};
 else if(url.includes('/pulls?'))data=prs;
 else if(url.includes('/deployments?'))data=[{id:1,sha,ref:'feature/QA-1',production_environment:false,environment:'preview',creator:bot}];
 else if(url.includes('/statuses?'))data=[{state:'success',created_at:'2026-12-04T00:00:00Z',creator:bot,environment_url:'https://'+host+'/'}];
 else if(url.endsWith('/readycheck-fixture.json'))data=contract;
 else data=mismatch&&url.startsWith('https://raw.')?'WRONG':'<main>synthetic</main>';
 const code=redirect&&url.includes('.vercel.app')?302:status;
 return {ok:code===200,status:code,text:async()=>typeof data==='string'?data:JSON.stringify(data)};
 }};
}
test('read-only check verifies exact preview source using eight GETs',async()=>{const h=harness(),r=await checkExternal({issueKey:'QA-1',policy},h);assert.equal(r.github.status,'ready');assert.equal(r.preview.status,'ready',JSON.stringify(r));assert.equal(r.preview.build,sha);assert.equal(h.calls.length,8);assert.ok(h.calls.every(c=>!c.url.includes('QA-1')));});
test('missing mapping performs no requests',async()=>{const h=harness(),r=await checkExternal({issueKey:'QA-1',policy:{}},h);assert.equal(r.preview.status,'blocked');assert.equal(h.calls.length,0);});
for(const status of [401,403,404,429,500])test('HTTP '+status+' never retries',async()=>{const h=harness({status}),r=await checkExternal({issueKey:'QA-1',policy},h);assert.equal(r.github.status,'blocked');assert.notEqual(r.preview.status,'ready');assert.equal(h.calls.length,1);});
for(const prs of [[],[pr,pr]])test('missing or ambiguous PR is blocked '+prs.length,async()=>{const h=harness({prs}),r=await checkExternal({issueKey:'QA-1',policy},h);assert.equal(r.github.status,'ready');assert.equal(r.preview.status,'blocked');});
for(const options of [{mismatch:true},{redirect:true},{host:'demo-abc-other.vercel.app'},{privateRepo:true}])test('rejects unsafe or unverified source '+JSON.stringify(options),async()=>{const h=harness(options),r=await checkExternal({issueKey:'QA-1',policy},h);assert.notEqual(r.preview.status,'ready');if(options.host)assert.ok(h.calls.every(c=>!c.url.includes(options.host)));});
test('network errors are sanitized without retry',async()=>{let calls=0;const r=await checkExternal({issueKey:'QA-1',policy},{fetcher:async()=>{calls++;throw Error('private-secret-value');}});assert.equal(calls,1);assert.ok(!JSON.stringify(r).includes('private-secret'));assert.equal(r.github.status,'blocked');});
test('oversized response is refused',async()=>{const r=await checkExternal({issueKey:'QA-1',policy},{fetcher:async()=>({ok:true,status:200,text:async()=>'x'.repeat(500001)})});assert.match(r.github.detail,/size limit/);});
