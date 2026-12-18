import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {fieldShops} from '../src/shared/demos.mjs';
import {DEMO_PREVIEWS,validateProjectConfig} from '../src/review/project-config.mjs';
// Offline UI: mock Forge bridge, block all network requests.
const bundled=await build({entryPoints:[new URL('../src/dashboard/app.js',import.meta.url).pathname],bundle:true,write:false,format:'esm',plugins:[{name:'offline-bridge',setup(b){b.onResolve({filter:/^@forge\/bridge$/},()=>({path:'bridge',namespace:'offline'}));b.onLoad({filter:/.*/,namespace:'offline'},()=>({contents:`export const view={theme:{enable:async()=>{}}}; export const invoke=(n,p)=>window.testInvoke(n,p);export const router={open:p=>window.testOpen(p)};`,loader:'js'}));}}]});
const css=await readFile(new URL('../static/style.css',import.meta.url),'utf8');
const counts={total:1,verifiedPassed:0,failed:0,stale:0,needsBrowser:0,approvedPendingCheck:0,awaitingApproval:0,notStarted:1};
for(const canConfigure of [true,false])test(`onboarding browser: ${canConfigure?'administrator':'non-admin'}`,async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:900,height:1000}});
  let network=0,saves=0,opened='';
  await page.route('**/*',r=>{network++;return r.abort();});
  const config={defaultPreviewUrl:'',repository:'kept/repo',vercelTeam:'old-team',vercelProject:'old-project',qaStatus:'Ready for QA'};
  const board={projectKey:'APP',hostedSetup:{state:'NOT_CONNECTED'},config,permissions:{canConfigure},counts,rows:[{key:'APP-1',title:'Synthetic onboarding issue',bucket:'NOT_STARTED',jiraStatus:'To Do',revision:0}],blockers:[],shipConfidence:'UNVERIFIED',generatedAt:new Date().toISOString()};
  await page.exposeFunction('testInvoke',async(name,payload)=>{
   if(name==='dashboard.load')return {ok:true,data:board};
   if(name==='dashboard.connect'||name==='dashboard.disconnect'){assert.equal(canConfigure,true);board.hostedSetup={state:name.endsWith('.connect')?'CONNECTED_PAUSED':'DISCONNECTED',executionEnabled:false,approvalRequired:true,remainingRuns:0};return {ok:true,data:board.hostedSetup};}
   if(name==='dashboard.saveConfig'){
    saves++;assert.equal(canConfigure,true);
    try{Object.assign(config,validateProjectConfig(payload));return {ok:true,data:config};}catch(e){return {ok:false,error:e.message};}
   }
   throw Error('Unexpected resolver '+name);
  });
  await page.exposeFunction('testOpen',p=>{opened=p;});
  async function loadBoard(){
   await page.setContent('<main id="app"></main>');
   await page.addStyleTag({content:css});
   await page.addScriptTag({type:'module',content:bundled.outputFiles[0].text});
  }
  await loadBoard();
  await page.getByRole('heading',{name:'Get started with ReadyCheck',exact:true}).waitFor();
  assert.equal(await page.locator('#cfg-preview').isEnabled(),canConfigure);
  assert.equal(await page.locator('#save-config').isEnabled(),canConfigure);
  // The first-time card holds the preview field with its one primary button, and names no button that is not on the page.
  assert.match(await page.getByLabel('ReadyCheck setup').innerText(),/Next: connect ReadyCheck’s browser \(appears after you save a preview\)\./);
  assert.doesNotMatch(await page.locator('#app').innerText(),/Browser checks are paused/);
  assert.equal(await page.locator('button.primary').count(),1);assert.equal(await page.locator('button.primary').innerText(),'Save preview');
  if(canConfigure){
   for(const [index,demo] of DEMO_PREVIEWS.entries()){
    await page.locator(index===0?'#use-demo-preview':'#use-'+demo.id).click({timeout:3000});
    assert.equal(await page.locator('#cfg-preview').inputValue(),demo.url);
    assert.equal(saves,0);
   }
   for(const [index,demo] of DEMO_PREVIEWS.entries()){
    await page.locator(index===0?'#use-demo-preview':'#use-'+demo.id).click({timeout:3000});
    assert.equal(saves,index);
    await page.locator('#save-config').click();
    await page.getByText('Preview saved. One step left: connect ReadyCheck’s browser.').waitFor({timeout:3000});
    assert.equal(config.defaultPreviewUrl,demo.url);
    assert.equal(await page.locator('.rc-demo-strip button').count(),DEMO_PREVIEWS.length);
    await loadBoard();
    await page.locator('#toggle-settings').click({timeout:3000});
    await page.locator('[data-setup-tab="runner"]').click({timeout:3000});
    assert.equal(await page.locator('#cfg-preview').inputValue(),demo.url);
   }
   await page.locator('#cfg-preview').fill('https://example.vercel.app/');
   await page.locator('#save-config').click();
   // Saving a preview opens Setup on the one step left: the Connect button, under "Where checks run".
   await page.getByText('Preview saved. One step left: connect ReadyCheck’s browser.').waitFor();
   assert.equal(await page.locator('.rc-demo-strip').count(),0);
   await page.getByRole('button',{name:'Connect ReadyCheck’s browser',exact:true}).click();
   await page.getByText('ReadyCheck’s browser connected').first().waitFor();
   await page.getByRole('button',{name:'Disconnect ReadyCheck’s browser',exact:true}).click();
   await page.getByRole('button',{name:'Connect ReadyCheck’s browser again',exact:true}).waitFor();
   await page.locator('#toggle-settings').click();
   assert.equal(config.repository,'kept/repo');
   assert.equal(config.vercelTeam,'old-team');
   await page.locator('#refresh').click();
   await page.getByRole('heading',{name:'Connect the browser to finish setup',exact:true}).waitFor();
  }else assert.equal(saves,0);
  // Upfront compatibility profile is visible before the preview form, and Next action is directly clickable.
  assert.equal(await page.locator('#rc-compat-profile').count(),1);
  assert.match(await page.locator('.rc-row-action').first().innerText(),/Write checks/);
  await page.getByRole('button',{name:canConfigure?'Write checks (APP-1)':'Review APP-1',exact:true}).click();
  assert.equal(opened,'/browse/APP-1');
  await page.setViewportSize({width:390,height:844});
  assert.equal(await page.locator('#app').evaluate(e=>e.scrollWidth<=window.innerWidth),true);
  assert.equal(network,0);
 }finally{await browser.close();}
});

