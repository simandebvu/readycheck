import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const bundled=await build({entryPoints:[new URL('../src/main.js',import.meta.url).pathname],bundle:true,write:false,format:'esm',plugins:[{name:'bridge',setup(b){b.onResolve({filter:/^@forge\/bridge$/},()=>({path:'bridge',namespace:'mock'}));b.onLoad({filter:/.*/,namespace:'mock'},()=>({contents:`export const view={theme:{enable:async()=>{}},getContext:async()=>({accountId:'reviewer',extension:{project:{key:'QA',type:'software'}}})};export const invoke=(n,p)=>window.testInvoke(n,p);export const router={open:()=>{},navigate:()=>{}};`,loader:'js'}));}}]});
const css=await readFile(new URL('../static/style.css',import.meta.url),'utf8');
const testTime=new Date().toISOString();
const base=()=>({issue:{key:'QA-1',projectKey:'QA',description:'',title:'Synthetic journey',status:'To Do'},sourceHash:'hash',revision:0,status:'EMPTY',canEdit:true,current:null,history:[],execution:{jobs:[]},projectConfig:{defaultPreviewUrl:'https://fixture.test/',qaStatus:'To Do'},readiness:{checkedAt:testTime,path:'CUSTOMER',location:'HOSTED',rows:[]},customerExecutionAvailable:true,customerAllowance:{remaining:3,limit:6,executionEnabled:true}});
test('keyboard authoring validates, preserves draft on failed save, and completes explicit save/approve/run flow at narrow widths',async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}});page.setDefaultTimeout(8000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.abort());let state=base(),saveAttempts=0,runCalls=0;
  await page.exposeFunction('testInvoke',async(name,p)=>{
   if(name==='review.load')return {ok:true,data:state};
   if(name==='review.suggest')return {ok:true,data:{criteria:[],ticketCriteria:[]}};
   if(name==='review.save'){
    if(++saveAttempts===1)return {ok:false,error:'Temporary connection problem. Try saving again.'};
    state={...state,status:'DRAFT',revision:1,checksVersion:1,current:{actor:'reviewer',at:testTime,mission:{version:'v1',...p.draft}}};return {ok:true,data:state};
   }
   if(name==='review.approve'){assert.equal(p.confirm,true);state={...state,status:'APPROVED',revision:2,current:{...state.current,at:testTime,coverageReviewed:true}};return {ok:true,data:state};}
   if(name==='review.requestCustomerCheck'){
    runCalls++;assert.equal(p.confirm,true);
    state.execution.jobs=[{id:'run1',jobKind:'CUSTOMER',slot:1,missionVersion:'v1',approvalRevision:2,startedAt:testTime,result:{verdict:'FAILED',completedAt:testTime,reason:'Expected 3 products but found 2 products',evidence:['FAILED: See "3 products". [observation 0] Expected 3 products but found 2 products']}}];return {ok:true,data:{id:'run1',status:'QUEUED'}};
   }
   throw Error(name);
  });
  await page.setContent('<main id="app"></main>');await page.addStyleTag({content:css});await page.addScriptTag({type:'module',content:bundled.outputFiles[0].text});
  await page.locator('#builder-add').waitFor();
  await page.locator('#show-worked-example').click();
  const example=page.getByRole('dialog');
  assert.match(await example.innerText(),/Three checks passed.*wrong products/);
  assert.match(await example.innerText(),/Hiking Flask/);
  assert.equal(runCalls,0);
  await example.getByRole('button',{name:'Back to your check'}).press('Enter');
  await example.waitFor({state:'detached'});
  assert.equal(await page.evaluate(()=>document.activeElement.id),'show-worked-example');
  assert.equal(await page.getByRole('button',{name:'No JS errors',exact:true}).isVisible(),false);
  await page.locator('#builder-add').press('Enter');
  assert.equal(await page.locator('#builder-text').getAttribute('aria-invalid'),'true');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'builder-text');
  await page.locator('#builder-text').fill('3 products');await page.locator('#builder-text').press('Enter');
  await page.getByText('Check added. 1 check ready to save. Saving comes before approval and running.',{exact:true}).waitFor();
  await page.locator('#save').click();await page.getByText('Temporary connection problem. Try saving again.',{exact:true}).waitFor();
  assert.equal(await page.locator('[data-keep]').count(),1,'failed save retains the draft');
  await page.locator('#save').click();await page.locator('#ack-approval').waitFor();
  assert.equal(runCalls,0);assert.equal(await page.locator('#confirm-approval').isEnabled(),false);
  await page.locator('#ack-approval').check();await page.locator('#confirm-approval').click();
  await page.locator('#request-customer-check').click();assert.equal(runCalls,0,'review confirmation precedes starting a run');
  await page.locator('#confirm-customer-check').click();await page.locator('#inspect-result').waitFor();
  assert.equal(runCalls,1);await page.locator('#inspect-result').press('Enter');
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.resultStatus),'FAILED');
  for(const width of [390,700,1200]){await page.setViewportSize({width,height:900});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`no overflow at ${width}`);}
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});
test('diagnostic check types have a safe keyboard focus target and remain addable',async()=>{
 const browser=await chromium.launch({headless:true});try{
  const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.exposeFunction('testInvoke',n=>({ok:true,data:n==='review.suggest'?{criteria:[],ticketCriteria:[]}:base()}));
  await page.setContent('<main id="app"></main>');await page.addScriptTag({type:'module',content:bundled.outputFiles[0].text});
  await page.locator('#builder-more-types > summary').click();
  for(const name of ['No JS errors','No HTTP 4xx/5xx']){
   await page.getByRole('button',{name,exact:true}).press('Enter');assert.equal(await page.evaluate(()=>document.activeElement.id),'builder-add');await page.locator('#builder-add').press('Enter');
  }
  assert.equal(await page.locator('[data-keep]').count(),2);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});


test('draft confirmation is keyboard-safe, preserves edits on Escape, and restores focus',async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage();page.setDefaultTimeout(8000);
  let calls=0;
  await page.exposeFunction('testInvoke',name=>{calls++;return {ok:true,data:name==='review.suggest'?{criteria:[],ticketCriteria:[]}:base()};});
  await page.setContent('<main id="app"></main>');await page.addScriptTag({type:'module',content:bundled.outputFiles[0].text});
  await page.locator('#builder-text').fill('Unsaved check');await page.locator('#builder-add').click();
  const before=calls;
  await page.locator('#refresh').click();await page.getByRole('dialog').waitFor();
  assert.equal(await page.getByRole('button',{name:'Keep editing',exact:true}).evaluate(el=>el===document.activeElement),true);
  await page.getByRole('dialog').press('Escape');assert.equal(await page.locator('[data-keep]').count(),1);assert.equal(calls,before);
  assert.equal(await page.evaluate(()=>document.activeElement.id),'refresh');
  await page.locator('#refresh').click();await page.getByRole('button',{name:'Discard draft',exact:true}).click();
  await page.getByRole('dialog').waitFor({state:'detached'});
  await page.locator('[data-keep]').waitFor({state:'detached'});
  await page.locator('#builder-text').waitFor();assert.equal(await page.locator('[data-keep]').count(),0);
 }finally{await browser.close();}
});

