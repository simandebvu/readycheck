import {readFile} from 'node:fs/promises';
import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {UI_VERSION} from '../src/shared/build-info.mjs';

const bundle=await build({
 entryPoints:[new URL('../src/main.js',import.meta.url).pathname],
 bundle:true,
 write:false,
 format:'esm',
 define:{__RC_BUILD_HASH__:JSON.stringify('test1234')},
 plugins:[{
  name:'bridge-fixture',
  setup(b){
   b.onResolve({filter:/^@forge\/bridge$/},()=>({path:'bridge',namespace:'mock'}));
   b.onLoad({filter:/.*/,namespace:'mock'},()=>({
    contents:`export const view={theme:{enable:async()=>{}},getContext:async()=>({accountId:'reviewer-1',extension:{project:{key:'KAN',type:'software'}}})};
export const invoke=(n,p)=>window.testInvoke(n,p);
export const router={open:()=>{},navigate:()=>{}};`,
    loader:'js'
   }));
  }
 }]
});

const KAN2_DESC='The catalogue lists Trail Backpack, Camp Mug, and Rain Jacket, with "3 products". Selecting Available only filters to 2 products and hides Camp Mug. Clearing the filter restores all 3 products.';
const KAN2_CHECKS=[
 'See "3 products".',
 'See "Trail Backpack".',
 'From "3 products", click "Available only", then see "2 products".'
];

function makeKan2State(){
 return {
  issue:{id:'10002',key:'KAN-2',projectKey:'KAN',title:'Catalogue filter',description:KAN2_DESC,status:'Ready for QA'},
  sourceHash:'hash-kan2',
  revision:2,
  checksVersion:1,
  checksVersions:[1,1],
  status:'APPROVED',
  canEdit:true,
  customerExecutionAvailable:true,
  customerAllowance:{remaining:5,limit:6,executionEnabled:true,installationId:'inst-1'},
  projectConfig:{defaultPreviewUrl:'https://demo.vercel.app/',qaStatus:'Ready for QA'},
  readiness:{checkedAt:'2026-12-10T11:30:00.000Z',path:'CUSTOMER',location:'HOSTED',qaStatus:'Ready for QA',rows:[]},
  current:{
   revision:2,
   type:'APPROVED',
   actor:'reviewer-1',
   at:'2026-12-08T10:00:00.000Z', // > 24h old -> expired!
   executionMode:'BROWSER_AGENT',
   mission:{version:'v1-kan2',criteria:KAN2_CHECKS,assumptions:[],questions:[]}
  },
  history:[
   {revision:1,type:'DRAFT_SAVED',actor:'reviewer-1',at:'2026-12-08T09:55:00.000Z',mission:{version:'v1-kan2',criteria:KAN2_CHECKS,assumptions:[],questions:[]}},
   {revision:2,type:'APPROVED',actor:'reviewer-1',at:'2026-12-08T10:00:00.000Z',mission:{version:'v1-kan2',criteria:KAN2_CHECKS,assumptions:[],questions:[]}}
  ],
  execution:{
   enabled:true,
   mode:'BROWSER_AGENT',
   jobs:[{
    id:'job-1',
    slot:1,
    jobKind:'CUSTOMER',
    mode:'BROWSER_AGENT',
    missionVersion:'v1-kan2',
    approvalRevision:2,
    build:'808d3eaeff1234',
    startedAt:'2026-12-08T10:01:00.000Z',
    previewUrl:'https://demo.vercel.app/',
    screenshot:{mime:'image/jpeg',data:'AAAA'},
    result:{
     verdict:'PASSED',
     completedAt:'2026-12-08T10:02:00.000Z',
     reason:'3 of 3 checks passed',
     evidence:[
      'PASSED: See "3 products". [observation 0] 3 products',
      'PASSED: From "3 products", click "Available only", then see "2 products". [observation 1] 2 products',
      'PASSED: From "3 products", click "Available only", then no longer see "Camp Mug". [observation 1] Camp Mug hidden'
     ]
    }
   }]
  }
 };
}

