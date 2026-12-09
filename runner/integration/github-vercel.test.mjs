import {test} from 'node:test';import assert from 'node:assert/strict';
import {selectPullRequest,selectVercelPreview,discoverPreview} from './github-vercel.mjs';
const config={repository:'example/readycheck-demo',issueKey:'DEMO-12',projectName:'readycheck'};
const pr={number:1,state:'open',base:{repo:{full_name:config.repository}},head:{repo:{full_name:config.repository},ref:'feature/DEMO-12-export',sha:'a'.repeat(40)}};
const bot={login:'vercel[bot]',type:'Bot'};
const d={id:1,sha:pr.head.sha,ref:pr.head.ref,production_environment:false,transient_environment:true,environment:'Preview',creator:bot};
const success={state:'success',creator:bot,created_at:'2026-12-03T15:00:00Z',environment_url:'https://readycheck-abc-team.vercel.app/'};
test('unique same-repository issue branch resolves',()=>assert.equal(selectPullRequest([pr],config).status,'RESOLVED'));
test('forks, issue-prefix collisions and ambiguous PRs block',()=>{for(const prs of [[{...pr,head:{...pr.head,repo:{full_name:'someone/readycheck'}}}],[{...pr,head:{...pr.head,ref:'DEMO-120-test'}}],[pr,pr]])assert.equal(selectPullRequest(prs,config).status,'BLOCKED');});
test('exact commit and authenticated Vercel preview resolve',()=>assert.equal(selectVercelPreview(pr,[d],{1:[success]},config).status,'RESOLVED'));
test('old commits, production and spoofed provider are rejected',()=>{for(const patch of [{sha:'b'.repeat(40)},{production_environment:true},{creator:{login:'vercel[bot]',type:'User'}}])assert.equal(selectVercelPreview(pr,[{...d,...patch}],{1:[success]},config).status,'BLOCKED');});
test('latest failed status overrides an earlier success',()=>assert.equal(selectVercelPreview(pr,[d],{1:[success,{...success,state:'failure',created_at:'2026-12-03T15:01:00Z'}]},config).status,'BLOCKED'));
test('wrong project, hostile host, credentials and non-HTTPS URLs block',()=>{for(const environment_url of ['https://other-abc.vercel.app/','https://readycheck-a.vercel.app.evil.example/','http://readycheck-a.vercel.app/','https://user:pass@readycheck-a.vercel.app/'])assert.equal(selectVercelPreview(pr,[d],{1:[{...success,environment_url}]},config).status,'BLOCKED');});
test('multiple successful previews are not guessed',()=>assert.equal(selectVercelPreview(pr,[d,{...d,id:2}],{1:[success],2:[{...success,environment_url:'https://readycheck-other.vercel.app/'}]},config).status,'BLOCKED'));
test('empty live-style repo stops after one read',async()=>{let calls=0;const r=await discoverPreview(config,{fetcher:async()=>{calls++;return {ok:true,json:async()=>[]};}});assert.equal(r.status,'BLOCKED');assert.equal(calls,1);});

test("Vercel SHA refs with non-transient Preview metadata resolve",()=>assert.equal(selectVercelPreview(pr,[{...d,ref:pr.head.sha,transient_environment:false}],{1:[success]},config).status,"RESOLVED"));
