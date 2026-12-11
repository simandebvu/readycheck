import test from 'node:test';
import assert from 'node:assert/strict';
import {draftChecksFromTicket,criterionKind} from '../src/review/ticket-draft.mjs';
import {criterionPrefill,startingTextCandidates,builderProblem,ticketStep} from '../src/execution/presentation.mjs';
import {evaluateRequirement,mapRequirementsToChecks} from '../src/review/requirement-coverage.mjs';
import {decisionSummary} from '../src/review/panel-status.mjs';

const paragraph='On the Field Supply catalogue, “Available only” narrows the list to “2 products”. “Clear filter” then shows “3 products” again, including Camp Mug.';
test('KAN-4 implicit actions stay unresolved instead of becoming contradictory presence checks',()=>{
 const d=draftChecksFromTicket(paragraph);
 assert.deepEqual(d.criteria,[paragraph]);
 assert.deepEqual(d.ticketCriteria,[paragraph]);
 const cov=mapRequirementsToChecks(paragraph,['See "Available only".','See "2 products".','See "Clear filter".','See "3 products".']);
 assert.equal(cov.items.length,2);
 assert.ok(cov.items.every(x=>x.status==='unchecked'));
});
test('implicit filter and reset requirements open an action builder with the exact control and outcome',()=>{
 for(const [text,control,after] of [[ '“Available only” narrows the list to “2 products”.','Available only','2 products'],['“Clear filter” then shows “3 products” again, including Camp Mug.','Clear filter','3 products']]){
  assert.equal(criterionKind(text),'CLICK_THEN_SEE');
  assert.deepEqual(criterionPrefill(text,criterionKind(text)),{control,after});
 }
});
test('coverage keeps the restored product obligation after a reset count check',()=>{
 const r=evaluateRequirement('“Clear filter” then shows “3 products” again, including Camp Mug.',['From "2 products", click "Clear filter", then see "3 products".']);
 assert.equal(r.status,'partial');assert.ok(r.missingObligations.includes('Camp Mug'));
 assert.ok(!r.missingObligations.includes('Clear filter'));
});
test('static quoted control labels and selected states remain safe static drafts',()=>{
 assert.deepEqual(draftChecksFromTicket('The page shows "Clear filter".').criteria,['See "Clear filter".']);
 assert.deepEqual(draftChecksFromTicket('"All products" is selected and shows "3 products".').criteria,['See "All products".','See "3 products".']);
});
test('starting state follows positive action outcomes and discards obsolete initial text',()=>{
 assert.deepEqual(startingTextCandidates(['See "3 products".','See "Trail Backpack".','From "3 products", click "Available only", then see "2 products".']),['2 products']);
 assert.deepEqual(startingTextCandidates(['See "3 products".','From "3 products", click "Available only", then no longer see "Camp Mug".']),[]);
});
test('validation tells the reviewer precisely what is missing',()=>{
 assert.equal(builderProblem('CLICK_THEN_SEE',{control:'Clear filter',after:'3 products'}),'Enter the starting page text.');
 assert.equal(builderProblem('CLICK_THEN_SEE',{before:'2 products',after:'3 products'}),'Enter the control to click.');
});
test('passing assertions never constitute release approval',()=>{
 const d=decisionSummary({status:'APPROVED',verdict:'PASSED',checksCount:4,passedCount:4,coverageReviewed:true,hasRun:true});
 assert.equal(d.next.value,'Approved checks passed');
 assert.equal(d.coverage.value,'Confirmed by reviewer');
});
test('quoted starting precondition after click does not create a false coverage gap',()=>{
 const r=evaluateRequirement('On the Field Supply catalogue, clicking "Available only" from "3 products" shows "1 product".',['From "3 products", click "Available only", then see "1 product".']);
 assert.equal(r.status,'matched');
 assert.deepEqual(r.missingObligations,[]);
});