test('suite export defaults to current filters and allows an explicit approved-only or wider scope',async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage();page.setDefaultTimeout(8000);await page.route('**/*',r=>r.abort());
  const rows=[
   {key:'APP-1',title:'Current',bucket:'VERIFIED_PASSED',jiraStatus:'QA',reviewStatus:'APPROVED',coverageReviewed:true,criteria:['See "Ready".']},
   {key:'APP-2',title:'Expired',bucket:'AWAITING_APPROVAL',jiraStatus:'QA',reviewStatus:'APPROVED',approvalLapsed:true,coverageReviewed:true,criteria:['See "Older".']},
   {key:'APP-3',title:'Unreviewed',bucket:'NOT_STARTED',jiraStatus:'QA',criteria:[]}
  ];
  const board={projectKey:'APP',config:{defaultPreviewUrl:'https://fixture.test/',qaStatus:'QA'},permissions:{canConfigure:true},hostedSetup:{state:'CONNECTED_PAUSED'},counts:{...counts,total:3,verifiedPassed:1},rows,blockers:[],generatedAt:new Date().toISOString()};
  await page.exposeFunction('testInvoke',()=>({ok:true,data:board}));await page.exposeFunction('testOpen',()=>{});
  await page.setContent('<main id="app"></main>');await page.addScriptTag({type:'module',content:bundled.outputFiles[0].text});
  await page.locator('#board-search').fill('APP-2');await page.locator('#copy-release-suite').click();
  assert.equal(await page.locator('#export-scope').inputValue(),'APPROVED');
  assert.equal(await page.locator('#download-export').count(),0);
  assert.equal(await page.locator('#export-code').count(),0);
  await page.getByRole('button',{name:'Inspect 1 saved plan'}).click();
  assert.equal(await page.locator('#download-export').isEnabled(),true);
  assert.match(await page.locator('#export-code').inputValue(),/APP-2/);assert.doesNotMatch(await page.locator('#export-code').inputValue(),/APP-1:/);
  await page.locator('#export-scope').selectOption('APPROVED');assert.equal(await page.locator('#export-code').count(),0);
  await page.locator('#export-scope').selectOption('ALL');const all=await page.locator('#export-code').inputValue();
  assert.match(all,/APP-1:/);assert.match(all,/APP-2:/);assert.match(all,/Approval: expired/);assert.doesNotMatch(all,/APP-3:/);
 }finally{await browser.close();}
});

