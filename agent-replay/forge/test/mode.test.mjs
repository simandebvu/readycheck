import test from 'node:test';import assert from 'node:assert/strict';
import {executionConfiguration as config} from '../src/execution/mode.mjs';
import {createReviewService} from '../src/review/service.mjs';
import {createExecutionService} from '../src/execution/service.mjs';
import {fixture} from './execution-fixture.mjs';
test('mode defaults and ambiguous or malformed configuration fail closed',()=>{
 assert.deepEqual(config(),{mode:'REVIEW_ONLY',agentCap:0,scriptedCap:0});
 for(const env of [{READYCHECK_MAX_RUNS:2,READYCHECK_SCRIPTED_MAX_RUNS:2},{READYCHECK_EXECUTION_MODE:'typo',READYCHECK_MAX_RUNS:2},{READYCHECK_MAX_RUNS:-1},{READYCHECK_MAX_RUNS:'Infinity'},{READYCHECK_MAX_RUNS:1.5}])assert.deepEqual(config(env),{mode:'REVIEW_ONLY',agentCap:0,scriptedCap:0});
});
test('explicit mode disables the opposite allowance and never creates agent allowance',()=>{
 assert.deepEqual(config({READYCHECK_EXECUTION_MODE:'BROWSER_AGENT'}),{mode:'BROWSER_AGENT',agentCap:0,scriptedCap:0});
 for(const mode of ['BROWSER_AGENT','SCRIPTED_BROWSER','REVIEW_ONLY']){const c=config({READYCHECK_EXECUTION_MODE:mode,READYCHECK_MAX_RUNS:2,READYCHECK_SCRIPTED_MAX_RUNS:2});assert.equal(c.mode,mode);assert.equal(c.agentCap,mode==='BROWSER_AGENT'?2:0);assert.equal(c.scriptedCap,mode==='SCRIPTED_BROWSER'?2:0);}
});
test('mode switch blocks old approval and in-flight authorization until Jira reconfirms; old job stays invalid',async()=>{
 const f=await fixture();let mode='BROWSER_AGENT';
 const store={get:async k=>structuredClone(f.data.get(k)),create:async(k,v)=>{if(f.data.has(k))throw Error('exists');f.data.set(k,structuredClone(v));}};
 const review=createReviewService({store,readIssue:async()=>({...f.issue}),canEdit:async()=>true,executionMode:()=>mode,clock:()=>new Date(f.now()).toISOString()});
 const service=createExecutionService({store,review,policy:{issueIds:['100'],qaStatus:'QA',maxRuns:2,repository:'acme/test',vercelProject:'test',vercelTeam:'acme'},now:f.now});
 const job=await service.claim({issueId:'100',deployment:f.deployment});
 mode='SCRIPTED_BROWSER';assert.equal((await review.load('100')).status,'MODE_CHANGED');await assert.rejects(service.authorize({slot:job.slot,token:job.token}),/Approve/);
 let s=await review.load('100');await assert.rejects(review.approve('100',{revision:s.revision,sourceHash:s.sourceHash,version:s.current.mission.version,confirm:false},'reviewer'),/Explicit/);
 s=await review.approve('100',{revision:s.revision,sourceHash:s.sourceHash,version:s.current.mission.version,confirm:true},'reviewer');assert.equal(s.current.executionMode,'SCRIPTED_BROWSER');await assert.rejects(service.mission('100'),/execution mode/);
 mode='BROWSER_AGENT';s=await review.load('100');assert.equal(s.status,'MODE_CHANGED');s=await review.approve('100',{revision:s.revision,sourceHash:s.sourceHash,version:s.current.mission.version,confirm:true},'reviewer');assert.equal((await service.mission('100')).approval.executionMode,'BROWSER_AGENT');await assert.rejects(service.authorize({slot:job.slot,token:job.token}),/Approval changed/);
});