test('editor actions stay in its scrollport inside an auto-sized Jira-style iframe',async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1100,height:900}});
  const state=base();state.issue.description=Array.from({length:18},(_,i)=>`The page shows "Item ${i}".`).join('\n');
  await page.exposeFunction('testInvoke',n=>({ok:true,data:n==='review.suggest'?{criteria:[],ticketCriteria:[]}:state}));
  await page.setContent('<div style="height:120px">Jira ticket</div><iframe style="height:2400px;width:850px" src="about:blank"></iframe>');
  const frame=page.frames()[1];
  await frame.setContent('<main id="app"></main>');await frame.addStyleTag({content:css});await frame.addScriptTag({type:'module',content:bundled.outputFiles[0].text});
  await frame.locator('#builder-add').waitFor();
  await frame.locator('#builder-text').fill('First visible fact');await frame.locator('#builder-add').click();
  const workspace=frame.locator('.rc-editor-workspace');
  for(const scroll of [0,100000]){
   await workspace.evaluate((el,y)=>{el.scrollTop=y;},scroll);
   const box=await workspace.boundingBox(),save=await frame.locator('#save').boundingBox();
   assert.ok(save.y>=box.y&&save.y+save.height<=box.y+80,'Save remains in the top action bar');
  }
  assert.ok((await workspace.boundingBox()).height<=670,'iframe content cannot stretch the editor indefinitely');
 }finally{await browser.close();}
});


