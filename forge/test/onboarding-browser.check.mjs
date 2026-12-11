import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {validateProjectConfig} from '../src/review/project-config.mjs';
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
  await page.setContent('<main id="app"></main>');
  await page.addStyleTag({content:css});
  await page.addScriptTag({type:'module',content:bundled.outputFiles[0].text});
  await page.getByRole('heading',{name:'Get started with ReadyCheck',exact:true}).waitFor();
  assert.equal(await page.locator('#cfg-preview').isEnabled(),canConfigure);
  assert.equal(await page.locator('#save-config').isEnabled(),canConfigure);
  // The first-time card holds the preview field with its one primary button, and names no button that is not on the page.
  assert.match(await page.getByLabel('ReadyCheck setup').innerText(),/Next: connect ReadyCheck’s browser \(appears after you save a preview\)\./);
  assert.doesNotMatch(await page.locator('#app').innerText(),/Browser checks are paused/);
  assert.equal(await page.locator('button.primary').count(),1);assert.equal(await page.locator('button.primary').innerText(),'Save preview');
  if(canConfigure){
   await page.locator('#cfg-preview').fill('https://example.vercel.app/');
   await page.locator('#save-config').click();
   // Saving a preview opens Setup on the one step left: the Connect button, under "Where checks run".
   await page.getByText('Preview saved. One step left: connect ReadyCheck’s browser.').waitFor();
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
  assert.equal(await page.locator('#export-scope').inputValue(),'VISIBLE');
  assert.match(await page.locator('#export-code').inputValue(),/APP-2/);assert.doesNotMatch(await page.locator('#export-code').inputValue(),/APP-1:/);
  await page.locator('#export-scope').selectOption('APPROVED');assert.doesNotMatch(await page.locator('#export-code').inputValue(),/test\(/);
  await page.locator('#export-scope').selectOption('ALL');const all=await page.locator('#export-code').inputValue();
  assert.match(all,/APP-1:/);assert.match(all,/APP-2:/);assert.match(all,/Approval: expired/);assert.doesNotMatch(all,/APP-3:/);
 }finally{await browser.close();}
});