test('KAN-2 & KAN-3 live browser check: decision summary, coverage-first CTA, controlled same-build rerun, and 1-click missing suggestions',async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage();
  await page.clock.install({time:Date.parse('2026-12-10T11:30:00.000Z')});
  let state=makeKan2State();
  const approveCalls=[],runCalls=[];
  await page.exposeFunction('testInvoke',async(name,payload)=>{
   if(name==='review.load')return {ok:true,data:state};
   if(name==='review.suggest'){
    return {ok:true,data:{criteria:['See "3 products".'],sources:['The catalogue lists Trail Backpack, Camp Mug, and Rain Jacket, with "3 products".'],ticketCriteria:[],ticketCriteriaCut:false}};
   }
   if(name==='review.approve'){
    approveCalls.push(payload);
    state={
     ...state,
     revision:3,
     checksVersions:[1,1,1],
     current:{...state.current,revision:3,at:'2026-12-10T11:30:00.000Z',...(payload.coverageReviewed?{coverageReviewed:true}:{})},
     history:[...state.history,{...state.current,revision:3,at:'2026-12-10T11:30:00.000Z'}]
    };
    return {ok:true,data:state};
   }
   if(name==='review.requestCustomerCheck'){
    runCalls.push(payload);
    return {ok:true,data:{status:'QUEUED',id:'job-rerun'}};
   }
   return {ok:false,error:'Unexpected call: '+name};
  });

  await page.setContent('<main id="app"></main>');
  await page.addScriptTag({type:'module',content:bundle.outputFiles[0].text});
  await page.getByText('Coverage, approval and result details',{exact:true}).click();
  await page.locator('#rc-decision-summary').waitFor();

  // 1. Compact 4-row Decision Summary gives one immediate answer without repeating deploy-new-build warnings.
  const summaryText=await page.locator('#rc-decision-summary').innerText();
  assert.match(summaryText,/3 checks passed.*808d3eaeff/);
  assert.match(summaryText,/3 requirement gaps/);
  assert.match(summaryText,/Expired \(24 hours limit\)/);
  assert.match(summaryText,/Review 3 coverage gaps, then approve/);
  assert.equal(await page.locator('#rc-coverage').count(),0,'no duplicate coverage warning inside results');

  state.projectConfig.defaultPreviewUrl='https://new.vercel.app/';
  await page.locator('#refresh').click();
  await page.locator('#target-changed').waitFor();
  assert.match(await page.locator('#target-changed').innerText(),/808d3eaeff.*new.vercel.app/);
  assert.equal(await page.locator('#earlier-runs').count(),1);
  state.projectConfig.defaultPreviewUrl='https://demo.vercel.app/';
  await page.locator('#refresh').click();
  await page.locator('#target-changed').waitFor({state:'detached'});
  await page.getByText('Coverage, approval and result details',{exact:true}).click();
  await page.locator('#rc-decision-summary').waitFor();
  // 2. Coverage-first primary action (Finding #6): "Review 3 coverage gaps" is primary, "Approve partial coverage" is secondary.
  const primaryCta=page.locator('#edit-coverage-top');
  assert.match(await primaryCta.innerText(),/Review 3 coverage gaps/);
  assert.equal(await primaryCta.evaluate(el=>el.classList.contains('primary')),true);
  const partialApproveBtn=page.locator('#reapprove');
  assert.equal(await partialApproveBtn.count(),1);
  assert.match(await partialApproveBtn.innerText(),/Approve partial coverage/);
  assert.equal(await partialApproveBtn.evaluate(el=>el.classList.contains('primary')),false,'partial approval is explicit secondary path');

  // Specific partial and missing obligations are called out without overclaiming "Covered by".
  const attentionText=await page.locator('#rc-attention').innerText();
  assert.match(attentionText,/Camp Mug, Rain Jacket — not checked/);
  assert.match(attentionText,/Clearing the filter restores all 3 products — not checked/);
  // Requirement-by-requirement coverage map is collapsed by default to cut visual density, and expands on click.
  assert.equal(await page.locator('#rc-coverage-map').evaluate(el=>el.open),false);
  await page.locator('#rc-coverage-map > summary').click();
  const covMapText=await page.locator('#rc-coverage-map').innerText();
  assert.match(covMapText,/Partly matched/);
  assert.match(covMapText,/Missing: Camp Mug, Rain Jacket/);
  assert.doesNotMatch(covMapText,/Covered by/);

  // 3. Explicit partial-coverage re-approval opens inline without #ack-coverage, and unlocks controlled same-build rerun!
  await partialApproveBtn.click();
  await page.locator('#rc-approval-form').waitFor({state:'visible'});
  assert.equal(await page.locator('#ack-coverage').count(),0,'never offers full-coverage checkbox while gaps exist');
  await page.locator('#rc-coverage-blocked-note').waitFor({state:'visible'});
  assert.match(await page.locator('#confirm-approval').innerText(),/Approve partial coverage/);
  await page.locator('#ack-approval').check();
  await page.locator('#confirm-approval').click();
  await page.getByRole('status').filter({hasText:'Approved under your Jira name'}).waitFor();
  assert.equal(approveCalls.length,1);
  assert.equal(approveCalls[0].coverageReviewed,false);

  state.projectConfig.defaultPreviewUrl='https://repair.vercel.app/';
  await page.locator('#refresh').click();
  await page.locator('#request-customer-check').click();
  await page.locator('#confirm-customer-check').waitFor();
  assert.equal(await page.locator('#ack-same-build').count(),0);
  await page.locator('#cancel-customer-check').click();
  state.projectConfig.defaultPreviewUrl='https://demo.vercel.app/';
  await page.locator('#refresh').click();
  // Now approved -> clicking "Run browser check again" lets user explicitly opt into same-build rerun without a fake deploy!
  await page.locator('#request-customer-check').click();
  await page.locator('#ack-same-build').waitFor({state:'visible'});
  await page.locator('#ack-same-build').check();
  await page.locator('#confirm-customer-check').click();
  assert.equal(runCalls.length,1);
  assert.equal(runCalls[0].allowSameBuildRerun,true);

  // 4. Reload KAN-2 and test live draft coverage recalculation + 1-click missing-check suggestions in editor.
  state=makeKan2State();
  await page.locator('#refresh').click();
  await page.locator('#rc-attention').waitFor();
  await page.locator('#edit-coverage-top').click();
  await page.locator('#rc-missing-suggestions').waitFor({state:'visible'});
  const sugText=await page.locator('#rc-missing-suggestions').innerText();
  assert.match(sugText,/Also verify Camp Mug and Rain Jacket/);

  // Click "+ Camp Mug" -> Rain Jacket stays suggested and open count stays 3!
  await page.locator('[data-add-suggested=\'See "Camp Mug".\']').click();
  assert.match(await page.locator('.rc-crit > li').first().innerText(),/Partly matched \(#1, #2, #3\) · Not checked: Rain Jacket/);
  assert.match(await page.locator('#open-criteria-note').innerText(),/^3 criteria are not checks yet/);

  // Click "+ Rain Jacket" -> catalogue requirement completes and open count drops from 3 to 2!
  await page.locator('[data-add-suggested=\'See "Rain Jacket".\']').click();
  assert.match(await page.locator('.rc-crit > li').first().innerText(),/Draft #1, #2, #3, #4 · untested/);
  assert.match(await page.locator('#open-criteria-note').innerText(),/^2 criteria are not checks yet/);

  // Unticking "Rain Jacket" immediately reopens the Rain Jacket suggestion and restores open count to 3!
  assert.deepEqual(await page.locator('.rc-picklist label').evaluateAll(nodes=>nodes.map(n=>n.title)),[...KAN2_CHECKS.slice(0,2),'See "Camp Mug".','See "Rain Jacket".',KAN2_CHECKS[2]]);
  await page.getByRole('button',{name:'Move check 4 down'}).click();
  assert.match(await page.locator('.rc-crit > li').first().innerText(),/Not checked: Rain Jacket/);
  await page.getByRole('button',{name:'Move check 5 up'}).click();
  await page.locator('.rc-picklist input[type="checkbox"]').nth(3).uncheck();
  assert.match(await page.locator('.rc-crit > li').first().innerText(),/Partly matched \(#1, #2, #3\) · Not checked: Rain Jacket/);
  assert.match(await page.locator('#open-criteria-note').innerText(),/^3 criteria are not checks yet/);

  // 5. KAN-3 first-use experience (Finding #3): no extraction jargon, direct "Also verify Trail Backpack, Camp Mug, and Rain Jacket" with "Add all 3".
  state={
   issue:{id:'10003',key:'KAN-3',projectKey:'KAN',title:'Initial catalogue',description:'The catalogue lists Trail Backpack, Camp Mug, and Rain Jacket, with "3 products".',status:'To Do'},
   sourceHash:'hash-kan3',
   revision:0,
   checksVersion:0,
   checksVersions:[],
   status:'EMPTY',
   canEdit:true,
   projectConfig:{defaultPreviewUrl:'https://demo.vercel.app/',qaStatus:'Ready for QA'},
   readiness:{checkedAt:'2026-12-10T11:30:00.000Z',path:'CUSTOMER',location:'HOSTED',qaStatus:'Ready for QA',rows:[]},
   current:null,
   history:[],
   execution:{enabled:true,mode:'BROWSER_AGENT',jobs:[]}
  };
  await page.locator('#refresh').click();
  await page.getByRole('button',{name:'Discard draft',exact:true}).click();
  await page.getByRole('dialog').waitFor({state:'detached'});
  await page.locator('#rc-title').filter({hasText:'Edit the checks'}).waitFor({state:'detached'});
  await page.locator('#rc-missing-suggestions').waitFor({state:'visible'});
  const kan3Body=await page.locator('#app').innerText();
  assert.match(kan3Body,/Also verify Trail Backpack, Camp Mug, and Rain Jacket/);
  assert.doesNotMatch(kan3Body,/Partial extraction|Unquoted text|Mark all covered/i);
  await page.locator('#add-all-suggested').click();
  assert.equal(await page.locator('#rc-missing-suggestions').count(),0,'all 3 missing items cleared immediately after Add all 3');
  assert.equal(await page.locator('.rc-picklist > li').count(),4,'3 products + Trail Backpack + Camp Mug + Rain Jacket');

  // 6. Build identifier matches the source version.
  const buildId=await page.locator('#rc-build-id').innerText();
  assert.equal(buildId,`ReadyCheck UI ${UI_VERSION}-test1234`);
 }finally{
  await browser.close();
 }
});


test('opening a specific coverage gap keeps the action bar visible while focusing its builder',async()=>{
 const browser=await chromium.launch({headless:true});try{
  const page=await browser.newPage({viewport:{width:1100,height:900}});
  page.setDefaultTimeout(5000);
  const state=makeKan2State();state.issue.description='The catalogue shows "3 products". Clicking "Available only" shows "2 products". Clicking "Clear filter" shows "3 products" again.';
  await page.exposeFunction('testInvoke',()=>({ok:true,data:state}));
  await page.setContent('<header style="position:fixed;top:0;height:130px;z-index:100;background:white">Jira</header><div style="height:500px">Description</div><iframe style="height:2400px;width:850px" src="about:blank"></iframe>');
  const frame=page.frames()[1];await frame.setContent('<main id="app"></main>');await frame.addStyleTag({content:await readFile(new URL('../static/style.css',import.meta.url),'utf8')});await frame.addScriptTag({type:'module',content:bundle.outputFiles[0].text});
  await frame.locator('#rc-attention [data-fix-gap]').last().click();
  assert.equal(await frame.locator('#builder-control').inputValue(),'Clear filter');
  const save=await frame.locator('#save').boundingBox();assert.ok(save.y>130&&save.y+save.height<900,'Save stays below the parent sticky header and in view');
  assert.match(await frame.evaluate(()=>document.activeElement.id),/^builder-/);
  const add=await frame.locator('#builder-add').boundingBox(),workspace=await frame.locator('.rc-editor-workspace').boundingBox();
  assert.ok(add.y>130&&add.y+add.height<900,'Add is visible in the parent viewport');
  assert.ok(add.y+add.height<workspace.y+workspace.height,'Add is inside the editor without scrolling');
  assert.equal(await frame.locator('.rc-builder-guidance').getAttribute('open'),null);
  assert.equal(await frame.locator('.rc-builder [data-open]').count(),1,'one preview link in builder');
 }finally{await browser.close();}
});

test('discarding a draft clears the check-added banner and Playwright copy keeps status inline',async()=>{
 const browser=await chromium.launch({headless:true});try{
  const page=await browser.newPage({viewport:{width:1100,height:900}});
  page.setDefaultTimeout(5000);
  const state=makeKan2State();
  await page.exposeFunction('testInvoke',()=>({ok:true,data:state}));
  await page.setContent('<main id="app"></main>');
  await page.addStyleTag({content:await readFile(new URL('../static/style.css',import.meta.url),'utf8')});
  await page.addScriptTag({type:'module',content:bundle.outputFiles[0].text});
  await page.locator('#rc-view-checks').evaluate(el=>el.open=true);
  await page.locator('#copy-playwright').click();
  await page.locator('#test-export-code').waitFor({state:'visible'});
  assert.equal(await page.locator('.rc-notice').count(),0,'copy feedback stays inline inside export box, not at panel top');
  assert.equal(await page.locator('#download-playwright').count(),1,'download button available inside export panel');
  await page.locator('#rc-attention [data-fix-gap]').first().click();
  assert.equal(await page.locator('.rc-export-panel').count(),0,'entering edit closes export panel');
  await page.locator('#builder-add').click();
  assert.match(await page.locator('.rc-notice').innerText(),/Check added/);
  await page.locator('#cancel').click();
  await page.getByRole('button',{name:'Discard draft',exact:true}).click();
  await page.getByRole('dialog').waitFor({state:'detached'});
  await page.locator('#save').waitFor({state:'detached'});
  assert.equal(await page.locator('.rc-notice').count(),0,'discarding draft clears stale check-added notice');
 }finally{await browser.close();}
});

test('KAN-5 compares evidence, jumps to the right frame and reconciles the saved omission without duplication',async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:820,height:640}});page.setDefaultTimeout(4000);
  await page.route('**/*',r=>r.abort());
  const state=makeKan2State(),saved=[];
  const req='On the Field Supply catalogue, clicking "Available only" from "3 products" shows "1 product".';
  const check='From "3 products", click "Available only", then see "1 product".';
  Object.assign(state.issue,{key:'KAN-5',description:req});
  Object.assign(state.current,{notCovered:[req],at:'2026-12-10T11:15:00.000Z'});
  state.current.mission.criteria=[check];
  const job=state.execution.jobs[0];
  job.frames=[{mime:'image/jpeg',action:'click',label:'Available only',data:'AAAA'}];
  Object.assign(job.result,{verdict:'FAILED',reason:'1 failed',evidence:['FAILED: '+check+' [observation 1] After click "Available only", "1 product" was not shown'],history:[{observation:0}],observations:[{id:0,text:'3 products'},{id:1,text:'2 products'}]});
  await page.exposeFunction('testInvoke',(name,payload)=>{
   if(name==='review.save'){saved.push(payload);return {ok:false,error:'Stop after inspecting the draft'};}
   assert.equal(name,'review.load');return {ok:true,data:state};
  });
  await page.setContent('<main id="app"></main>');
  await page.addStyleTag({content:await readFile(new URL('../static/style.css',import.meta.url),'utf8')});
  await page.addScriptTag({type:'module',content:bundle.outputFiles[0].text});
  await page.locator('.rc-compare').waitFor();
  if(process.env.RC_REVIEW_DIR)await page.screenshot({path:process.env.RC_REVIEW_DIR+'/failure.png'});
  assert.deepEqual(await page.locator('.rc-compare dd').allTextContents(),['1 product','2 products']);
  await page.getByRole('button',{name:'Show failed step'}).click();
  assert.match(await page.locator('#rc-title').innerText(),/Available only showed 2 products · expected 1 product/);
  assert.match(await page.locator('#rc-replay-cap').innerText(),/final page/);
  await page.locator('#rc-replay-prev').click();
  assert.match(await page.locator('#rc-replay-cap').innerText(),/#1/);
  await page.locator('#rc-replay-zoom').click();
  assert.equal(await page.locator('#rc-replay-zoom').getAttribute('aria-pressed'),'true');
  await page.locator('#rc-replay-next').click();
  assert.equal(await page.locator('#rc-replay-count').innerText(),'Frame 2 of 2');
  assert.equal(await page.locator('[data-result-status] [data-jump-frame]').count(),0);
  assert.equal(await page.locator('#rc-replay-count').innerText(),'Frame 2 of 2');
  await page.locator('#rc-coverage-map summary').click();
  assert.doesNotMatch(await page.locator('#rc-coverage-map').innerText(),/No saved check matches/);
  await page.locator('#rc-coverage-map [data-fix-gap]').click();
  await page.locator('[data-reconcile]').click();
  await page.locator('#save').click();
  await page.getByText('Stop after inspecting the draft',{exact:false}).waitFor();
  assert.deepEqual(saved[0].draft.criteria,[check]);assert.equal(saved[0].notCovered,undefined);
  await page.locator('[data-edit-row]').click();
  await page.locator('#edit-check-form input[name=after]').fill('2 products');
  await page.getByRole('button',{name:'Apply edit'}).click();
  assert.match(await page.locator('.rc-picklist').innerText(),/2 products/);
  await page.locator('#save').click();
  await page.waitForFunction(()=>!document.querySelector('#save').disabled);
  assert.deepEqual(saved[1].draft.criteria,[check.replace('1 product','2 products')]);
  assert.deepEqual(saved[1].notCovered,[req]);
 }finally{await browser.close();}
});