test('opening an existing check editor brings its action bar into the parent viewport',async()=>{
 const browser=await chromium.launch({headless:true});try{
  const page=await browser.newPage({viewport:{width:1100,height:900}});
  const state={...base(),status:'DRAFT',revision:1,checksVersion:1,current:{mission:{version:'v1',criteria:['See "Saved fact".'],assumptions:[],questions:[]}}};
  await page.exposeFunction('testInvoke',n=>({ok:true,data:n==='review.suggest'?{criteria:[],ticketCriteria:[]}:state}));
  await page.setContent('<div style="height:500px">Jira description</div><iframe style="height:2400px;width:850px" src="about:blank"></iframe>');
  const frame=page.frames()[1];await frame.setContent('<main id="app"></main>');await frame.addStyleTag({content:css});await frame.addScriptTag({type:'module',content:bundled.outputFiles[0].text});
  await frame.locator('#edit').click();
  assert.equal(await frame.evaluate(()=>document.activeElement.id),'save');
  const box=await frame.locator('#save').boundingBox();assert.ok(box.y>=0&&box.y+box.height<900,'Save is in the parent viewport when editing begins');
 }finally{await browser.close();}
});

test('Field Supply starter requires matching ticket and target, then creates only a reviewable draft',async()=>{
 const {mugTicket,fieldShops,mugChecks,fieldTicket,fieldChecks,extendedTicket,fieldStarter,DEMO_PREVIEWS}=await import('../src/shared/demos.mjs');
 const {draftChecksFromTicket}=await import('../src/review/ticket-draft.mjs');
 const browser=await chromium.launch({headless:true});
 try{
  for(const [description,url,show] of [[mugTicket,fieldShops.original,true],[mugTicket,fieldShops.repair,true],[extendedTicket,DEMO_PREVIEWS[0].url,true],[fieldTicket,DEMO_PREVIEWS[0].url,true],[fieldTicket,'https://other.test/',false],[fieldTicket+' Check shipping.',DEMO_PREVIEWS[0].url,false]]){
   const page=await browser.newPage({viewport:{width:460,height:810}});page.setDefaultTimeout(5000);
   const state=base(),calls=[];
   state.projectConfig.defaultPreviewUrl=url;state.issue.description=description;
   await page.exposeFunction('testInvoke',async n=>{calls.push(n);return {ok:true,data:n==='review.load'?state:draftChecksFromTicket(description)};});
   await page.setContent('<main id="app"></main>');await page.addStyleTag({content:css});await page.addScriptTag({type:'module',content:bundled.outputFiles[0].text});
   await page.locator('#builder-add').waitFor();
   assert.equal(await page.locator('#field-starter').isVisible(),show);
   if(show){
    await page.locator('#field-starter').click();
    assert.equal(await page.locator('#save').innerText(),description!==fieldTicket?'Save 4 checks':'Save 3 checks');
    assert.equal(await page.locator('#rc-unresolved').isVisible(),false);
    await page.locator('#own-words').click();
    assert.equal(await page.locator('#criteria').inputValue(),(description===mugTicket?mugChecks:description===extendedTicket?fieldStarter(description):fieldChecks).join('\n'));
   }
   assert.deepEqual(calls,['review.load','review.suggest']);await page.close();
  }
 }finally{await browser.close();}
});

test('MCP suggestion refresh exposes a pending proposal with no automatic save, approval or run',async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const state=base(),calls=[];
  const page=await browser.newPage({viewport:{width:660,height:810}});page.setDefaultTimeout(5000);
  await page.exposeFunction('testInvoke',async n=>{calls.push(n);return {ok:true,data:n==='review.load'?state:{criteria:[],ticketCriteria:[]}};});
  await page.setContent('<main id="app"></main>');await page.addStyleTag({content:css});await page.addScriptTag({type:'module',content:bundled.outputFiles[0].text});
  await page.locator('#rc-ask summary').click();
  assert.match(await page.locator('#agent-prompt').inputValue(),/rc-mcp-explain/);
  state.agentSuggestion={agent:'Test assistant',at:testTime,stale:false,checks:[{kind:'SEE',text:'See "3 products".'}]};
  await page.locator('#check-suggestions').click();
  await page.locator('[data-keep]').waitFor();
  assert.match(await page.locator('#app').innerText(),/Test assistant/);
  assert.equal(await page.locator('#save').innerText(),'Save 1 check');
  assert.deepEqual(calls,['review.load','review.suggest','review.load','review.suggest']);
  if(process.env.RC_SHOTS)await page.screenshot({path:process.env.RC_SHOTS+'suggestion.png'});
 }finally{await browser.close();}
});