test('one open ticket can appear under failure, gaps and expiry without double-counting readiness',async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  // 1366 x 768 minus Jira navigation and the project page title.
  const page=await browser.newPage({viewport:{width:1080,height:530}});
  page.setDefaultTimeout(3500);
  await page.route('**/*',r=>r.abort());
  const rows=[
   {key:'KAN-5',title:'Catalogue filter shows 1 product for available items',bucket:'FAILED',latestVerdict:'FAILED',detectedGapCount:1,latestSummary:'0 of 1 check passed, 1 failed'},
   {key:'KAN-2',title:'Show only available products',bucket:'AWAITING_APPROVAL',latestVerdict:'PASSED',approvalLapsed:true,detectedGapCount:2},
   {key:'KAN-3',title:'Restore the catalogue',bucket:'AWAITING_APPROVAL',latestVerdict:'PASSED',approvalLapsed:true},
   {key:'KAN-4',title:'Clear the filter',bucket:'VERIFIED_PASSED',latestVerdict:'PASSED'}
  ].map(r=>({...r,id:r.key,jiraStatus:'In Review',criteria:['See "Ready".'],criteriaCount:1,coverageReviewed:true,reviewStatus:'APPROVED'}));
  const board={projectKey:'KAN',config:{defaultPreviewUrl:'https://readycheck-long-hostname-staging.vercel.app/',qaStatus:'In Review'},permissions:{canConfigure:true},hostedSetup:{state:'CONNECTED_PAUSED',executionEnabled:true,remainingRuns:2,limit:12},counts:{...counts,total:4,verifiedPassed:1,failed:1},rows,blockers:[],shipConfidence:'BLOCKED',generatedAt:new Date().toISOString()};
  await page.exposeFunction('testInvoke',()=>({ok:true,data:board}));
  await page.setContent('<main class="dashboard-main" id="app"></main>');
  await page.addStyleTag({content:css});await page.addScriptTag({type:'module',content:bundled.outputFiles[0].text});
  const first=page.locator('[data-row-issue="KAN-5"]');
  await first.waitFor();
  if(process.env.RC_REVIEW_DIR)await page.screenshot({path:process.env.RC_REVIEW_DIR+'/board.png'});
  const box=await first.boundingBox();
  assert.ok(box.y+box.height<=530,JSON.stringify(box));
  const chip=k=>page.locator('.rc-count[data-filter="'+k+'"]');
  const keys=()=>page.locator('[data-row-issue]').evaluateAll(rows=>rows.map(r=>r.dataset.rowIssue).sort());
  for(const [k,expected] of [['FAILED',['KAN-5']],['PARTIAL_PASS',['KAN-2','KAN-5']],['LAPSED_PASSED',['KAN-2','KAN-3']]]){
   assert.equal(await chip(k).locator('.rc-count-num').innerText(),String(expected.length));
   await chip(k).click();assert.deepEqual(await keys(),expected);
   assert.ok(expected.includes(await page.locator('.rc-hero-actions [data-issue]').getAttribute('data-issue')));
  }
  await page.locator('#board-search').fill('KAN-3');
  assert.deepEqual(await keys(),['KAN-3']);
  assert.equal(await page.locator('.rc-hero-actions [data-issue]').isVisible(),false);
 }finally{await browser.close();}
});

