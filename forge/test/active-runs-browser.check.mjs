import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const bundle=async entry=>(await build({entryPoints:[new URL(entry,import.meta.url).pathname],bundle:true,write:false,format:'esm',plugins:[{name:'bridge',setup(b){b.onResolve({filter:/^@forge\/bridge$/},()=>({path:'bridge',namespace:'mock'}));b.onLoad({filter:/.*/,namespace:'mock'},()=>({contents:`export const view={theme:{enable:async()=>{}},getContext:async()=>({accountId:'reviewer'})};export const invoke=(n,p)=>window.testInvoke(n,p);export const router={open:()=>{},navigate:()=>{}};`,loader:'js'}));}}]})).outputFiles[0].text;
const boardScript=await bundle('../src/dashboard/app.js');
const panelScript=await bundle('../src/main.js');

test('board polls without Refresh, preserves search and filters, pauses for Setup, and recovers from errors',async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage();await page.route('**/*',r=>r.abort());await page.clock.install();
  let calls=0,fail=false;
  const row={id:'1',key:'UNT-12',title:'Synthetic',jiraStatus:'Pending',bucket:'RUNNING',executionPhase:'QUEUED',criteriaCount:1,coverage:'REVIEWED'};
  const board={projectKey:'UNT',config:{qaStatus:'Pending',defaultPreviewUrl:'https://example.vercel.app/'},permissions:{canConfigure:true},hostedSetup:{state:'CONNECTED',executionEnabled:true},counts:{total:1,running:1,verifiedPassed:0,notStarted:0,failed:0,stale:0,needsBrowser:0,approvedPendingCheck:0,awaitingApproval:0},rows:[row],blockers:[],shipConfidence:'UNVERIFIED',generatedAt:new Date().toISOString()};
  await page.exposeFunction('testInvoke',async name=>{assert.equal(name,'dashboard.load');calls++;return fail?{ok:false,error:'Temporary outage'}:{ok:true,data:board};});
  await page.setContent('<main id="app"></main>');await page.addScriptTag({type:'module',content:boardScript});await page.getByText('Waiting for your runner',{exact:true}).waitFor();
  await page.locator('#toggle-qa-only').click();await page.locator('#board-search').fill('UNT-12');
  await page.evaluate(()=>{window.searchBeforeRefresh=document.getElementById('board-search');});
  row.executionPhase='EXECUTING';await page.clock.runFor(10000);await page.getByText('Your runner is executing the checks',{exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>window.searchBeforeRefresh===document.getElementById('board-search')),true,'refresh retains the actual input node');
  assert.equal(await page.locator('#board-search').inputValue(),'UNT-12');assert.equal(await page.locator('#toggle-qa-only').getAttribute('aria-pressed'),'true');assert.equal(await page.locator('#board-search').evaluate(e=>document.activeElement===e),true);
  await page.locator('#toggle-settings').click();const before=calls;await page.clock.runFor(20000);assert.equal(calls,before,'Setup is not refreshed');await page.locator('#toggle-settings').click();
  fail=true;await page.clock.runFor(10000);await page.getByText('Couldn’t refresh the board. Showing the last loaded data.').waitFor();assert.equal(await page.getByText('Your runner is executing the checks',{exact:true}).count(),1);
  fail=false;row.bucket='VERIFIED_PASSED';row.latestSummary='1 of 1 check passed';board.counts.running=0;board.counts.verifiedPassed=1;
  await page.clock.runFor(10000);await page.getByText('1 of 1 check passed',{exact:true}).waitFor();assert.equal(await page.locator('.rc-load-error-banner').count(),0);assert.equal(await page.locator('#board-search').inputValue(),'UNT-12');
  const idle=calls;
  await page.clock.runFor(290000);assert.equal(calls,idle,'idle board skips ten-second polls');
  row.bucket='RUNNING';board.counts.running=1;board.counts.verifiedPassed=0;
  await page.clock.runFor(10000);await page.getByText('Your runner is executing the checks',{exact:true}).waitFor();
  assert.equal(calls,idle+1,'five-minute poll finds a new run');
  row.bucket='VERIFIED_PASSED';board.counts.running=0;board.counts.verifiedPassed=1;
  await page.clock.runFor(10000);await page.getByText('1 of 1 check passed',{exact:true}).waitFor();
  assert.equal(calls,idle+2,'active run resumes frequent polling');
  await page.locator('#refresh').click();await page.waitForFunction(()=>!document.querySelector('#refresh').disabled);
  assert.equal(calls,idle+3,'manual refresh bypasses idle delay');
 }finally{await browser.close();}
});

