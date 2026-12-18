import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {classify,planRecords,eraseRecords,requiresReview} from '../src/privacy/records.mjs';
import {BOARD_LIMIT,extractSprintName,extractFixVersions,classifyIssueRow,summarizeBoard,createDashboardService} from '../src/dashboard/service.mjs';
import {boardState,orderedRunBlockers,partialDraftLines,addCheckToPartialItem,isPartialItemDone,evidenceProfile,friendlyLoadError} from '../src/execution/presentation.mjs';
import {setupSteps} from '../src/dashboard/setup-steps.mjs';
import {createReviewService,suggestionKey} from '../src/review/service.mjs';
import {EXAMPLE_CHECKS} from '../src/review/check-shapes.mjs';

test('panel-added-v1 markers are classified as erasable CONTENT with zero unknown records',async()=>{
 assert.equal(classify('panel-added-v1:10042'),'CONTENT');
 assert.equal(requiresReview('panel-added-v1:10042'),false);
 const map=new Map([['panel-added-v1:10042',true],['panel-added-v1:10043',true]]);
 const records=()=>[...map].map(([key,value])=>({key,value}));
 const counts=planRecords(records());
 assert.equal(counts.content,2);
 assert.equal(counts.unknown,0);
 const store={get:async k=>map.get(k),set:async(k,v)=>map.set(k,v),delete:async k=>map.delete(k),deleteSecret:async()=>{}};
 await eraseRecords({records:records(),store,executionDisabled:true,hostedErased:true,confirm:'ERASE READYCHECK CONTENT'});
 assert.equal(map.has('panel-added-v1:10042'),false);
 assert.equal(map.has('panel-added-v1:10043'),false);
});

test('board extracts Sprint and Fix Version fields and supports >25 tickets without failing',async()=>{
 assert.equal(BOARD_LIMIT,100);
 assert.equal(extractSprintName({customfield_10020:[{name:'Sprint 2',state:'closed'},{name:'Checkout 2.0 — Sprint 3',state:'active'}]}),'Checkout 2.0 — Sprint 3');
 assert.equal(extractSprintName({customfield_10020:[{name:'Sprint 1',state:'closed'},{name:'Sprint 2',state:'future'}]}),'Sprint 2');
 assert.equal(extractSprintName({sprint:{name:'Active Sprint',state:'active'}}),'Active Sprint');
 assert.equal(extractSprintName({}),null);
 assert.deepEqual(extractFixVersions({fixVersions:[{name:'2.4'},{name:'2.5'},{name:'2.4'}]}),['2.4','2.5']);

 const row=classifyIssueRow({
  issue:{id:'1',key:'SHOP-5',title:'Cart',status:'Ready for QA',sprint:'Checkout 2.0 — Sprint 3',fixVersions:['2.4']},
  reviewState:{status:'EMPTY',revision:0,current:null,history:[]}
 });
 assert.equal(row.sprint,'Checkout 2.0 — Sprint 3');
 assert.deepEqual(row.fixVersions,['2.4']);

 const summary=summarizeBoard('SHOP',[row],{},()=>'2026-12-09T20:00:00.000Z',{truncated:true});
 assert.deepEqual(summary.sprints,['Checkout 2.0 — Sprint 3']);
 assert.deepEqual(summary.fixVersions,['2.4']);
 assert.equal(summary.truncated,true);

 // 35 issues (> old 25 cap) load cleanly in batches with truncated metadata preserved.
 const many=Array.from({length:35},(_,i)=>({id:String(i+1),key:`BIG-${i+1}`,title:`Ticket ${i+1}`,description:'',status:'Ready for QA',sprint:i<10?'Sprint A':'Sprint B',fixVersions:i%2===0?['1.0']:['2.0']}));
 const svc=createDashboardService({
  listProjectIssues:async()=>({issues:many,truncated:true}),
  review:{load:async id=>({issue:many[Number(id)-1],sourceHash:'h',revision:0,status:'EMPTY',current:null,history:[]})},
  instantChecks:{list:async()=>[]},
  executionStatus:async()=>({jobs:[]}),
  projectConfig:{get:async()=>({qaStatus:'Ready for QA'})},
  staleStore:{get:async()=>null},
  clock:()=>'2026-12-09T20:00:00.000Z'
 });
 const loaded=await svc.loadBoard('BIG');
 assert.equal(loaded.rows.length,35);
 assert.equal(loaded.truncated,true);
 assert.deepEqual(loaded.sprints,['Sprint A','Sprint B']);
 assert.deepEqual(loaded.fixVersions,['1.0','2.0']);
});

