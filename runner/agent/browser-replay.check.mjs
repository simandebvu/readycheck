import test from 'node:test';import assert from 'node:assert/strict';import http from 'node:http';import {readFile,writeFile} from 'node:fs/promises';import {createRequire} from 'node:module';
import {createBrowserDriver} from './browser.mjs';import {runBrowserLoop} from './loop.mjs';import {recordedProvider,legacyClick} from './replay.mjs';
const {chromium:engine}=createRequire(import.meta.url)('playwright');
const chromium=process.env.READYCHECK_TEST_CHROME==='1'?{launch:options=>engine.launch({...options,channel:'chrome'})}:engine;
const tape=JSON.parse(await readFile(new URL('fixtures/preferences-responses.json',import.meta.url)));
const saved=JSON.parse(await readFile(new URL('fixtures/saved-catalogue-clicks.json',import.meta.url)));
const results=[];
// "no longer see" / "still see" in real Chromium: the click is chosen by control name, the verdict by the runner alone.
// A single-page app that shows "Loading…" after the click must be waited for (settle), and one that lands on an error
// that keeps only the header must not pass.
const ABSENT='From "Trail Backpack", click "Available only", then no longer see "Camp Mug".',KEPT='From "Trail Backpack", click "Available only", then still see "Rain Jacket".';
const clickThenFinish=()=>{let n=0;return {kind:'RECORDED',async decide(input){const seen=input.observations.at(-1);if(n++===0)return {action:'click',target:seen.controls.find(c=>c.name==='Available only').id,value:'',reason:'Filter.',outcomes:[]};return {action:'finish',target:'',value:'',reason:'Done.',outcomes:[0,1].map(criterion=>({criterion,status:'PASSED',observation:1,quote:'FIELD SUPPLY'}))};}};};
const SLOW_SPA=`<main><strong>FIELD SUPPLY</strong><nav>Home</nav><button id="b">Available only</button><div id="list"><p>5 products</p><p>Trail Backpack</p><p>Camp Mug</p><p>Rain Jacket</p><p>Headlamp</p><p>Water Bottle</p></div><footer>Fictional products</footer></main><script>document.getElementById('b').onclick=async()=>{const l=document.getElementById('list');l.innerHTML='<p>Loading…</p>';l.innerHTML=await (await fetch('/api')).text();};</script>`;
test('anchored checks in real Chromium: the filter passes, a broken filter fails, a slow render is waited for, an error page is not a pass',async()=>{
 const fixture=await readFile(new URL('../search-fixture/index.html',import.meta.url),'utf8');
 const cases=[[fixture,undefined,'PASSED',['PASSED','PASSED']],[fixture.replace('FILTER_FIXED=true','FILTER_FIXED=false'),undefined,'FAILED',['FAILED','INCONCLUSIVE']],
  [SLOW_SPA,'<p>4 products</p><p>Trail Backpack</p><p>Rain Jacket</p><p>Headlamp</p><p>Water Bottle</p>','PASSED',['PASSED','PASSED']],
  // The error keeps the header, nav, button and footer (4 of 9 counted lines): not a pass. Rain Jacket is gone from a settled page: still see fails.
  [SLOW_SPA,'<p>Something went wrong.</p>','FAILED',['INCONCLUSIVE','FAILED']]];
 for(const [html,api,verdict,statuses] of cases)await withPage(html,async browser=>{
  const r=await runBrowserLoop({mission:{criteria:[ABSENT,KEPT],questions:[]},browser,provider:clickThenFinish(),authorize:async()=>{}});
  assert.equal(r.observations[1].unsettled,undefined);
  assert.deepEqual(r.evidenceChecks.map(c=>c.reviewedStatus),statuses,JSON.stringify(r.observations.map(o=>o.text)));assert.equal(r.verdict,verdict);
 },api);
});
// `api`, when given, is what GET /api answers, 700 ms late (a slow data fetch in a single-page app).
async function withPage(html,fn,api){const server=http.createServer((req,res)=>{const send=body=>{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(body);};if(api!==undefined&&req.url==='/api')setTimeout(()=>send(api),700);else send(html);});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;let driver;try{driver=await createBrowserDriver(chromium,{origin});await driver.open(origin);return await fn(driver);}finally{await driver?.close();await new Promise(r=>server.close(r));}}
test('real Chromium replay performs a generic settings journey without criterion-to-script mappings',async()=>{
 const html=await readFile(new URL('fixtures/preferences.html',import.meta.url),'utf8');
 await withPage(html,async browser=>{const provider=recordedProvider(tape.responses);const r=await runBrowserLoop({mission:{criteria:tape.criteria,questions:[]},browser,provider,authorize:async()=>{}});assert.equal(r.verdict,'PASSED');assert.equal(r.provenance,'RECORDED_RESPONSES');assert.equal(provider.calls,0);assert.match(r.evidence[1],/Saved name: Ada/);results.push({scenario:'preferences',verdict:r.verdict,provenance:r.provenance,modelCalls:0,evidence:r.evidence});});
});
for(const broken of [false,true])test('saved real pilot clicks replay on '+(broken?'broken':'fixed')+' catalogue without new inference',async()=>{
 let html=await readFile(new URL('../search-fixture/index.html',import.meta.url),'utf8');if(broken)html=html.replace('FILTER_FIXED=true','FILTER_FIXED=false');
 await withPage(html,async browser=>{
  let n=0;const provider={kind:'RECORDED',async decide(input){if(n<2)return legacyClick(saved.decisions[n++],input.observations.at(-1));return {action:'finish',target:'',value:'',reason:'Synthetic finish response for replay validation, not a model verdict.',outcomes:[{criterion:0,status:'PASSED',observation:0,quote:'3 products'},{criterion:1,status:'PASSED',observation:1,quote:'2 products'},{criterion:2,status:'PASSED',observation:2,quote:'3 products'}]};}};
  const run=()=>runBrowserLoop({mission:{criteria:['See "3 products".','From "3 products", click "Available only", then see "2 products".','From "2 products", click "Clear filter", then see "3 products".'],questions:[]},browser,provider,authorize:async()=>{}});
  if(broken){await assert.rejects(run(),/invented browser evidence/);results.push({scenario:'broken-catalogue',verdict:'REJECTED_UNGROUNDED_REPLAY',modelCalls:0});}
  else{const r=await run();assert.equal(r.verdict,'PASSED');results.push({scenario:'fixed-catalogue',verdict:r.verdict,provenance:r.provenance,modelCalls:0,evidence:r.evidence});}
 });
});
test('browser excludes external links and sensitive fields; removed controls cannot be clicked',async()=>{
 await withPage('<main><a href="https://example.com">Outside</a><label>Password<input type="password"></label><button onclick="this.remove()">Remove me</button></main>',async browser=>{const seen=await browser.observe(0);assert.equal(seen.controls.length,1);assert.equal(seen.controls[0].name,'Remove me');await browser.act({action:'click',target:'c0'});await assert.rejects(browser.act({action:'click',target:'c0'}));});
});
test.after(async()=>{await writeFile(new URL('./fixtures/recorded/gemini-recorded-replay.json',import.meta.url),JSON.stringify({date:'2026-12-04',liveModelCalls:0,liveForgeWrites:0,agentRunsAdded:0,executionHost:process.env.GITHUB_ACTIONS==='true'?'GitHub-hosted':'local',description:'Isolated Chromium with replayed decisions; not Gemini performance validation.',results},null,2)+'\n');});
