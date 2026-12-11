import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {build} from 'esbuild';
const code=(await build({stdin:{contents:`import {openEvidenceDialog} from './forge/src/shared/review-dialogs.mjs'; window.openRun=openEvidenceDialog;`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm'})).outputFiles[0].text;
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
