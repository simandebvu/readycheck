import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createBrowserDriver} from './browser.mjs';
import {runDeterministicLoop} from './deterministic.mjs';
import {createOwnExecutor} from '../own/executor.mjs';
import {enforceEvidencePolicy} from '../../forge/src/own-runner/policy.mjs';
import {draftChecksFromTicket} from '../../forge/src/review/ticket-draft.mjs';
import {mapRequirementsToChecks,suggestedMissingChecks} from '../../forge/src/review/requirement-coverage.mjs';
import {exportPlaywrightSpec,exportReleasePlaywrightSuite,releaseSuiteFilename} from '../../forge/src/review/playwright-export.mjs';
import {explainExecution} from '../../forge/src/execution/explain.mjs';
import {classifyIssueRow} from '../../forge/src/dashboard/service.mjs';

const DEMO_DIR=new URL('../../../demo-storefront/',import.meta.url);
const demoHtml=await readFile(new URL('index.html',DEMO_DIR),'utf8');
const demoCss=await readFile(new URL('styles.css',DEMO_DIR),'utf8');
const demoJs=await readFile(new URL('app.js',DEMO_DIR),'utf8');
const demoBuildConfig=await readFile(new URL('build-config.js',DEMO_DIR),'utf8');

function offlineChromium(chromium,origin,buildOverrides=null){
 const html=buildOverrides
  ?demoHtml.replace('<script src="app.js"></script>',`<script>window.JUNIPER_BUILD=${JSON.stringify(buildOverrides)};</script><script src="app.js"></script>`)
  :demoHtml;
 return {
  async launch(opts){
   const b=await chromium.launch(opts);
   const origNewContext=b.newContext.bind(b);
   b.newContext=async cOpts=>{
    const ctx=await origNewContext(cOpts);
    const origNewPage=ctx.newPage.bind(ctx);
    ctx.newPage=async()=>{
     const p=await origNewPage();
     await p.route(origin+'/**',async route=>{
      const path=new URL(route.request().url()).pathname;
      if(path==='/styles.css')await route.fulfill({status:200,contentType:'text/css',body:demoCss});
      else if(path==='/build-config.js')await route.fulfill({status:200,contentType:'application/javascript',body:demoBuildConfig});
      else if(path==='/app.js')await route.fulfill({status:200,contentType:'application/javascript',body:demoJs});
      else await route.fulfill({status:200,contentType:'text/html',body:html});
     });
     return p;
    };
    return ctx;
   };
   return b;
  }
 };
}

const CHECKOUT_MISSION={
 version:'checkout-v1',
 criteria:[
  'See "Cart (0)".',
  'From "Cart (0)", click "Add to cart: Field Backpack", then see "Cart (1)".',
  'From "Subtotal $80.00", fill "Promo code" with "SAVE10", then see "Code ready: SAVE10".',
  'From "Code ready: SAVE10", click "Apply code", then see "Total $72.00".',
  'From "Total $72.00", click "Checkout", then see "Checkout details".',
  'From "Checkout details", click "Place test order", then see "Thanks for your order".',
  'No console errors.',
  'No failed requests.'
 ]
};

test('E2E: real Juniper Supply Co. 8-check checkout journey passes in Chromium with 0 AI calls, replay frames, and screenshot',async()=>{
 const {chromium}=await import('playwright');
 const origin='https://juniper-fixed.local.test';
 const started=Date.now();
 const driver=await createBrowserDriver(offlineChromium(chromium,origin),{origin,replay:true,settle:{intervalMs:50,capMs:500}});
 try{
  await driver.open(origin+'/');
  const res=await runDeterministicLoop({mission:CHECKOUT_MISSION,browser:driver,authorize:async()=>{},maxSteps:12});
  const elapsed=Date.now()-started;
  assert.equal(res.verdict,'PASSED',JSON.stringify(res.evidence));
  assert.equal(res.provenance,'DETERMINISTIC');
  assert.equal(res.modelCalls,0);
  assert.equal(res.stageProgress.passed,8);
  assert.equal(res.stageProgress.total,8);
  assert.equal(res.stageProgress.percent,100);
  assert.equal(res.history.length,5);
  assert.equal(driver.frames().length,5);
  assert.equal(res.screenshot?.mime,'image/jpeg');
  assert.ok(elapsed<15000,`Expected fast E2E checkout run, took ${elapsed}ms`);
 }finally{
  await driver.close();
 }
});

