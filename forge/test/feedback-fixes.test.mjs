import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {splitParagraphIntoBehaviors,splitTicketRequirements,extractObligations,mapRequirementsToChecks,gapLine,suggestedMissingChecks} from '../src/review/requirement-coverage.mjs';
import {passBlocker,decisionSummary} from '../src/review/panel-status.mjs';
import {nextActionForRow,rowNextAction,evidenceProfile,boardState,boardCounts,approvalTooOld,approvalExpiryLabel} from '../src/execution/presentation.mjs';
import {createSiteCheckService,SITE_DYNAMIC_APP} from '../src/review/site-check.mjs';
import {INSPECT_FAILED} from '../src/shared/target.mjs';
import {createReviewService} from '../src/review/service.mjs';
import {createProjectConfigService} from '../src/review/project-config.mjs';
import {createCustomerAdmission} from '../src/customer/admission.mjs';
import {classifyIssueRow,summarizeBoard} from '../src/dashboard/service.mjs';

test('Finding 2: passBlocker never forces artificial deployments and supports configurable approval expiry + controlled same-build reruns',async()=>{
 const lapsed=passBlocker({expired:true,sameBuildRepeat:true,repeatBuild:'808d3eaeff'});
 assert.equal(lapsed.pill,'Approval expired');
 assert.match(lapsed.title,/approve again to re-run/i);
 assert.match(lapsed.why,/24 hours.*808d3eaeff.*controlled rerun on the same build/i);

 const customExpiry=passBlocker({expired:true,sameBuildRepeat:true,repeatBuild:'808d3eaeff',expiryHours:72});
 assert.match(customExpiry.why,/3 days/i);

 const movedBoth=passBlocker({expired:true,moved:true,sameBuildRepeat:true,repeatBuild:'808d3eaeff'});
 assert.match(movedBoth.why,/where these checks run changed/i);

 // Configurable approval expiry in project-config (24h, 72h, 168h, 0 = no time expiry).
 const kvData=new Map();
 const kv={get:async k=>structuredClone(kvData.get(k)),set:async(k,v)=>{kvData.set(k,structuredClone(v));},delete:async k=>{kvData.delete(k);},create:async(k,v)=>{if(kvData.has(k))throw Error('exists');kvData.set(k,structuredClone(v));}};
 const cfgSvc=createProjectConfigService({store:kv,canAdminister:async()=>true,clock:()=>'2026-12-10T10:00:00.000Z'});
 await cfgSvc.save('KAN',{defaultPreviewUrl:'https://demo.vercel.app/',qaStatus:'Ready for QA'},'admin');
 const saved7d=await cfgSvc.saveApprovalExpiry('KAN',168,'admin');
 assert.equal(saved7d.approvalExpiryHours,168);
 assert.equal((await cfgSvc.get('KAN')).approvalExpiryHours,168);
 const savedNever=await cfgSvc.saveApprovalExpiry('KAN',0,'admin');
 assert.equal(savedNever.approvalExpiryHours,0);
 assert.equal(approvalExpiryLabel(0),'no time expiry');
 assert.equal(approvalTooOld('2025-01-01T00:00:00.000Z',Date.parse('2026-12-10T10:00:00.000Z'),0),false);
 await assert.rejects(cfgSvc.saveApprovalExpiry('KAN',48,'admin'),/Approval expiry must be/);

 // Controlled same-build reruns in customer/admission.mjs:
 // Default refuses accidental duplicate runs on the same build; explicit `allowSameBuildRerun: true` mints a new audited job slot!
 const secretsData=new Map();
 const secrets={get:async k=>structuredClone(secretsData.get(k)),create:async(k,v)=>{if(secretsData.has(k))throw Error('exists');secretsData.set(k,structuredClone(v));}};
 await kv.set('hosted-setup-v1:KAN:1',{operation:'CONNECT'});
 let clockMs=Date.parse('2026-12-10T10:00:00.000Z');
 const reviewState={
  issue:{id:'10002',key:'KAN-2',projectKey:'KAN',title:'Filter',description:'Shows "3 products".',status:'Ready for QA'},
  sourceHash:'hash-kan2',
  revision:2,
  status:'APPROVED',
  canEdit:true,
  current:{revision:2,type:'APPROVED',actor:'reviewer-1',at:'2026-12-08T10:00:00.000Z',executionMode:'BROWSER_AGENT',mission:{version:'v1',criteria:['See "3 products".'],assumptions:[],questions:[]}}
 };
 let remoteCalls=0;
 const admission=createCustomerAdmission({
  store:kv,
  secrets,
  review:{load:async()=>reviewState},
  projectConfig:cfgSvc,
  enabled:()=>true,
  runLimit:()=>6,
  verifyTarget:async()=>({sha:'808d3eaeff1234',url:'https://demo.vercel.app/'}),
  remote:async()=>{remoteCalls++;return {id:'remote-'+remoteCalls};},
  now:()=>clockMs
 });
 // Even though approval is 48h old, approvalExpiryHours=0 allows the run without re-approval!
 const baseReq={confirm:true,revision:2,version:'v1',sourceHash:'hash-kan2',previewUrl:'https://demo.vercel.app/',signInPath:'',testAccountRevision:''};
 const first=await admission.request('10002',baseReq,'reviewer-1');
 assert.equal(first.status,'QUEUED');
 // Complete the first run so it is no longer in-flight.
 const firstJob=await kv.get('customer-job-v1:1');
 const firstSecret=await secrets.get('customer-job-v1:1');
 await admission.complete({slot:1,token:firstSecret.token,result:{jobId:firstJob.id,missionVersion:'v1',build:'808d3eaeff1234',mode:'BROWSER_AGENT',provenance:'SONNET',verdict:'PASSED',reason:'1 of 1 passed',evidence:['PASSED: See "3 products". [observation 0] 3 products'],integrity:true}});
 // Without explicit opt-in, same-build repeat is still refused (protects against accidental double-submits).
 await assert.rejects(admission.request('10002',baseReq,'reviewer-1'),/duplicate run of these checks on this build/);
 // With explicit opt-in (`allowSameBuildRerun: true`), controlled rerun succeeds and records `sameBuildRerun: true`!
 const rerun=await admission.request('10002',{...baseReq,allowSameBuildRerun:true},'reviewer-1');
 assert.equal(rerun.status,'QUEUED');
 const secondJob=await kv.get('customer-job-v1:2');
 assert.equal(secondJob.sameBuildRerun,true);
 assert.notEqual(secondJob.id,firstJob.id);
});

