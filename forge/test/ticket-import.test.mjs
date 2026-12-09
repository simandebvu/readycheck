import test from 'node:test';
import assert from 'node:assert/strict';
import {flatten} from '../../rovo/src/domain.mjs';
import {suggest, statusOf} from '../src/review/service.mjs';
import {issueFingerprint} from '../../runner/integration/core.mjs';
const text = text => ({type:'text',text});
const p = (...content) => ({type:'paragraph',content});
const doc = (...content) => ({type:'doc',content});
const item = (...content) => ({type:'listItem',content});

test('realistic Jira paragraphs and numbered criteria stay separate during import',()=>{
 const raw=doc(p(text('Synthetic setup only.'),{type:'hardBreak'},text('Acceptance criteria:')),
  {type:'orderedList',content:[item(p(text('Show three products.'))),item(p(text('Filter to two products.'))),item(p(text('Clear to restore three.')))]});
 const issue={key:'KAN-1',title:'Synthetic',description:flatten(raw)};
 assert.equal(issue.description,'Synthetic setup only.\nAcceptance criteria:\nShow three products.\nFilter to two products.\nClear to restore three.');
 // The intro line and the heading are not offered as checks: only the criteria under the heading.
 assert.deepEqual(suggest(issue).criteria,['Show three products.','Filter to two products.','Clear to restore three.']);
});
test('nested lists and multiple paragraphs do not merge adjacent outcomes',()=>{
 const raw=doc({type:'bulletList',content:[item(p(text('Parent')),p(text('Continuation')),{type:'bulletList',content:[item(p(text('Child')))]}),item(p(text('Sibling')))]});
 assert.equal(flatten(raw),'Parent\nContinuation\nChild\nSibling');
});
test('inline formatting stays joined while hard breaks and visible mentions survive',()=>{
 assert.equal(flatten(doc(p(text('Show '),{type:'text',text:'available',marks:[{type:'strong'}]},text(' products to '),{type:'mention',attrs:{text:'@Reviewer'}},{type:'hardBreak'},text('Then clear.')))), 'Show available products to @Reviewer\nThen clear.');
 assert.equal(flatten(null),'');
 assert.equal(flatten('Plain\ntext'),'Plain\ntext');
});
test('corrected source representation cannot inherit approval from flattened text',()=>{
 const old={key:'KAN-1',title:'Synthetic',description:'First.Second.'};
 const current={...old,description:flatten(doc({type:'orderedList',content:[item(p(text('First.'))),item(p(text('Second.')))]}))};
 assert.equal(statusOf({type:'APPROVED',mission:{sourceHash:issueFingerprint(old)}},current),'STALE');
});