test('E2E: Fail (buggy promo build) -> Fix -> Pass -> Stale (ticket edited) full Jira lifecycle',async()=>{
 const {chromium}=await import('playwright');
 const origin='https://juniper-lifecycle.local.test';

 // Beat 1: Buggy build (PROMO_FIXED: false -> applying SAVE10 leaves total at $80.00 instead of $72.00)
 const buggyDriver=await createBrowserDriver(offlineChromium(chromium,origin,{PROMO_FIXED:false}),{origin,settle:{intervalMs:50,capMs:500}});
 let buggyResult;
 try{
  await buggyDriver.open(origin+'/');
  buggyResult=await runDeterministicLoop({mission:CHECKOUT_MISSION,browser:buggyDriver,authorize:async()=>{},maxSteps:12});
 }finally{
  await buggyDriver.close();
 }
 assert.equal(buggyResult.verdict,'FAILED');
 assert.equal(buggyResult.modelCalls,0);
 assert.ok(buggyResult.stageProgress.passed>=4,`Expected partial progress on earlier checks, got ${buggyResult.stageProgress.passed}`);
 assert.ok(buggyResult.stageProgress.failed>=1);
 assert.ok(buggyResult.evidence.some(l=>l.startsWith('FAILED: From "Code ready: SAVE10", click "Apply code", then see "Total $72.00".')));

 const issue={id:'200',key:'SHOP-101',projectKey:'SHOP',title:'Checkout 2.0 promo discount',description:'Apply SAVE10 promo code for 10% off at checkout.',status:'Ready for QA',statusCategory:'indeterminate'};
 const approvedReview={
  issue,sourceHash:'hash-1',revision:2,status:'APPROVED',checksVersion:1,
  current:{type:'APPROVED',at:new Date().toISOString(),mission:CHECKOUT_MISSION,coverageReviewed:true},
  history:[{revision:1,type:'DRAFT',mission:CHECKOUT_MISSION},{revision:2,type:'APPROVED',mission:CHECKOUT_MISSION}]
 };
 const buggyJob={id:'job-buggy',mode:'BROWSER_AGENT',missionVersion:CHECKOUT_MISSION.version,approvalRevision:2,build:'buggy-sha1',result:{...buggyResult,completedAt:new Date().toISOString()}};

 const mcpFailed=explainExecution(approvedReview,{jobs:[buggyJob]});
 assert.equal(mcpFailed.status,'FAILED');
 assert.equal(mcpFailed.provenance,'DETERMINISTIC');
 assert.ok(mcpFailed.stageProgress.percent>0&&mcpFailed.stageProgress.percent<100);
 const boardFailedRow=classifyIssueRow({issue,reviewState:approvedReview,hostedJobs:[buggyJob]});
 assert.equal(boardFailedRow.bucket,'FAILED');
 assert.equal(boardFailedRow.latestProvenance,'DETERMINISTIC');

 // Beat 2: Fixed build -> 8/8 PASSED
 const fixedDriver=await createBrowserDriver(offlineChromium(chromium,origin,{PROMO_FIXED:true}),{origin,settle:{intervalMs:50,capMs:500}});
 let fixedResult;
 try{
  await fixedDriver.open(origin+'/');
  fixedResult=await runDeterministicLoop({mission:CHECKOUT_MISSION,browser:fixedDriver,authorize:async()=>{},maxSteps:12});
 }finally{
  await fixedDriver.close();
 }
 assert.equal(fixedResult.verdict,'PASSED');
 assert.equal(fixedResult.stageProgress.percent,100);
 const fixedJob={id:'job-fixed',mode:'BROWSER_AGENT',missionVersion:CHECKOUT_MISSION.version,approvalRevision:2,build:'fixed-sha2',result:{...fixedResult,completedAt:new Date().toISOString()}};
 const boardPassedRow=classifyIssueRow({issue,reviewState:approvedReview,hostedJobs:[buggyJob,fixedJob]});
 assert.equal(boardPassedRow.bucket,'VERIFIED_PASSED');
 assert.equal(boardPassedRow.criteria.length,8);

 // Beat 3: Requirement drift (ticket description changed -> STALE)
 const staleReview={...approvedReview,status:'STALE'};
 const mcpStale=explainExecution(staleReview,{jobs:[buggyJob,fixedJob]});
 assert.equal(mcpStale.status,'STALE');
 const boardStaleRow=classifyIssueRow({issue,reviewState:staleReview,hostedJobs:[buggyJob,fixedJob]});
 assert.equal(boardStaleRow.bucket,'STALE');
 assert.deepEqual(boardStaleRow.criteria,[]);
});