test('ticket polling renders queued then executing then completed without a manual refresh',async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage();await page.route('**/*',r=>r.abort());await page.clock.install();
  const at=new Date().toISOString();
  const job={id:'job',slot:1,jobKind:'CUSTOMER',missionVersion:'v1',approvalRevision:2,location:'OWN_RUNNER',mode:'BROWSER_AGENT',status:'RUNNING',executionPhase:'QUEUED',startedAt:at,result:null};
  const state={issue:{id:'1',key:'UNT-12',projectKey:'UNT',title:'Synthetic',status:'Pending',description:'The page shows Welcome.'},revision:2,status:'APPROVED',canEdit:true,current:{type:'APPROVED',at,executionMode:'BROWSER_AGENT',coverageReviewed:true,mission:{version:'v1',criteria:['See "Welcome".'],questions:[],assumptions:[]}},history:[],execution:{mode:'BROWSER_AGENT',enabled:true,jobs:[job]},projectConfig:{qaStatus:'Pending'},readiness:{rows:[]}};
  await page.exposeFunction('testInvoke',async name=>{assert.equal(name,'review.load');return {ok:true,data:state};});
  await page.setContent('<main id="app"></main>');await page.addScriptTag({type:'module',content:panelScript});await page.getByRole('heading',{name:'Browser check is queued',exact:true}).waitFor();
  await page.locator('#rc-decision-details').evaluate(el=>el.open=true);assert.match(await page.locator('#rc-decision-summary').innerText(),/Queued — waiting for runner/);
  job.executionPhase='EXECUTING';await page.clock.runFor(12000);await page.getByRole('heading',{name:'Your runner is executing the checks',exact:true}).waitFor();assert.doesNotMatch(await page.locator('#app').innerText(),/Waiting for your runner/);
  job.status='COMPLETED';delete job.executionPhase;job.result={verdict:'PASSED',completedAt:at,reason:'1 of 1 check passed',evidence:['PASSED: See "Welcome". [observation 1] Welcome']};
  await page.clock.runFor(12000);await page.getByRole('heading',{name:'The 1 check passed',exact:true}).waitFor();
 }finally{await browser.close();}
});

test('review fixes: board counts unchecked tickets and distinguishes saved mode from pending switch',async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage();await page.route('**/*',r=>r.abort());
  const at=new Date().toISOString(),board={projectKey:'KAN',config:{qaStatus:'To Do',defaultPreviewUrl:'https://example.vercel.app/'},permissions:{canConfigure:true},hostedSetup:{state:'CONNECTED',executionEnabled:true},ownRunner:{available:true,config:{executionMode:'HOSTED'},runner:{state:'NOT_PAIRED'}},counts:{total:4,verifiedPassed:1,partialPassed:1,awaitingApproval:1,notStarted:1},rows:[{id:'1',key:'KAN-1',title:'Passed',bucket:'VERIFIED_PASSED',jiraStatus:'To Do'},{id:'2',key:'KAN-2',title:'Partial',bucket:'PARTIAL_PASSED',jiraStatus:'To Do'},{id:'3',key:'KAN-3',title:'Waiting',bucket:'DRAFT',jiraStatus:'To Do'},{id:'4',key:'KAN-4',title:'No checks',bucket:'NOT_STARTED',jiraStatus:'To Do'}],blockers:[],shipConfidence:'PARTIAL',generatedAt:at};
  await page.exposeFunction('testInvoke',async name=>{assert.equal(name,'dashboard.load');return {ok:true,data:board};});
  await page.setContent('<main id="app"></main>');await page.addScriptTag({type:'module',content:boardScript});
  await page.getByRole('heading',{name:'Reviewed passes · 1 of 4 open tickets',exact:true}).waitFor();
  await page.locator('#toggle-settings').click();
  await page.getByRole('button',{name:'React / Next.js / Vue / SPA',exact:true}).click();
  const saved=page.locator('[data-own-mode=HOSTED]'),pending=page.locator('[data-own-mode=OWN_RUNNER]');
  assert.match(await saved.innerText(),/Currently saved/);assert.match(await pending.innerText(),/Selected change/);
  assert.equal(await saved.getAttribute('aria-pressed'),'false');assert.equal(await pending.getAttribute('aria-pressed'),'true');
  await page.getByText('Compare setup, costs and evidence',{exact:true}).click();
  assert.match(await page.getByRole('table',{name:'Runner capabilities'}).innerText(),/No screenshots or replay/);
 }finally{await browser.close();}
});

