import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluateRequirement} from '../src/review/requirement-coverage.mjs';
const click='From "2 products", click "Clear filter", then ';
const positive=click+'see "Camp Mug".';
const negative=click+'no longer see "Camp Mug".';
const status=(sentence,check)=>evaluateRequirement(sentence,[check]).status;
test('polarity is bound to the outcome, not a quoted control',()=>{
 for(const sentence of ['Clicking "Clear filter" must not show "Camp Mug".','Clicking “Clear filter” hides “Camp Mug”.','Clicking "Clear filter" should not display "Camp Mug".']){
  assert.notEqual(status(sentence,positive),'matched');
  assert.equal(status(sentence,negative),'matched');
 }
 assert.equal(status('Clicking "Do not disturb" shows "Camp Mug".',positive.replace('Clear filter','Do not disturb')),'matched');
});
test('a final observation cannot prove a continuous prohibition',()=>{
 for(const check of [positive,negative])assert.notEqual(status('Clicking "Clear filter" should never display "Camp Mug".',check),'matched');
});
test('unknown negative outcomes cannot borrow a positive check',()=>{
 for(const phrase of ['must not return','should not restore','must not include','must not bring back','must not list','shouldn’t restore','keeps hidden','leaves out']){
  const text='Clicking “Clear filter” '+phrase+' “Camp Mug”.';
  for(const check of [positive,negative])assert.equal(status(text,check),'unchecked',text);
 }
 assert.notEqual(status('Clicking "Clear filter" must not show "Camp Mug" and must not return "Hiking Flask".',negative),'matched');
 assert.notEqual(status('Clicking "Clear filter" shows "Camp Mug".',negative),'matched');
 assert.equal(status('Clicking "Clear filter" shows "Not available".',positive.replace('Camp Mug','Not available')),'matched');
});