test('E2E: auto-drafting, coverage mapping (0 false gaps), and Release Board Playwright suite export',()=>{
 const description=[
  'Acceptance criteria:',
  '- Page shows "Cart (0)"',
  '- Verify URL contains "/checkout"',
  '- No console errors',
  '- No failed API requests'
 ].join('\n');

 const drafted=draftChecksFromTicket(description);
 assert.ok(drafted.criteria.includes('See "Cart (0)".'),JSON.stringify(drafted.criteria));
 assert.ok(drafted.criteria.includes('URL contains "/checkout".'),JSON.stringify(drafted.criteria));
 assert.ok(drafted.criteria.includes('No console errors.'),JSON.stringify(drafted.criteria));
 assert.ok(drafted.criteria.includes('No failed requests.'),JSON.stringify(drafted.criteria));

 // Check 1-click suggestion for an uncovered URL line when removed from saved checks:
 const partialChecks=drafted.criteria.filter(c=>!c.startsWith('URL contains'));
 const missingBefore=suggestedMissingChecks(description,partialChecks);
 assert.ok(missingBefore.direct.some(d=>d.sentence==='URL contains "/checkout".'),JSON.stringify(missingBefore));

 // Once all 4 auto-drafted checks are present, coverage has 0 unchecked / 0 partial gaps:
 const cov=mapRequirementsToChecks(description,drafted.criteria);
 assert.equal(cov.uncheckedCount,0,JSON.stringify(cov.items));
 assert.equal(cov.partialCount,0,JSON.stringify(cov.items));
 assert.equal(cov.matchedCount,4);

 // Export combined Release Board Playwright suite:
 assert.equal(releaseSuiteFilename('SHOP'),'readycheck-shop-release.spec.ts');
 const suite=exportReleasePlaywrightSuite({
  projectKey:'SHOP',
  previewUrl:'https://juniper.vercel.app/',
  tickets:[
   {key:'SHOP-101',title:'Checkout promo',checksVersion:1,criteria:CHECKOUT_MISSION.criteria},
   {key:'SHOP-102',title:'Cart telemetry',checksVersion:2,criteria:drafted.criteria}
  ]
 });
 assert.match(suite,/2 tickets/);
 assert.match(suite,/SHOP-101: Checkout promo/);
 assert.match(suite,/SHOP-102: Cart telemetry/);
 assert.match(suite,/expect\(consoleErrors/);
 assert.match(suite,/expect\(failedRequests/);
 // Single-ticket export still works cleanly:
 const single=exportPlaywrightSpec({issueKey:'SHOP-101',title:'Checkout promo',version:1,previewUrl:'https://juniper.vercel.app/',criteria:CHECKOUT_MISSION.criteria});
 assert.match(single,/npx playwright test readycheck-shop-101\.spec\.ts/);
});

test('E2E: zero-key own-runner deterministic results satisfy all three Forge privacy policies (VERDICT_ONLY, REDACTED_LINES, FULL)',async()=>{
 const {chromium}=await import('playwright');
 const origin='https://juniper-own.local.test';
 for(const policy of ['VERDICT_ONLY','REDACTED_LINES','FULL']){
  const execute=createOwnExecutor({
   call:async()=>({authorized:true,jobId:`own-${policy}`,missionVersion:CHECKOUT_MISSION.version}),
   allowedOrigins:[origin],
   providerFactory:null,
   preferDeterministic:true,
   browserFactory:opts=>createBrowserDriver(offlineChromium(chromium,origin),{...opts,settle:{intervalMs:50,capMs:500}})
  });
  const result=await execute({
   id:`own-${policy}`,slot:1,token:'k'.repeat(24),
   mission:{version:CHECKOUT_MISSION.version,criteria:CHECKOUT_MISSION.criteria},
   target:{url:origin+'/'},
   evidencePolicy:policy,
   expiresAt:Date.now()+60000
  });
  assert.equal(result.verdict,'PASSED');
  assert.equal(result.provenance,'DETERMINISTIC');
  assert.equal(result.integrity,true);
  const enforced=enforceEvidencePolicy(policy,result,{criteria:CHECKOUT_MISSION.criteria.length});
  assert.equal(enforced.verdict,'PASSED');
  assert.equal(enforced.counts.passed,8);
 }
});

test('E2E: real Playwright Chromium catches console errors and HTTP 500 responses deterministically',async()=>{
 const {chromium}=await import('playwright');
 const origin='https://buggy.local.test';
 const buggyHtml=`<!doctype html><html><body>
  <h1>Field Supply</h1>
  <p>3 products</p>
  <button id="pay">Pay now</button>
  <script>
   document.getElementById('pay').addEventListener('click',async()=>{
    console.error('Checkout invariant violated: missing shipping address');
    await fetch('/api/checkout');
   });
  </script>
 </body></html>`;

 const customChromium={
  async launch(opts){
   const b=await chromium.launch(opts);
   const origNewContext=b.newContext.bind(b);
   b.newContext=async cOpts=>{
    const ctx=await origNewContext(cOpts);
    const origNewPage=ctx.newPage.bind(ctx);
    ctx.newPage=async()=>{
     const p=await origNewPage();
     await p.route(origin+'/**',async route=>{
      const url=new URL(route.request().url());
      if(url.pathname==='/api/checkout')await route.fulfill({status:500,contentType:'application/json',body:'{"error":"db down"}'});
      else await route.fulfill({status:200,contentType:'text/html',body:buggyHtml});
     });
     return p;
    };
    return ctx;
   };
   return b;
  }
 };

 const driver=await createBrowserDriver(customChromium,{origin,settle:{intervalMs:50,capMs:500}});
 try{
  await driver.open(origin+'/');
  const res=await runDeterministicLoop({
   mission:{
    criteria:[
     'See "3 products".',
     'From "3 products", click "Pay now", then see "Order confirmed".',
     'No console errors.',
     'No failed requests.'
    ]
   },
   browser:driver,
   authorize:async()=>{}
  });
  assert.equal(res.verdict,'FAILED');
  assert.equal(res.provenance,'DETERMINISTIC');
  assert.equal(res.modelCalls,0);
  assert.equal(res.stageProgress.passed,1);
  assert.equal(res.stageProgress.failed,3);
  assert.equal(res.stageProgress.percent,25);
  assert.ok(res.evidence.some(l=>l.includes('GET /api/checkout returned HTTP 500')));
  assert.ok(res.evidence.some(l=>l.includes('Checkout invariant violated: missing shipping address')));
 }finally{
  await driver.close();
 }
});

test('E2E: generated Playwright .spec.ts code executes directly against real Chromium on Juniper Supply Co.',async()=>{
 const {chromium}=await import('playwright');
 const origin='https://juniper-export.local.test';
 const spec=exportPlaywrightSpec({
  issueKey:'SHOP-101',
  title:'Checkout 2.0 promo discount',
  version:1,
  previewUrl:origin+'/',
  criteria:CHECKOUT_MISSION.criteria
 });
 // Strip TypeScript type annotations and import line so Node can execute the generated test body directly against Playwright!
 const body=spec
  .replace(/^import .*$/m,'')
  .replace(/const consoleErrors: string\[\] = \[\];/,'const consoleErrors = [];')
  .replace(/const failedRequests: string\[\] = \[\];/,'const failedRequests = [];');

 const tests=[];
 const testShim=(name,fn)=>tests.push({name,fn});
 const expectShim=(target)=>({
  async toBeVisible(){
   if(typeof target?.waitFor==='function'){await target.waitFor({state:'visible',timeout:4000});return;}
   throw Error('Unsupported target for toBeVisible');
  },
  async toHaveCount(n){
   const actual=await target.count();
   assert.equal(actual,n);
  },
  async toHaveURL(re){
   assert.match(target.url(),re);
  },
  toEqual(expected){
   assert.deepEqual(target,expected);
  }
 });

 const runnerFn=new Function('test','expect','process',body);
 runnerFn(testShim,expectShim,{env:{}});
 assert.equal(tests.length,1);

 const b=await offlineChromium(chromium,origin).launch({headless:true});
 try{
  const ctx=await b.newContext({viewport:{width:1280,height:800}});
  const page=await ctx.newPage();
  await tests[0].fn({page});
 }finally{
  await b.close();
 }
});
