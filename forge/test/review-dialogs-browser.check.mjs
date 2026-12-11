import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {build} from 'esbuild';
const code=(await build({stdin:{contents:`import {openEvidenceDialog,openWorkflowExample} from './forge/src/shared/review-dialogs.mjs'; window.openRun=openEvidenceDialog; window.openDemo=openWorkflowExample;`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm'})).outputFiles[0].text;
test('historical evidence displays retained images, escapes observations, exports, and closes with Escape',async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage();await page.setContent('<button id="open">Open history</button>');await page.addScriptTag({type:'module',content:code});
  await page.locator('#open').focus();await page.evaluate(()=>{
   const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
   window.openRun({slot:1,startedAt:'2026-12-11',requestedBy:'reviewer',allowanceCost:1,result:{verdict:'PASSED',evidence:['<img src=x onerror="window.injected=true">']},frames:[{mime:'image/jpeg',data:'QUJD',action:'click',label:'Save',viewport:{width:800,height:600}}],screenshot:{mime:'image/jpeg',data:'QUJD'}},esc,String);
  });
  assert.equal(await page.getByRole('dialog').locator('img').count(),2);
  assert.equal(await page.evaluate(()=>window.injected),undefined);
  assert.match(await page.getByRole('dialog').innerText(),/Before clicking “Save”/);
  const download=page.waitForEvent('download');await page.getByRole('button',{name:'Download evidence JSON'}).click();assert.equal((await download).suggestedFilename(),'readycheck-run-1.json');
  await page.getByRole('dialog').press('Escape');await page.getByRole('dialog').waitFor({state:'detached'});assert.equal(await page.evaluate(()=>document.activeElement.id),'open');
 }finally{await browser.close();}
});

test('workflow demonstration shows real paired evidence and remains usable on narrow screens',async()=>{
 const browser=await chromium.launch({headless:true});try{
  const page=await browser.newPage({viewport:{width:1100,height:850}});
  await page.setContent('<button id="demo">Example</button>');
  const {readFile}=await import('node:fs/promises');await page.addStyleTag({content:await readFile(new URL('../static/style.css',import.meta.url),'utf8')});await page.addScriptTag({type:'module',content:code});
  await page.locator('#demo').focus();await page.evaluate(()=>window.openDemo());
  const before=page.getByRole('region',{name:'Before repair'}),after=page.getByRole('region',{name:'After repair'});
  assert.match(await before.innerText(),/5 of 6 checks passed/);assert.match(await after.innerText(),/6 of 6 checks passed/);
  const a=await before.boundingBox(),b=await after.boundingBox();assert.ok(Math.abs(a.y-b.y)<2&&b.x>a.x,'paired evidence is side by side');
  await before.getByText('Inspect run 32 evidence',{exact:true}).click();assert.match(await before.innerText(),/FAILED:.*Resolve request/);
  for(const width of [390,700,1100]){await page.setViewportSize({width,height:850});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);}
  await page.getByRole('button',{name:'Back to project'}).click();assert.equal(await page.getByRole('dialog').count(),0);assert.equal(await page.evaluate(()=>document.activeElement.id),'demo');
 }finally{await browser.close();}
});