test('Finding 2: site-check explains dynamic SPA script restriction on Vercel previews while preserving anti-probing on other hosts',async()=>{
 const store=new Map();
 const kv={get:async k=>store.get(k),set:async(k,v)=>store.set(k,v)};
 const vercelSvc=createSiteCheckService({
  store:kv,
  canAdminister:async()=>true,
  previewUrlFor:async()=>'https://my-next-app.vercel.app/',
  verifyTarget:async()=>{throw Error('This release supports self-contained static synthetic previews only');}
 });
 const rVercel=await vercelSvc.check('KAN','admin-1');
 assert.equal(rVercel.ok,false);
 assert.equal(rVercel.text,SITE_DYNAMIC_APP);
 assert.match(rVercel.text,/React, Next\.js, or Vue.*Your own runner/i);

 // Non-Vercel host still returns the single generic anti-probing message.
 const otherSvc=createSiteCheckService({
  store:kv,
  canAdminister:async()=>true,
  previewUrlFor:async()=>'https://staging.example.com/',
  connectionFor:async()=>1,
  verifyTarget:async()=>{throw Error('This release supports self-contained static synthetic previews only');}
 });
 const rOther=await otherSvc.check('KAN','admin-1');
 assert.equal(rOther.ok,false);
 assert.equal(rOther.text,INSPECT_FAILED);
});

