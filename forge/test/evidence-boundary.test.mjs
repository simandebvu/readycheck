// The control name and the UI text are evidence of text only.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mapRequirementsToChecks,suggestedMissingChecks} from '../src/review/requirement-coverage.mjs';
import {classifyIssueRow,summarizeBoard} from '../src/dashboard/service.mjs';
import {createReviewService} from '../src/review/service.mjs';

const confirm='From "Cart", click "Place order", then see "Confirmed".';
const view='See "Export".';
const tickets=[
 [false,'The "Export" button is greyed out.',view],
 [false,'The "Export" button cannot be clicked.',view],
 [false,'The "Export" button is inactive.',view],
 [false,'"Export" appears only on phones.',view],
 [false,'The page shows "Export" and "Print".',view],
 [true,'The menu contains "Export".',view],
 [true,'The page shows "Account disabled".','See "Account disabled".'],
 [true,'The page shows "Top right corner".','See "Top right corner".'],
 [true,'The toolbar shows "Export" and "Print".',view,'See "Print".'],
 [true,'Clicking "Place order" shows "Confirmed" and "Track package".',confirm,'From "Cart", click "Place order", then see "Track package".'],
 [false,'Clicking "Place order" shows "Confirmed" and queues a background job.',confirm],
 [false,'Clicking "Place order" shows "Confirmed" without logging a private note.',confirm],
 [true,'Clicking "Place order" shows "Confirmed".',confirm],
 [true,'The toolbar shows "Export".',view],
 [true,'The page shows "11 seats".','See "11 seats".'],
 [true,'Clicking "Resolve" shows "Resolved" and hides "Pending".','From "Pending", click "Resolve", then see "Resolved".','From "Pending", click "Resolve", then no longer see "Pending".'],
 [true,'The page shows "Save changes".','See "Save changes".'],
 [true,'The page shows "Send receipt".','See "Send receipt".'],
 [false,'Clicking "Place order" shows "Confirmed" and sends a receipt to the customer.',confirm],
 [false,'Clicking "Place order" shows "Confirmed" and charges the customer once.',confirm],
 [false,'Clicking "Place order" shows "Confirmed" and updates the inventory.',confirm],
 [false,'Clicking "Place order" shows "Confirmed" without creating a second order.',confirm],
 [false,'Clicking "Place order" shows "Confirmed" and "Track package".',confirm],
 [false,'Clicking "Place order" shows "Confirmed" within 500 ms.',confirm],
 [false,'Clicking "Place order" shows "Confirmed" even after signing out and back in.',confirm],
 [false,'Clicking "Place order" shows "Confirmed" only when the basket is not empty.',confirm],
 [false,'Clicking "Place order" must not show "Confirmed".',confirm],
 [false,'The "Export" button is disabled.',view],
 [false,'The "Export" button is enabled.',view],
 [false,'The "Export" button is accessible by keyboard.',view],
 [false,'The "Export" button is visible to staff only.',view],
 [false,'The "Export" button appears in the top right corner.',view],
 [false,'The toolbar shows "Export" only on desktop.',view],
 [false,'The page shows "1 seat".','See "11 seats".'],
 [false,'The page shows "10%".','See "100%".'],
 [false,'Clicking "Resolve" shows "Resolved" and hides "Pending".','From "Pending", click "Resolve", then see "Resolved".']
];

for(const [expected,ticket,...checks] of tickets){
 test('Coverage boundary · '+ticket,()=>{
  const {items}=mapRequirementsToChecks(ticket,checks);
  assert.ok(items.length);
  assert.equal(items.every(item=>item.status==='matched'),expected);
  if(items.some(item=>item.status==='needs_person')){
   const {direct,guided}=suggestedMissingChecks(ticket,checks);
   assert.deepEqual([...direct,...guided],[]);
  }
 });
}

test('A new review and an old green run cannot confirm inventory from a message',async()=>{
 const issue={id:'22',key:'QA-22',title:'Place order',projectKey:'QA',status:'QA',description:'Clicking "Place order" shows "Confirmed" and updates the inventory.'};
 const data=new Map(),store={get:async k=>structuredClone(data.get(k)),create:async(k,v)=>data.set(k,structuredClone(v))};
 const now=Date.now();
 const review=createReviewService({store,readIssue:async()=>issue,canEdit:async()=>true,executionMode:()=>'BROWSER_AGENT',clock:()=>new Date(now).toISOString()});
 const initial=await review.load(issue.id);
 const saved=await review.save(issue.id,{revision:initial.revision,sourceHash:initial.sourceHash,draft:{criteria:[confirm]},coverageReviewed:true},'reviewer');
 assert.equal(saved.current.coverageReviewed,undefined);
 const approved=await review.approve(issue.id,{revision:saved.revision,sourceHash:saved.sourceHash,version:saved.current.mission.version,confirm:true,coverageReviewed:true},'reviewer');
 assert.equal(approved.current.coverageReviewed,undefined);
 const current=Object.freeze({...approved.current,coverageReviewed:true});
 const row=classifyIssueRow({issue,reviewState:{...approved,current},now,hostedJobs:[{missionVersion:current.mission.version,approvalRevision:approved.revision,status:'COMPLETED',mode:'BROWSER_AGENT',result:{verdict:'PASSED',completedAt:current.at}}]});
 assert.equal(row.manualCount,1);
 assert.equal(row.coverageReviewed,false);
 assert.equal(row.coverage,'PARTIAL');
 assert.equal(summarizeBoard('QA',[row],{}).counts.verifiedPassed,0);
});

test('matching the message leaves unknown conditions, placement and audience open',()=>{
 const base='Clicking "Place order" shows "Confirmed"';
 for(const clause of ['after payment clears','before payment clears','once the bank authorizes the transaction','when the card is charged','in a teal banner','in a large green banner','for logged-in customers only','in the order summary','during a network outage','with a dotted outline','and only on Saturdays']){
  const ticket=base+' '+clause+'.';
  const result=mapRequirementsToChecks(ticket,[confirm]);
  assert.equal(result.needsPersonCount,1,ticket);
  assert.equal(result.matchedCount,0,ticket);
  assert.equal(suggestedMissingChecks(ticket,[confirm]).direct.length,0);
 }
 for(const ticket of ['For logged-in customers only, clicking "Place order" shows "Confirmed".','Clicking "Place order" shows a teal "Confirmed" banner.','After payment clears, clicking "Place order" shows "Confirmed".','Clicking "Place order" shows Confirmed after payment clears.']){
  assert.equal(mapRequirementsToChecks(ticket,[confirm]).needsPersonCount,1,ticket);
 }
 for(const label of ['After payment clears','Confirmed in a teal banner','Only when offline']){
  assert.equal(mapRequirementsToChecks('The page shows "'+label+'".',['See "'+label+'".']).matchedCount,1);
 }
});
