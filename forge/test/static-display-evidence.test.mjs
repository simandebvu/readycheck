import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluateRequirement,mapRequirementsToChecks,suggestedMissingChecks} from '../src/review/requirement-coverage.mjs';

const examples=[
 ['Earnings','The pay slip shows "Earnings".','The pay slip must conceal "Earnings".'],
 ['Delivery from $4','The page says delivery from $4.','The page says delivery from $4 and gives the distance.'],
 ['No service fee','The total line reads "No service fee".','The total line reads "No service fee" only on Tuesdays.'],
 ['Active','"Active" is visible on the page.','"Active" is visible on the page to subscribers alone.'],
 ['Trial expired','The account banner displays "Trial expired".','The account banner displays "Trial expired" in orange.'],
 ['London','The destination is shown as "London".','The destination is shown as "London" and the currency switches to GBP.']
];
for(const [label,plain,extended] of examples){
 const check='See "'+label+'".';
 test('One exact static check suffices · '+plain,()=>{
  const {coverage,direct,guided}=suggestedMissingChecks(plain,[check]);
  assert.deepEqual(coverage.items.map(i=>i.status),['matched']);
  assert.deepEqual(coverage.items[0].matchedChecks,[{num:1,check}]);
  assert.deepEqual([...direct,...guided],[]);
  const omitted=mapRequirementsToChecks(plain,[check],[plain]).items[0];
  assert.equal(omitted.status,'unchecked');
  assert.equal(omitted.recordedNotCovered,true);
 });
 test('Unverified terms remain open · '+extended,()=>{
  const stem=plain.slice(0,-1);
  for(const text of [extended,...[
   ' and the archive is sealed',' to readers alone',' until midnight',
   ' within 50 ms',' in blue',' only after payment',' except on weekends',
   ' and shows "Extra"',' above "Title"',' and the value persists'
  ].map(t=>stem+t+'.')]){
   const result=mapRequirementsToChecks(text,[check]);
   assert.ok(result.items.some(i=>i.status!=='matched'),text);
   assert.deepEqual(evaluateRequirement(text,[check],{recordedNotCovered:true}).reviewMatches,[],text);
  }
 });
 test('Only initial evidence of the complete label counts · '+label,()=>{
  const action='From "Start", click "Next", then see "'+label+'".';
  for(const checks of [[],['See "'+label.slice(0,-1)+'".'],['Must not see "'+label+'".'],[action],[action,check]]){
   assert.notEqual(evaluateRequirement(plain,checks).status,'matched',JSON.stringify(checks));
  }
 });
}
test('A starting price requires the correct amount, currency and wording',()=>{
 for(const label of ['Delivery from $4','Delivery from €4.50','Delivery costs $4.50','Delivery from $4.50']){
  const r=evaluateRequirement('The page says delivery from $4.50.',['See "'+label+'".']);
  assert.equal(r.status==='matched',label==='Delivery from $4.50',label);
 }
 assert.match(evaluateRequirement(examples[1][2],['See "Delivery from $4".']).reason,/checkout detail/);
});
test('Unknown subject modifiers and passive conditions cannot be stripped',()=>{
 for(const text of ['The restricted banner shows "Ready".','Only the account banner displays "Ready".',
  'The status is sometimes shown as "Ready".','"Ready" is visible on the page for a minute.',
  'The account banner displays "Ready" and hides "Ready".','The status is shown as "Ready" unless locked.']){
  assert.notEqual(evaluateRequirement(text,['See "Ready".']).status,'matched',text);
 }
});