test('empty project: demo replay and setup paths stay isolated from Jira',async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:980,height:810}});
  page.setDefaultTimeout(5000);
  const calls=[],external=[],errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{
   const url=new URL(route.request().url());
   if(url.href==='https://local.invalid/example/mcp-proposal.png'){
    return route.fulfill({contentType:'image/png',body:await readFile(new URL('../static/example/mcp-proposal.png',import.meta.url))});
   }
   if(url.origin==='https://local.invalid'&&/^\/example\/field(Before|Available|Swapped|Repaired)\.jpg$/.test(url.pathname)){
    return route.fulfill({contentType:'image/jpeg',body:await readFile(new URL('../static'+url.pathname,import.meta.url))});
   }
   external.push(url.href);return route.abort();
  });
  await page.exposeFunction('testInvoke',name=>{
   calls.push(name);
   if(name!=='dashboard.load')throw Error('Unexpected '+name);
   return {ok:true,data:{projectKey:'EMPTY',hostedSetup:{state:'NOT_CONNECTED'},config:{defaultPreviewUrl:''},permissions:{canConfigure:true},counts:{...counts,total:0,notStarted:0},rows:[],blockers:[],shipConfidence:'UNVERIFIED',generatedAt:new Date().toISOString()}};
  });
  await page.setContent('<base href="https://local.invalid/"><main id="app" class="dashboard-main"></main>');
  await page.addStyleTag({content:css});
  await page.addScriptTag({type:'module',content:bundled.outputFiles[0].text});
  const button=name=>page.getByRole('button',{name,exact:true});
  const explore=button('Replay the missing mug');
  await explore.waitFor();
  if(process.env.RC_SHOTS)await page.screenshot({path:process.env.RC_SHOTS+'start.png'});
  await explore.click();
  const dialog=page.getByRole('dialog',{name:'Demo board'});
  const photo=dialog.locator('img:visible');
  const checkFrame=async name=>{
   await photo.evaluate(img=>img.decode());
   assert.match(await photo.getAttribute('src'),new RegExp(name+'.jpg$'));
  };
  await checkFrame('Swapped');
  if(process.env.RC_SHOTS)await page.screenshot({path:process.env.RC_SHOTS+'demo.png'});
  assert.match(await dialog.innerText(),/3 checks passed. Would you ship/);
  assert.doesNotMatch(await dialog.innerText(),/Hiking Flask|4 of 4 checks passed/);
  assert.ok((await photo.boundingBox()).width>200);
  await button('See the Jira edit').click();
  assert.match(await dialog.locator('[data-outcome]').innerText(),/MCP proposal/);
  await dialog.getByText('View recorded Jira proposal').click();
  await photo.evaluate(img=>img.decode());
  assert.match(await photo.getAttribute('src'),/mcp-proposal[.]png$/);
  await dialog.getByText('View recorded Jira proposal').click();
  if(process.env.RC_SHOTS)await page.screenshot({path:process.env.RC_SHOTS+'review.png'});
  const compare=button('Compare recorded runs');
  assert.ok(await compare.isDisabled());
  const proposal=dialog.getByRole('checkbox',{name:'Include check 4 in draft'});
  await proposal.check();
  assert.match(await dialog.locator('[data-outcome]').innerText(),/In draft/);
  assert.match(await dialog.innerText(),/4 in draft · Untested/);
  await proposal.uncheck();
  assert.ok(await compare.isDisabled());
  await proposal.check();
  await compare.click();
  assert.match(await dialog.innerText(),/same build 3\/4/);
  assert.match(await dialog.innerText(),/3\/4 passed/);
  assert.match(await dialog.innerText(),/4\/4 passed/);
  if(process.env.RC_SHOTS)await page.screenshot({path:process.env.RC_SHOTS+'compare.png'});
  await button('Inspect failure frames').click();
  await button('Replay from start').click();await checkFrame('Before');
  await dialog.locator('[data-stage="1"]').click();await checkFrame('Repaired');
  await button('Follow the three checks').click();
  await button('See the Jira edit').click();
  await button('Review the proposed outcome').click();
  assert.match(await dialog.innerText(),/1 · Read Jira context/);
  await dialog.locator('[data-stage="3"]').click();
  assert.match(await dialog.innerText(),/A count cannot prove identity/);
  await dialog.locator('[data-stage="0"]').click();await checkFrame('Swapped');
  await button('Previous').click();await checkFrame('Available');
  await button('Previous').click();await checkFrame('Before');
  await button('Next').click();await checkFrame('Available');
  const options=dialog.locator('[data-case]');
  assert.equal(await options.count(),6);
  for(let i=1;i<6;i++){
   await options.nth(i).click();
   assert.equal(await options.nth(i).getAttribute('aria-pressed'),'true');
   if(i===1)await checkFrame('Repaired');
   if(i===4){
    assert.equal(await dialog.locator('li').count(),2);
    for(const name of ['Explain results','Show suggestions','Review in Jira'])await button(name).click();
    assert.match(await dialog.innerText(),/4 · Human review/);
    assert.equal(await dialog.getByLabel('Include check 4 in draft').isChecked(),false);
    assert.match(await dialog.innerText(),/3 in draft · 1 unresolved/);
    assert.ok(await dialog.locator('[data-continue]').isDisabled());
    await dialog.getByLabel('Include check 4 in draft').check();
    await dialog.locator('[data-continue]').click();await checkFrame('Swapped');
    await button('Compare repair').click();await checkFrame('Repaired');
   }
  }
  assert.equal(await dialog.locator('.rc-story').isVisible(),false);
  await dialog.getByLabel('Total shows $160').check();
  assert.match(await dialog.innerText(),/Still unchecked — Standard delivery is free/);
  await dialog.getByLabel('Standard delivery is free').check();
  assert.match(await dialog.innerText(),/Both outcomes drafted/);
  await page.keyboard.press('Escape');
  await dialog.waitFor({state:'detached'});
  assert.ok(await explore.evaluate(el=>el===document.activeElement));
  await page.setViewportSize({width:390,height:844});
  await explore.click();await checkFrame('Swapped');
  assert.ok(await dialog.evaluate(e=>e.scrollWidth<=e.clientWidth));
  await button('Back to project').click();
  await button('Set up a live Jira test').click();
  assert.equal(await page.locator('#cfg-preview').inputValue(),fieldShops.original);
  await button('Use repaired shop').click();
  assert.equal(await page.locator('#cfg-preview').inputValue(),fieldShops.repair);
  await button('Use original shop').click();
  assert.equal(await page.locator('#cfg-preview').inputValue(),fieldShops.original);
  assert.equal((await page.getByLabel('Four sample checks').inputValue()).split('\n').length,4);
  assert.match(await page.locator('#sample-description').innerText(),/Clear filter/);
  await button('Test your own application').click();
  assert.equal(await page.locator('#cfg-preview').inputValue(),'');
  assert.equal(await page.getByLabel('Live check guide').count(),0);
  assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
  assert.ok(calls.length>0&&calls.every(n=>n==='dashboard.load'));
 }finally{await browser.close();}
});

