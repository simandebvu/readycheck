import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {verdictFor,modelInput} from './protocol.mjs';import {anchoredEvidence,checkPassEvidence,continuity,evidenceRequirement,missionProgress} from './action-evidence.mjs';import {createBrowserDriver} from './browser.mjs';import {runBrowserLoop} from './loop.mjs';import {recordedProvider} from './replay.mjs';
// The real live trace of the demo store filter: read 0 (3 products), click "Available only", read 1 (2 products), clear, read 2.
const live=JSON.parse(await readFile(new URL('./fixtures/recorded/verified-filter-clear-live-trace.json',import.meta.url)));
// The full recorded history: the Clear filter click between reads 1 and 2 is what brings Camp Mug back in read 2.
const obs=()=>structuredClone((live.result??live).observations),hist=()=>structuredClone((live.result??live).history);
const GONE='From "3 products", click "Available only", then no longer see "Camp Mug".',KEPT='From "3 products", click "Available only", then still see "Trail Backpack".';
const finish=(criteria,outcomes)=>({action:'finish',target:'',value:'',reason:'Done.',outcomes:outcomes.map((o,criterion)=>({criterion,status:'PASSED',observation:1,quote:'2 products',...o}))});
test('the two new forms parse, for click and for fill; existing forms parse as before',()=>{
 assert.deepEqual(evidenceRequirement(GONE),{kind:'absence',before:'3 products',action:'click',control:'Available only',value:'',absent:'Camp Mug'});
 assert.deepEqual(evidenceRequirement(KEPT),{kind:'persistence',before:'3 products',action:'click',control:'Available only',value:'',after:'Trail Backpack'});
 assert.deepEqual(evidenceRequirement('From "Results: 3", fill "Search" with "jacket", then no longer see "Camp Mug"'),{kind:'absence',before:'Results: 3',action:'fill',control:'Search',value:'jacket',absent:'Camp Mug'});
 assert.deepEqual(evidenceRequirement('From "Results: 3", fill "Search" with "", then still see "Rain Jacket".'),{kind:'persistence',before:'Results: 3',action:'fill',control:'Search',value:'',after:'Rain Jacket'});
 assert.deepEqual(evidenceRequirement('From "3 products", click "Available only", then see "2 products".'),{kind:'transition',before:'3 products',action:'click',control:'Available only',value:'',after:'2 products'});
 assert.deepEqual(evidenceRequirement('See "3 products".'),{kind:'state',after:'3 products'});
 for(const loose of ['Must not see "Camp Mug".','From "3 products", click "Available only", then not see "Camp Mug".','from "3 products", click "Available only", then no longer see "Camp Mug".','From "3 products", click "Available only", then no longer sees "Camp Mug".'])assert.equal(evidenceRequirement(loose),null);
});
test('no longer see passes on the real filter trace, whatever the model reported',()=>{
 const r=anchoredEvidence(GONE,obs(),hist());
 assert.deepEqual(r,{status:'PASSED',kind:'absence',before:0,after:1,action:'click',control:'Available only'});
 for(const status of ['PASSED','FAILED','BLOCKED']){
  const v=verdictFor({criteria:[GONE]},finish([GONE],[{status,quote:'Camp Mug'}]),obs(),hist());
  assert.equal(v.verdict,'PASSED');
  assert.equal(v.evidence[0],`PASSED: ${GONE} [observation 1] not shown; observation 0 showed Camp Mug`);
 }
});
test('a quote of the gone text is accepted only when some read showed it; an invented quote still throws',()=>{
 assert.throws(()=>verdictFor({criteria:[GONE]},finish([GONE],[{quote:'Camp Kettle'}]),obs(),hist()),/invented/);
 const o=obs();for(const x of o)x.text=x.text.replace('Camp Mug','Camp Kettle');
 assert.throws(()=>verdictFor({criteria:[GONE]},finish([GONE],[{quote:'Camp Mug'}]),o,hist()),/invented/);
});
test('X never on the page before the action is not a pass',()=>{
 const o=obs();o[0].text=o[0].text.replace('Camp Mug','Camp Kettle');
 assert.deepEqual(anchoredEvidence(GONE,o,hist()),{status:null,code:'TEXT_NOT_SHOWN_BEFORE'});
 const v=verdictFor({criteria:[GONE]},finish([GONE],[{}]),o,hist());
 assert.equal(v.verdict,'INCONCLUSIVE');assert.match(v.evidence[0],/\[TEXT_NOT_SHOWN_BEFORE\]$/);
 // The model cannot decide an undecided anchored check either way; only BLOCKED is kept.
 assert.equal(verdictFor({criteria:[GONE]},finish([GONE],[{status:'FAILED'}]),o,hist()).verdict,'INCONCLUSIVE');
 assert.equal(verdictFor({criteria:[GONE]},finish([GONE],[{status:'BLOCKED'}]),o,hist()).verdict,'BLOCKED');
});
test('X still shown after the action is a failure, even when the model says it passed',()=>{
 const o=obs();o[1].text=o[1].text.replace('Rain Jacket','Camp Mug');
 const v=verdictFor({criteria:[GONE]},finish([GONE],[{quote:'Camp Mug'}]),o,hist());
 assert.equal(v.verdict,'FAILED');assert.equal(v.evidenceChecks[0].reviewedStatus,'FAILED');assert.equal(v.evidenceChecks[0].code,'TEXT_STILL_SHOWN');
 assert.equal(v.evidence[0],`FAILED: ${GONE} [observation 1] Camp Mug [TEXT_STILL_SHOWN]`);
 // The filter is broken and nothing changes at all: the same answer.
 const same=obs();same[1].text=same[0].text;
 assert.equal(anchoredEvidence(GONE,same,hist()).status,'FAILED');
});
test('X left inside a longer line, in another case or split over lines is never read as gone',()=>{
 for(const left of ['Camp Mug (sold out)','camp mug','Camp\nMug']){
  const o=obs();o[1].text=o[1].text.replace('Rain Jacket',left);
  assert.deepEqual(anchoredEvidence(GONE,o,hist()),{status:null,code:'TEXT_STILL_MENTIONED'},left);
 }
 // "no longer see Mug" does not pass just because "Camp Mug" is still there.
 const mug='From "3 products", click "Available only", then no longer see "Mug".';
 const o=obs();o[0].text+='\nMug';o[1].text+='\nCamp Mug';
 assert.equal(anchoredEvidence(mug,o,hist()).status,null);
});
test('an empty, cut, unrelated or missing read after the action never passes',()=>{
 for(const [mutate,code] of [[o=>o[1].text='','AFTER_STATE_UNREADABLE'],[o=>o[1].text='   \n ','AFTER_STATE_UNREADABLE'],[o=>o[1].text=o[1].text+'x'.repeat(14000-o[1].text.length),'AFTER_STATE_UNREADABLE'],[o=>o[1].text='502 Bad Gateway','AFTER_STATE_UNRELATED']]){
  const o=obs();mutate(o);
  assert.deepEqual(anchoredEvidence(GONE,o,hist()),{status:null,code});
  assert.equal(verdictFor({criteria:[GONE]},finish([GONE],[{observation:0,quote:'3 products'}]),o,hist()).verdict,'INCONCLUSIVE');
 }
 // No completed action (browser.act threw, so the loop saved none), or no read after it.
 assert.deepEqual(anchoredEvidence(GONE,obs(),[]),{status:null,code:'MISSING_COMPLETED_ACTION'});
 assert.deepEqual(anchoredEvidence(GONE,obs().slice(0,1),hist()),{status:null,code:'MISSING_COMPLETED_ACTION'});
});
test('the wrong control, value or starting text proves nothing',()=>{
 assert.equal(anchoredEvidence(GONE,obs(),[{observation:0,action:'click',target:'c2',value:''}]).code,'REQUIRED_ACTION_NOT_PERFORMED');
 assert.equal(anchoredEvidence(GONE,obs(),[{observation:0,action:'fill',target:'c1',value:''}]).code,'REQUIRED_ACTION_NOT_PERFORMED');
 const o=obs();o[0].text=o[0].text.replace('3 products','4 products');
 assert.equal(anchoredEvidence(GONE,o,hist()).code,'STARTING_STATE_NOT_ESTABLISHED');
 const two=obs();two[0].controls.push({...two[0].controls[1],id:'c9'});
 assert.equal(anchoredEvidence(GONE,two,hist()).code,'REQUIRED_ACTION_NOT_PERFORMED');
});
test('still see passes when X stays and the action changed the page, and fails when X goes',()=>{
 assert.equal(verdictFor({criteria:[KEPT]},finish([KEPT],[{quote:'Trail Backpack'}]),obs(),hist()).verdict,'PASSED');
 assert.equal(verdictFor({criteria:[KEPT]},finish([KEPT],[{quote:'Trail Backpack'}]),obs(),hist()).evidence[0],`PASSED: ${KEPT} [observation 1] Trail Backpack`);
 const gone=obs();gone[1].text=gone[1].text.replace('Trail Backpack','Trail Pack');
 const v=verdictFor({criteria:[KEPT]},finish([KEPT],[{quote:'2 products'}]),gone,hist());
 assert.equal(v.verdict,'FAILED');assert.equal(v.evidence[0],`FAILED: ${KEPT} [observation 1]  [TEXT_NO_LONGER_SHOWN]`);
 // A no-op click cannot pass; X never shown before cannot pass; an empty read after cannot fail or pass.
 const same=obs();same[1].text=same[0].text;
 assert.deepEqual(anchoredEvidence(KEPT,same,hist()),{status:null,code:'ACTION_CHANGED_NOTHING'});
 const late=obs();late[0].text=late[0].text.replace('Trail Backpack','Trail Pack');
 assert.equal(anchoredEvidence(KEPT,late,hist()).code,'TEXT_NOT_SHOWN_BEFORE');
 const blank=obs();blank[1].text='';
 assert.deepEqual(anchoredEvidence(KEPT,blank,hist()),{status:null,code:'AFTER_STATE_UNREADABLE'});
 assert.equal(checkPassEvidence(KEPT,{observation:1,quote:'Trail Backpack'},obs(),hist()).supported,true);
});
test('the model is pointed at the action, never at the text that must be gone',()=>{
 const input=modelInput({criteria:['See "3 products".',GONE,KEPT]},obs().slice(0,1),[]);
 assert.deepEqual(input.mission.evidenceRequirements[1],{kind:'absence',before:'3 products',action:'click',control:'Available only',value:''});
 assert.deepEqual(input.progress.readyActions,[{criterion:1,action:'click',target:'c1',value:''},{criterion:2,action:'click',target:'c1',value:'',expectedResult:'Trail Backpack'}]);
 assert.equal(input.progress.canFinish,false);
 // One click serves every check that starts with it; none is offered again afterwards.
 const after=missionProgress({criteria:['From "3 products", click "Available only", then see "2 products".',GONE,KEPT]},obs().slice(0,2),hist(),3);
 assert.deepEqual(after.readyActions,[]);assert.equal(after.canFinish,true);
});
test('full loop on the demo filter: one click decides see, no longer see and still see',async()=>{
 const criteria=['From "3 products", click "Available only", then see "2 products".',GONE,KEPT];
 let index=0;const o=obs();
 const provider=recordedProvider([{action:'click',target:'c1',value:'',reason:'Filter.',outcomes:[]},finish(criteria,[{quote:'2 products'},{quote:'Camp Mug'},{quote:'Trail Backpack'}])]);
 const r=await runBrowserLoop({mission:{criteria},provider,authorize:async()=>{},browser:{observe:async()=>structuredClone(o[index]),act:async()=>{index++;}}});
 assert.equal(r.verdict,'PASSED');assert.equal(r.history.length,1);
 // The broken filter: the click changes nothing visible. "no longer see" fails, "still see" is not confirmed; nothing new passes.
 let i2=0;const broken=[o[0],{...o[0],id:1}];
 const provider2=recordedProvider([{action:'click',target:'c1',value:'',reason:'Filter.',outcomes:[]},finish(criteria,[{quote:'3 products',status:'FAILED'},{quote:'Camp Mug'},{quote:'Trail Backpack'}])]);
 const r2=await runBrowserLoop({mission:{criteria},provider:provider2,authorize:async()=>{},browser:{observe:async()=>structuredClone(broken[i2]),act:async()=>{i2++;}}});
 assert.equal(r2.verdict,'FAILED');assert.deepEqual(r2.evidenceChecks.map(c=>c.reviewedStatus),['FAILED','FAILED','INCONCLUSIVE']);
});
// Hardening: a header shared with loading and error pages, an unsettled read, or another path never reads as "X is gone".
const URL0='https://acme.test/products';
const read=(id,text,extra={})=>({id,url:URL0,text,controls:[{id:'c0',role:'button',name:'Available only',actions:['click']}],...extra});
const ACME='From "3 products", click "Available only", then no longer see "Camp Mug".',click=[{observation:0,action:'click',target:'c0',value:''}];
const STORE='Acme Store\nHome\nCart\nAvailable only\n3 products\nTrail Backpack\nAvailable\nCamp Mug\nSold out\nRain Jacket\nAvailable\nHeadlamp\nAvailable\n© Acme Store';
test('the two probe cases do not pass: a loading page and an error page that keep only the store name',()=>{
 const loading=[read(0,'Acme Store\n3 products\nCamp Mug\nSold out\nTrail Backpack\nAvailable'),read(1,'Acme Store\nLoading…')];
 assert.deepEqual(anchoredEvidence(ACME,loading,click),{status:null,code:'AFTER_STATE_UNRELATED'});
 const oops=[loading[0],read(1,'Acme Store\nSomething went wrong',{url:'https://acme.test/oops'})];
 assert.deepEqual(anchoredEvidence(ACME,oops,click),{status:null,code:'AFTER_STATE_UNRELATED'});
 // Even on the same path, one shared line is no longer enough.
 assert.deepEqual(anchoredEvidence(ACME,[oops[0],{...oops[1],url:URL0}],click),{status:null,code:'AFTER_STATE_UNRELATED'});
 for(const o of [loading,oops])assert.equal(verdictFor({criteria:[ACME]},finish([ACME],[{observation:1,quote:'Acme Store'}]),o,click).verdict,'INCONCLUSIVE');
});
test('an in-place error on the same path that keeps only the header and nav does not pass',()=>{
 const o=[read(0,STORE),read(1,'Acme Store\nHome\nCart\nAvailable only\nSomething went wrong. Try again.\n© Acme Store')];
 assert.deepEqual(continuity(o[0].text,o[1].text,'Camp Mug'),{kept:5,counted:11,ok:false});
 assert.deepEqual(anchoredEvidence(ACME,o,click),{status:null,code:'AFTER_STATE_UNRELATED'});
 // The working filter on the same store passes.
 const ok=[read(0,STORE),read(1,STORE.replace('3 products','2 products').replace('Camp Mug\nSold out\n',''))];
 assert.equal(anchoredEvidence(ACME,ok,click).status,'PASSED');
});
test('an unsettled read never decides an anchored check, either way',()=>{
 const gone=[read(0,STORE),read(1,STORE.replace('Camp Mug\nSold out\n',''),{unsettled:true})];
 assert.deepEqual(anchoredEvidence(ACME,gone,click),{status:null,code:'AFTER_STATE_UNSETTLED'});
 assert.equal(verdictFor({criteria:[ACME]},finish([ACME],[{observation:1,quote:'Acme Store'}]),gone,click).verdict,'INCONCLUSIVE');
 // Mid-render: X still showing on an unsettled read is not a failure, and "still see" neither fails nor passes.
 assert.deepEqual(anchoredEvidence(ACME,[gone[0],{...gone[1],text:STORE}],click),{status:null,code:'AFTER_STATE_UNSETTLED'});
 const STILL='From "3 products", click "Available only", then still see "Rain Jacket".';
 assert.deepEqual(anchoredEvidence(STILL,[gone[0],{...gone[1],text:'Acme Store\nLoading…'}],click),{status:null,code:'AFTER_STATE_UNSETTLED'});
 assert.deepEqual(anchoredEvidence(STILL,[gone[0],{...gone[1],text:STORE.replace('3 products','2 products')}],click),{status:null,code:'AFTER_STATE_UNSETTLED'});
});
test('a path change never passes; a change of query string or hash only does',()=>{
 const after=STORE.replace('3 products','2 products').replace('Camp Mug\nSold out\n','');
 for(const url of ['https://acme.test/products/available','https://acme.test/','https://other.test/products','http://acme.test/products',undefined,'not a url'])
  assert.deepEqual(anchoredEvidence(ACME,[read(0,STORE),read(1,after,{url})],click),{status:null,code:'AFTER_STATE_UNRELATED'},String(url));
 for(const url of [URL0+'?available=1',URL0+'#available',URL0+'?sort=name&available=true#top'])
  assert.equal(anchoredEvidence(ACME,[read(0,STORE),read(1,after,{url})],click).status,'PASSED',url);
 // "still see" on another path is not decided either.
 assert.equal(anchoredEvidence('From "3 products", click "Available only", then still see "Rain Jacket".',[read(0,STORE),read(1,after,{url:'https://acme.test/oops'})],click).code,'AFTER_STATE_UNRELATED');
});
test('the search-fixture filter passes comfortably: 13 of 15 counted lines kept',()=>{
 const o=obs();
 assert.deepEqual(continuity(o[0].text,o[1].text,'Camp Mug'),{kept:13,counted:15,ok:true});
 assert.equal(anchoredEvidence(GONE,o,hist()).status,'PASSED');
});
test('a later read of the same state that shows X again fails; one after a later action (Clear filter) does not count',()=>{
 // Read 2 shows Camp Mug again; with the Clear filter click recorded it is that click's result, so the check passes.
 assert.equal(anchoredEvidence(GONE,obs(),hist()).status,'PASSED');
 // Without a completed action between reads 1 and 2, read 2 is the same state: X came back.
 assert.deepEqual(anchoredEvidence(GONE,obs(),hist().slice(0,1)),{status:'FAILED',code:'TEXT_SHOWN_AGAIN',kind:'absence',before:0,after:2,action:'click',control:'Available only'});
 const loose=obs();loose[2].text=loose[2].text.replace('Camp Mug','Camp Mug (sold out)');
 assert.deepEqual(anchoredEvidence(GONE,loose,hist().slice(0,1)),{status:null,code:'TEXT_STILL_MENTIONED'});
});
test('observe waits for the page text to hold still and marks a read that never does',async()=>{
 const fake=texts=>{let n=0;const page={setDefaultTimeout(){},on(){},url:()=>'https://acme.test/',goto:async()=>{},waitForLoadState:async()=>{},locator:sel=>sel==='body'?{innerText:async()=>texts(n++)}:{elementHandles:async()=>[]}};
  return {launch:async()=>({newContext:async()=>({route:async()=>{},newPage:async()=>page}),close:async()=>{}})};};
 const settle={intervalMs:20,capMs:200};
 const steady=await createBrowserDriver(fake(()=>'Acme Store\n2 products'),{origin:'https://acme.test',settle});
 assert.deepEqual(await steady.observe(0),{id:0,url:'https://acme.test/',text:'Acme Store\n2 products',controls:[]});
 // Loading for three reads, then the list: the read waits and returns the settled list.
 const late=await createBrowserDriver(fake(n=>n<3?'Acme Store\nLoading… '+n:'Acme Store\n2 products'),{origin:'https://acme.test',settle});
 assert.deepEqual(await late.observe(0),{id:0,url:'https://acme.test/',text:'Acme Store\n2 products',controls:[]});
 // A page that never stops changing: the last read comes back, marked unsettled.
 const ticking=await createBrowserDriver(fake(n=>'Acme Store\nTick '+n),{origin:'https://acme.test',settle});
 const r=await ticking.observe(0);assert.equal(r.unsettled,true);assert.match(r.text,/^Acme Store\nTick \d+$/);
});
