import test from 'node:test';import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runnerHealth,ageText,RUNNER_RECENT_MS} from '../src/shared/runner-health.mjs';
import {isSetupBlocker,setupPill,setupCountText,locationSentence,passBlocker,lastPassLine} from '../src/review/panel-status.mjs';
import {readinessOf} from '../src/review/readiness.mjs';
import {setupSteps,runnerConnection} from '../src/dashboard/setup-steps.mjs';
import {onboardingState} from '../src/review/onboarding.mjs';
import {classifyIssueRow,summarizeBoard} from '../src/dashboard/service.mjs';

const source=f=>readFile(new URL(f,import.meta.url),'utf8');
const now=Date.parse('2026-12-09T12:00:00Z'),at=ms=>new Date(now-ms).toISOString();

// ---- One rule for runner health ----
test('runner health: not paired, not seen, online and offline, with plain labels',()=>{
 assert.deepEqual(runnerHealth({paired:false,lastSeen:at(0),now}),{state:'NOT_PAIRED',online:false,label:'Not paired',ago:''});
 assert.equal(runnerHealth({paired:true,lastSeen:null,now}).label,'Paired · not seen yet');
 assert.equal(runnerHealth({paired:true,lastSeen:at(30000),now}).label,'Paired · online');
 assert.equal(runnerHealth({paired:true,lastSeen:at(RUNNER_RECENT_MS),now}).online,true);
 const off=runnerHealth({paired:true,lastSeen:at(25*3600000),now});
 assert.deepEqual([off.state,off.online,off.label],['OFFLINE',false,'Paired · offline · last seen 25 h ago']);
 assert.equal(runnerHealth({paired:true,lastSeen:at(-60000),now}).online,true); // a check-in a little ahead of the server clock is not "offline"
 assert.deepEqual([ageText(5000),ageText(7*60000),ageText(3*86400000)],['5 s','7 min','3 d']);
});
test('setup steps, Test connection and the board pill agree on one runner record',()=>{
 const board=lastSeen=>({config:{},hostedSetup:{state:'NOT_CONNECTED'},ownRunner:{available:true,config:{executionMode:'OWN_RUNNER',targetUrl:'https://staging.example.internal/'},runner:{state:'PAIRED',lastSeen},checkedAt:new Date(now).toISOString()},rows:[]});
 for(const [seen,online] of [[at(30000),true],[at(25*3600000),false],[null,false]]){
  const b=board(seen);
  assert.equal(setupSteps(b,now).find(s=>s.key==='location').state==='done',online);
  assert.equal(runnerConnection(b.ownRunner.runner,now).ok,online);
  assert.equal(onboardingState(b).connection[0],online?'Runner online':'Runner offline');
 }
});
test('the board judges runner health against the server time it was read at, not the browser clock',async()=>{
 const app=await source('../src/dashboard/app.js'),backend=await source('../src/dashboard/backend.js');
 assert.match(backend,/const ownRunnerView=async projectKey=>\(\{[^\n]*checkedAt:new Date\(\)\.toISOString\(\)\}\)/);
 assert.match(app,/const serverNow=Date\.parse\(board\.ownRunner\?\.checkedAt\)\|\|Date\.now\(\);/);
 assert.match(app,/setupSteps\(board,serverNow\)/);
 assert.match(app,/const runnerLine=r=>[^\n]*runnerHealth\(\{paired:r\?\.state==='PAIRED',lastSeen:r\?\.lastSeen,now:serverNow\}\)\.label/);
 assert.doesNotMatch(app,/'Connected','last seen '/);
 // The saved mode is "Selected": it says nothing about whether the runner is online.
 assert.doesNotMatch(app,/pill\('Active','pass'\)/);assert.equal((app.match(/pill\('Currently saved','neutral'\)/g)??[]).length,2);
});
test('the issue panel gets the runner check-in time from the same record as the board',async()=>{
 const backend=await source('../src/review/backend.js');
 assert.match(backend,/await ownRunners\.status\(pKey\)/);assert.match(backend,/lastSeen:paired\?runner\.lastSeen\?\?null:null/);
});