test('review fixes: implicit action ticket has no preselected presence checks and validation focuses its missing field',async()=>{
 const {draftChecksFromTicket}=await import('../src/review/ticket-draft.mjs');
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage();await page.route('**/*',r=>r.abort());
  const description='On the Field Supply catalogue, “Available only” narrows the list to “2 products”. “Clear filter” then shows “3 products” again, including Camp Mug.';
  const state={issue:{id:'4',key:'KAN-4',projectKey:'KAN',title:'Clear filter',description,status:'To Do'},revision:0,status:'EMPTY',canEdit:true,current:null,history:[],execution:{jobs:[]},projectConfig:{qaStatus:'To Do'},readiness:{rows:[]}};
  await page.exposeFunction('testInvoke',async name=>name==='review.load'?{ok:true,data:state}:name==='review.suggest'?{ok:true,data:draftChecksFromTicket(description)}:assert.fail(name));
  await page.setContent('<main id="app"></main>');await page.addScriptTag({type:'module',content:panelScript});
  await page.getByRole('heading',{name:'Write the first check for this ticket',exact:true}).waitFor();
  assert.equal(await page.locator('[data-keep]:checked').count(),0);
  await page.getByRole('button',{name:/Build a check: "Clear filter"/}).click();
  assert.equal(await page.locator('#builder-control').inputValue(),'Clear filter');assert.equal(await page.locator('#builder-after').inputValue(),'3 products');
  await page.getByRole('button',{name:'Add check',exact:true}).click();
  assert.equal(await page.getByRole('alert').innerText(),'Enter the starting page text.');
  assert.equal(await page.locator('#builder-before').getAttribute('aria-invalid'),'true');
  assert.equal(await page.locator('#builder-before').evaluate(e=>document.activeElement===e),true);
  await page.locator('#builder-before').fill('2 products');await page.getByRole('button',{name:'Add check',exact:true}).click();
  assert.match(await page.locator('#app').innerText(),/Not checked: Camp Mug/);
  assert.equal(await page.locator('#builder-after').inputValue(),'Camp Mug');
  assert.equal(await page.locator('#builder-before').inputValue(),'2 products');
  await page.locator('.rc-builder-guidance > summary').click();assert.match(await page.locator('.rc-builder').innerText(),/does not repeat the action/);
  await page.getByRole('button',{name:'Add check',exact:true}).click();
  assert.match(await page.locator('.rc-picklist').innerText(),/does not click twice/);
 }finally{await browser.close();}
});

test('readiness separates pass, gaps and expiry; completed setup tickets stay out of the default view',async()=>{
 const browser=await chromium.launch({headless:true});try{
  const page=await browser.newPage();page.setDefaultTimeout(5000);
  const row={id:'1',key:'QA-1',title:'Filter',jiraStatus:'In Review',bucket:'AWAITING_APPROVAL',criteriaCount:3,reviewStatus:'APPROVED',coverage:'UNKNOWN',detectedGapCount:2,approvalLapsed:true,latestVerdict:'PASSED',latestSummary:'3 of 3 checks passed'};
  const board={projectKey:'QA',config:{qaStatus:'In Review',defaultPreviewUrl:'https://example.vercel.app/'},permissions:{canConfigure:true},hostedSetup:{state:'CONNECTED',executionEnabled:true},counts:{total:2,verifiedPassed:0,awaitingApproval:2},readiness:{total:1,verifiedPassed:0,awaitingApproval:1},rows:[row,{...row,id:'2',key:'QA-2',title:'Installation test',done:true,jiraStatus:'Done'}],blockers:[],generatedAt:new Date().toISOString()};
  await page.exposeFunction('testInvoke',()=>({ok:true,data:board}));await page.setContent('<main id="app"></main>');await page.addScriptTag({type:'module',content:boardScript});
  await page.getByRole('button',{name:'QA-1',exact:true}).waitFor();assert.equal(await page.getByRole('button',{name:'QA-2',exact:true}).count(),0);
  const facts=page.locator('.rc-past');
  assert.match(await facts.innerText(),/Previous result · 3 of 3 checks passed[\s\S]*2 gaps[\s\S]*Approval expired[\s\S]*24 hours elapsed/);
  assert.equal(await facts.locator('.is-pass').count(),0);
  await page.locator('#toggle-open-only').click();assert.equal(await page.getByRole('button',{name:'QA-2',exact:true}).count(),1,'history stays available');
 }finally{await browser.close();}
});