test('approved checks export before the first run, including when no preview is configured',async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  for(const target of ['https://demo.vercel.app/','']){
   const page=await browser.newPage();
   page.setDefaultTimeout(4000);
   const state=makeKan2State();
   state.execution.jobs=[];
   state.current.at=state.readiness.checkedAt;
   state.projectConfig.defaultPreviewUrl=target;
   await page.exposeFunction('testInvoke',()=>({ok:true,data:state}));
   await page.setContent('<main id="app"></main>');
   await page.addScriptTag({type:'module',content:bundle.outputFiles[0].text});
   await page.locator('#rc-view-checks summary').click();
   await page.locator('#copy-playwright').click();
   const code=await page.locator('#test-export-code').inputValue();
   assert.ok(code.includes(target||'https://your-preview-url.example.com/'));
   assert.match(code,/Available only/);
   assert.equal(await page.locator('#download-playwright').count(),1);
   await page.locator('#close-test-export').click();
   assert.equal(await page.locator('#test-export-code').count(),0);
   await page.close();
  }
 }finally{await browser.close();}
});

test('guided gap repair runs on a working catalogue and catches a missing initial product',async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({viewport:{width:410,height:800}});
  page.setDefaultTimeout(4000);
  const state=makeKan2State();
  state.issue.description='The catalogue page lists Trail Backpack, Camp Mug and Rain Jacket and shows "3 products". Clicking "Available only" shows "2 products". Clicking "Clear filter" shows "3 products" again.';
  let saved;
  await page.exposeFunction('testInvoke',(name,payload)=>{
   if(name==='review.save'){saved=payload;return {ok:false,error:'Draft captured'};}
   return {ok:true,data:state};
  });
  await page.setContent('<main id="app"></main>');
  await page.addStyleTag({content:await readFile(new URL('../static/style.css',import.meta.url),'utf8')});
  await page.addScriptTag({type:'module',content:bundle.outputFiles[0].text});
  await page.locator('#rc-attention [data-fix-gap]').first().click();
  for(const text of ['Camp Mug','Rain Jacket']){
   assert.equal(await page.locator('#builder-text').inputValue(),text);
   await page.locator('#builder-add').click();
  }
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.locator('#save').click();
  await page.getByText('Draft captured',{exact:false}).waitFor();
  assert.deepEqual(saved.draft.criteria,[...KAN2_CHECKS.slice(0,2),'See "Camp Mug".','See "Rain Jacket".',KAN2_CHECKS[2]]);
  const {exportPlaywrightSpec}=await import('../src/review/playwright-export.mjs');
  const {expect}=await import('playwright/test');
  const spec=exportPlaywrightSpec({criteria:saved.draft.criteria,previewUrl:'https://fixture.test/'});
  let run;
  new Function('test','expect','process',spec.replace("import { test, expect } from '@playwright/test';",''))((_,fn)=>{run=fn;},expect.configure({timeout:1000}),{env:{}});
  let html=await readFile(new URL('../../runner/search-fixture/index.html',import.meta.url),'utf8');
  const shop=await browser.newPage();
  await shop.route('https://fixture.test/',route=>route.fulfill({contentType:'text/html',body:html}));
  await run({page:shop});
  html=html.replace('Camp Mug','Hiking Flask');
  await assert.rejects(run({page:shop}),/Camp Mug/);
 }finally{await browser.close();}
});

