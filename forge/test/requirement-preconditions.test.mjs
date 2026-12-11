import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluateRequirement} from '../src/review/requirement-coverage.mjs';

test('an action check covers the required starting state and its outcome',()=>{
 const requirement='From "1 open request", clicking "Open RC-42" shows "Request RC-42".';
 assert.equal(evaluateRequirement(requirement,['From "1 open request", click "Open RC-42", then see "Request RC-42".']).status,'matched');
 assert.equal(evaluateRequirement(requirement,['From "Different state", click "Open RC-42", then see "Request RC-42".']).status,'partial');
});
test('a quoted starting count is not also required as the final count',()=>{
 assert.equal(evaluateRequirement('Starting from "3 products", clicking "Available only" shows "2 products".',['From "3 products", click "Available only", then see "2 products".']).status,'matched');
});
test('a starting state alone does not cover a required outcome',()=>{
 assert.equal(evaluateRequirement('Clicking "Refresh" shows "3 products".',['From "3 products", click "Refresh", then see "Error".']).status,'partial');
});