// ---- Panel readiness: Your runner row ----
const ownState=(ownRunner,over={})=>({status:'APPROVED',issue:{id:'1',status:'QA'},current:{at:at(60000),executionMode:'BROWSER_AGENT',mission:{criteria:['See "Welcome"']}},customerAllowance:{executionEnabled:true,remaining:3},ownRunner:{executionMode:'OWN_RUNNER',targetUrl:'https://staging.example.internal/',...ownRunner},...over});
const ownOpts={customer:{state:'OWN_RUNNER'},policy:{qaStatus:'QA'},mode:'BROWSER_AGENT',now};
const row=(r,id)=>r.rows.find(x=>x.id===id);
test('Your runner is Ready only when it checked in recently; offline warns without blocking the run',()=>{
 assert.equal(row(readinessOf(ownState({paired:true,lastSeen:at(30000)}),ownOpts),'own-runner').status,'ready');
 const off=row(readinessOf(ownState({paired:true,lastSeen:at(25*3600000)}),ownOpts),'own-runner');
 assert.equal(off.status,'offline');assert.equal(off.detail,'Paired, but offline (last seen 25 h ago). Start your runner.');
 assert.match(off.next,/waits up to 30 minutes/);
 assert.equal(isSetupBlocker(off),false);assert.deepEqual(setupPill(off),['Offline','warn']);
 assert.equal(row(readinessOf(ownState({paired:true,lastSeen:null}),ownOpts),'own-runner').status,'offline');
 assert.equal(row(readinessOf(ownState({paired:false}),ownOpts),'own-runner').status,'blocked');
});
test('the Approval row treats a changed run location like the panel headline does',()=>{
 const moved=readinessOf(ownState({paired:true,lastSeen:at(0),changedAt:at(1000)},{current:{at:at(60000),executionMode:'BROWSER_AGENT',mission:{criteria:['See "Welcome"']}}}),ownOpts);
 assert.equal(row(moved,'mission').status,'blocked');assert.equal(row(moved,'mission').detail,'Where these checks run changed after they were approved.');
 const before=readinessOf(ownState({paired:true,lastSeen:at(0),changedAt:at(120000)}),ownOpts);
 assert.equal(row(before,'mission').status,'ready');
});