test('Finding 3: multi-sentence ticket descriptions split into individual behaviors and map accurately to checks (KAN-2 gap)',()=>{
 const kan2Desc='The catalogue shows 3 products including Camp Mug. Selecting Available only filters to 2 products and hides Camp Mug. Clearing the filter restores all 3 products.';
 const split=splitTicketRequirements(kan2Desc);
 assert.deepEqual(split.requirements,[
  'The catalogue shows 3 products including Camp Mug.',
  'Selecting Available only filters to 2 products and hides Camp Mug.',
  'Clearing the filter restores all 3 products.'
 ]);

 // Preserve abbreviations, decimals, and quoted sentences when splitting paragraphs.
 assert.deepEqual(
  splitParagraphIntoBehaviors('Total is $80.00 (e.g. before discount). Clicking "Apply code" shows "Total $72.00".'),
  ['Total is $80.00 (e.g. before discount).','Clicking "Apply code" shows "Total $72.00".']
 );

 // KAN-2 saved 3 checks omit Clear filter and omit checking Camp Mug on the initial catalogue listing.
 const checks3=[
  'See "3 products".',
  'From "3 products", click "Available only", then see "2 products".',
  'From "3 products", click "Available only", then no longer see "Camp Mug".'
 ];
 const cov3=mapRequirementsToChecks(kan2Desc,checks3);
 assert.equal(cov3.total,3);
 assert.equal(cov3.items[0].status,'partial','3 products is checked, but Camp Mug on initial load is not checked by a See check');
 assert.deepEqual(cov3.items[0].missingObligations,['Camp Mug']);
 assert.equal(cov3.items[1].status,'matched');
 assert.deepEqual(cov3.items[1].matchedChecks.map(c=>c.num),[2,3]);
 assert.equal(cov3.items[2].status,'unchecked');
 assert.equal(gapLine(cov3.items[2].text),'Clearing the filter restores all 3 products — not checked');

 // Multi-obligation product list: checking only "3 products" and "Trail Backpack" is PARTIAL, never fully covered!
 const multiProdDesc='The catalogue lists Trail Backpack, Camp Mug, and Rain Jacket, with "3 products". Selecting Available only filters to 2 products and hides Camp Mug. Clearing the filter restores all 3 products.';
 const partialChecks=[
  'See "3 products".',
  'See "Trail Backpack".',
  'From "3 products", click "Available only", then see "2 products".'
 ];
 const multiCov=mapRequirementsToChecks(multiProdDesc,partialChecks);
 assert.equal(multiCov.items[0].status,'partial','missing Camp Mug and Rain Jacket must be Partly matched');
 assert.deepEqual(multiCov.items[0].missingObligations,['Camp Mug','Rain Jacket']);
 assert.equal(gapLine(multiCov.items[0].text,multiCov.items[0].missingObligations),'Camp Mug, Rain Jacket — not checked');
 assert.equal(multiCov.items[1].status,'partial','hiding Camp Mug is not checked yet');
 assert.deepEqual(multiCov.items[1].missingObligations,['hides Camp Mug']);
 assert.equal(multiCov.items[2].status,'unchecked');

 // Covering every named obligation transitions each sentence from partial/unchecked to matched.
 const fullChecks=[
  'See "3 products".',
  'See "Trail Backpack".',
  'See "Camp Mug".',
  'See "Rain Jacket".',
  'From "3 products", click "Available only", then see "2 products".',
  'From "3 products", click "Available only", then no longer see "Camp Mug".',
  'From "2 products", click "Clear filter", then see "3 products".'
 ];
 const fullCov=mapRequirementsToChecks(multiProdDesc,fullChecks);
 assert.equal(fullCov.matchedCount,3);
 assert.equal(fullCov.partialCount,0);
 assert.equal(fullCov.uncheckedCount,0);

 // Explicit recorded omissions are respected even if a check shares words.
 const covOmitted=mapRequirementsToChecks(kan2Desc,fullChecks,['Clearing the filter restores all 3 products.']);
 assert.equal(covOmitted.items[2].status,'unchecked');
 assert.equal(covOmitted.items[2].recordedNotCovered,true);

 // Concrete missing-check suggestions (Finding #3): KAN-3 yields direct one-click checks for Trail Backpack, Camp Mug, Rain Jacket.
 const kan3Desc='The catalogue shows 3 products: Trail Backpack, Camp Mug, and Rain Jacket, with "3 products".';
 const sugKan3=suggestedMissingChecks(kan3Desc,['See "3 products".']);
 assert.deepEqual(sugKan3.direct.map(d=>d.label),['Trail Backpack','Camp Mug','Rain Jacket']);
 assert.deepEqual(sugKan3.direct.map(d=>d.sentence),['See "Trail Backpack".','See "Camp Mug".','See "Rain Jacket".']);
 assert.equal(sugKan3.guided.length,0);

 // Once all 3 are added, zero suggestions remain!
 const sugKan3Done=suggestedMissingChecks(kan3Desc,['See "3 products".','See "Trail Backpack".','See "Camp Mug".','See "Rain Jacket".']);
 assert.equal(sugKan3Done.direct.length,0);
 assert.equal(sugKan3Done.guided.length,0);
});

