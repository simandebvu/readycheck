import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluateRequirement,suggestedMissingChecks} from '../src/review/requirement-coverage.mjs';
import {draftChecksFromTicket} from '../src/review/ticket-draft.mjs';

for(const [label,claim,reason] of [
 ['Tax ID','Leave "Tax ID" off the invoice.',/prohibited/],
 ['Home address','The profile must suppress "Home address".',/prohibited/],
 ['Download','Contractors and staff each see "Download".',/each named group/],
 ['Budget','"Budget" is available only to finance staff.',/excluded/],
 ['Exported','The panel indicates "Exported" and the archive exists in object storage.',/destination/],
 ['Delivery fee $7','The page reads delivery fee $7 and gives the service area.',/checkout detail/],
 ['Delivery is included','The offer says delivery is included and shows the cutoff time.',/checkout detail/]
])test('Evidence beyond the label · '+claim,()=>{
 const {coverage,direct,guided}=suggestedMissingChecks(claim,['See "'+label+'".']);
 assert.deepEqual(coverage.items.map(i=>i.status),['needs_person']);
 assert.match(coverage.items[0].reason,reason);
 assert.deepEqual([...direct,...guided],[]);
 assert.deepEqual(draftChecksFromTicket(claim).criteria,[claim]);
});
for(const [ticket,label] of [
 ['The page reads delivery fee $7.','Delivery fee $7'],
 ['The offer says delivery is included.','Delivery is included']
])test('Price alone · '+ticket,()=>{
 assert.equal(evaluateRequirement(ticket,['See "'+label+'".']).status,'matched');
 assert.notEqual(evaluateRequirement(ticket,['See "Delivery".']).status,'matched');
});
for(const claim of [
 'The panel indicates "OK" and a timestamp exists.',
 'The panel indicates "OK" provided stock remains.',
 'The panel indicates "OK" alongside an updated balance.',
 'The panel indicates "OK" and shows the document number.',
 'Beyond the trial period the panel indicates "OK".',
 'The panel indicates "OK" and a second value appears.',
 'The panel indicates "OK" or "Retry".'
])test('Unconsumed statement · '+claim,()=>{
 const checks=['See "OK".','See "Retry".'];
 const result=evaluateRequirement(claim,checks);
 assert.equal(result.status,'needs_person');
 assert.ok(result.reason);
 assert.deepEqual(evaluateRequirement(claim,checks,{recordedNotCovered:true}).reviewMatches,[]);
});
test('A check for part of unquoted copy is insufficient',()=>{
 assert.notEqual(evaluateRequirement('The page says annual rate increased.',['See "annual rate".']).status,'matched');
});
test('One action cannot combine outcomes across different starting states',()=>{
 const claim='Clicking "Go" shows "Ready" and "Active".';
 const first='From "Home", click "Go", then see "Ready".';
 const other='From "Lobby", click "Go", then see "Active".';
 assert.equal(evaluateRequirement(claim,[first,other]).status,'needs_person');
 assert.equal(evaluateRequirement(claim,[first,other.replace('Lobby','Home')]).status,'matched');
});
test('Quoted conjunctions and punctuation are literal evidence',()=>{
 const label='Terms and fees (US) + tax';
 assert.equal(evaluateRequirement('The page says "'+label+'".',['See "'+label+'".']).status,'matched');
});
test('Copied free text does not prove itself',()=>{
 const text='The system balances the accounts.';
 assert.notEqual(evaluateRequirement(text,[text]).status,'matched');
});
