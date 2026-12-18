import test from 'node:test';
import assert from 'node:assert/strict';
import {draftChecksFromTicket} from '../src/review/ticket-draft.mjs';
import {mapRequirementsToChecks,suggestedMissingChecks} from '../src/review/requirement-coverage.mjs';

for(const [label,visible,extended,reason] of [
 ['Debug','The console shows "Debug".','Keep "Debug" off the console.',/prohibited content/],
 ['Owner name','The export page displays "Owner name".','The export page contains no "Owner name".',/prohibited content/],
 ['Audit log','The page shows "Audit log".','Only team leads see "Audit log".',/excluded account/],
 ['Public view','The page reads "Public view".','Both visitors and account holders see "Public view".',/each named group/],
 ['Synced','The screen reports "Synced".','The screen reports "Synced" and a copy is stored remotely.',/stored copy/],
 ['Free delivery','The offer states free delivery.','The offer states free delivery and mentions exclusions.',/additional checkout detail/],
 ['Delivery costs $5','The page says delivery costs $5.','The page says delivery costs $5 and includes the courier name.',/additional checkout detail/],
 ['Shipping costs £2.50','The shop displays shipping costs £2.50.','The shop displays shipping costs £2.50 and lists the zones.',/additional checkout detail/],
]){
 const checks=['See "'+label+'".'];
 test('Visible claim alone matches · '+visible,()=>{
  assert.deepEqual(mapRequirementsToChecks(visible,checks).items.map(i=>i.status),['matched']);
 });
 test('A label cannot establish · '+extended,()=>{
  const {coverage,direct,guided}=suggestedMissingChecks(extended,checks);
  assert.deepEqual(coverage.items.map(i=>i.status),['needs_person']);
  assert.match(coverage.items[0].reason,reason);
  assert.deepEqual([...direct,...guided],[]);
  assert.deepEqual(draftChecksFromTicket(extended).criteria,[extended]);
 });
}
test('Price assertions require the full amount and currency',()=>{
 for(const label of ['Delivery','Delivery costs $5','Delivery costs €50','Delivery costs $50.10'])
  assert.equal(mapRequirementsToChecks('The page says delivery costs $50.',['See "'+label+'".']).matchedCount,0);
});
test('Scope and storage inside a quoted label describe page text',()=>{
 for(const label of ['Only team leads','A copy is stored remotely','Contains no sugar']){
  assert.equal(mapRequirementsToChecks('The page reports "'+label+'".',['See "'+label+'".']).matchedCount,1);
 }
});
