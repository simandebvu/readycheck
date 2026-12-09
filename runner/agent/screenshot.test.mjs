import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {runBrowserLoop} from './loop.mjs';import {recordedProvider} from './replay.mjs';import {createBrowserDriver} from './browser.mjs';
const tape=JSON.parse(await readFile(new URL('fixtures/preferences-responses.json',import.meta.url)));
const controls=[{id:'c0',role:'button',name:'Enable dark mode',actions:['click']},{id:'c1',role:'textbox',name:'Display name',actions:['fill']},{id:'c2',role:'button',name:'Save name',actions:['click']}];
const states=['Theme: light\nNo name saved','Theme: dark\nNo name saved','Theme: dark\nNo name saved','Theme: dark\nSaved name: Ada'];
const mission={criteria:tape.criteria,questions:[],assumptions:['Synthetic name Ada']};
const fake=screenshot=>{let index=0,shots=0;return {get shots(){return shots;},open:async()=>{},observe:async id=>({id,text:states[index],controls}),act:async()=>{index++;},close:async()=>{},...(screenshot?{screenshot:async()=>{shots++;return screenshot();}}:{})};};
const run=browser=>runBrowserLoop({mission,browser,provider:recordedProvider(tape.responses),authorize:async()=>{}});
const plain=await run(fake());
test('a finished run carries one picture of the last observed state',async()=>{
 const b=fake(()=>({mime:'image/jpeg',data:'QUJD',extra:'ignored'})),r=await run(b);
 assert.deepEqual(r.screenshot,{mime:'image/jpeg',data:'QUJD'});assert.equal(r.screenshotObservation,r.observations.at(-1).id);assert.equal(b.shots,1);
 const {screenshot,screenshotObservation,...rest}=r;assert.deepEqual(rest,plain);
});
test('a browser without a picture, a failing one or an invalid one changes nothing',async()=>{
 assert.equal('screenshot' in plain,false);assert.equal('screenshotObservation' in plain,false);
 for(const shot of [()=>{throw Error('capture failed');},()=>null,()=>({mime:'image/png',data:'QUJD'}),()=>({mime:'image/jpeg',data:''}),()=>({mime:'image/jpeg',data:'not base64!'}),()=>({mime:'image/jpeg',data:'A'.repeat(180001)})])assert.deepEqual(await run(fake(shot)),plain);
});
test('the driver lowers quality until the picture fits, and returns null rather than throwing',async()=>{
 const make=async sizes=>{const asked=[];let fail=false;const page={setDefaultTimeout(){},on(){},url:()=>'https://preview.test/',goto:async()=>{},screenshot:async o=>{if(fail)throw Error('renderer gone');asked.push(o);return Buffer.alloc(sizes.shift());}};
  const chromium={launch:async()=>({newContext:async()=>({route:async()=>{},newPage:async()=>page}),close:async()=>{}})};
  return {driver:await createBrowserDriver(chromium,{origin:'https://preview.test'}),asked,fail:()=>{fail=true;}};};
 const a=await make([150000,90000]),shot=await a.driver.screenshot(); // 150000 bytes is 200000 base64 characters: too large.
 assert.equal(shot.mime,'image/jpeg');assert.equal(shot.data.length,120000);assert.deepEqual(a.asked.map(o=>[o.type,o.quality,o.scale]),[['jpeg',45,'css'],['jpeg',30,'css']]);
 const b=await make([150000,150000,150000]);assert.equal(await b.driver.screenshot(),null);assert.equal(b.asked.length,3);
 const c=await make([]);c.fail();assert.equal(await c.driver.screenshot(),null);
});
