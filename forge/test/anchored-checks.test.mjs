import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {normaliseCheck,parseCheck,classifyCheck,parseSuggestedChecks,EXAMPLE_CHECKS,CHECK_SHAPES} from '../src/review/check-shapes.mjs';
import {canonicalCheck,builderProblem,friendlyCheck,shortCheck,ownWords,perCheckResults,resultDetail,resultLine,evidenceLine,checkSideOnly} from '../src/execution/presentation.mjs';
import {revalidateDraft} from '../src/review/ai-draft.mjs';
import {evidenceRequirement} from '../../runner/agent/action-evidence.mjs';
const GONE='From "3 products", click "Available only", then no longer see "Camp Mug".',KEPT='From "3 products", click "Available only", then still see "Trail Backpack".';
const FILL_GONE='From "3 products", fill "Search" with "jacket", then no longer see "Camp Mug".',FILL_KEPT='From "3 products", fill "Search" with "jacket", then still see "Rain Jacket".';
test('the panel grammar and the runner read the anchored forms the same way',()=>{
 for(const [text,kind] of [[GONE,'CLICK_THEN_NO_LONGER_SEE'],[KEPT,'CLICK_THEN_STILL_SEE'],[FILL_GONE,'FILL_THEN_NO_LONGER_SEE'],[FILL_KEPT,'FILL_THEN_STILL_SEE']]){
  assert.equal(classifyCheck(text),kind);assert.deepEqual(normaliseCheck(text),{kind,text});assert.ok(evidenceRequirement(text),kind);
 }
 assert.deepEqual(parseCheck(GONE),{kind:'CLICK_THEN_NO_LONGER_SEE',from:'3 products',click:'Available only',see:'Camp Mug'});
 assert.deepEqual(parseCheck(FILL_KEPT),{kind:'FILL_THEN_STILL_SEE',from:'3 products',fill:'Search',value:'jacket',see:'Rain Jacket'});
 // Every shape the runner can confirm is one the panel can write, and the reverse; "Must not see" stays unconfirmable.
 for(const s of CHECK_SHAPES)assert.equal(Boolean(evidenceRequirement(s.example)),s.kind!=='NOT_SEE',s.kind);
 assert.equal(evidenceRequirement('Must not see "Camp Mug".'),null);assert.equal(ownWords('Must not see "Camp Mug".'),true);
 assert.equal(ownWords(GONE),false);assert.equal(ownWords(FILL_KEPT),false);
 // The existing forms are unchanged.
 assert.equal(classifyCheck('From "3 products", click "Available only", then see "2 products".'),'CLICK_THEN_SEE');
 assert.equal(classifyCheck('From "Total $80.00", fill "Promo code" with "SAVE10", then see "Code ready: SAVE10".'),'FILL_THEN_SEE');
});
test('agents and people may write the anchored forms loosely; they are saved strictly',()=>{
 assert.deepEqual(normaliseCheck('from “3 products” click "Available only" then  no longer see "Camp Mug"'),{kind:'CLICK_THEN_NO_LONGER_SEE',text:GONE});
 assert.deepEqual(normaliseCheck({kind:'CLICK_THEN_STILL_SEE',from:'3 products',click:'Available only',stillSee:'Trail Backpack'}),{kind:'CLICK_THEN_STILL_SEE',text:KEPT});
 assert.deepEqual(normaliseCheck({kind:'FILL_THEN_NO_LONGER_SEE',from:'3 products',fill:'Search',with:'jacket',noLongerSee:'Camp Mug'}),{kind:'FILL_THEN_NO_LONGER_SEE',text:FILL_GONE});
 assert.throws(()=>normaliseCheck({kind:'CLICK_THEN_NO_LONGER_SEE',text:'Camp Mug'}),/Write CLICK_THEN_NO_LONGER_SEE as From "A", click "B", then no longer see "C"\./);
 assert.throws(()=>normaliseCheck({kind:'CLICK_THEN_SEE',text:GONE}),/Set kind to CLICK_THEN_NO_LONGER_SEE/);
 assert.throws(()=>normaliseCheck('From "a", fill "Password" with "x", then still see "b".'),/never types into a password/);
 assert.deepEqual(parseSuggestedChecks(`${GONE}\n${KEPT}`).map(c=>c.kind),['CLICK_THEN_NO_LONGER_SEE','CLICK_THEN_STILL_SEE']);
});
test('the picker builds the click forms and the fill forms',()=>{
 assert.equal(canonicalCheck('CLICK_THEN_NO_LONGER_SEE',{before:'3 products',control:'Available only',after:'Camp Mug'}),GONE);
 assert.equal(canonicalCheck('CLICK_THEN_STILL_SEE',{before:'3 products',control:'Available only',after:'Trail Backpack'}),KEPT);
 assert.equal(canonicalCheck('FILL_THEN_NO_LONGER_SEE',{before:'3 products',field:'Search',value:'jacket',after:'Camp Mug'}),FILL_GONE);
 assert.match(builderProblem('CLICK_THEN_NO_LONGER_SEE',{before:'3 products',control:'',after:'Camp Mug'}),/every box/);
 assert.equal(builderProblem('CLICK_THEN_STILL_SEE',{before:'3 products',control:'Available only',after:'Trail Backpack'}),'');
});
test('results read in plain words',()=>{
 assert.equal(shortCheck(GONE),'No longer shows “Camp Mug” after clicking “Available only”');
 assert.equal(shortCheck(KEPT),'Still shows “Trail Backpack” after clicking “Available only”');
 assert.equal(shortCheck(FILL_GONE),'No longer shows “Camp Mug” after typing “jacket” into “Search”');
 assert.equal(friendlyCheck(GONE),'Starting from “3 products”, no longer shows “Camp Mug” after clicking “Available only”');
 // Lines exactly as runner/agent/protocol.mjs writes them (see runner/agent/anchored-evidence.test.mjs).
 const lines=[`PASSED: ${GONE} [observation 1] not shown; observation 0 showed Camp Mug`,`FAILED: ${KEPT} [observation 1]  [TEXT_NO_LONGER_SHOWN]`];
 const rows=perCheckResults([GONE,KEPT],lines);
 assert.deepEqual(rows.map(r=>r.status),['PASSED','FAILED']);
 assert.equal(rows[0].observation,'“Camp Mug” was on the page before the action and gone after it.');
 assert.equal(resultDetail(rows[1]),'Expected “Trail Backpack” to still show after clicking “Available only”. No matching text was found. The text was gone from the page after the action.');
 assert.equal(evidenceLine(lines[0]),'Passed: Starting from “3 products”, no longer shows “Camp Mug” after clicking “Available only”');
 const still=perCheckResults([GONE],[`FAILED: ${GONE} [observation 1] Camp Mug [TEXT_STILL_SHOWN]`]);
 assert.equal(resultLine(still[0]),'Expected “Camp Mug” to go away · Saw “Camp Mug”. The text was still on the page after the action.');
 // Text the starting page never showed is the check's fault, not the preview's.
 const before=perCheckResults([GONE],[`INCONCLUSIVE: ${GONE} [observation 1] 2 products [TEXT_NOT_SHOWN_BEFORE]`]);
 assert.equal(checkSideOnly('INCONCLUSIVE',before),true);
});
test('the demo examples check what the filter hides and what it keeps, against the real demo catalogue',async()=>{
 assert.ok(EXAMPLE_CHECKS.includes(GONE)&&EXAMPLE_CHECKS.includes(KEPT));
 for(const c of EXAMPLE_CHECKS)assert.ok(evidenceRequirement(c),c);
 const page=await readFile(new URL('../../runner/search-fixture/index.html',import.meta.url),'utf8');
 assert.match(page,/\{name:'Camp Mug',available:false/);assert.match(page,/\{name:'Trail Backpack',available:true/);
});
test('AI drafting does not produce the anchored kinds; any the browser service returns are dropped',()=>{
 const lease={summary:'Filter',criteria:['Sold-out "Camp Mug" disappears']};
 const r=revalidateDraft({checks:[{kind:'CLICK_THEN_NO_LONGER_SEE',text:GONE,criterion:1}]},lease);
 assert.deepEqual(r.checks,[]);
});