test('run readiness, export and plan history distinguish approval from execution',async()=>{
 const browser=await chromium.launch();
 try{
  for(const offline of [true,false])for(const blocked of [true,false]){
   const page=await browser.newPage();page.setDefaultTimeout(3500);
   const state=makeKan2State();
   state.execution.jobs=[];state.current.at=state.readiness.checkedAt;
   state.ownRunner={executionMode:'OWN_RUNNER',targetUrl:'https://fixture.test/'};
   state.readiness.location='OWN_RUNNER';
   if(offline)state.readiness.rows.push({id:'own-runner',status:'offline',label:'Runner',detail:'Last seen 13 h ago.',next:'Start your runner.'});
   if(blocked)state.readiness.rows.push({id:'status',status:'blocked',label:'Status',detail:'Wrong status.',next:'Move to Pending.'});
   state.checksVersion=2;state.checksVersions=[1,1,2,2];state.revision=4;
   state.current.revision=4;state.current.mission={...state.current.mission,criteria:[...KAN2_CHECKS,'From "2 products", click "Clear filter", then see "Camp Mug".']};
   state.history.push({...state.current,type:'DRAFT_SAVED',revision:3},state.current);
   const requests=[];
   await page.exposeFunction('testInvoke',name=>{requests.push(name);return {ok:true,data:state}});
   await page.setContent('<main id="app"></main>');
   await page.addScriptTag({type:'module',content:bundle.outputFiles[0].text});
   const title=await page.locator('#rc-title').innerText();
   assert.match(title,blocked?/Run blocked/:offline?/Runner offline/:/ready to run/);
   assert.equal(await page.locator('#request-customer-check').isEnabled(),!blocked);
   if(offline)assert.match(await page.locator('#run-runner-offline').innerText(),/Start your runner/);
   if(blocked)assert.match(await page.locator('#run-reason').innerText(),/Move to Pending/);
   assert.equal(await page.locator('#refresh-readiness').count(),offline||blocked?1:0);
   if(offline||blocked){
    if(blocked)assert.match(await page.locator('#run-reason').innerText(),/Ticket owner/);
    assert.equal(await page.locator('#refresh-readiness').evaluate(el=>Boolean(el.compareDocumentPosition(document.querySelector('.rc-changes'))&Node.DOCUMENT_POSITION_FOLLOWING)),true);
    state.readiness.rows=[];
    await page.locator('#refresh-readiness').click();
    await page.getByText('Approved — ready to run',{exact:true}).waitFor();
    assert.deepEqual(requests,['review.load','review.load']);
    assert.equal(await page.locator('#refresh-readiness').count(),0);
   }
   assert.match(await page.locator('.rc-changes').first().innerText(),/Added.*Camp Mug/);
   await page.locator('#rc-history summary').click();
   assert.match(await page.locator('#rc-history').innerText(),/Previously approved · Superseded/);
   await page.locator('#preview-playwright').click();
   assert.match(await page.locator('#test-export-code').inputValue(),/Camp Mug/);
   await page.close();
  }
 }finally{await browser.close();}
});