test('board recovers without reconnecting and protects private pairing and removal',async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage();page.setDefaultTimeout(4500);
  const own={available:true,config:{executionMode:'HOSTED'},runner:{state:'NOT_PAIRED'}};
  const board={projectKey:'KAN',config:{qaStatus:'To Do',defaultPreviewUrl:'https://example.vercel.app/'},permissions:{canConfigure:true},hostedSetup:{state:'SETUP_UNCONFIRMED'},ownRunner:own,counts:{total:1,notStarted:1},rows:[{id:'4',key:'KAN-4',title:'No checks',bucket:'NOT_STARTED',jiraStatus:'To Do'}],blockers:[],shipConfidence:'PARTIAL',generatedAt:new Date().toISOString()};
  const calls=[],privacy={installationId:'fake-site',counts:{content:4,reservations:2,unknown:0},executionDisabled:false};
  await page.exposeFunction('testInvoke',async(name,payload)=>{
   calls.push(name);
   if(name==='dashboard.load')return {ok:true,data:board};
   if(name==='dashboard.privacyInspect')return {ok:true,data:privacy};
   if(name==='dashboard.saveOwnRunner'){own.config=payload;return {ok:true,data:own};}
   if(name==='dashboard.pairOwnRunner')return {ok:true,data:{...own,pairing:{code:'fixture-code',url:'https://fixture.test/trigger'}}};
   if(name==='dashboard.ownRunnerStatus'){own.runner={state:'PAIRED',lastSeen:new Date().toISOString()};return {ok:true,data:own};}
   throw Error('Unexpected operation '+name);
  });
  await page.setContent('<main id="app"></main>');await page.addScriptTag({type:'module',content:boardScript});
  await page.locator('#recheck-service').waitFor();assert.equal(await page.locator('#connect-hosted').count(),0);
  board.hostedSetup.state='CONNECTED_PAUSED';await page.locator('#recheck-service').click();
  await page.locator('#recheck-service').waitFor({state:'detached'});assert.deepEqual(calls,['dashboard.load','dashboard.load']);
  await page.locator('#rc-data-use summary').click();assert.match(await page.locator('#rc-data-use').innerText(),/30 days after job expiry/);
  await page.locator('#rc-removal > summary').click();await page.locator('#privacy-inspect').click();
  await page.getByText(/Ask support to disable execution/).waitFor();
  assert.ok(await page.locator('#privacy-freeze').isDisabled());assert.ok(await page.locator('#privacy-erase').isDisabled());
  const inspect=page.locator('#privacy-inspect'),confirm=page.locator('#privacy-confirm');
  privacy.executionDisabled=true;await inspect.click();await page.getByText(/Confirm the installation ID/).waitFor();
  await confirm.fill('FREEZE another-installation');assert.ok(await page.locator('#privacy-freeze').isDisabled());
  await confirm.fill('FREEZE fake-site');assert.ok(await page.locator('#privacy-freeze').isEnabled());
  Object.assign(privacy,{fence:{state:'FROZEN'},hostedErased:true,freezeElapsed:false});
  await inspect.click();await page.getByText(/Wait two minutes/).waitFor();await confirm.fill('ERASE fake-site');assert.ok(await page.locator('#privacy-erase').isDisabled());
  privacy.freezeElapsed=true;await inspect.click();await page.getByText(/Review the record count/).waitFor();
  assert.ok(await page.locator('#privacy-erase').isDisabled());await confirm.fill('ERASE fake-site');assert.ok(await page.locator('#privacy-erase').isEnabled());
  assert.ok(!calls.includes('dashboard.privacyErase'));assert.ok(!calls.includes('dashboard.privacyFreeze'));
  await page.locator('#toggle-settings').click();await page.locator('[data-setup-tab=runner]').click();
  await page.locator('[data-own-mode=OWN_RUNNER]').click();
  const policy=page.locator('#own-evidence');assert.equal(await policy.inputValue(),'VERDICT_ONLY');
  await policy.selectOption('REDACTED_LINES');assert.match(await page.locator('#own-evidence-help').innerText(),/miss sensitive text/);
  await policy.selectOption('VERDICT_ONLY');await page.locator('#own-target').fill('https://private.test/site');
  await page.locator('#save-own-runner').click();await page.locator('#pair-own-runner').click();
  assert.match(await page.locator('#own-env').innerText(),/READYCHECK_EVIDENCE=VERDICT_ONLY/);
  assert.match(await page.locator('#own-preflight').innerText(),/--network none/);
  assert.doesNotMatch(await page.locator('#own-gha-snippet').textContent(),/fixture-code|private\.test/);
  await page.locator('#test-own-runner').click();await page.locator('#own-code').waitFor({state:'detached'});
  await page.locator('#pair-own-runner').click();await page.locator('#cancel-runner-change').click();
  await page.locator('#revoke-own-runner').click();await page.locator('#cancel-runner-change').click();
  assert.equal(calls.filter(n=>n==='dashboard.pairOwnRunner').length,1);assert.ok(!calls.includes('dashboard.revokeOwnRunner'));
 }finally{await browser.close();}
});
