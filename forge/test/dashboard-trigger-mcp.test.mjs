import test from 'node:test';
import assert from 'node:assert/strict';
import {createReviewService} from '../src/review/service.mjs';
import {createProjectConfigService} from '../src/review/project-config.mjs';
import {createInstantCheckService} from '../src/review/live-check.mjs';
import {createStaleTriggerService} from '../src/trigger/issue-updated.mjs';
import {createDashboardService,summarizeBoard,classifyIssueRow} from '../src/dashboard/service.mjs';
import {createMcpService} from '../src/mcp/service.mjs';

function makeEnv({executionAllowed=()=>true}={}){
 const data=new Map();
 const store={
  get:async k=>structuredClone(data.get(k)),
  set:async(k,v)=>{data.set(k,structuredClone(v));},
  create:async(k,v)=>{if(data.has(k))throw Error('exists');data.set(k,structuredClone(v));}
 };
 const issues=new Map([
  ['1',{id:'1',key:'APP-1',projectKey:'APP',title:'Hero banner',description:'Show "Welcome to ReadyCheck" and a button "Get started".',status:'Ready for QA',assignee:'Ada'}],
  ['2',{id:'2',key:'APP-2',projectKey:'APP',title:'Pricing toggle',description:'Show "Monthly" pricing.',status:'In Progress',assignee:'Grace'}],
  ['3',{id:'3',key:'APP-3',projectKey:'APP',title:'Empty ticket',description:'',status:'To Do',assignee:'Linus'}]
 ]);
 const nowMs=Date.parse('2026-12-05T11:00:00.000Z');
 const readIssue=async id=>{
  const found=issues.get(String(id))||[...issues.values()].find(i=>i.key===String(id));
  if(!found)throw Error('Not found');
  return {...found};
 };
 const review=createReviewService({store,readIssue,canEdit:async()=>true,clock:()=>new Date(nowMs).toISOString()});
 const projectConfig=createProjectConfigService({store,canAdminister:async()=>true,clock:()=>new Date(nowMs).toISOString()});
 const html='<!doctype html><html><head><title>App</title></head><body><h1>Welcome to ReadyCheck</h1><button>Get started</button></body></html>';
 const instantChecks=createInstantCheckService({
  store,review,executionAllowed,now:()=>nowMs+2000,clock:()=>'2026-12-05T11:00:02.000Z',
  fetcher:async()=>({status:200,ok:true,text:async()=>html})
 });
 const executionStatus=async()=>({mode:'REVIEW_ONLY',enabled:false,remaining:0,jobs:[]});
 const trigger=createStaleTriggerService({store,readIssue,clock:()=>'2026-12-05T11:05:00.000Z'});
 const dashboard=createDashboardService({
  listProjectIssues:async()=>[...issues.values()],
  review,instantChecks,executionStatus,projectConfig,staleStore:store,clock:()=>'2026-12-05T11:06:00.000Z'
 });
 const mcp=createMcpService({
  review,instantChecks,executionStatus,dashboard,projectConfig,
  readRemoteLinks:async()=>[{object:{url:'https://app-pr-1.vercel.app/',title:'PR #1 preview'}}]
 });
 return {data,store,issues,review,projectConfig,instantChecks,trigger,dashboard,mcp};
}

test('stale trigger records real-time notice when a Jira issue changes after saving a review',async()=>{
 const env=makeEnv();
 const s0=await env.review.load('1');
 await env.review.save('1',{revision:s0.revision,sourceHash:s0.sourceHash,draft:{criteria:['See "Welcome to ReadyCheck"'],assumptions:[],questions:[]}},'u1');
 // Unchanged issue is not stale
 const unchanged=await env.trigger.handleIssueUpdated({issue:{id:'1'}});
 assert.equal(unchanged.stale,false);
 // Update ticket description -> trigger marks stale
 env.issues.set('1',{...env.issues.get('1'),description:'Show "Updated Banner" instead.'});
 const changed=await env.trigger.handleIssueUpdated({issue:{id:'1'}});
 assert.equal(changed.stale,true);
 assert.equal(changed.notice.issueKey,'APP-1');
 assert.equal(changed.notice.invalidatedRevision,1);
 // Repeat event deduplicates
 const dup=await env.trigger.handleIssueUpdated({issue:{id:'1'}});
 assert.equal(dup.duplicate,true);
});