test('release review shows the evidence boundary and opens the right run in one action',async()=>{
 const browser=await chromium.launch();
 try{
  for(const mode of ['current','stale','stale-other','stale-incomplete','expired','unknown','unreviewed','partial','inconclusive','settings']){
   const page=await browser.newPage({viewport:{width:390,height:740}});
   page.setDefaultTimeout(4000);
   const state=makeKan2State(),job=state.execution.jobs[0],calls=[];
   state.issue.description='The page shows "3 products".';
   state.current.mission.criteria=['See "3 products".'];
   state.current.coverageReviewed=mode!=='unreviewed';
   if(mode!=='expired')state.current.at='2026-12-10T11:00:00.000Z';
   job.startedAt='2026-12-10T11:02:00.000Z';
   job.result.completedAt='2026-12-10T11:03:00.000Z';
   job.result.evidence=job.result.evidence.slice(0,1);
   job.frames=[{mime:'image/jpeg',action:'click',label:'Available only',data:'AAAA'}];
   if(mode==='unknown')delete job.build;
   if(mode==='inconclusive')job.result.verdict='INCONCLUSIVE';
   if(mode==='settings')state.runTargetChangedAt='2026-12-10T11:20:00.000Z';
   if(mode==='partial'||mode==='stale')state.issue.description+=' Clicking "All products" shows "Camp Mug".';
   if(mode==='stale-other')job.missionVersion='different-plan';
   if(mode==='stale-incomplete')job.result.evidence=[];
   if(mode.startsWith('stale')){state.status='STALE';state.canEdit=false;}
   await page.exposeFunction('testInvoke',(name,payload)=>{
    if(name==='review.customerEvidence'){calls.push(payload.slot);return {ok:true,data:job};}
    assert.equal(name,'review.load');return {ok:true,data:state};
   });
   await page.setContent('<main id="app"></main>');
   await page.addStyleTag({content:await readFile(new URL('../static/style.css',import.meta.url),'utf8')});
   await page.addScriptTag({type:'module',content:bundle.outputFiles[0].text});
   const scope=page.locator('#rc-scope');
   const text=await scope.innerText();
   assert.equal(await scope.evaluate(e=>e.classList.contains('is-pass')),mode==='current',mode);
   assert.equal(text.includes('Last passed check'),mode==='stale'||mode==='partial',mode);
   if(mode==='stale')assert.match(text,/Last passed check .*#1.*\s+.*3 products/);
   assert.ok((await scope.boundingBox()).y<300);
   assert.equal(await scope.evaluate(e=>e.scrollWidth<=e.clientWidth),true);
   if(process.env.RC_REVIEW_DIR)await page.screenshot({path:process.env.RC_REVIEW_DIR+'/'+mode+'.png'});
   if(mode==='current'||mode==='stale'){
    assert.match(text,/808d3eaeff/);
    if(mode==='current'){
     assert.match(text,/Coverage confirmed/);
     assert.match(text,/3 products/);
     assert.equal(await page.locator('#rc-run-detail').evaluate(d=>d.open),false);
    }else{
     assert.match(text,/Previous evidence no longer applies/);
     assert.equal(await page.getByText(/Camp Mug/).first().isVisible(),true);
     assert.equal(await page.locator('#rc-stale-plan').evaluate(d=>d.open),false);
     const gap=scope.locator('table tbody tr').first();
     assert.match(await gap.locator('td').first().innerText(),/Camp Mug/);
     assert.match(await gap.locator('td').last().innerText(),/No matching check/);
     await page.locator('#rc-stale-plan summary').click();
     assert.match(await page.locator('#rc-stale-plan table').innerText(),/#1.*3 products/);
     await page.locator('#rc-stale-plan summary').click();
    }
    await scope.locator('button').click();
    await page.getByRole('dialog',{name:'Evidence for run 1'}).waitFor();
    if(mode==='stale')assert.match(await page.locator('dialog').innerText(),/only covers the previous requirements/);
    assert.deepEqual(calls,[1]);
    await page.getByRole('button',{name:'Close evidence'}).click();
    assert.equal(await scope.innerText(),text);
    if(mode==='current'){
     await page.getByRole('button',{name:'View replay'}).click();
     assert.equal(await page.locator('#rc-replay').isVisible(),true);
    }
   }
   await page.close();
  }
 }finally{await browser.close();}
});

test('a changed requirement adds an outcome to the original click and leaves approval untouched',async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const {fieldTicket,fieldChecks}=await import('../src/shared/demos.mjs');
  const page=await browser.newPage({viewport:{width:620,height:800}});page.setDefaultTimeout(4000);
  const state=makeKan2State();state.status='STALE';
  state.issue.description=fieldTicket+' Clearing the filter also restores Camp Mug.';
  state.current.mission.criteria=fieldChecks;
  const calls=[];
  await page.exposeFunction('testInvoke',async n=>{calls.push(n);return {ok:true,data:state};});
  await page.setContent('<main id="app"></main>');
  await page.addStyleTag({content:await readFile(new URL('../static/style.css',import.meta.url),'utf8')});
  await page.addScriptTag({type:'module',content:bundle.outputFiles[0].text});
  await page.locator('#edit').click();
  const gap=page.locator('[data-criterion]').filter({hasText:'Build a check'});
  assert.equal(await gap.count(),1);
  assert.ok(await page.locator('#builder-after').evaluate(e=>e===document.activeElement));
  await page.locator('#builder-after').fill('Hiking Flask');
  await page.locator('#builder-add').click();
  assert.match(await page.locator('.rc-notice.is-warning').innerText(),/still uncovered.*Camp Mug/);
  assert.equal(await page.locator('#rc-unresolved').innerText(),'1 unresolved');
  if(process.env.RC_SHOTS)await page.screenshot({path:process.env.RC_SHOTS+'wrong-product.png'});
  await page.locator('#cancel').click();
  await page.getByRole('button',{name:'Discard draft'}).click();
  await page.getByRole('button',{name:'Add missing outcome'}).click();
  assert.equal(await page.locator('#builder-before').inputValue(),'2 products');
  assert.equal(await page.locator('#builder-control').inputValue(),'Clear filter');
  assert.equal(await page.locator('#builder-after').inputValue(),'Camp Mug');
  assert.ok(await page.locator('#builder-add').evaluate(b=>b.getBoundingClientRect().bottom<=b.closest('.rc-editor-workspace').getBoundingClientRect().bottom));
  assert.ok(await page.locator('#save').isDisabled());
  if(process.env.RC_SHOTS)await page.screenshot({path:process.env.RC_SHOTS+'builder.png'});
  await page.locator('#switch-action').click();
  assert.equal(await page.locator('#builder-before').inputValue(),'');
  await page.locator('#switch-action').click();
  await page.locator('#builder-add').click();
  assert.match(await page.locator('.rc-notice').innerText(),/Requirement linked/);
  assert.equal(await page.locator('#save').innerText(),'Save 4 checks');
  assert.ok(await page.locator('#save').evaluate(el=>el===document.activeElement));
  assert.equal(await page.locator('#builder-add').isVisible(),false);
  assert.equal(await page.locator('#rc-unresolved').isVisible(),false);
  assert.equal(await page.getByText(/browser does not click twice/).count(),1);
  assert.ok(calls.every(n=>n==='review.load'));
 }finally{await browser.close();}
});

