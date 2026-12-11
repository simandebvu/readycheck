import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {draftOrigin,browserRead,approvalLapsed,targetChangedSince} from '../src/execution/presentation.mjs';
import {createReviewService} from '../src/review/service.mjs';
import {createCustomerAdmission} from '../src/customer/admission.mjs';
import {summarizeBoard,classifyIssueRow,BOARD_LIMIT} from '../src/dashboard/service.mjs';

test('the draft heading names where the checks came from, and never calls typed checks suggested',()=>{
 assert.deepEqual(draftOrigin([{source:'added'}]),{title:'1 check you added',lead:'You wrote this check.',mine:true});
 assert.equal(draftOrigin([{source:'added'},{source:'added'}]).title,'2 checks you added');
 const ex=draftOrigin([{source:'example'},{source:'example'}]);assert.match(ex.title,/demo store/);assert.match(ex.lead,/not from this ticket/);
 assert.equal(draftOrigin([{source:'ticket'},{source:'ticket'},{source:'added'}]).title,'3 checks: 2 from the ticket, 1 added by you');
 assert.equal(draftOrigin([{source:'agent',agent:'Codex'},{source:'ticket'},{source:'ticket',ai:true}]).title,'3 checks: 1 from the ticket, 1 drafted by Claude, 1 from your coding agent');
 assert.equal(draftOrigin([{source:'saved'}]).title,'1 saved check');
 assert.equal(draftOrigin([]).title,'No checks yet');
 for(const rows of [[{source:'added'}],[{source:'added'},{source:'ticket'}],[{source:'added'},{source:'example'}]]){
  const o=draftOrigin(rows);assert.doesNotMatch(o.title+o.lead,/suggested/);
 }
 // Only example checks are said to come from the demo store.
 for(const rows of [[{source:'added'}],[{source:'ticket'}],[{source:'agent'}]])assert.doesNotMatch(JSON.stringify(draftOrigin(rows)),/demo store/);
});

const trace=JSON.parse(readFileSync(new URL('../../runner/agent/fixtures/recorded/verified-filter-clear-live-trace.json',import.meta.url))).result;
test('a passed click check shows how the page text changed, as what the browser read',()=>{
 assert.equal(browserRead('From "3 products", click "Available only", then see "2 products".',trace),'What the browser read: no longer shown: 3 products, Camp Mug, Sold out · newly shown: 2 products');
 const failedTrace={...trace,evidence:['FAILED: From "3 products", click "Available only", then see "1 product". [observation 1] After click "Available only", "1 product" was not shown']};
 assert.equal(browserRead('From "3 products", click "Available only", then see "1 product".',failedTrace),'What the browser read: no longer shown: 3 products, Camp Mug, Sold out · newly shown: 2 products');
 assert.equal(browserRead('From "2 products", click "Clear filter", then see "3 products".',trace),'What the browser read: no longer shown: 2 products · newly shown: 3 products, Camp Mug, Sold out');
 // Not for See checks, and nothing for results saved without the page readings.
 assert.equal(browserRead('See "Camp Mug".',trace),'');
 const {observations,...old}=trace;assert.equal(browserRead('From "3 products", click "Available only", then see "2 products".',old),'');
 assert.equal(browserRead('From "3 products", click "Available only", then see "2 products".',{...trace,history:[]}),'');
 assert.doesNotMatch(browserRead('From "3 products", click "Available only", then see "2 products".',trace),/verified|proof/i);
});
test('the browser-read line is capped on each side and keeps page text as plain text',()=>{
 const before=['Start','<b>Old 1</b>','Old 2','Old 3','Old 4','Old 5','☕'].join('\n'),after=['Start','Done',...Array.from({length:7},(_,i)=>`New ${i+1}`),'x'.repeat(80)].join('\n');
 const result={evidence:['PASSED: From "Start", fill "Name" with "Ada", then see "Done". [observation 1] Done'],history:[{action:'fill',observation:0,target:'c1',value:'Ada'}],observations:[{id:0,text:before},{id:1,text:after}]};
 const line=browserRead('From "Start", fill "Name" with "Ada", then see "Done".',result);
 assert.equal(line,'What the browser read: no longer shown: <b>Old 1</b>, Old 2, Old 3, Old 4 +1 more · newly shown: Done, New 1, New 2, New 3 +5 more');
 // The text is returned as read; the panel escapes it (esc) before it reaches the page.
 const main=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
 assert.match(main,/esc\(read\)/);
});

test('lapsed approvals: older than the approval window, or the run target changed after the approval',()=>{
 const at='2026-12-04T18:00:00.000Z',now=Date.parse(at);
 assert.equal(approvalLapsed({at,now:now+3600000}),false);
 assert.equal(approvalLapsed({at,now:now+24*3600000+1}),true);
 assert.equal(targetChangedSince({changedAt:'2026-12-04T18:00:01.000Z'},at),true);
 assert.equal(targetChangedSince({changedAt:'2026-12-04T17:59:59.000Z'},at),false);
 assert.equal(targetChangedSince(null,at),false);
 assert.equal(approvalLapsed({at,target:{changedAt:'2026-12-04T19:00:00.000Z'},now:now+7200000}),true);
});