test('Release Readiness Dashboard aggregates passed, stale, and not-started tickets',async()=>{
 const env=makeEnv();
 await env.projectConfig.save('APP',{defaultPreviewUrl:'https://app-pr-1.vercel.app/',repository:'acme/app'},'u1');
 // APP-1: save, approve, and pass live check
 const s1=await env.review.load('1');
 await env.review.save('1',{revision:s1.revision,sourceHash:s1.sourceHash,draft:{criteria:['See "Welcome to ReadyCheck"','Has button "Get started"'],assumptions:[],questions:[]}},'u1');
 const s1b=await env.review.load('1');
 await env.review.approve('1',{revision:s1b.revision,sourceHash:s1b.sourceHash,version:s1b.current.mission.version,confirm:true},'u1');
 await env.instantChecks.run('1',{previewUrl:'https://app-pr-1.vercel.app/'},'u1');
 // APP-2: save draft then edit ticket -> stale
 const s2=await env.review.load('2');
 await env.review.save('2',{revision:s2.revision,sourceHash:s2.sourceHash,draft:{criteria:['See "Monthly"'],assumptions:[],questions:[]}},'u1');
 env.issues.set('2',{...env.issues.get('2'),description:'Show "Annual" pricing.'});
 await env.trigger.handleIssueUpdated({issue:{id:'2'}});

 const board=await env.dashboard.loadBoard('APP');
 assert.equal(board.shipConfidence,'BLOCKED');
 assert.equal(board.counts.verifiedPassed,0)
 assert.equal(board.counts.needsBrowser,1);
 assert.equal(board.counts.stale,1);
 assert.equal(board.counts.notStarted,1);
 assert.equal(board.blockers.length,1);
 assert.match(board.blockers[0],/APP-2/);
 const staleRow=board.rows.find(r=>r.key==='APP-2');
 assert.equal(staleRow.staleDetectedAt,'2026-12-05T11:05:00.000Z');
});

test('MCP surface reads context and evidence; its only write is the suggestion slot',async()=>{
 const env=makeEnv();
 assert.deepEqual(Object.keys(env.mcp).sort(),['context','explain','projectReadiness','suggestChecks']);
 const before=structuredClone([...env.data]);
 const ctx=await env.mcp.context({issueKey:'APP-1'});
 assert.equal(ctx.issueKey,'APP-1');
 const result=await env.mcp.explain({issueKey:'APP-1'});
 assert.equal(result.issueKey,'APP-1');
 const summary=await env.mcp.projectReadiness({projectKey:'APP'});
 assert.equal(summary.counts.verifiedPassed,0);
 assert.deepEqual([...env.data],before);
 await assert.rejects(env.mcp.context({issueKey:'APP-999'}),/Not found/);
});

test('HIGH requires every included ticket to have a current browser pass',()=>{
 const row=bucket=>({bucket});
 const score=rows=>summarizeBoard('APP',rows,{}).shipConfidence;
 assert.equal(score([]),'UNVERIFIED');
 assert.equal(score([row('VERIFIED_PASSED')]),'HIGH');
 for(const bucket of ['NOT_STARTED','NEEDS_BROWSER','AWAITING_APPROVAL','APPROVED_PENDING_CHECK']){
  assert.equal(score([row('VERIFIED_PASSED'),row(bucket)]),'PARTIAL',bucket);
 }
 for(const bucket of ['STALE','FAILED'])assert.equal(score([row('VERIFIED_PASSED'),row(bucket)]),'BLOCKED');
 const instant=classifyIssueRow({issue:{id:'1'},reviewState:{status:'APPROVED',revision:2,current:{mission:{version:'v1'}}},instantChecks:[{mode:'FORGE_INSTANT_PREVIEW',missionVersion:'v1',approvalRevision:2,verdict:'PASSED',at:'2026-12-05'}]});
 assert.equal(instant.bucket,'NEEDS_BROWSER');
});