test('pending MCP outcomes update draft coverage immediately without changing the saved review',async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:620,height:800}});page.setDefaultTimeout(4000);
  const state=makeKan2State();state.status='STALE';
  state.issue.description='The page shows “3 products”. Clicking “Available only” shows “2 products”. Clicking “Clear filter” shows “3 products” again. Clearing the filter also restores Camp Mug.';
  state.current.mission.criteria=[KAN2_CHECKS[0],KAN2_CHECKS[2],'From "2 products", click "Clear filter", then see "3 products".'];
  state.agentSuggestion={agent:'Verifier',at:'2026-12-12T16:55:12Z',stale:false,checks:[{kind:'CLICK_THEN_SEE',text:'From "2 products", click "Clear filter", then see "Camp Mug".'}]};
  const calls=[];
  await page.exposeFunction('testInvoke',async n=>{calls.push(n);return {ok:true,data:state};});
  await page.setContent('<main id="app"></main>');
  await page.addStyleTag({content:await readFile(new URL('../static/style.css',import.meta.url),'utf8')});
  await page.addScriptTag({type:'module',content:bundle.outputFiles[0].text});
  const edit=page.locator('#edit');
  assert.equal(await edit.innerText(),'Review 1 agent suggestion');
  assert.match(await page.locator('.rc-agent-summary').innerText(),/Camp Mug/);
  await edit.click();
  const keep=page.getByRole('checkbox',{name:'Keep check 4'});
  assert.equal(await keep.isChecked(),false);
  assert.ok(await keep.evaluate(el=>el===document.activeElement));
  assert.ok(await page.locator('#save').isDisabled());
  assert.equal(await page.locator('#rc-unresolved').innerText(),'1 unresolved');
  await keep.check();
  assert.ok(await page.locator('#save').isEnabled());
  assert.equal(await page.locator('#save').innerText(),'Save 4 checks');
  assert.equal(await page.locator('#rc-unresolved').isVisible(),false);
  assert.equal(await page.locator('[data-criterion]').count(),0);
  assert.match(await page.locator('.rc-proposal-source').innerText(),/Verifier/);
  assert.match(await page.locator('.rc-proposal-source').innerText(),/restores Camp Mug/);
  assert.equal(await page.locator('#rc-saved-checks').evaluate(el=>el.open),false);
  if(process.env.RC_SHOTS)await page.screenshot({path:process.env.RC_SHOTS+'proposal.png'});
  assert.ok(await page.locator('.rc-proposal').evaluate(e=>e.getBoundingClientRect().bottom<=e.closest('.rc-editor-workspace').getBoundingClientRect().bottom));
  await keep.uncheck();
  await page.locator('#rc-unresolved').click();
  assert.ok(await page.locator('[data-criterion]').evaluate(el=>el===document.activeElement));
  assert.match(await page.locator('.rc-proposal-source').innerText(),/Excluded/);
  assert.equal(await page.locator('#save').innerText(),'Save 3 checks');
  assert.equal(await page.locator('#rc-unresolved').innerText(),'1 unresolved');
  await keep.check();
  assert.equal(await page.locator('#rc-unresolved').isVisible(),false);
  for(const [control,hasGap] of [['Reset cart',true],['Clear filter',false]]){
   await page.getByRole('button',{name:'Edit check 4',exact:true}).click();
   await page.getByRole('textbox',{name:'When I click'}).fill(control);
   await page.getByRole('button',{name:'Apply edit'}).click();
   assert.equal(await page.locator('#rc-unresolved').isVisible(),hasGap,control);
   assert.equal(await page.locator('[data-criterion]').count(),hasGap?1:0,control);
  }
  assert.ok(calls.every(n=>n==='review.load'));
 }finally{await browser.close();}
});

