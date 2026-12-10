import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {fixture} from './execution-fixture.mjs';
const bundle=await build({entryPoints:[new URL('../src/main.js',import.meta.url).pathname],bundle:true,write:false,format:'esm',plugins:[{name:'bridge-fixture',setup(b){b.onResolve({filter:/^@forge\/bridge$/},()=>({path:'bridge',namespace:'mock'}));b.onLoad({filter:/.*/,namespace:'mock'},()=>({contents:`export const view={theme:{enable:async()=>{}},getContext:async()=>({accountId:'judge'})};export const invoke=(n,p)=>window.testInvoke(n,p);export const router={open:()=>{}};export const requestJira=async()=>({ok:false});`,loader:'js'}));}}]});
for(const outcome of ['success','uncertain','disabled'])test('inline customer confirmation: '+outcome,async()=>{
 const f=await fixture(),state=await f.review.load('100');state.customerExecutionAvailable=outcome!=='disabled';state.projectConfig={defaultPreviewUrl:f.deployment.url};
 const browser=await chromium.launch({headless:true});try{
 const page=await browser.newPage();let requests=0,dialogs=0,network=0;
 // The panel hides the Run button once an approval is more than 24 hours old, so the page uses the fixture's time.
 await page.clock.install({time:f.now()});
 page.on('dialog',d=>{dialogs++;d.dismiss();});await page.route('**/*',r=>{network++;return r.abort();});
 await page.exposeFunction('testInvoke',async(n,p)=>{if(n==='review.load')return{ok:true,data:state};assert.equal(n,'review.requestCustomerCheck');requests++;assert.equal(p.revision,state.revision);assert.equal(p.version,state.current.mission.version);assert.equal(p.previewUrl,f.deployment.url);assert.equal(p.confirm,true);return outcome==='uncertain'?{ok:false,error:'Admission not confirmed; no automatic retry.'}:{ok:true,data:{status:'QUEUED'}};});
 await page.setContent('<main id="app"></main>');await page.addScriptTag({type:'module',content:bundle.outputFiles[0].text});await page.locator('#request-customer-check').waitFor();
 if(outcome==='disabled'){assert.equal(await page.locator('#request-customer-check').isEnabled(),false);assert.equal(requests,0);return;}
 await page.locator('#request-customer-check').click();await page.getByRole('region',{name:'Confirm browser check'}).waitFor();assert.equal(requests,0);assert.match(await page.getByRole('region',{name:'Confirm browser check'}).innerText(),/https:/);
 await page.locator('#cancel-customer-check').click();assert.equal(requests,0);await page.locator('#request-customer-check').click();await page.locator('#confirm-customer-check').click();await page.getByRole('status').filter({hasText:outcome==='uncertain'?'Admission not confirmed':'Browser check requested'}).waitFor();assert.equal(requests,1);assert.equal(await page.locator('#request-customer-check').isEnabled(),false);assert.equal(dialogs,0);assert.equal(network,0);
 }finally{await browser.close();}
});