test('panel resets customerAttempted on poll completion and refresh, guards empty technical details, and auto-checks drift on focus',()=>{
 const main=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
 // Queued/executing/completed poll transitions are covered by active-runs-browser.check.mjs.
 assert.match(main,/state=\{\.\.\.await call\('load'\),viewer:context\.accountId\};\s*customerAttempted=false;/);
 assert.match(main,/t&&t!=='Execution stopped:'/);
 assert.match(main,/addEventListener\('visibilitychange'/);
 assert.match(main,/\$\{!jobs\.length\?`<details class="rc-fold" id="rc-example">/);
 assert.match(main,/id="rc-decision-summary"/);
});

test('board provides keyboard-accessible status filters, non-destructive search, standalone metadata save, and clean privacy license wording',()=>{
 const app=readFileSync(new URL('../src/dashboard/app.js',import.meta.url),'utf8');
 const privacyUi=readFileSync(new URL('../src/privacy/ui.js',import.meta.url),'utf8');
 assert.match(app,/role="button" tabindex="0" aria-label="Filter by/);
 assert.doesNotMatch(app,/class="rc-legend-btn"/,'eliminated redundant clickable legend row');
 assert.match(app,/e\.key==='Enter'\|\|e\.key===' '/);
 assert.match(app,/searchEl\.oninput=\(\)=>\{searchQuery=searchEl\.value;pageNum=1;updateTableOnly\(\);\};/);
 assert.match(app,/save-integrations'\)\?\.addEventListener\('click',async\(\)=>\{/);
 assert.doesNotMatch(app,/rc-env-sep/);
 assert.match(app,/filter-sprint/);
 assert.match(app,/filter-version/);
 assert.match(app,/page-next/);
 assert.match(privacyUi,/NOT_REPORTED'\?'Free \/ unlicensed'/);
});

test('coverage reviewed vs unknown vs partial vs demo and repeat-build counts all agree across Board and review service',async()=>{
 // 1. Synthetic reproduction: ticket passed without explicit coverageReviewed confirmation and no missing-gap detection -> UNREVIEWED_PASS.
 const unreviewedRow=classifyIssueRow({
  issue:{id:'10',key:'KAN-2',title:'Filter catalogue',description:'Shows "3 products".',status:'Ready for QA'},
  reviewState:{status:'APPROVED',revision:2,current:{type:'APPROVED',at:'2026-12-09T10:00:00.000Z',mission:{version:'v2',criteria:['See "3 products".']}}},
  hostedJobs:[{jobKind:'CUSTOMER',mode:'BROWSER_AGENT',missionVersion:'v2',approvalRevision:2,startedAt:'2026-12-09T10:05:00.000Z',build:'abc123456789',result:{verdict:'PASSED',completedAt:'2026-12-09T10:06:00.000Z',reason:'1 of 1 passed'}}],
  now:Date.parse('2026-12-09T11:00:00.000Z')
 });
 assert.equal(unreviewedRow.coverage,'UNKNOWN');
 assert.equal(unreviewedRow.coverageReviewed,false);
 assert.equal(unreviewedRow.notCoveredCount,null,'unknown coverage never reports 0 unchecked');
 assert.equal(boardState(unreviewedRow),'UNREVIEWED_PASS');
 // And when a passed ticket DOES have detected coverage gaps (even without recorded notCovered), boardState promotes it to PARTIAL_PASS ("Coverage gaps") to match the ticket panel!
 const detectedGapRow=classifyIssueRow({
  issue:{id:'11',key:'KAN-2B',title:'Filter catalogue',description:'Show initial catalogue.\nFilter available products.\nClear filter to restore 3 products.',status:'Ready for QA'},
  reviewState:{status:'APPROVED',revision:2,current:{type:'APPROVED',at:'2026-12-09T10:00:00.000Z',mission:{version:'v2',criteria:['See "3 products".','From "3 products", click "Available only", then see "2 products".']}}},
  hostedJobs:[{jobKind:'CUSTOMER',mode:'BROWSER_AGENT',missionVersion:'v2',approvalRevision:2,startedAt:'2026-12-09T10:05:00.000Z',build:'abc123456789',result:{verdict:'PASSED',completedAt:'2026-12-09T10:06:00.000Z',reason:'2 of 2 passed'}}],
  now:Date.parse('2026-12-09T11:00:00.000Z')
 });
 assert.ok(detectedGapRow.detectedGapCount>0);
 assert.equal(boardState(detectedGapRow),'PARTIAL_PASS');
 const unreviewedBoard=summarizeBoard('KAN',[unreviewedRow],{},()=>'2026-12-09T11:00:00.000Z');
 assert.equal(unreviewedBoard.counts.verifiedPassed,0,'unreviewed pass is excluded from green verifiedPassed');
 assert.equal(unreviewedBoard.counts.unreviewedPassed,1);
 assert.equal(unreviewedBoard.counts.partialPassed,0);
 assert.equal(unreviewedBoard.shipConfidence,'PARTIAL','missing coverage metadata never reports HIGH');

 // 2. Explicitly recorded omission list -> PARTIAL coverage, excluded from green verifiedPassed.
 const partialRow=classifyIssueRow({
  issue:{id:'1',key:'KAN-2',title:'Filter catalogue',status:'Ready for QA'},
  reviewState:{status:'APPROVED',revision:2,current:{type:'APPROVED',at:'2026-12-09T10:00:00.000Z',mission:{version:'v2',criteria:['See "3 products".']},notCovered:['Clear filter restores 3 products','Shows price']}},
  hostedJobs:[{jobKind:'CUSTOMER',mode:'BROWSER_AGENT',missionVersion:'v2',approvalRevision:2,startedAt:'2026-12-09T10:05:00.000Z',build:'abc123456789',result:{verdict:'PASSED',completedAt:'2026-12-09T10:06:00.000Z',reason:'1 of 1 passed'}}],
  now:Date.parse('2026-12-09T11:00:00.000Z')
 });
 assert.equal(partialRow.bucket,'VERIFIED_PASSED');
 assert.equal(partialRow.coverage,'PARTIAL');
 assert.equal(partialRow.notCoveredCount,2);
 assert.equal(partialRow.examplesOnly,false);
 assert.equal(boardState(partialRow),'PARTIAL_PASS');
 const partialBoard=summarizeBoard('KAN',[partialRow],{},()=>'2026-12-09T11:00:00.000Z');
 assert.equal(partialBoard.counts.verifiedPassed,0,'partial pass is excluded from green verifiedPassed');
 assert.equal(partialBoard.counts.partialPassed,1);
 assert.equal(partialBoard.shipConfidence,'PARTIAL','partial coverage never reports HIGH');

 // 3. Demo-only checks -> DEMO coverage, excluded from green verifiedPassed.
 const demoRow=classifyIssueRow({
  issue:{id:'2',key:'SHOP-5',title:'Demo pass',status:'Ready for QA'},
  reviewState:{status:'APPROVED',revision:1,current:{type:'APPROVED',at:'2026-12-09T10:00:00.000Z',checksFrom:'EXAMPLES',mission:{version:'v1',criteria:['See "3 products".']}}},
  hostedJobs:[{jobKind:'CUSTOMER',mode:'BROWSER_AGENT',missionVersion:'v1',approvalRevision:1,startedAt:'2026-12-09T10:05:00.000Z',build:'def123456789',result:{verdict:'PASSED',completedAt:'2026-12-09T10:06:00.000Z',reason:'1 of 1 passed'}}],
  now:Date.parse('2026-12-09T11:00:00.000Z')
 });
 assert.equal(demoRow.examplesOnly,true);
 assert.equal(demoRow.coverage,'DEMO');
 assert.equal(boardState(demoRow),'PARTIAL_PASS');
 const demoBoard=summarizeBoard('SHOP',[demoRow],{},()=>'2026-12-09T11:00:00.000Z');
 assert.equal(demoBoard.counts.verifiedPassed,0);
 assert.equal(demoBoard.counts.partialPassed,1);
 assert.equal(demoBoard.shipConfidence,'PARTIAL','demo-only pass never reports HIGH');

 // 4. Explicitly confirmed coverage (coverageReviewed: true, no omissions, not demo) -> REVIEWED, green verifiedPassed, HIGH.
 const reviewedRow=classifyIssueRow({
  issue:{id:'5',key:'KAN-5',title:'Full reviewed pass',status:'Ready for QA'},
  reviewState:{status:'APPROVED',revision:2,current:{type:'APPROVED',at:'2026-12-09T10:00:00.000Z',coverageReviewed:true,mission:{version:'v2',criteria:['See "3 products".']}}},
  hostedJobs:[{jobKind:'CUSTOMER',mode:'BROWSER_AGENT',missionVersion:'v2',approvalRevision:2,startedAt:'2026-12-09T10:05:00.000Z',build:'fed123456789',result:{verdict:'PASSED',completedAt:'2026-12-09T10:06:00.000Z',reason:'1 of 1 passed'}}],
  now:Date.parse('2026-12-09T11:00:00.000Z')
 });
 assert.equal(reviewedRow.coverage,'REVIEWED');
 assert.equal(reviewedRow.coverageReviewed,true);
 assert.equal(reviewedRow.notCoveredCount,0);
 assert.equal(boardState(reviewedRow),'VERIFIED_PASSED');
 const reviewedBoard=summarizeBoard('KAN',[reviewedRow],{},()=>'2026-12-09T11:00:00.000Z');
 assert.equal(reviewedBoard.counts.verifiedPassed,1);
 assert.equal(reviewedBoard.counts.partialPassed,0);
 assert.equal(reviewedBoard.counts.unreviewedPassed,0);
 assert.equal(reviewedBoard.shipConfidence,'HIGH');

 // 5. Previously tested build with current approval: recorded as sameBuildTested without forcing an artificial deploy hold.
 const repeatRow=classifyIssueRow({
  issue:{id:'3',key:'KAN-1',title:'Reapproved check',status:'Ready for QA'},
  reviewState:{status:'APPROVED',revision:3,current:{type:'APPROVED',at:'2026-12-09T10:30:00.000Z',mission:{version:'v1',criteria:['See "3 products".']}}},
  hostedJobs:[{jobKind:'CUSTOMER',mode:'BROWSER_AGENT',missionVersion:'v1',approvalRevision:2,startedAt:'2026-12-09T10:05:00.000Z',build:'808d3eaeff12',result:{verdict:'PASSED',completedAt:'2026-12-09T10:06:00.000Z',reason:'passed',evidence:['PASSED: See "3 products".']}}],
  now:Date.parse('2026-12-09T11:00:00.000Z')
 });
 assert.equal(repeatRow.bucket,'APPROVED_PENDING_CHECK');
 assert.equal(repeatRow.awaitingNewBuild,false);
 assert.equal(repeatRow.sameBuildTested,true);
 assert.equal(repeatRow.repeatBuild,'808d3eaeff');
 assert.equal(boardState(repeatRow),'APPROVED_PENDING_CHECK');
 const repeatBoard=summarizeBoard('KAN',[repeatRow],{},()=>'2026-12-09T11:00:00.000Z');
 assert.equal(repeatBoard.counts.approvedPendingCheck,1,'re-approved check can run on new build or via explicit same-build rerun');

 // 6. A prior run that proved nothing (stopped before any check) does NOT trigger a repeat-build hold.
 const retryableRow=classifyIssueRow({
  issue:{id:'4',key:'KAN-3',title:'Stopped early',status:'Ready for QA'},
  reviewState:{status:'APPROVED',revision:3,current:{type:'APPROVED',at:'2026-12-09T10:30:00.000Z',mission:{version:'v1',criteria:['See "3 products".']}}},
  hostedJobs:[{jobKind:'CUSTOMER',mode:'BROWSER_AGENT',missionVersion:'v1',approvalRevision:2,startedAt:'2026-12-09T10:05:00.000Z',build:'808d3eaeff12',result:{verdict:'INCONCLUSIVE',completedAt:'2026-12-09T10:06:00.000Z',reason:'stopped',evidence:['Execution stopped: timeout']}}],
  now:Date.parse('2026-12-09T11:00:00.000Z')
 });
 assert.equal(retryableRow.awaitingNewBuild,false);
 assert.equal(boardState(retryableRow),'APPROVED_PENDING_CHECK');
 assert.equal(summarizeBoard('KAN',[retryableRow],{},()=>'2026-12-09T11:00:00.000Z').counts.approvedPendingCheck,1);

 // 7. review.approve only records coverageReviewed:true when explicitly confirmed AND neither omissions nor demo-only checks exist.
 const data=new Map();
 const store={get:async k=>structuredClone(data.get(k)),set:async(k,v)=>{data.set(k,structuredClone(v));},delete:async k=>{data.delete(k);},create:async(k,v)=>{if(data.has(k))throw Error('exists');data.set(k,structuredClone(v));}};
 const review=createReviewService({store,readIssue:async id=>({id,key:`T-${id}`,projectKey:'T',title:'T',description:'Show "3 products".',status:'Ready for QA'}),canEdit:async()=>true,executionMode:()=>'BROWSER_AGENT',clock:()=>'2026-12-09T10:00:00.000Z'});
 let a=await review.load('101');
 a=await review.save('101',{revision:a.revision,sourceHash:a.sourceHash,draft:{criteria:['See "3 products".']}},'u1');
 a=await review.approve('101',{revision:a.revision,sourceHash:a.sourceHash,version:a.current.mission.version,confirm:true},'u1');
 assert.equal(a.current.coverageReviewed,undefined,'default approval without confirmation stays unreviewed');
 let b=await review.load('102');
 b=await review.save('102',{revision:b.revision,sourceHash:b.sourceHash,draft:{criteria:['See "3 products".']},notCovered:['Clear filter']},'u1');
 b=await review.approve('102',{revision:b.revision,sourceHash:b.sourceHash,version:b.current.mission.version,confirm:true,coverageReviewed:true},'u1');
 assert.equal(b.current.coverageReviewed,undefined,'cannot mark coverageReviewed when omissions exist');
 let c=await review.load('103');
 c=await review.save('103',{revision:c.revision,sourceHash:c.sourceHash,draft:{criteria:[...EXAMPLE_CHECKS]},examples:true},'u1');
 c=await review.approve('103',{revision:c.revision,sourceHash:c.sourceHash,version:c.current.mission.version,confirm:true,coverageReviewed:true},'u1');
 assert.equal(c.current.coverageReviewed,undefined,'cannot mark coverageReviewed on demo-only checks');
 let d=await review.load('104');
 d=await review.save('104',{revision:d.revision,sourceHash:d.sourceHash,draft:{criteria:['See "3 products".']}},'u1');
 d=await review.approve('104',{revision:d.revision,sourceHash:d.sourceHash,version:d.current.mission.version,confirm:true,coverageReviewed:true},'u1');
 assert.equal(d.current.coverageReviewed,true,'explicit confirmation on complete non-demo checks is recorded');
});

test('UI clears builderError on load-sample, aligns Board visuals with coverage/repeat states, adds panel coverage confirmation, and avoids overclaiming in docs',()=>{
 const main=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
 const app=readFileSync(new URL('../src/dashboard/app.js',import.meta.url),'utf8');
 const onboard=readFileSync(new URL('../src/review/onboarding.mjs',import.meta.url),'utf8');
 assert.match(main,/on\('load-sample',[^\n]*ed\.builderError='';/);
 assert.match(main,/Not checked<\/span>/);
 assert.match(main,/Partly checked/);
 assert.match(main,/Coverage unreviewed/);
 assert.match(main,/id="ack-coverage"/);
 assert.match(main,/orderedRunBlockers\(/);
 assert.match(main,/id="rc-decision-summary"/);
 assert.match(main,/id="rc-missing-suggestions"/);
 assert.match(main,/id="add-all-suggested"/);
 assert.doesNotMatch(main,/Edit checks to run on this build/,'never nudges editing valid checks just to bypass build deduplication');
 assert.doesNotMatch(main,/Partial extraction from the ticket/,'jargon replaced with concrete missing-check suggestions');
 assert.doesNotMatch(main,/Mark all covered/,'no manual Mark all covered bookkeeping required for concrete suggestions');
 assert.doesNotMatch(main,/No typing needed\./,'never overstates partial ticket draft completeness');
 assert.match(main,/id="rc-evidence-profile"/);
 assert.ok(main.indexOf('rc-demo-strip')<main.indexOf("${fromCriterion?'':pickerHtml()}"),'demo quick start precedes manual builder on cold tickets');
 assert.match(app,/label:'Coverage gaps'/);
 assert.match(app,/label:'Coverage unreviewed'/);
 assert.match(app,/coverage gaps/);
 assert.doesNotMatch(app,/plural\([^)]*'criterion'/);
 assert.doesNotMatch(app,/No ticket has passed yet/,'Board headline never contradicts historical passes');
 assert.match(app,/No open tickets have a current reviewed pass/);
 assert.match(app,/orderedRunBlockers\(/);
 assert.match(app,/New build needed/);
 assert.match(app,/own-runner-recovery/);
 assert.match(app,/\{key:'PARTIAL_PASS',n:partial,cls:'rc-seg-partial',label:'Coverage gaps'\}/);
 assert.match(app,/\{key:'UNREVIEWED_PASS',n:unreviewed,cls:'rc-seg-unreviewed',label:'Coverage unreviewed'\}/);
 assert.match(app,/\{key:'WAITING_NEW_BUILD',n:waiting,cls:'rc-seg-wait',label:'New build needed'\}/);
 assert.match(app,/\{key:'SETTINGS_CHANGED',n:moved,cls:'rc-seg-lapsed',label:'Settings changed'\}/);
 assert.match(app,/\{key:'LAPSED_PASSED',n:lapsed-moved,cls:'rc-seg-lapsed',label:'Approval expired'\}/);
 assert.match(app,/\['WAITING_NEW_BUILD',c\.waitingNewBuild\?\?0,'New build needed','info'\]/);
 assert.match(app,/\['PARTIAL_PASS',activeScopeRows\.filter\(r=>matchesFilter\(r,'PARTIAL_PASS'\)\)\.length,'Tickets with gaps','warn'\]/);
 assert.match(app,/\['UNREVIEWED_PASS',c\.unreviewedPassed\?\?0,'Coverage unreviewed','warn'\]/);
 assert.match(app,/toggle-open-only/,'provides explicit Hide Done / Open only toggle while keeping bar and filters aligned');
 assert.match(app,/Set QA status in Setup/);
 assert.ok(onboard.indexOf('${COMPAT_STRIP}')<onboard.indexOf('${form}'),'compatibility summary appears before setup form');
 assert.ok(onboard.indexOf('${form}')<onboard.indexOf('${PROOF_STRIP}'),'setup form appears above the fold before value-pillar strip');
 for(const doc of ['../../README.md','../../INSTALL.md','../../JUDGE-CHECKLIST.md']){
  const text=readFileSync(new URL(doc,import.meta.url),'utf8');
  assert.doesNotMatch(text,/5\.10\.0|Execution is disabled|Browser checks are currently paused|never hides behind an unqualified green pass/,doc);
  assert.match(text,/6 free/i,doc);
  assert.match(text,/Coverage unreviewed/,doc);
 }
});

test('partialDraftLines detects unquoted requirements beside quoted checks without false positives on fully-quoted lines',()=>{
 const kan3=partialDraftLines(['The catalogue shows Trail Backpack, Rain Jacket, Camp Mug, and "3 products".']);
 assert.equal(kan3.length,1);
 assert.match(kan3[0].remainder,/Trail Backpack/);
 assert.match(kan3[0].remainder,/Camp Mug/);
 const hides=partialDraftLines(['Selecting "Available only" hides the sold-out mug and shows "2 products".']);
 assert.equal(hides.length,1);
 assert.match(hides[0].remainder,/sold-out mug/);
 // Fully quoted lines or simple framing produce no false partial warnings.
 assert.deepEqual(partialDraftLines([
  'Shows "3 products".',
  'The catalogue lists "Trail Backpack", "Camp Mug" and "Rain Jacket" with a count of "3 products".'
 ]),[]);
 // Lines already tracked in ticketCriteria are excluded to avoid duplicates.
 assert.deepEqual(partialDraftLines(['The catalogue shows Trail Backpack and "3 products".'],['The catalogue shows Trail Backpack and "3 products".']),[]);

 // Adding one check (e.g. Trail Backpack) NEVER clears a multi-requirement partial line; only explicit confirmation does.
 let item={id:1,text:kan3[0].line,remainder:kan3[0].remainder,addedChecks:[],dismissed:false};
 item=addCheckToPartialItem(item,'See "Trail Backpack".');
 assert.deepEqual(item.addedChecks,['See "Trail Backpack".']);
 assert.equal(isPartialItemDone(item),false,'adding one check leaves multi-requirement warning open');
 item=addCheckToPartialItem(item,'See "Camp Mug".');
 assert.equal(item.addedChecks.length,2);
 assert.equal(isPartialItemDone(item),false,'still requires explicit Mark all covered confirmation');
 item={...item,dismissed:true};
 assert.equal(isPartialItemDone(item),true);
});

test('expired approvals separate evidence freshness from rerun policy, and configurable expiry works cleanly on Board',()=>{
 const now=Date.parse('2026-12-10T10:00:00.000Z');
 // KAN-1: approved 30 hours ago (expired under 24h default) AND previously ran on build 808d3eaeff12.
 const kan1=classifyIssueRow({
  issue:{id:'1',key:'KAN-1',title:'Catalogue check',status:'Ready for QA'},
  reviewState:{status:'APPROVED',revision:3,current:{type:'APPROVED',at:'2026-12-09T04:00:00.000Z',mission:{version:'v1',criteria:['See "3 products".']}}},
  hostedJobs:[{jobKind:'CUSTOMER',mode:'BROWSER_AGENT',missionVersion:'v1',approvalRevision:2,startedAt:'2026-12-08T10:00:00.000Z',build:'808d3eaeff12',result:{verdict:'PASSED',completedAt:'2026-12-08T10:02:00.000Z',reason:'passed',evidence:['PASSED: See "3 products".']}}],
  now
 });
 assert.equal(kan1.awaitingNewBuild,false,'no artificial deploy requirement');
 assert.equal(kan1.sameBuildTested,true);
 assert.equal(kan1.approvalLapsed,true);
 assert.equal(boardState(kan1),'LAPSED_PASSED','expired approval unifies under Approval expired across filter, badge, and panel');
 const b=orderedRunBlockers({awaitingNewBuild:true,repeatBuild:kan1.repeatBuild,expired:kan1.approvalLapsed,moved:kan1.approvalMoved});
 assert.equal(b.both,true);
 assert.equal(b.primary,'APPROVAL');
 assert.equal(b.title,'Approval expired — approve again');
 assert.equal(b.boardLabel,'Approval expired');

 // Same ticket under 72h expiry policy is NOT expired at 30 hours!
 const kan1Extended=classifyIssueRow({
  issue:{id:'1',key:'KAN-1',title:'Catalogue check',status:'Ready for QA'},
  reviewState:{status:'APPROVED',revision:3,current:{type:'APPROVED',at:'2026-12-09T04:00:00.000Z',mission:{version:'v1',criteria:['See "3 products".']}}},
  hostedJobs:[{jobKind:'CUSTOMER',mode:'BROWSER_AGENT',missionVersion:'v1',approvalRevision:2,startedAt:'2026-12-08T10:00:00.000Z',build:'808d3eaeff12',result:{verdict:'PASSED',completedAt:'2026-12-08T10:02:00.000Z',reason:'passed',evidence:['PASSED: See "3 products".']}}],
  expiryHours:72,
  now
 });
 assert.equal(kan1Extended.approvalLapsed,false);
 assert.equal(boardState(kan1Extended),'APPROVED_PENDING_CHECK');

 // Unrun approved ticket whose approval expired moves to AWAITING_APPROVAL with approvalLapsed: true.
 const expiredUnrun=classifyIssueRow({
  issue:{id:'2',key:'KAN-4',title:'Fresh check expired',status:'Ready for QA'},
  reviewState:{status:'APPROVED',revision:2,current:{type:'APPROVED',at:'2026-12-09T04:00:00.000Z',mission:{version:'v4',criteria:['See "3 products".']}}},
  hostedJobs:[],
  now
 });
 assert.equal(expiredUnrun.bucket,'AWAITING_APPROVAL');
 assert.equal(expiredUnrun.approvalLapsed,true);
 assert.equal(expiredUnrun.awaitingNewBuild,false);

 // Historical hosted pass with expired approval stays LAPSED_PASSED (renewable right in Jira, no forced deploy!).
 const lapsedHostedPass=classifyIssueRow({
  issue:{id:'3',key:'KAN-5',title:'Historical hosted pass',status:'Ready for QA'},
  reviewState:{status:'APPROVED',revision:2,current:{type:'APPROVED',at:'2026-12-09T04:00:00.000Z',coverageReviewed:true,mission:{version:'v5',criteria:['See "3 products".']}}},
  hostedJobs:[{jobKind:'CUSTOMER',mode:'BROWSER_AGENT',missionVersion:'v5',approvalRevision:2,startedAt:'2026-12-09T04:05:00.000Z',build:'aaa111222333',result:{verdict:'PASSED',completedAt:'2026-12-09T04:06:00.000Z',reason:'1 of 1 passed'}}],
  now
 });
 assert.equal(lapsedHostedPass.bucket,'AWAITING_APPROVAL');
 assert.equal(lapsedHostedPass.approvalLapsed,true);
 assert.equal(lapsedHostedPass.awaitingNewBuild,false);
 assert.equal(lapsedHostedPass.sameBuildTested,true);
 assert.equal(boardState(lapsedHostedPass),'LAPSED_PASSED');

 // With expiryHours=0 (no time expiry), that same historical pass stays VERIFIED_PASSED!
 const noExpiryPass=classifyIssueRow({
  issue:{id:'3',key:'KAN-5',title:'Historical hosted pass',status:'Ready for QA'},
  reviewState:{status:'APPROVED',revision:2,current:{type:'APPROVED',at:'2026-12-09T04:00:00.000Z',coverageReviewed:true,mission:{version:'v5',criteria:['See "3 products".']}}},
  hostedJobs:[{jobKind:'CUSTOMER',mode:'BROWSER_AGENT',missionVersion:'v5',approvalRevision:2,startedAt:'2026-12-09T04:05:00.000Z',build:'aaa111222333',result:{verdict:'PASSED',completedAt:'2026-12-09T04:06:00.000Z',reason:'1 of 1 passed'}}],
  expiryHours:0,
  now
 });
 assert.equal(noExpiryPass.approvalLapsed,false);
 assert.equal(boardState(noExpiryPass),'VERIFIED_PASSED');

 // Historical pass without a hosted build hold (e.g. own runner) stays LAPSED_PASSED.
 const lapsedOwnPass=classifyIssueRow({
  issue:{id:'6',key:'KAN-6',title:'Historical own-runner pass',status:'Ready for QA'},
  reviewState:{status:'APPROVED',revision:2,current:{type:'APPROVED',at:'2026-12-09T04:00:00.000Z',coverageReviewed:true,mission:{version:'v6',criteria:['See "3 products".']}}},
  hostedJobs:[{location:'OWN_RUNNER',mode:'BROWSER_AGENT',missionVersion:'v6',approvalRevision:2,startedAt:'2026-12-09T04:05:00.000Z',result:{verdict:'PASSED',completedAt:'2026-12-09T04:06:00.000Z',reason:'1 of 1 passed'}}],
  now
 });
 assert.equal(boardState(lapsedOwnPass),'LAPSED_PASSED');
 const board=summarizeBoard('KAN',[lapsedOwnPass],{},()=>new Date(now).toISOString());
 assert.equal(board.counts.lapsedPassed,1);
 assert.equal(board.counts.awaitingApproval,1);
 assert.equal(board.shipConfidence,'UNVERIFIED');
});

test('evidenceProfile explains differences between full replay, final-screenshot-only, signed-in, and verdict-only runs',()=>{
 const clickCrit='From "3 products", click "Available only", then see "2 products".';
 const fullRun={
  mode:'BROWSER_AGENT',
  result:{
   evidence:[`PASSED: ${clickCrit} [observation 1] 2 products`],
   observations:[{id:0,text:'3 products\nCamp Mug',controls:[{id:'c1',name:'Available only'}]},{id:1,text:'2 products',controls:[]}],
   history:[{observation:0,action:'click',target:'c1',value:''}]
  }
 };
 const perCheck=[{criterion:clickCrit,status:'PASSED'}];
 const full=evidenceProfile(fullRun,perCheck,{hasReplay:true,hasScreenshot:true});
 assert.equal(full.badge,'Replay + observations');
 assert.ok(full.items.includes('Observed page text changes'));
 assert.ok(full.items.includes('Step-by-step replay screenshots'));
 assert.equal(full.note,'');

 const shotOnly=evidenceProfile(fullRun,perCheck,{hasReplay:false,hasScreenshot:true});
 assert.equal(shotOnly.badge,'Screenshot + observations');
 assert.match(shotOnly.note,/Final screenshot only/);

 const signedIn=evidenceProfile({mode:'BROWSER_AGENT',result:{signIn:{method:'ACCOUNT',user:'qa@example.com'},evidence:['PASSED: See "3 products". [observation 0] 3 products']}},[{criterion:'See "3 products".',status:'PASSED'}],{hasReplay:false,hasScreenshot:false});
 assert.equal(signedIn.badge,'Signed-in (no screenshots)');
 assert.match(signedIn.note,/Screenshots are omitted on signed-in runs/);

 const verdictOnly=evidenceProfile({location:'OWN_RUNNER',result:{attestation:'OWN_RUNNER',evidence:['PASSED: check 1']}},[{criterion:'See "3 products".',status:'PASSED'}],{hasReplay:false,hasScreenshot:false});
 assert.equal(verdictOnly.badge,'Verdicts only');
 assert.match(verdictOnly.note,/pass\/fail verdicts only/);
});

test('failed review or execution reads return LOAD_ERROR instead of NOT_STARTED and exclude unknown rows from readiness',async()=>{
 const issues=[
  {id:'1',key:'KAN-1',title:'Good pass',description:'Shows "3 products".',status:'Ready for QA',statusCategory:'indeterminate'},
  {id:'2',key:'KAN-2',title:'Outage on review read',description:'Shows "2 products".',status:'Ready for QA',statusCategory:'indeterminate'},
  {id:'3',key:'KAN-3',title:'Outage on execution read',description:'Shows "1 product".',status:'Ready for QA',statusCategory:'indeterminate'}
 ];
 const svc=createDashboardService({
  listProjectIssues:async()=>issues,
  review:{
   load:async()=>{throw Error('should not call full load when loadSummary is present');},
   loadSummary:async issue=>{
    if(issue.id==='2')throw Error('503 Service Unavailable');
    return {issue,sourceHash:'h',revision:2,checksVersion:1,status:'APPROVED',current:{type:'APPROVED',at:'2026-12-10T09:00:00.000Z',coverageReviewed:true,mission:{version:'v'+issue.id,criteria:['See "3 products".']}},history:[]};
   }
  },
  instantChecks:{list:async()=>[]},
  executionStatus:async id=>{
   if(id==='3')throw Error('Function timed out after 25 seconds');
   return {jobs:[{jobKind:'CUSTOMER',mode:'BROWSER_AGENT',missionVersion:'v'+id,approvalRevision:2,startedAt:'2026-12-10T09:05:00.000Z',build:'abc1234567',result:{verdict:'PASSED',completedAt:'2026-12-10T09:06:00.000Z',reason:'1 of 1 passed'}}]};
  },
  projectConfig:{get:async()=>({qaStatus:'Ready for QA'})},
  staleStore:{get:async()=>null},
  clock:()=>'2026-12-10T10:00:00.000Z'
 });
 const loaded=await svc.loadBoard('KAN');
 const r1=loaded.rows.find(r=>r.key==='KAN-1');
 const r2=loaded.rows.find(r=>r.key==='KAN-2');
 const r3=loaded.rows.find(r=>r.key==='KAN-3');
 assert.equal(r1.bucket,'VERIFIED_PASSED');
 assert.equal(r2.bucket,'LOAD_ERROR','failed review read never masquerades as NOT_STARTED');
 assert.equal(r2.loadError,true);
 assert.equal(r3.bucket,'LOAD_ERROR','failed execution read never masquerades as approved-not-run');
 assert.equal(r3.criteriaCount,1,'preserves review criteriaCount when only execution read fails');
 assert.equal(loaded.counts.notStarted,0,'failed reads are never counted as No checks yet');
 assert.equal(loaded.counts.loadError,2);
 assert.equal(loaded.readiness.withChecks,1,'unknown LOAD_ERROR rows are excluded from readiness denominator');
 assert.equal(loaded.shipConfidence,'PARTIAL','LOAD_ERROR rows prevent HIGH confidence');

 // Verify review.loadSummary reads KVS without calling readIssue or canEdit.
 const data=new Map();
 let jiraCalls=0;
 const store={get:async k=>structuredClone(data.get(k)),set:async(k,v)=>{data.set(k,structuredClone(v));},create:async(k,v)=>{if(data.has(k))throw Error('exists');data.set(k,structuredClone(v));}};
 const reviewSvc=createReviewService({store,readIssue:async()=>{jiraCalls++;return issues[0];},canEdit:async()=>{jiraCalls++;return true;},clock:()=>'2026-12-10T09:00:00.000Z'});
 const s=await reviewSvc.loadSummary(issues[0]);
 assert.equal(s.status,'EMPTY');
 const check={kind:'SEE',text:'See "Camp Mug".'};
 const proposal={sourceHash:s.sourceHash,checks:[check,check]};
 data.set(suggestionKey(issues[0].id),proposal);
 const summary=await reviewSvc.loadSummary(issues[0]);
 assert.equal(summary.pendingCount,1);
 assert.ok(!JSON.stringify(summary).includes(check.text));
 data.set(suggestionKey(issues[0].id),{...proposal,sourceHash:'old'});
 assert.equal((await reviewSvc.loadSummary(issues[0])).pendingCount,0);
 assert.equal(jiraCalls,0,'loadSummary avoids per-row Jira REST calls');
});

test('setup guidance honors combined row blockers and LOAD_ERROR, and load failures use concise retry copy with collapsed details',()=>{
 const now=Date.parse('2026-12-10T10:00:00.000Z');
 const base={config:{defaultPreviewUrl:'https://demo.vercel.app/',qaStatus:'Ready for QA'},hostedSetup:{state:'CONNECTED_PAUSED'}};
 const blockedSteps=setupSteps({...base,rows:[{key:'KAN-1',bucket:'APPROVED_PENDING_CHECK',awaitingNewBuild:true,repeatBuild:'808d3eaeff',approvalLapsed:true,approvalMoved:false}]},now);
 const firstCheck=blockedSteps.find(s=>s.key==='ticket');
 assert.equal(firstCheck.state,'attention');
 assert.equal(firstCheck.status,'Approval expired');
 assert.equal(firstCheck.action,'Open KAN-1 to review run requirements');
 assert.doesNotMatch(firstCheck.action,/run its approved checks/);

 const errorSteps=setupSteps({...base,rows:[{key:'KAN-2',bucket:'LOAD_ERROR',loadError:true}]},now);
 const errStep=errorSteps.find(s=>s.key==='ticket');
 assert.equal(errStep.state,'attention');
 assert.match(errStep.status,/couldn’t load/);

 const timeoutErr=friendlyLoadError('Function timed out after 25 seconds');
 assert.match(timeoutErr.summary,/longer than Jira allows.*safe/i);
 assert.equal(timeoutErr.detail,'Function timed out after 25 seconds');
 const svcErr=friendlyLoadError('There was an error invoking the function - 503 Service Unavailable');
 assert.match(svcErr.summary,/temporary connection problem.*safe/i);
 assert.match(svcErr.detail,/503/);

 const app=readFileSync(new URL('../src/dashboard/app.js',import.meta.url),'utf8');
 const main=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
 assert.match(app,/friendlyLoadError\(/);
 assert.match(app,/Showing the last loaded data/);
 assert.match(app,/Couldn’t load/);
 assert.match(main,/friendlyLoadError\(/);
});

test('failure, approval expiry and incorrect historical mapping remain independent',()=>{
 const reviewState={status:'APPROVED',revision:2,current:{type:'APPROVED',coverageReviewed:true,at:'2026-12-09T10:00:00.000Z',mission:{version:'v2',criteria:['From "Draft", click "Delete", then no longer see "Draft".']}}};
 for(const verdict of ['FAILED','PASSED']){
  const row=classifyIssueRow({reviewState,issue:{id:'2',key:'QA-2',description:'Clicking "Archive" hides "Draft".'},hostedJobs:[{jobKind:'CUSTOMER',mode:'BROWSER_AGENT',missionVersion:'v2',approvalRevision:2,result:{verdict}}],now:Date.parse('2026-12-11T10:00:00.000Z')});
  assert.equal(row.approvalLapsed,true);
  assert.equal(row.detectedGapCount,1);
  assert.equal(boardState(row),verdict==='FAILED'?'FAILED':'PARTIAL_PASS');
 }
});