test('own runner verdicts stay in approved order without inventing page observations',async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage();page.setDefaultTimeout(4000);
  const state=makeKan2State();
  state.current.at=state.readiness.checkedAt;
  const job=state.execution.jobs[0];
  job.location='OWN_RUNNER';delete job.screenshot;
  job.result={...job.result,verdict:'FAILED',reason:'2 of 3 checks passed',evidence:['FAILED: check 2','PASSED: check 1','PASSED: check 3']};
  await page.exposeFunction('testInvoke',async()=>({ok:true,data:state}));
  await page.setContent('<main id="app"></main>');
  await page.addScriptTag({type:'module',content:bundle.outputFiles[0].text});
  await page.locator('#rc-runner-order summary').click();
  const rows=await page.locator('#rc-runner-order li').allInnerTexts();
  assert.equal(rows.length,3);
  assert.match(rows[0],/3 products[\s\S]*pass/i);
  assert.match(rows[1],/Trail Backpack[\s\S]*fail/i);
  assert.match(rows[2],/Available only[\s\S]*pass/i);
  assert.equal(await page.locator('#rc-runner-order img').count(),0);
 }finally{await browser.close();}
});

test('unconfirmed service and lost run acknowledgement recover by reading only',async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage();page.setDefaultTimeout(5000);
  const state=makeKan2State();state.execution.jobs=[];state.current.at=state.readiness.checkedAt;
  state.serviceUnavailable=true;state.customerExecutionAvailable=false;
  let starts=0;
  await page.exposeFunction('testInvoke',name=>{
   if(name==='review.requestCustomerCheck'){starts++;return {ok:false,error:'simulated transport interruption'};}
   return {ok:true,data:state};
  });
  await page.setContent('<main id="app"></main>');
  await page.addScriptTag({type:'module',content:bundle.outputFiles[0].text});
  const start=page.locator('#request-customer-check'),recheck=page.locator('#refresh-readiness');
  assert.match(await page.locator('#run-reason').innerText(),/could not be confirmed/);
  assert.ok(await start.isDisabled());
  state.serviceUnavailable=false;state.customerExecutionAvailable=true;
  await recheck.click();await start.click();assert.equal(starts,0);
  assert.match(await page.locator('#run-data').innerText(),/Simakk.*screenshots/);
  await page.locator('#confirm-customer-check').click();
  await page.getByText(/Run status unconfirmed/).first().waitFor();
  assert.ok(await start.isDisabled());assert.equal(starts,1);
  await recheck.click();await start.waitFor();assert.equal(starts,1);
  assert.ok(await start.isEnabled());
 }finally{await browser.close();}
});