// ---- Setup section: count, pills and location agree ----
test('the setup count is exactly the rows whose pill says Needs setup',()=>{
 const r=readinessOf({...ownState({paired:false}),status:'DRAFT',issue:{id:'1',status:'To Do'}},ownOpts);
 assert.deepEqual(setupPill(row(r,'mission')),['Needs approval','warn']);
 const needsSetup=r.rows.filter(x=>setupPill(x)[0]==='Needs setup');
 assert.deepEqual(needsSetup.map(x=>x.id),['status','own-runner']);
 assert.equal(setupCountText(r.rows),'2 items to finish');assert.equal(r.rows.filter(isSetupBlocker).length,needsSetup.length);
 assert.deepEqual(setupPill({id:'criteria',status:'blocked'}),['Needs rewording','warn']);
 assert.equal(setupCountText([{id:'mission',status:'blocked'}]),'nothing to finish');
});
test('where checks run follows the actual mode, not the CUSTOMER path',()=>{
 assert.equal(readinessOf(ownState({paired:true,lastSeen:at(0)}),ownOpts).location,'OWN_RUNNER');
 const hosted=readinessOf({...ownState({}),ownRunner:undefined,projectConfig:{defaultPreviewUrl:'https://x.vercel.app/'}},{...ownOpts,customer:{state:'CONNECTED_PAUSED'}});
 assert.equal(hosted.path,'CUSTOMER');assert.equal(hosted.location,'HOSTED');
 assert.match(locationSentence('OWN_RUNNER'),/^Your runner opens your site/);assert.doesNotMatch(locationSentence('OWN_RUNNER'),/ReadyCheck’s browser/);
 assert.match(locationSentence('HOSTED'),/^ReadyCheck’s browser opens your preview/);assert.equal(locationSentence('LEGACY'),'');
});
test('the panel builds the setup summary from the shared rules',async()=>{
 const main=await source('../src/main.js');
 assert.match(main,/const setupBlockers=blockers\.filter\(isSetupBlocker\);/);
 assert.match(main,/Setup \(\$\{esc\(setupCountText\(setupRows\)\)\}\)/);
 assert.match(main,/pill\(\.\.\.setupPill\(r\)\)/);
 assert.doesNotMatch(main,/onCustomerPath\?' ReadyCheck’s browser opens your preview/);
});

// ---- A passed result that cannot run again now ----
test('nothing in the way keeps the green pass',()=>assert.equal(passBlocker({}),null));
test('an expired or moved approval, the QA status, or missing setup is named first',()=>{
 assert.equal(passBlocker({expired:true}).title,'Passed earlier — approve again to re-run');
 assert.match(passBlocker({expired:true,moved:true}).why,/changed after they were approved/);
 assert.equal(passBlocker({setupBlockers:[{id:'status',detail:'x'}],qaStatus:'Ready for QA'}).title,'Passed earlier — move ticket to “Ready for QA” to run');
 assert.equal(passBlocker({setupBlockers:[{id:'own-runner',detail:'No runner is paired with this project.'}]}).title,'Passed earlier — pair a runner to run again');
 assert.equal(passBlocker({setupBlockers:[{id:'runner',detail:'x'}]}).title,'Passed earlier — connect browser checks to run again');
 assert.equal(passBlocker({block:{kind:'setup',text:'x'}}).title,'Passed earlier — finish setup to run again');
 // Site-wide run limits do not make a pass less current.
 for(const kind of ['paused','used','billing'])assert.equal(passBlocker({block:{kind,text:'x'}}),null);
});
test('the earlier pass becomes a sub-line with its date and build',()=>{
 assert.equal(lastPassLine({n:3,dayText:'9 Dec 2026',build:'abc1234'}),'Last result: all 3 checks passed on 9 Dec 2026, build abc1234.');
 assert.equal(lastPassLine({n:1,dayText:'9 Dec 2026'}),'Last result: the 1 check passed on 9 Dec 2026.');
});
test('the panel headline uses one readiness answer for a passed run',async()=>{
 const main=await source('../src/main.js');
 assert.match(main,/const stopNow=approved&&!editor\?passBlocker\(\{expired,moved,sameBuildRepeat,repeatBuild:currentRun\?\.build\?buildOf\(currentRun\):'',setupBlockers,block,qaStatus:s\.readiness\?\.qaStatus,expiryHours\}\):null;/);
 assert.match(main,/else if\(verdict==='PASSED'&&stopNow\)head=\{pill:\[stopNow\.pill,'warn'\],title:stopNow\.title,sub:meta\};/);
 // A workflow block must not conceal a second runner problem.
 assert.match(main,/\$\{offlineHtml\}\$\{readinessActions\}\$\{moreHtml\}/);
 assert.doesNotMatch(main,/\$\{block\?'':offlineHtml\}/);
});

// ---- Board: a pass on a lapsed approval is not a clean pass ----
test('a passed ticket whose approval is older than 24 hours needs approval on the board',()=>{
 const row=approvedAt=>classifyIssueRow({issue:{id:'1',key:'A-1'},reviewState:{status:'APPROVED',revision:2,current:{at:approvedAt,mission:{version:'v1',criteria:['x']}}},hostedJobs:[{mode:'BROWSER_AGENT',missionVersion:'v1',approvalRevision:2,startedAt:at(3600000),result:{verdict:'PASSED',completedAt:at(3600000)}}],now});
 const fresh=row(at(2*3600000)),old=row(at(25*3600000));
 assert.deepEqual([fresh.bucket,fresh.approvalLapsed],['VERIFIED_PASSED',false]);
 assert.deepEqual([old.bucket,old.approvalLapsed,old.latestVerdict],['AWAITING_APPROVAL',true,'PASSED']);
 const board=summarizeBoard('A',[old],{});assert.equal(board.counts.verifiedPassed,0);assert.equal(board.counts.awaitingApproval,1);assert.notEqual(board.shipConfidence,'HIGH');
});
