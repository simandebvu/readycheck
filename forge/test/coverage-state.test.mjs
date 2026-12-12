import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluateRequirement,suggestedMissingChecks} from '../src/review/requirement-coverage.mjs';
const initial='The catalogue lists Trail Backpack, Camp Mug and Rain Jacket and shows "3 products".';
const start=['See "3 products".','See "Trail Backpack".'];
const filter='From "3 products", click "Available only", then see "2 products".';
const clear='From "2 products", click "Clear filter", then see "Camp Mug".';
const products=['See "Camp Mug".','See "Rain Jacket".'];
test('initial presence cannot be proved after an action or by restoring the missing item',()=>{
 const wrong=[...start,filter,...products,clear];
 assert.deepEqual(evaluateRequirement(initial,wrong).missingObligations,['Camp Mug','Rain Jacket']);
 assert.deepEqual(suggestedMissingChecks(initial,wrong).direct.map(d=>d.sentence),products);
 assert.equal(evaluateRequirement(initial,[...start,...products,filter,clear]).status,'matched');
});
test('a restored product requires a matching action even when visible initially',()=>{
 const req='Clicking "Clear filter" shows "Camp Mug".';
 assert.equal(evaluateRequirement(req,[...products,filter]).status,'unchecked');
 assert.equal(evaluateRequirement(req,[...products,filter,clear]).status,'matched');
});
test('two outcomes of Clear filter point to distinct checks',()=>{
 const both=[filter,'From "2 products", click "Clear filter", then see "3 products".',clear];
 for(const [item,num] of [['3 products',2],['Camp Mug',3]]){
  const mapping=evaluateRequirement('Clicking "Clear filter" shows "'+item+'".',both);
  assert.deepEqual(mapping.matchedChecks.map(c=>c.num),[num]);
 }
});

test('a paraphrased action needs the right control, transition and exact outcome',()=>{
 const req='Clearing the filter also restores Camp Mug.';
 const count='From "2 products", click "Clear filter", then see "3 products".';
 const base=[start[0],filter,count];
 const wrong=clear.replace('Clear filter','Reset cart');
 for(const candidate of [wrong,clear.replace('Clear filter','Clear cart'),clear.replace('2 products','Cart'),clear.replace('Camp Mug','Mug'),clear.replace('then see','then no longer see'),products[0]]){
  const result=evaluateRequirement(req,[...base,candidate]);
  assert.notEqual(result.status,'matched',candidate);
  assert.deepEqual(result.matchedChecks,[],candidate);
 }
 assert.equal(evaluateRequirement(req,[wrong]).status,'unchecked');
 assert.equal(evaluateRequirement('When I clear the filter, Camp Mug returns.',[...base,wrong]).status,'unchecked');
 assert.equal(evaluateRequirement('After clearing the filter, the page shows Camp Mug.',[...base,wrong]).status,'unchecked');
 assert.equal(evaluateRequirement(req,[...base,wrong,clear]).status,'unchecked');
 assert.deepEqual(evaluateRequirement(req,[...base,clear]).matchedChecks,[{num:4,check:clear}]);
 assert.equal(evaluateRequirement('Clearing the filter also restores “Camp Mug”.',[...base,wrong]).status,'unchecked');
 assert.equal(evaluateRequirement('Resetting the cart also shows Camp Mug.',[wrong]).status,'matched');
 assert.equal(evaluateRequirement('Resetting the cart also shows Camp Mug.',[clear]).status,'unchecked');
});