test('Finding 7: Release Board provides actionable Next actions with explicit external dependency attribution and never forces artificial deploys',()=>{
 // In-app vs external dependency classification
 const writeAct=rowNextAction({bucket:'NOT_STARTED'});
 assert.equal(writeAct.label,'Write checks');
 assert.equal(writeAct.kind,'in_app');

 const gapAct=rowNextAction({bucket:'AWAITING_APPROVAL',approvalLapsed:true,latestVerdict:'PASSED',detectedGapCount:2});
 assert.equal(gapAct.label,'Review 2 gaps');
 assert.equal(gapAct.kind,'in_app');

 const approveAct=rowNextAction({bucket:'AWAITING_APPROVAL',approvalLapsed:true,latestVerdict:'PASSED',detectedGapCount:0});
 assert.equal(approveAct.label,'Approve again');
 assert.equal(approveAct.kind,'in_app');

 const qaMoveAct=rowNextAction({bucket:'APPROVED_PENDING_CHECK',jiraStatus:'In Progress'},{qaStatus:'Ready for QA'});
 assert.equal(qaMoveAct.label,'Move to Ready for QA');
 assert.equal(qaMoveAct.kind,'external');
 assert.equal(qaMoveAct.dependency,'Jira workflow');

 const failAct=rowNextAction({bucket:'FAILED',latestVerdict:'FAILED'});
 assert.equal(failAct.label,'Review failure');
 assert.equal(failAct.kind,'in_app');
 assert.equal(failAct.action,'issue');

 assert.equal(nextActionForRow({bucket:'APPROVED_PENDING_CHECK',jiraStatus:'Ready for QA'},{qaStatus:'Ready for QA'}),'Run browser check');
 assert.equal(nextActionForRow({bucket:'VERIFIED_PASSED',coverage:'REVIEWED'}),'Approved checks passed');
 assert.equal(nextActionForRow({bucket:'VERIFIED_PASSED',coverage:'UNKNOWN'}),'Confirm coverage');
 assert.equal(nextActionForRow({bucket:'VERIFIED_PASSED',coverage:'PARTIAL',notCoveredCount:1}),'Review 1 gap');
 assert.equal(nextActionForRow({bucket:'STALE'}),'Review ticket changes');
 assert.equal(nextActionForRow({bucket:'LOAD_ERROR'}),'Refresh board');

 const app=readFileSync(new URL('../src/dashboard/app.js',import.meta.url),'utf8');
 assert.match(app,/<th scope="col">Next action<\/th>/);
 assert.match(app,/rowNextAction\(/);
 assert.match(app,/class="rc-row-action"/,'in-app next actions render as direct clickable buttons');
 assert.match(app,/class="rc-dep-tag"/,'external prerequisites show an explicit dependency badge');
 assert.match(app,/rc-checklist-fit/,'compatibility assessment appears at the top of Setup checklist');
 assert.match(app,/id="cfg-approval-expiry"/,'approval expiry selector lives in Setup workflow tab');
 assert.doesNotMatch(app,/class="rc-legend-btn"/);
 assert.match(app,/rc-app-fit/);
 assert.match(app,/id="rc-build-id"/);

 // Board vs Panel status alignment: KAN-2 (passed + 2 coverage gaps + expired approval) leads with Coverage gaps on BOTH Board and Panel;
 // KAN-1 (expired approval, no gaps) unifies under Approval expired on BOTH filter and badge.
 const kan2Row=classifyIssueRow({
  issue:{id:'2',key:'KAN-2',title:'Catalogue filter',description:'The catalogue shows 3 products including Camp Mug. Selecting Available only filters to 2 products and hides Camp Mug. Clearing the filter restores all 3 products.',status:'Ready for QA'},
  reviewState:{status:'APPROVED',revision:2,current:{type:'APPROVED',at:'2026-12-08T10:00:00.000Z',mission:{version:'v2',criteria:['See "3 products".','From "3 products", click "Available only", then see "2 products".','From "3 products", click "Available only", then no longer see "Camp Mug".']}}},
  hostedJobs:[{jobKind:'CUSTOMER',mode:'BROWSER_AGENT',missionVersion:'v2',approvalRevision:2,startedAt:'2026-12-08T10:01:00.000Z',build:'808d3eaeff12',result:{verdict:'PASSED',completedAt:'2026-12-08T10:02:00.000Z',reason:'3 of 3 passed'}}],
  now:Date.parse('2026-12-10T10:00:00.000Z')
 });
 assert.equal(kan2Row.detectedGapCount,2);
 assert.equal(boardState(kan2Row),'PARTIAL_PASS','KAN-2 leads with Coverage gaps on the Board, matching the Ticket Panel');
 assert.equal(rowNextAction(kan2Row).label,'Review 2 gaps');

 // Breakdown bar and filter chips use the exact same activeScopeCounts (no 10 vs 11 Done-ticket mismatch).
 assert.match(app,/healthBarHtml\(activeScopeCounts,primaryMoved\(activeScopeRows\)\)/);
 assert.match(app,/countsBar\(activeScopeCounts\)/);

 // Decision Summary (Finding #4) produces one compact 4-part verdict with coverage-first next step.
 const ds=decisionSummary({
  status:'APPROVED',verdict:'PASSED',checksCount:3,build:'808d3eaeff',runDay:'8 Dec 2026',
  gapCount:2,expired:true,expiryHours:24,hasRun:true
 });
 assert.equal(ds.browser.value,'3 checks passed (build 808d3eaeff, 8 Dec 2026)');
 assert.equal(ds.coverage.value,'2 requirement gaps');
 assert.equal(ds.approval.value,'Expired (24 hours limit)');
 assert.equal(ds.next.value,'Review 2 coverage gaps, then approve');
});

test('Findings 4, 5, 6 & Version Check: decision summary, coverage-first CTA, deduplicated panel, build ID, and parallel loads',async()=>{
 const main=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
 assert.match(main,/id="rc-decision-summary"/);
 assert.match(main,/id="rc-attention"/);
 assert.ok(main.indexOf('${attentionCardHtml()}')<main.indexOf('What the browser saw'),'attention card appears before long evidence section');
 assert.match(main,/Review \$\{gapTotal\} coverage/);
 assert.match(main,/Approve partial coverage/);
 assert.doesNotMatch(main,/id="rc-coverage"/,'removed duplicate coverage warnbox inside results section');
 assert.match(main,/id="rc-approval-form"/);
 assert.match(main,/id="rc-coverage-map"/);
 assert.match(main,/id="rc-other-methods"/);
 assert.match(main,/id="rc-build-id"/);
 assert.match(main,/id="rc-coverage-blocked-note"/,'hides contradictory full-coverage checkbox when requirement gaps exist');
 assert.doesNotMatch(main,/Covered by \$\{it\.matchedChecks/,'never overclaims full coverage from heuristic matching');
 assert.doesNotMatch(main,/simakk\.readycheck\.pilot/,'removed dead Jira property round-trip on every panel load');

 // Evidence profile clarifies fresh hosted runs capture step-by-step replay frames.
 const shotOnly=evidenceProfile({mode:'BROWSER_AGENT',result:{evidence:['PASSED: See "3 products".']}},[{criterion:'See "3 products".',status:'PASSED'}],{hasReplay:false,hasScreenshot:true});
 assert.match(shotOnly.note,/fresh public hosted runs capture step-by-step replay automatically/i);

 // Judge checklist includes both fresh fully-covered Replay pass and deliberate diagnostic failure (in private release repo).
 const checklistUrl=new URL('../../JUDGE-CHECKLIST.md',import.meta.url);
 if(existsSync(checklistUrl)){
  const checklist=readFileSync(checklistUrl,'utf8');
  assert.match(checklist,/Ticket A.*Replay/i);
  assert.match(checklist,/Ticket B.*Deliberate failure/i);
 }

 // review.load runs readIssue, history, and canEdit concurrently for numeric issue IDs.
 const data=new Map();
 const store={get:async k=>data.get(k),set:async(k,v)=>data.set(k,v),create:async(k,v)=>data.set(k,v)};
 let inFlight=0,maxInFlight=0;
 const track=async fn=>{inFlight++;maxInFlight=Math.max(maxInFlight,inFlight);await new Promise(r=>setTimeout(r,5));const v=fn();inFlight--;return v;};
 const svc=createReviewService({
  store,
  readIssue:id=>track(()=>({id:String(id),key:`KAN-${id}`,projectKey:'KAN',title:'T',description:'Shows "3 products".',status:'Ready for QA'})),
  canEdit:()=>track(()=>true)
 });
 const loaded=await svc.load('10002');
 assert.equal(loaded.issue.key,'KAN-10002');
 assert.equal(loaded.canEdit,true);
 assert.ok(maxInFlight>=2,'readIssue and canEdit run in parallel on numeric issue IDs');
});