test('stale evidence is historical, never a green current result',async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage();page.setDefaultTimeout(5000);
  const common={jiraStatus:'QA',criteriaCount:4,latestVerdict:'PASSED',latestSummary:'4 of 4 checks passed',coverage:'REVIEWED',coverageReviewed:true,reviewStatus:'APPROVED',bucket:'VERIFIED_PASSED'};
  const rows=[{...common,pendingCount:1,key:'RC-1',title:'Restore the catalogue',reviewStatus:'STALE',bucket:'STALE',detectedGapCount:1,firstGap:'Clearing the filter also restores Camp Mug.'},
   {...common,testedBuild:'7f05fb298a',key:'RC-2',title:'Product search'},
   {...common,key:'RC-3',title:'Edited target',bucket:'AWAITING_APPROVAL',approvalMoved:true,approvalLapsed:true}];
  const board={projectKey:'RC',hostedSetup:{state:'CONNECTED_PAUSED',executionEnabled:true,remainingRuns:4,limit:6},config:{defaultPreviewUrl:DEMO_PREVIEWS[0].url,qaStatus:'QA'},permissions:{canConfigure:true},counts:{...counts,total:3,stale:1,verifiedPassed:1,notStarted:0},rows,blockers:[],shipConfidence:'BLOCKED',generatedAt:new Date().toISOString()};
  await page.exposeFunction('testInvoke',async()=>({ok:true,data:board}));
  await page.setContent('<main id="app" class="dashboard-main"></main>');await page.addStyleTag({content:css});await page.addScriptTag({type:'module',content:bundled.outputFiles[0].text});
  const row=n=>page.locator('[data-row-issue="RC-'+n+'"]');
  assert.match(await row(1).innerText(),/Camp Mug[\s\S]*Previous result · 4 of 4 checks passed[\s\S]*1 gap[\s\S]*Out of date/);
  assert.match(await row(1).innerText(),/Review 1 suggestion/);
  assert.match(await row(2).innerText(),/Tested 7f05fb298a · Compare with release candidate/);
  assert.match(await row(3).innerText(),/Settings changed/);
  for(const n of [1,3])assert.equal(await row(n).locator('.is-pass').count(),0);
  assert.equal(await row(2).locator('dd.is-pass .rc-result-main').count(),1);
  if(process.env.RC_SHOTS)await page.screenshot({path:process.env.RC_SHOTS+'board.png'});
  assert.equal(await page.locator('.rc-count').count(),4);
  await page.locator('#more-statuses').click();
  await page.locator('button[data-filter="VERIFIED_PASSED"]').click();
  await page.locator('#more-statuses').click();
  assert.equal(await page.locator('button[data-filter="VERIFIED_PASSED"]').getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('[data-row-issue]').count(),1);
 }finally{await browser.close();}
});

