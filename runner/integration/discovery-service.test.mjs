import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDiscoveryService} from './discovery-service.mjs';
import {makeMission,runEligibility} from './core.mjs';
const config={repository:'example/readycheck-demo',issueKey:'DEMO-13',projectName:'readycheck'};
const bot={login:'vercel[bot]',type:'Bot'};
const response=(status,body,headers={})=>({ok:status===200,status,headers:new Headers(headers),json:async()=>body});
function fixture(sha='a'.repeat(40)){
 return [
  [{number:2,state:'open',base:{repo:{full_name:config.repository}},head:{repo:{full_name:config.repository},ref:'feature/DEMO-13-product-filter',sha}}],
  [{id:1,sha,ref:sha,production_environment:false,environment:'Preview',creator:bot}],
  [{state:'success',creator:bot,created_at:'2026-12-04T12:00:00Z',environment_url:'https://readycheck-abc-example-team.vercel.app/'}]
 ];
}
test('rate limit survives restart; force cannot bypass reset; resumes automatically',async()=>{
 let time=100000,calls=0,saved;const reset=time+120000;let bodies=fixture();
 const fetcher=async()=>{calls++;return calls===1?response(403,{}, {'x-ratelimit-remaining':'0','x-ratelimit-reset':String(reset/1000)}):response(200,bodies.shift());};
 let service=createDiscoveryService({now:()=>time,fetcher,save:async s=>saved=structuredClone(s)});
 assert.equal((await service.discover(config)).status,'WAITING');assert.equal(calls,1);
 service=createDiscoveryService({state:saved,now:()=>time,fetcher});
 assert.equal((await service.discover(config,{force:true})).status,'WAITING');assert.equal(calls,1);
 time=reset+1001;assert.equal((await service.discover(config)).status,'RESOLVED');assert.equal(calls,4);
 assert.equal((await service.discover(config)).status,'NOT_DUE');assert.equal(calls,4);
});
test('Retry-After and primary reset both respected',async()=>{
 const s=createDiscoveryService({now:()=>100000,fetcher:async()=>response(429,{}, {'retry-after':'300','x-ratelimit-remaining':'0','x-ratelimit-reset':'200'})});
 assert.equal((await s.discover(config)).retryAt,401000);
});
test('network and server failures back off and recover without a manual sync',async()=>{
 let time=100000,calls=0,bodies=fixture();const s=createDiscoveryService({now:()=>time,fetcher:async()=>{calls++;if(calls===1)throw Error('offline');if(calls===2)return response(503,{});return response(200,bodies.shift());}});
 let r=await s.discover(config);assert.equal(r.status,'WAITING');time=r.retryAt;
 r=await s.discover(config);assert.equal(r.retryAt,time+120000);time=r.retryAt;
 assert.equal((await s.discover(config)).status,'RESOLVED');
});
test('36-request hourly ceiling persists and bounds forced checks',async()=>{
 let time=100000,calls=0;const state={windowStart:time,requests:36};const s=createDiscoveryService({state,now:()=>time,fetcher:async()=>{calls++;return response(200,[]);}});
 const r=await s.discover(config,{force:true});assert.equal(r.status,'WAITING');assert.equal(calls,0);
 time=r.retryAt;assert.equal((await s.discover(config)).status,'BLOCKED');assert.equal(calls,1);
});
test('unexplained 403 waits conservatively and never supplies a stale receipt',async()=>{
 const s=createDiscoveryService({now:()=>100000,fetcher:async()=>response(403,{})});const r=await s.discover(config);assert.equal(r.status,'WAITING');assert.equal(r.deployment,undefined);assert.equal(r.retryAt,100000+900000);
});
test('automatic new-build discovery retains approval, deduplication and cap gates',async()=>{
 let time=100000,bodies=fixture();const s=createDiscoveryService({now:()=>time,fetcher:async()=>response(200,bodies.shift())});
 const issue={key:'DEMO-13',title:'Synthetic catalogue',description:'Filter products',status:'Pending'};
 const mission=makeMission(issue,{criteria:['Filter then clear'],questions:[]});const pilot={issue,mission,runs:[],previewVerified:true,deployment:(await s.discover(config)).deployment};
 const cfg={...config,githubRepository:config.repository,deploymentMode:'vercel',qaStatus:'Pending',maxRuns:2};
 assert.equal(runEligibility(pilot,cfg).ready,false);
 pilot.approval={version:mission.version};const first=runEligibility(pilot,cfg);assert.equal(first.ready,true);pilot.runs.push({id:first.id});assert.equal(runEligibility(pilot,cfg).ready,false);
 time+=900001;bodies=fixture('b'.repeat(40));pilot.deployment=(await s.discover(config)).deployment;const second=runEligibility(pilot,cfg);assert.equal(second.ready,true);
 pilot.runs.push({id:second.id});time+=900001;bodies=fixture('c'.repeat(40));pilot.deployment=(await s.discover(config)).deployment;assert.equal(runEligibility(pilot,cfg).reason,'Pilot run allowance reached');
});