test('approving the same version again without a save still admits a run on a new build, bound to the new approval',async()=>{
 const data=new Map(),secrets=new Map();let now=Date.parse('2026-12-08T09:00:00.000Z');
 const store={get:async k=>structuredClone(data.get(k)),set:async(k,v)=>{data.set(k,structuredClone(v));},create:async(k,v)=>{if(data.has(k))throw Error('exists');data.set(k,structuredClone(v));}};
 const issue={id:'100',key:'APP-1',projectKey:'APP',title:'T',description:'Shows "3 products".',status:'Ready for QA'};
 const review=createReviewService({store,readIssue:async()=>({...issue}),canEdit:async()=>true,executionMode:()=>'BROWSER_AGENT',clock:()=>new Date(now).toISOString()});
 data.set('hosted-setup-v1:APP:1',{revision:1,operation:'CONNECT'});
 let sha='a'.repeat(40);
 const admission=createCustomerAdmission({store,secrets:{get:async k=>secrets.get(k),create:async(k,v)=>{secrets.set(k,v);}},review,projectConfig:{get:async()=>({defaultPreviewUrl:'https://app.vercel.app/',qaStatus:'Ready for QA'})},enabled:()=>true,runLimit:()=>5,remote:async()=>({id:'r'}),verifyTarget:async()=>({sha}),now:()=>now});
 const request=s=>admission.request('100',{confirm:true,revision:s.revision,version:s.current.mission.version,sourceHash:s.sourceHash,previewUrl:'https://app.vercel.app/'},'u');
 let s=await review.load('100');s=await review.save('100',{revision:s.revision,sourceHash:s.sourceHash,draft:{criteria:['See "3 products".'],assumptions:[],questions:[]}},'u');
 const first=await review.approve('100',{revision:s.revision,sourceHash:s.sourceHash,version:s.current.mission.version,confirm:true},'u');
 assert.deepEqual(await request(first),{status:'QUEUED',id:'r'});
 now+=25*3600000;
 await assert.rejects(request(first),/need a current approval/);
 const again=await review.approve('100',{revision:first.revision,sourceHash:first.sourceHash,version:first.current.mission.version,confirm:true},'u2');
 assert.deepEqual(again.history.map(e=>e.type),['DRAFT_SAVED','APPROVED','APPROVED']);assert.equal(again.checksVersion,1);
 await assert.rejects(request(first),/approved checks changed/,'the old approval revision no longer admits a run');
 const slotKey=[...data.keys()].find(k=>data.get(k)?.jobKind==='CUSTOMER'&&data.get(k).slot===1);
 data.set(slotKey+':result',{verdict:'PASSED',reason:'ok',evidence:['PASSED: See "3 products".']});
 await assert.rejects(request(again),/duplicate run of these checks on this build/,'re-approving does not reopen a build that already ran');
 sha='b'.repeat(40);
 assert.deepEqual(await request(again),{status:'QUEUED',id:'r'});
 const job=[...data.values()].find(j=>j?.jobKind==='CUSTOMER'&&j.slot===2);
 assert.equal(job.approval.revision,again.revision);assert.equal(job.approval.at,again.current.at);
});

test('the board readiness figure leaves out done tickets and tickets without checks',()=>{
 const row=(bucket,done=false)=>({bucket,done});
 const rows=[...Array(4)].map(()=>row('VERIFIED_PASSED')).concat([row('FAILED'),row('AWAITING_APPROVAL'),row('APPROVED_PENDING_CHECK')],[...Array(3)].map(()=>row('NOT_STARTED')),[row('VERIFIED_PASSED',true),row('VERIFIED_PASSED',true),row('NOT_STARTED',true),row('FAILED',true),row('AWAITING_APPROVAL',true)]);
 const b=summarizeBoard('APP',rows,{});
 assert.equal(b.counts.total,15,'every listed ticket is still counted for the filters');
 assert.equal(b.readiness.withChecks,7);assert.equal(b.readiness.verifiedPassed,4);assert.equal(b.readiness.notStarted,3);assert.equal(b.readiness.done,5);
 assert.equal(b.limit,BOARD_LIMIT);
 const done=classifyIssueRow({issue:{id:'1',key:'APP-1',title:'t',description:'',status:'Closed',statusCategory:'done'},reviewState:{status:'EMPTY',revision:0,current:null,history:[]}});
 assert.equal(done.done,true);
 assert.equal(classifyIssueRow({issue:{id:'2',key:'APP-2',title:'t',description:'',status:'In QA',statusCategory:'indeterminate'},reviewState:{status:'EMPTY',revision:0,current:null,history:[]}}).done,false);
});
