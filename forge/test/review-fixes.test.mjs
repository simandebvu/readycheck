import test from 'node:test';
import assert from 'node:assert/strict';
import {criterionPrefill,needsPerson,coverageNote,previewMismatch,ticketStep} from '../src/execution/presentation.mjs';
import {panelPropertyKey,panelShown,panelEntry,ticketsNeedingPanel} from '../src/dashboard/panel-pin.mjs';
import {setupSteps,setupSummary} from '../src/dashboard/setup-steps.mjs';

test('"Make this a check" fills only words the ticket put in quotes',()=>{
 assert.deepEqual(criterionPrefill('The total drops to $72.00.','SEE'),{});
 assert.deepEqual(criterionPrefill('The cart shows "Code SAVE10 applied".','SEE'),{text:'Code SAVE10 applied'});
 assert.deepEqual(criterionPrefill('Clicking “Apply code” shows “Total $72.00”.','CLICK_THEN_SEE'),{control:'Apply code',after:'Total $72.00'});
 assert.deepEqual(criterionPrefill('From "3 products", click "Available only" to see "2 products".','CLICK_THEN_SEE'),{control:'Available only',before:'3 products',after:'2 products'});
 assert.deepEqual(criterionPrefill('Type "SAVE10" into the promo field and see "Code ready: SAVE10".','FILL_THEN_SEE'),{value:'SAVE10',after:'Code ready: SAVE10'});
});
test('criteria a browser cannot confirm are marked for a person',()=>{
 assert.equal(needsPerson('Run through the checkout form with a keyboard and a screen reader before release 2.4.'),true);
 assert.equal(needsPerson('The page loads within 2 seconds on a phone.'),true);
 assert.equal(needsPerson('The total drops to $72.00.'),false);
});
test('a pass says it covers the approved checks, not the whole ticket',()=>{
 assert.equal(coverageNote(0,5),'');
 assert.match(coverageNote(2,5),/covers the 5 approved checks, not every line of the ticket/);
 assert.deepEqual(ticketStep({}),{text:'Ticket unchanged',cls:'is-ok'});
});
test('a ticket naming another preview is told which site is tested',()=>{
 assert.equal(previewMismatch([{url:'https://a.vercel.app/'}],'https://a.vercel.app/x'),null);
 assert.equal(previewMismatch([],'https://a.vercel.app/'),null);
 const m=previewMismatch([{url:'https://b.vercel.app/'}],'https://a.vercel.app/');
 assert.equal(m.ticket,'b.vercel.app');assert.equal(m.tested,'a.vercel.app');
});
test('the board adds the ticket panel once, only where it is missing',()=>{
 const app='11111111-2222-4333-8444-555555555555',env='66666666-7777-4888-9999-aaaaaaaaaaaa';
 assert.equal(panelPropertyKey(app,env),`ari:cloud:ecosystem::extension/${app}/${env}/static/readycheck-review`);
 assert.equal(panelPropertyKey('x',env),null);
 assert.equal(panelShown([{id:'1'}]),true);assert.equal(panelShown(undefined),false);assert.equal(panelShown([]),false);
 const e=panelEntry(5,()=>0.5);assert.deepEqual(e,{id:'7fffffff',added:5,collapsed:false});
 const issues=[{id:'1',panelValue:[{id:'a'}]},{id:'2'},{id:'3'}];
 assert.deepEqual(ticketsNeedingPanel(issues,new Set(['3'])).map(i=>i.id),['2']);
 assert.equal(ticketsNeedingPanel(Array.from({length:40},(_,i)=>({id:String(i)})),new Set()).length,25);
});
test('an optional step that is not set is still counted apart',()=>{
 const steps=[{state:'done'},{state:'optional'},{state:'done'}];
 assert.deepEqual(setupSummary(steps),{done:3,total:3,complete:true});
 assert.equal(steps.filter(x=>x.state==='optional').length,1);
});