test('changed ticket → MCP gap → suggested extra outcome → human review, with no new version or approval',async()=>{
 const {fieldTicket,fieldChecks}=await import('../src/shared/demos.mjs');
 const {exportPlaywrightSpec}=await import('../src/review/playwright-export.mjs');
 const env=makeEnv(),issue=env.issues.get('1'),payload={issueKey:issue.key};
 issue.description=fieldTicket;
 const s=await env.review.load('1');
 await env.review.save('1',{revision:s.revision,sourceHash:s.sourceHash,draft:{criteria:fieldChecks,assumptions:[],questions:[]}},'u1');
 const requirement='Clearing the filter also restores Camp Mug.';
 issue.description+=' '+requirement;
 const row=(await env.dashboard.loadBoard('APP')).rows.find(r=>r.key===issue.key);
 assert.equal(row.firstGap,requirement);
 const before=await env.mcp.context(payload),explanation=await env.mcp.explain(payload);
 assert.equal(explanation.status,'STALE');
 assert.equal(explanation.gaps.length,1);
 const gap=explanation.gaps[0];
 assert.equal(gap.requirement,requirement);
 assert.deepEqual(gap.proposedOutcome,{number:3,before:'2 products',control:'Clear filter',after:'Camp Mug'});
 const check='From "2 products", click "Clear filter", then see "Camp Mug".';
 await env.mcp.suggestChecks({...payload,agent:'Reviewer',checks:check},{accountId:'acct-1'});
 const after=await env.mcp.context(payload);
 assert.equal(after.pendingSuggestion.checks[0].text,check);
 assert.equal(after.approved,false);
 assert.equal(after.reviewRevision,before.reviewRevision);
 assert.deepEqual(after.currentCriteria,fieldChecks);
 const spec=exportPlaywrightSpec({criteria:[...fieldChecks,check]});
 assert.equal(spec.split('.click();').length-1,2);
 assert.ok(spec.includes('Camp Mug'));
});

test('action suggestions support non-shop outcomes and decline ambiguous or repeated clicks',async()=>{
 const {relatedClick}=await import('../src/review/behavior-intent.mjs');
 const action={from:'Draft',click:'Publish'};
 const text='Clicking “Publish” also shows “Sent”.';
 assert.deepEqual(relatedClick(text,[action]),{number:1,before:'Draft',control:'Publish',after:'Sent'});
 assert.equal(relatedClick(text,[action,{click:'Edit'},action]),null);
 assert.equal(relatedClick(text,[action,{...action,from:'Edited'}]),null);
 assert.equal(relatedClick('Clicking Publish again shows Sent.',[action]),null);
 assert.equal(relatedClick('Clicking Archive shows Sent.',[action]),null);
});

test('board and MCP keep the gap when a different control restores the same item',async()=>{
 const {fieldTicket,fieldChecks}=await import('../src/shared/demos.mjs');
 const env=makeEnv(),issue=env.issues.get('1');
 issue.description=fieldTicket;
 const {revision,sourceHash}=await env.review.load('1');
 const wrong='From "2 products", click "Reset cart", then see "Camp Mug".';
 await env.review.save('1',{revision,sourceHash,draft:{criteria:[...fieldChecks,wrong],assumptions:[],questions:[]}},'u1');
 const requirement='Clearing the filter also restores Camp Mug.';
 issue.description+=' '+requirement;
 const row=(await env.dashboard.loadBoard('APP')).rows.find(r=>r.key===issue.key);
 assert.equal(row.firstGap,requirement);
 const {gaps}=await env.mcp.explain({issueKey:issue.key});
 assert.equal(gaps.length,1);
 assert.equal(gaps[0].requirement,requirement);
 assert.deepEqual(gaps[0].proposedOutcome,{number:3,before:'2 products',control:'Clear filter',after:'Camp Mug'});
});

import {createBoardReader} from '../src/dashboard/service.mjs';
import {createCustomerAdmission} from '../src/customer/admission.mjs';
import {createExecutionService} from '../src/execution/service.mjs';

test('board shares history within a load, isolates tickets and leaves screenshots to ticket views',async()=>{
 const reads=[],data=new Map();
 const store={get:async key=>{reads.push(key);return data.get(key);}};
 const admission=createCustomerAdmission({store});
 const legacy=createExecutionService({store,policy:{}});
 const job={issueId:'1',slot:1,mission:{version:'v'},approval:{revision:1},deployment:{sha:'a'}};
 data.set('customer-job-v1:1',job);
 data.set('execution-v1:1',job);
 data.set('customer-job-v1:1:result',{verdict:'PASSED'});
 const read=createBoardReader();
 const [a,b,c,d]=await Promise.all([admission.status('1',read),admission.status('2',read),legacy.status('1',read),legacy.status('2',read),admission.allowance(read)]);
 assert.equal(a[0].result.verdict,'PASSED');
 assert.deepEqual(b,[]);
 assert.equal(c.jobs.length,1);
 assert.deepEqual(d.jobs,[]);
 for(const prefix of ['customer-job-v1:','execution-v1:'])assert.equal(reads.filter(k=>k===prefix+'2').length,1);
 assert.equal(reads.some(k=>k.endsWith(':shot')),false);
 data.set('customer-job-v1:2',{...job,slot:2,issueId:'2'});
 assert.equal((await admission.status('2',createBoardReader())).length,1);
 await admission.status('1');
 assert.ok(reads.includes('customer-job-v1:1:shot'));
});
