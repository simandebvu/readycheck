import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {build} from 'esbuild';
const code=(await build({stdin:{contents:`import {openEvidenceDialog,openWorkflowExample} from './forge/src/shared/review-dialogs.mjs'; window.openRun=openEvidenceDialog; window.openDemo=openWorkflowExample;`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm'})).outputFiles[0].text;
test('historical evidence displays retained images, escapes observations, exports, and closes with Escape',async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:390,height:610}});await page.setContent('<button id="open">Open history</button>');await page.addScriptTag({type:'module',content:code});
  const {readFile}=await import('node:fs/promises');
  await page.addStyleTag({content:await readFile(new URL('../static/style.css',import.meta.url),'utf8')});
  await page.locator('#open').focus();await page.evaluate(()=>{
   const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
   window.openRun({slot:1,startedAt:'2026-12-11',requestedBy:'reviewer',allowanceCost:1,result:{verdict:'PASSED',evidence:[...Array(18).fill('Browser evidence line'),'<img src=x onerror="window.injected=true">']},frames:[{mime:'image/jpeg',data:'QUJD',action:'click',label:'Save',viewport:{width:800,height:600}}],screenshot:{mime:'image/jpeg',data:'QUJD'}},esc,String);
  });
  assert.equal(await page.getByRole('dialog').locator('img').count(),2);
  assert.equal(await page.evaluate(()=>window.injected),undefined);
  assert.match(await page.getByRole('dialog').innerText(),/Before clicking “Save”/);
  const dialog=page.getByRole('dialog');
  assert.equal(await dialog.locator('figure:visible').count(),1);
  await dialog.getByRole('button',{name:'Zoom in'}).click();
  assert.equal(await dialog.locator('.is-zoomed').count(),1);
  await dialog.getByRole('button',{name:'Zoom out'}).click();
  await dialog.getByRole('button',{name:'Next'}).click();
  assert.match(await dialog.innerText(),/After all actions/);
  await dialog.getByRole('button',{name:'Previous'}).click();
  await dialog.evaluate(d=>{d.scrollTop=d.scrollHeight});
  assert.ok(await dialog.evaluate(d=>d.scrollTop>0&&d.scrollWidth<=d.clientWidth));
  assert.ok(await dialog.getByRole('button',{name:'Close evidence'}).evaluate(b=>b.getBoundingClientRect().top>=b.closest('dialog').getBoundingClientRect().top&&b.getBoundingClientRect().bottom<innerHeight));
  const download=page.waitForEvent('download');await page.getByRole('button',{name:'Download evidence JSON'}).click();assert.equal((await download).suggestedFilename(),'readycheck-run-1.json');
  await page.getByRole('dialog').press('Escape');await page.getByRole('dialog').waitFor({state:'detached'});assert.equal(await page.evaluate(()=>document.activeElement.id),'open');
 }finally{await browser.close();}
});

test('workflow demonstration shows real paired evidence and remains usable on narrow screens',async()=>{
 const browser=await chromium.launch({headless:true});try{
  const page=await browser.newPage({viewport:{width:1100,height:850}});
  await page.setContent('<button id="demo">Example</button>');
  const {readFile}=await import('node:fs/promises');await page.addStyleTag({content:await readFile(new URL('../static/style.css',import.meta.url),'utf8')});await page.addScriptTag({type:'module',content:code});
  await page.waitForFunction(()=>typeof window.openDemo==='function');await page.locator('#demo').focus();await page.evaluate(()=>window.openDemo());
  const dialog=page.getByRole('dialog'),heading=dialog.getByRole('heading',{level:2});
  assert.equal(await dialog.evaluate(el=>el.scrollTop),0,'opens at the beginning, not at the footer');
  const titleBox=await heading.boundingBox(),dialogBox=await dialog.boundingBox();assert.ok(titleBox.y>=dialogBox.y&&titleBox.y+titleBox.height<dialogBox.y+dialogBox.height,'title visible on opening');
  const closeX=dialog.getByRole('button',{name:'Close dialog'});
  const closeBox=await closeX.boundingBox();assert.ok(closeBox&&closeBox.y>=dialogBox.y&&closeBox.y+closeBox.height<=dialogBox.y+dialogBox.height,'top-right close button visible on opening');
  assert.match(await dialog.innerText(),/Hiking Flask/);
  assert.match(await dialog.innerText(),/3 of 3 passed[\s\S]*3 of 4 passed[\s\S]*4 of 4 passed/);
  await dialog.getByText('Compare the same four checks on both builds').click();
  assert.match(await dialog.innerText(),/3 of 4 passed/);
  await dialog.getByText(/Another example · A signed-in support desk/).click();
  const before=page.getByRole('region',{name:'Before repair'}),after=page.getByRole('region',{name:'After repair'});
  assert.match(await before.innerText(),/5 of 6 checks passed/);assert.match(await after.innerText(),/6 of 6 checks passed/);
  const a=await before.boundingBox(),b=await after.boundingBox();assert.ok(Math.abs(a.y-b.y)<2&&b.x>a.x,'paired evidence is side by side');
  await before.getByText('Inspect run 32 evidence',{exact:true}).click();assert.match(await before.innerText(),/FAILED:.*Resolve request/);
  assert.doesNotMatch(await before.innerText(),/T17:50:56\.580Z/,'formats recorded timestamps instead of raw ISO');
  for(const width of [390,700,1100]){await page.setViewportSize({width,height:850});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);}
  await page.getByRole('button',{name:'Back to project'}).click();assert.equal(await page.getByRole('dialog').count(),0);assert.equal(await page.evaluate(()=>document.activeElement.id),'demo');
 }finally{await browser.close();}
});
test('workflow opens at its heading below Jira chrome in an auto-sized iframe',async()=>{
 const browser=await chromium.launch({headless:true});try{
  const page=await browser.newPage({viewport:{width:1200,height:900}});
  await page.setContent('<header style="position:fixed;top:0;height:130px;background:white;z-index:99">Jira</header><div style="height:400px">Project</div><iframe style="width:1100px;height:2400px" src="about:blank"></iframe>');
  const frame=page.frames()[1];await frame.setContent('<button id="demo">Example</button>');
  const {readFile}=await import('node:fs/promises');await frame.addStyleTag({content:await readFile(new URL('../static/style.css',import.meta.url),'utf8')});await frame.addScriptTag({type:'module',content:code});
  await frame.waitForFunction(()=>typeof window.openDemo==='function');await frame.evaluate(()=>window.openDemo());
  const title=await frame.getByRole('heading',{level:2}).boundingBox();assert.ok(title.y>130&&title.y+title.height<900,'heading is visible below the parent sticky header: '+JSON.stringify(title));
  assert.equal(await frame.getByRole('dialog').evaluate(el=>el.scrollTop),0);
 }finally{await browser.close();}
});