test('return from a proposal restores the filtered queue once in the same tab',async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:800,height:500}});
  page.setDefaultTimeout(4000);
  const rows=[
   {key:'APP-1',title:'Other task',jiraStatus:'QA',bucket:'NOT_STARTED'},
   {key:'APP-2',title:'Restore mug',jiraStatus:'QA',bucket:'STALE',reviewStatus:'STALE',detectedGapCount:1,pendingCount:1}
  ];
  const data={projectKey:'APP',permissions:{canConfigure:true},config:{defaultPreviewUrl:DEMO_PREVIEWS[0].url,qaStatus:'QA'},rows,counts:{...counts,total:2,stale:1},blockers:[],generatedAt:new Date().toISOString()};
  await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<main id="app" class="dashboard-main"></main>'}));
  await page.exposeFunction('testInvoke',()=>({ok:true,data}));
  let path='';
  await page.exposeFunction('testOpen',p=>{path=p;});
  const load=async()=>{
   await page.goto('https://local.invalid/board');
   await page.addStyleTag({content:css});
   await page.addScriptTag({type:'module',content:bundled.outputFiles[0].text});
   await page.locator('#board-search').waitFor();
  };
  await load();
  await page.locator('[data-filter="SUGGESTIONS"]').click();
  await page.locator('#board-search').fill('mug');
  assert.equal(await page.locator('#rc-tickets-h').innerText(),'Viewing 1 of 2');
  await page.locator('.rc-hero-actions [data-issue]').waitFor({state:'hidden'});
  await page.locator('.rc-row-action').click();
  assert.equal(path,'/browse/APP-2');
  await load();
  assert.equal(await page.locator('#board-search').inputValue(),'mug');
  assert.equal(await page.locator('[data-filter="SUGGESTIONS"]').getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('[data-row-issue]').count(),1);
  await page.locator('#clear-search').click();
  assert.equal(await page.locator('.rc-hero-actions [data-issue]').getAttribute('data-issue'),'APP-2');
  await load();
  assert.equal(await page.locator('[data-row-issue]').count(),2);
 }finally{await browser.close();}
});

