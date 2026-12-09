const policy={repository:'example/readycheck-demo',vercelProject:'readycheck',vercelTeam:'example-team'};
import {test} from 'node:test';import assert from 'node:assert/strict';
import {verifyRemoteFixture,initialStateIsClean,validatePreviewReceipt} from './remote-fixture.mjs';
import {makeMission,approveMission,runEligibility} from './core.mjs';
const d={url:'https://readycheck-abc123-example-team.vercel.app/',repository:'example/readycheck-demo',sha:'a'.repeat(40),environment:'preview',status:'success',branch:'feature/DEMO-12-test'};
const contract={protocol:'readycheck-static-invoice-v1',synthetic:true,reset:'fresh-browser-context',storageKey:'readycheck.invoice'};
test('preflight verifies fixture against exact commit without writes',async()=>{const calls=[];const result=await verifyRemoteFixture(d,{policy,fetcher:async(url,opts)=>{calls.push([url,opts]);return {ok:true,text:async()=>url.endsWith('.json')?JSON.stringify(contract):'<html>fixture</html>'};}});assert.equal(result.synthetic,true);assert.equal(calls.length,3);assert.ok(calls.every(([,opts])=>opts.redirect==='error'&&!opts.method));assert.ok(calls[2][0].includes(d.sha));});
test('production, branch aliases, wrong teams and hostile URLs rejected',()=>{for(const patch of [{environment:'production'},{url:'https://readycheck-git-branch-example-team.vercel.app/'},{url:'https://readycheck-abc-other.vercel.app/'},{url:d.url+'?token=x'},{url:'http://readycheck-abc123-example-team.vercel.app/'}])assert.throws(()=>validatePreviewReceipt({...d,...patch},policy));});
test('login redirect or changed deployed source never passes preflight',async()=>{await assert.rejects(verifyRemoteFixture(d,{policy,fetcher:async()=>{throw Error('redirect');}}));await assert.rejects(verifyRemoteFixture(d,{policy,fetcher:async url=>({ok:true,text:async()=>url.endsWith('.json')?JSON.stringify(contract):url.includes('raw.githubusercontent')?'original':'changed'})}),/pinned commit/);});
test('dirty and misleading reset state rejected',()=>{assert.equal(initialStateIsClean({stored:null,body:'No invoices yet.'}),true);for(const state of [{stored:'created',body:'No invoices yet.'},{stored:null,body:'Invoice INV-1042'},{stored:null,body:'Sign in'}])assert.equal(initialStateIsClean(state),false);});
test('remote run needs approval, successful preflight, exact repository and remaining allowance',()=>{const issue={key:'DEMO-12',title:'Invoice',description:'Synthetic',status:'Pending'};const mission=makeMission(issue,{criteria:['Export invoice'],questions:[]});let state={issue,mission,status:'AWAITING_APPROVAL',runs:[],deployment:d,previewVerified:true};const config={qaStatus:'Pending',deploymentMode:'vercel',repository:d.repository,githubRepository:d.repository,maxRuns:6};assert.equal(runEligibility(state,config).ready,false);state=approveMission(state,mission.version,'test-only');assert.equal(runEligibility(state,config).ready,true);assert.equal(runEligibility({...state,previewVerified:false},config).ready,false);assert.equal(runEligibility({...state,deployment:{...d,repository:'evil/repo'}},config).ready,false);assert.equal(runEligibility({...state,runs:Array(6).fill({id:'old'})},config).ready,false);});

test('only exact Vercel toolbar trailer is excluded; modified app or other script fails',async()=>{
 const trailer='<script async data-explicit-opt-in="true" data-deployment-id="dpl_ABC123" src="https://vercel.live/_next-live/feedback/feedback.js"></script>';
 const check=html=>verifyRemoteFixture(d,{policy,fetcher:async url=>({ok:true,text:async()=>url.endsWith('.json')?JSON.stringify(contract):url.includes('raw.githubusercontent')?'<html>fixture</html>':html})});
 await check('<html>fixture</html>'+trailer);
 await assert.rejects(check('<html>modified</html>'+trailer),/pinned commit/);
 await assert.rejects(check('<html>fixture</html>'+trailer.replace('vercel.live','evil.example')),/pinned commit/);
});

test('catalogue reset requires initial selection and all three seeded products',()=>{
 const clean={stored:null,body:'3 products Trail Backpack Camp Mug Rain Jacket',allSelected:true};
 assert.equal(initialStateIsClean(clean,'readycheck-static-catalogue-v1'),true);
 for(const patch of [{allSelected:false},{stored:'dirty'},{body:'2 products Trail Backpack Rain Jacket'}])assert.equal(initialStateIsClean({...clean,...patch},'readycheck-static-catalogue-v1'),false);
 assert.equal(initialStateIsClean(clean,'unknown'),false);
});
test('catalogue completion requires both agent-chosen filter and clear actions in order',async()=>{
 const {catalogueJourneyCompleted}=await import('./remote-fixture.mjs');
 assert.equal(catalogueJourneyCompleted(['Available only','Clear filter']),true);
 assert.equal(catalogueJourneyCompleted(['Available only']),false);
 assert.equal(catalogueJourneyCompleted(['Clear filter','Available only']),false);
});
