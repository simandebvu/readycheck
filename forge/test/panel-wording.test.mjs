import test from 'node:test';import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createReviewService} from '../src/review/service.mjs';
import {EXAMPLE_CHECKS,onlyExampleChecks} from '../src/review/check-shapes.mjs';
import {checksFromExamples,EXAMPLES_BUTTON,EXAMPLES_NOTE,ticketStep,perCheckResults,resultLine,shownCode,checkSideOnly,checkSideAdvice,evidenceLine,isStopLine,boardState,boardCounts} from '../src/execution/presentation.mjs';
import {plainReason,technicalDetail,isTechnicalReason,TECHNICAL_STOP,adviceFor} from '../src/execution/advice.mjs';

const source=f=>readFile(new URL(f,import.meta.url),'utf8');
const ALREADY_CLICK='The expected text was already on the page before the click, so the click did not change anything this check can show. Pick text that only appears after the click.';
const ALREADY_FILL='The expected text was already on the page before typing, so the typing did not change anything this check can show. Pick text that only appears after typing.';

// ---- A. Example checks are named for what they are ----
function reviewFixture(){
 const data=new Map(),issue={id:'100',key:'TEST-1',projectKey:'TEST',title:'Empty cart state',description:'Show an empty cart message.',status:'QA'};
 const store={get:async k=>structuredClone(data.get(k)),set:async(k,v)=>{data.set(k,structuredClone(v));},delete:async k=>{data.delete(k);},deleteSecret:async()=>{},create:async(k,v)=>{if(data.has(k))throw Error('exists');data.set(k,structuredClone(v));}};
 return createReviewService({store,readIssue:async()=>structuredClone(issue),canEdit:async()=>true,clock:()=>'2026-12-09T09:00:00.000Z',executionMode:()=>'BROWSER_AGENT'});
}
test('the example checks button and note say the checks are for the demo store, not this ticket',async()=>{
 assert.equal(EXAMPLES_BUTTON,'Try it on ReadyCheck’s demo store');
 assert.equal(EXAMPLES_NOTE,'These checks are for ReadyCheck’s demo catalogue, not this ticket.');
 const main=await source('../src/main.js');
 assert.doesNotMatch(main,/Try it with example checks/);
 assert.match(main,/esc\(EXAMPLES_BUTTON\)/);assert.match(main,/esc\(EXAMPLES_NOTE\)/);
 assert.match(main,/const SAMPLE_CRITERIA=EXAMPLE_CHECKS;/);
});
test('a save made only of example checks is marked, and the approval keeps the mark',async()=>{
 const service=reviewFixture();let s=await service.load('100');
 s=await service.save('100',{revision:s.revision,sourceHash:s.sourceHash,draft:{criteria:[...EXAMPLE_CHECKS]},examples:true},'acct-1');
 assert.equal(s.current.checksFrom,'EXAMPLES');assert.equal(checksFromExamples(s.current),true);
 s=await service.approve('100',{revision:s.revision,sourceHash:s.sourceHash,version:s.current.mission.version,confirm:true},'acct-1');
 assert.equal(s.current.type,'APPROVED');assert.equal(s.current.checksFrom,'EXAMPLES');
 // The mark is not part of the checks: the checks version is the same as an unmarked save of the same checks.
 const other=reviewFixture();let o=await other.load('100');
 o=await other.save('100',{revision:o.revision,sourceHash:o.sourceHash,draft:{criteria:[...EXAMPLE_CHECKS]}},'acct-1');
 assert.equal(o.current.mission.version,s.current.mission.version);assert.equal('checksFrom' in o.current,false);
});
test('a save is not marked without the flag, or when any check is the person’s own',async()=>{
 const service=reviewFixture();let s=await service.load('100');
 s=await service.save('100',{revision:s.revision,sourceHash:s.sourceHash,draft:{criteria:[EXAMPLE_CHECKS[0],'See "Your cart is empty".']},examples:true},'acct-1');
 assert.equal('checksFrom' in s.current,false);assert.equal(checksFromExamples(s.current),false);
 s=await service.save('100',{revision:s.revision,sourceHash:s.sourceHash,draft:{criteria:[...EXAMPLE_CHECKS]}},'acct-1');
 assert.equal(checksFromExamples(s.current),false);
 s=await service.save('100',{revision:s.revision,sourceHash:s.sourceHash,draft:{criteria:[...EXAMPLE_CHECKS]},examples:'yes'},'acct-1');
 assert.equal(checksFromExamples(s.current),false);
 assert.equal(onlyExampleChecks([]),false);assert.equal(onlyExampleChecks(undefined),false);assert.equal(onlyExampleChecks([` ${EXAMPLE_CHECKS[1]} `]),true);
});
test('saved entries without the mark read as the person’s own checks',()=>{
 assert.equal(checksFromExamples(null),false);assert.equal(checksFromExamples({type:'APPROVED',mission:{criteria:[...EXAMPLE_CHECKS]}}),false);
 assert.equal(checksFromExamples({checksFrom:'EXAMPLES'}),true);
});
test('the chain never says "Ticket matched" for example checks',async()=>{
 assert.deepEqual(ticketStep({}),{text:'Ticket unchanged',cls:'is-ok'});
 assert.deepEqual(ticketStep({examples:true}),{text:'Example checks',cls:''});
 assert.deepEqual(ticketStep({stale:true,examples:true}),{text:'Ticket edited',cls:'is-warn'});
 const main=await source('../src/main.js');
 assert.match(main,/ticketStep\(\{stale,examples:checksFromExamples\(s\.current\),partly:notCoveredOf\(s\.current\)\.length>0,ai:checksFromAi\(s\.current\)\}\)/);
 assert.doesNotMatch(main,/'Ticket unchanged'/,'the wording lives in one place');
 // The panel sends the mark only for checks that are all examples, and a re-approval keeps it.
 assert.match(main,/const examples=onlyExampleChecks\(d\.criteria\)&&\(ed\.rows\.some\(r=>r\.source==='example'\)\|\|checksFromExamples\(s\.current\)\);/);
 // Approving again saves nothing: the approval keeps the mark of the entry it approves (review/service.mjs).
 assert.doesNotMatch(main,/on\('reapprove'[^\n]*call\('save'/);
});

// ---- B. Older "starting text" results that really mean "already shown" ----
test('an older starting-text code reads as "already shown" when the text seen is the expected text',()=>{
 const click='From "3 products", click "Available only", then see "Rain Jacket".';
 const fill='From "Search", fill "Search" with "mug", then see "Camp Mug".';
 const rows=perCheckResults([click,fill],[`INCONCLUSIVE: ${click} [observation 1] rain  jacket [STARTING_STATE_NOT_ESTABLISHED]`,`INCONCLUSIVE: ${fill} [observation 1] Camp Mug [STARTING_STATE_NOT_ESTABLISHED]`]);
 assert.equal(rows[0].why,ALREADY_CLICK);assert.equal(rows[0].code,'RESULT_ALREADY_SHOWN');
 assert.equal(rows[1].why,ALREADY_FILL);
 assert.equal(resultLine(rows[0]),`Expected “Rain Jacket” · Saw “rain  jacket”. ${ALREADY_CLICK}`);
 assert.doesNotMatch(JSON.stringify(rows),/starting text was not on the page/);
});
test('a starting-text code with different text seen keeps its own wording, and nothing saved is changed',()=>{
 const click='From "3 products", click "Available only", then see "2 products".';
 const ev=[`INCONCLUSIVE: ${click} [observation 0] 5 products [STARTING_STATE_NOT_ESTABLISHED]`],before=structuredClone(ev);
 const [row]=perCheckResults([click],ev);
 assert.equal(row.why,'The starting text was not on the page before the click.');assert.equal(row.code,'STARTING_STATE_NOT_ESTABLISHED');
 assert.deepEqual(ev,before);
 assert.equal(shownCode('See "A".','STARTING_STATE_NOT_ESTABLISHED','A'),'STARTING_STATE_NOT_ESTABLISHED','only click and typing checks have a starting text');
 assert.equal(shownCode(click,'EXPECTED_RESULT_NOT_CITED','2 products'),'EXPECTED_RESULT_NOT_CITED');
 assert.equal(shownCode(click,undefined,'2 products'),undefined);
});

// ---- C. Advice after a result that was not confirmed because of how a check is written ----
const CLICK='From "3 products", click "Available only", then see "Rain Jacket".';
test('advice points at the checks only when every open check was not confirmed for a check-side reason',()=>{
 const already=perCheckResults([CLICK,'See "A".'],[`INCONCLUSIVE: ${CLICK} [observation 1] Rain Jacket [RESULT_ALREADY_SHOWN]`,'PASSED: See "A". [observation 0] A']);
 assert.equal(checkSideOnly('INCONCLUSIVE',already),true);
 assert.equal(checkSideAdvice(already),'Edit the check that could not be confirmed, approve it, then run again. The changed check can run on the same build.');
 const two=perCheckResults([CLICK,'Looks tidy'],[`INCONCLUSIVE: ${CLICK} [observation 1] Rain Jacket [STARTING_STATE_NOT_ESTABLISHED]`,'INCONCLUSIVE: Looks tidy [observation 0] ']);
 assert.equal(checkSideOnly('INCONCLUSIVE',two),true,'a plain-sentence check has nothing exact to try');
 assert.equal(checkSideAdvice(two),'Edit the checks that could not be confirmed, approve them, then run again. The changed checks can run on the same build.');
 // A real failure, a block, or a check not confirmed for another reason keeps the preview advice.
 assert.equal(checkSideOnly('FAILED',already),false);
 assert.equal(checkSideOnly('INCONCLUSIVE',perCheckResults([CLICK,'See "A".'],[`INCONCLUSIVE: ${CLICK} [observation 1] Rain Jacket [RESULT_ALREADY_SHOWN]`,'FAILED: See "A". [observation 0] B'])),false);
 assert.equal(checkSideOnly('INCONCLUSIVE',perCheckResults(['See "A".'],['INCONCLUSIVE: See "A". [observation 0] B [EXPECTED_RESULT_NOT_CITED]'])),false);
 assert.equal(checkSideOnly('INCONCLUSIVE',perCheckResults(['See "A".'],['INCONCLUSIVE: check 1'])),false);
 assert.equal(checkSideOnly('INCONCLUSIVE',null),false);assert.equal(checkSideOnly('PASSED',perCheckResults(['See "A".'],['PASSED: See "A". [observation 0] A'])),false);
});
test('a changed, newly approved checks version may run on the same build (the rule behind the advice)',async()=>{
 const admission=await source('../src/customer/admission.mjs');
 // Hosted: one run per checks version + build (+ test account). Own runner: per approval. Changed checks are a new version.
 assert.match(admission,/const baseHash=digest\(\{issueId:id,mission:s\.current\.mission\.version,build:receipt\.sha/);
 assert.match(admission,/base=digest\(\{issueId:id,mission:s\.current\.mission\.version,target:url,approval:s\.revision\}\)/);
 const main=await source('../src/main.js');
 assert.match(main,/checkSide\?esc\(checkSideAdvice\(perCheck\)\):'Fix the preview, deploy it, then run again\.'/);
 assert.match(main,/!provedNothing\(currentRun,verdict\)&&!checkSide\?` The same build/);
});

// ---- D. A run that can only be refused is not the main button ----
test('the run button is not primary while these checks already ran on the last known build',async()=>{
 const main=await source('../src/main.js');
 assert.match(main,/const runControls=\(primary,again,duplicate=false,afterDeploy=false\)=>/);
 assert.match(main,/<button class="\$\{afterDeploy\?'link':primary&&!block&&!duplicate\?'primary':''\}" id="request-customer-check"/);
 // After a result on a known build, "run again" is worded for a new deploy and is not the next step.
 assert.match(main,/I deployed a new build: run again/);
 assert.match(main,/\$\{runControls\(false,true,false,sameBuildRepeat\)\}/);
 assert.match(main,/\$\{runControls\(true,false,Boolean\(duplicateNote\)\)\}/);
 // The panel cannot see the preview's current build, so the button stays usable after a new deploy.
 assert.match(main,/If you have deployed a new build since, you can run the check\./);
 assert.match(main,/A second run on the same build is refused as a duplicate and uses no run\./);
});

// ---- E. The release board counts "not confirmed" on its own ----
test('a ticket whose run was not confirmed is its own board state and count',()=>{
 const rows=[{bucket:'NEEDS_BROWSER',latestVerdict:'INCONCLUSIVE',latestMode:'BROWSER_AGENT'},{bucket:'NEEDS_BROWSER',latestVerdict:'PASSED',latestMode:'FORGE_INSTANT_PREVIEW'},{bucket:'NEEDS_BROWSER',latestVerdict:'INCONCLUSIVE',latestMode:'FORGE_INSTANT_PREVIEW'},{bucket:'APPROVED_PENDING_CHECK',latestVerdict:null},{bucket:'FAILED',latestVerdict:'FAILED'}];
 assert.deepEqual(rows.map(boardState),['NOT_CONFIRMED','NEEDS_BROWSER','NEEDS_BROWSER','APPROVED_PENDING_CHECK','FAILED']);
 const counts={total:5,needsBrowser:3,approvedPendingCheck:1,failed:1},before=structuredClone(counts);
 assert.deepEqual(boardCounts(counts,rows),{total:5,needsBrowser:2,approvedPendingCheck:1,failed:1,notConfirmed:1});
 assert.deepEqual(counts,before);assert.equal(boardCounts({},[]).notConfirmed,0);
});
test('the board shows "Not confirmed" in the summary, the bar, a filter and the row pill',async()=>{
 const app=await source('../src/dashboard/app.js'),css=await source('../static/style.css');
 assert.match(app,/NOT_CONFIRMED:\{label:'Not confirmed',tone:'warn'\}/);
 assert.match(app,/c\.notConfirmed\?`\$\{c\.notConfirmed\} not confirmed`:''/);
 assert.match(app,/\{key:'NOT_CONFIRMED',n:c\.notConfirmed\?\?0,cls:'rc-seg-unconfirmed',label:'Not confirmed'\}/);
 assert.match(app,/Not confirmed \(\$\{c\.notConfirmed\}\)/);
 assert.match(app,/count\('NOT_CONFIRMED',c\.notConfirmed,'Not confirmed','warn'\)/);
 assert.match(app,/const c=boardCounts\(board\.counts,board\.rows\)/);
 assert.doesNotMatch(app,/Approved, run not confirmed/);
 assert.match(css,/\.rc-seg-unconfirmed \{ fill: var\(--rc-amber\);/);
 // Pills wrap inside their table column instead of running into the next one.
 assert.match(css,/\.board-table \.pill \{ vertical-align: middle; white-space: normal; max-width: 100%;/);
 assert.doesNotMatch(css,/\.board-table \.pill \{[^}]*nowrap/);
});

// ---- F. Saved evidence and stop reasons in plain words ----
test('saved evidence lines lose the observation marker and keep status and check',()=>{
 assert.equal(evidenceLine('PASSED: See "3 products" [observation 0] 3 products'),'Passed: The page shows “3 products”');
 assert.equal(evidenceLine('FAILED: See "2 products". [observation 3] 3 products'),'Failed: The page shows “2 products” · Saw “3 products”');
 assert.equal(evidenceLine(`INCONCLUSIVE: ${CLICK} [observation 1] Rain Jacket [STARTING_STATE_NOT_ESTABLISHED]`),`Not confirmed: Starting from “3 products”, clicking “Available only” then shows “Rain Jacket” · Saw “Rain Jacket”. ${ALREADY_CLICK}`);
 assert.equal(evidenceLine('BLOCKED: See "E". [observation 2] '),'Blocked: The page shows “E”');
 assert.equal(evidenceLine('Execution stopped: x'),'Execution stopped: x');
 assert.doesNotMatch(evidenceLine('PASSED: See "A". [observation 12] A'),/observation/);
 assert.equal(isStopLine('Execution stopped: page.goto: boom'),true);assert.equal(isStopLine('PASSED: x'),false);
});
test('stop reasons written by a program become one plain sentence, with the saved words kept for Technical details',()=>{
 for(const raw of ['Sonnet gateway stopped: ENVIRONMENT_MISMATCH','page.goto: Target page, context or browser has been closed','What the run saved: page.goto: Target page, context or browser has been closed (The saved summary gave only a general error.)']){
  assert.equal(isTechnicalReason(raw),true,raw);assert.equal(plainReason(raw),TECHNICAL_STOP);assert.equal(technicalDetail(raw),raw);
 }
 assert.equal(TECHNICAL_STOP,'The run stopped early because of a technical problem.');
 // Sentences meant for people are left alone and have no technical details.
 for(const plain of ['2 of 3 checks passed, 1 could not be confirmed','The run did not report back within 15 minutes. It was not retried.','Execution integrity was not established']){
  assert.equal(plainReason(plain),plain);assert.equal(technicalDetail(plain),'');
 }
 // Raw browser errors and our own limits keep their existing plain sentence and are never shown raw.
 assert.equal(plainReason('Execution stopped: elementHandle.click: Timeout 5000ms exceeded. Call log: x'),'Execution stopped: The page did not respond to an action in time.');
 assert.equal(technicalDetail('Execution stopped: elementHandle.click: Timeout 5000ms exceeded. Call log: x'),'');
 assert.equal(technicalDetail('Global judge run cap reached.'),'');
 assert.ok(adviceFor('Execution stopped'),'a technical stop still gets a "What to do" line');
});
test('earlier runs and the current result use the plain lines and fold the raw words away',async()=>{
 const main=await source('../src/main.js');
 assert.match(main,/<summary>Technical details<\/summary>/);
 assert.match(main,/const shownEvidence=ev=>\(Array\.isArray\(ev\)\?ev:\[\]\)\.filter\(v=>!isStopLine\(v\)\)\.map\(v=>plainLine\(evidenceLine\(v\)\)\);/);
 assert.match(main,/\$\{reason\?`<p>\$\{esc\(plainReason\(reason\)\)\}<\/p>`:''\}/);
 assert.match(main,/<p class="rc-hint">\$\{esc\(plainReason\(reason\)\)\}<\/p>/);
 assert.match(main,/\$\{technicalHtml\(reason,ev\)\}/);assert.match(main,/\$\{technicalHtml\(reason,ev,'rc-tech'\)\}/);
 assert.doesNotMatch(main,/ev\.map\(v=>`<li>\$\{esc\(plainLine\(v\)\)\}<\/li>`\)/,'raw evidence lines are no longer listed');
});