test('a failed ticket with an expired approval is counted once in the summary and in both filters',async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1120,height:790}});page.setDefaultTimeout(4000);
  const common={jiraStatus:'QA',criteriaCount:1,coverage:'REVIEWED',approvalLapsed:true,bucket:'AWAITING_APPROVAL',latestVerdict:'PASSED'};
  const rows=[{...common,key:'RC-1',title:'Count mismatch',bucket:'FAILED',latestVerdict:'FAILED'},
   {...common,key:'RC-2',title:'Restore products'},
   {...common,key:'RC-3',title:'New target',approvalMoved:true}];
  const board={projectKey:'RC',ownRunner:{available:true,config:{executionMode:'HOSTED'}},permissions:{canConfigure:true},config:{defaultPreviewUrl:DEMO_PREVIEWS[0].url,qaStatus:'QA'},counts:{...counts,total:3,failed:1,awaitingApproval:2,notStarted:0},rows,blockers:[],shipConfidence:'BLOCKED',generatedAt:new Date().toISOString()};
  await page.exposeFunction('testInvoke',async name=>{assert.equal(name,'dashboard.load');return {ok:true,data:board};});
  await page.setContent('<main id="app" class="dashboard-main"></main>');
  await page.addStyleTag({content:css});await page.addScriptTag({type:'module',content:bundled.outputFiles[0].text});
  assert.match(await page.locator('.rc-priorities').innerText(),/Primary status per ticket · 1 failed · 1 approval expired · 1 settings changed/);
  assert.match(await page.locator('.rc-overlap').innerText(),/1 failed with expired approval/);
  assert.equal(await page.locator('rect[data-filter="LAPSED_PASSED"]').getAttribute('aria-label'),'Filter by Approval expired · 1 primary');
  for(const [filter,keys] of [['FAILED',['RC-1']],['LAPSED_PASSED',['RC-1','RC-2']],['SETTINGS_CHANGED',['RC-3']]]){
   const button=page.locator('button[data-filter="'+filter+'"]');
   assert.equal(await button.locator('.rc-count-num').innerText(),String(keys.length));
   await button.click();
   assert.deepEqual(await page.locator('[data-row-issue]:visible').evaluateAll(rows=>rows.map(r=>r.dataset.rowIssue)),keys);
  }
  await page.locator('#toggle-settings').click();
  await page.locator('[data-setup-tab="runner"]').click();
  await page.locator('[data-app-fit="spa"]:visible').click();
  assert.ok(await page.getByText('Sample Jira result · 5 of 6 passed').isVisible());
  assert.ok(await page.getByRole('button',{name:'Copy setup request'}).isVisible());
  if(process.env.RC_SHOTS)await page.screenshot({path:process.env.RC_SHOTS+'setup.png'});
 }finally{await browser.close();}
});
