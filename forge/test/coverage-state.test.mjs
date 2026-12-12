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