test('manual restrictions remain visible on a historical pass and block the coverage checkbox',async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage();
  page.setDefaultTimeout(5000);
  const state=makeKan2State();
  state.issue.description='Only administrators can see "3 products".';
  state.current.coverageReviewed=true;
  await page.exposeFunction('testInvoke',()=>({ok:true,data:state}));
  await page.setContent('<main id="app"></main>');
  await page.addScriptTag({type:'module',content:bundle.outputFiles[0].text});
  assert.match(await page.locator('#rc-attention').innerText(),/allowed and excluded accounts/);
  assert.equal(await page.locator('[data-fix-gap]').count(),0);
  await page.locator('#reapprove').click();
  assert.match(await page.locator('#rc-coverage-blocked-note').innerText(),/1 manual review needed/);
  assert.equal(await page.locator('#ack-coverage').count(),0);
 }finally{await browser.close();}
});

test('a visible control label cannot prove that the control is disabled',async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:480,height:720}});
  page.setDefaultTimeout(4500);
  const state=makeKan2State();
  state.issue.description='The "Available only" button is disabled.';
  state.current.coverageReviewed=true;
  state.current.mission.criteria=['See "Available only".'];
  const job=state.execution.jobs[0];
  job.result.evidence=['PASSED: See "Available only".'];
  job.result.reason='1 of 1 check passed';
  await page.exposeFunction('testInvoke',()=>({ok:true,data:state}));
  await page.setContent('<main id="app"></main>');
  await page.addStyleTag({content:await readFile(new URL('../static/style.css',import.meta.url),'utf8')});
  await page.addScriptTag({type:'module',content:bundle.outputFiles[0].text});
  assert.match(await page.locator('#rc-attention').innerText(),/control accepts interaction/);
  if(process.env.RC_FINISH_SHOT)await page.screenshot({path:process.env.RC_FINISH_SHOT,fullPage:true});
  assert.equal(await page.locator('[data-fix-gap]').count(),0);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.locator('#reapprove').click();
  assert.match(await page.locator('#rc-coverage-blocked-note').innerText(),/1 manual review needed/);
  assert.equal(await page.locator('#ack-coverage').count(),0);
 }finally{await browser.close();}
});

test('a generated outcome survives a remount only for the same ticket revision and is cleared on discard',async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const {fieldTicket,fieldChecks}=await import('../src/shared/demos.mjs');
  const page=await browser.newPage({viewport:{width:480,height:760}});page.setDefaultTimeout(4000);
  const state=makeKan2State();state.status='STALE';
  state.issue.description=fieldTicket+' Clearing the filter also restores Camp Mug.';
  state.current.mission.criteria=fieldChecks;
  await page.route('https://fixture.test/**',r=>r.fulfill({contentType:'text/html',body:'<main id="app"></main>'}));
  await page.exposeFunction('testInvoke',async n=>{assert.equal(n,'review.load');return {ok:true,data:state};});
  const mount=async()=>{
   await page.goto('https://fixture.test/panel');
   await page.addStyleTag({content:await readFile(new URL('../static/style.css',import.meta.url),'utf8')});
   await page.addScriptTag({type:'module',content:bundle.outputFiles[0].text});
   await page.locator('#rc-build-id').waitFor();
  };
  await mount();
  await page.locator('#edit').click();
  await page.locator('#builder-add').click();
  const summary=page.locator('#rc-new-outcome');
  assert.match(await summary.innerText(),/Clear filter.*Camp Mug/);
  assert.ok(await summary.evaluate(e=>e.getBoundingClientRect().bottom<=document.querySelector('#save').getBoundingClientRect().top));
  const storage=await page.evaluate(()=>JSON.stringify(sessionStorage));
  assert.match(storage,/rc:outcome/);
  assert.doesNotMatch(storage,/Camp Mug|reviewer-1|KAN-2|hash-kan2/);
  state.revision++;
  await mount();assert.equal(await summary.count(),0);
  state.revision--;
  await mount();
  assert.match(await page.locator('.rc-notice').innerText(),/Recovered/);
  assert.equal(await page.locator('#save').innerText(),'Save 4 checks');
  if(process.env.RC_SHOTS)await page.screenshot({path:process.env.RC_SHOTS+'recovered.png'});
  await page.locator('#cancel').click();
  await page.getByRole('button',{name:'Discard draft'}).click();
  await page.locator('#edit').waitFor();
  await mount();assert.equal(await summary.count(),0);
 }finally{await browser.close();}
});
