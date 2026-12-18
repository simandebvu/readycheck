import test from 'node:test';
import assert from 'node:assert/strict';
import {draftChecksFromTicket} from '../src/review/ticket-draft.mjs';
import {evaluateRequirement,mapRequirementsToChecks,suggestedMissingChecks} from '../src/review/requirement-coverage.mjs';
import {classifyIssueRow,summarizeBoard} from '../src/dashboard/service.mjs';
import {createReviewService} from '../src/review/service.mjs';

const click='From "Invoice draft", click "Send invoice", then see "Sent".';
const cases=[
 ['Clicking "Send invoice" shows "Sent".',[click]],
 ['Clicking "Send invoice" shows "Sent" and "Receipt ready".',[click]],
 ['Clicking "Send invoice" must never show "Sent".',[click]],
 ['Clicking "Send invoice" does not show "Sent".',[click]],
 ['Clicking "Send invoice" shows "Sent" within 2 seconds.',[click]],
 ['Clicking "Send invoice" shows "Sent" only for managers.',[click]],
 ['Clicking "Send invoice" shows "Sent" and prevents duplicate submissions.',[click]],
 ['Clicking "Send invoice" shows "Sent" and delivers exactly one email.',[click]],
 ['Clicking "Send invoice" shows "Sent" even after a page reload.',[click]],
 ['From "Invoice preview", clicking "Send invoice" shows "Sent".',[click]],
 ['Clicking "Resend invoice" shows "Sent".',[click]],
 ['The dashboard must hide "Payroll" from guests.',['See "Payroll".']],
 ['The page should not contain "Internal notes".',['See "Internal notes".']],
 ['The list shows "In progress" above "Done".',['See "Done".','See "In progress".']],
 ['Only administrators can see "Delete account".',['See "Delete account".']],
 ['Anonymous users cannot see "Delete account".',['See "Delete account".']],
 ['The dashboard displays "2 tasks".',['See "12 tasks".']],
 ['Clicking "Cancel" shows "Closed" and hides "Pending".',['From "Pending", click "Cancel", then see "Closed".']],
 ['From "Draft", click "Save", then see "Saved".',['From "Draft", click "Save", then see "Saved".']]
];
const expected=[
 'matched','partial','unchecked','partial','needs_person','needs_person','needs_person',
 'needs_person','needs_person','partial','unchecked','needs_person','unchecked','needs_person',
 'needs_person','needs_person','unchecked','partial','matched'
];
for(const [i,[ticket,checks]] of cases.entries()){
 test('Judge coverage '+(i+1)+' · '+ticket,()=>{
  assert.equal(evaluateRequirement(ticket,checks).status,expected[i]);
  assert.deepEqual(mapRequirementsToChecks(ticket,checks).items.map(r=>r.status),[expected[i]]);
  if(expected[i]==='needs_person'){
   assert.deepEqual(draftChecksFromTicket(ticket).criteria,[ticket]);
   const {direct,guided}=suggestedMissingChecks(ticket,checks);
   assert.deepEqual([...direct,...guided],[]);
  }
 });
}
test('Quoted labels remain observable and manual conditions survive approval and a passing run',async()=>{
 const criteria=['See "Refresh permissions".'];
 const description='The toolbar shows "Refresh permissions".\nThe dialog must work with a keyboard.\nThe customer receives an email.';
 const issue={id:'12',key:'QA-12',projectKey:'QA',title:'Toolbar',status:'Ready for QA',description};
 const data=new Map(),store={get:async k=>structuredClone(data.get(k)),create:async(k,v)=>data.set(k,structuredClone(v))};
 const now=Date.now();
 const review=createReviewService({store,readIssue:async()=>issue,canEdit:async()=>true,executionMode:()=>'BROWSER_AGENT',clock:()=>new Date(now).toISOString()});
 const initial=await review.load('12');
 const saved=await review.save('12',{revision:initial.revision,sourceHash:initial.sourceHash,draft:{criteria},coverageReviewed:true},'reviewer');
 assert.equal(saved.current.coverageReviewed,undefined);
 const state=await review.approve('12',{revision:saved.revision,sourceHash:saved.sourceHash,version:saved.current.mission.version,confirm:true,coverageReviewed:true},'reviewer');
 assert.equal(state.current.coverageReviewed,undefined);
 for(const coverageReviewed of [true,false]){
  const current=Object.freeze({...state.current,coverageReviewed,notCovered:['The dialog must work with a keyboard.']});
  const row=classifyIssueRow({issue,reviewState:{...state,current},now,hostedJobs:[{missionVersion:current.mission.version,approvalRevision:state.revision,status:'COMPLETED',mode:'BROWSER_AGENT',result:{verdict:'PASSED',completedAt:current.at}}]});
  const hosted={jobKind:'CUSTOMER',previewUrl:'https://original.vercel.app/',missionVersion:current.mission.version,approvalRevision:state.revision,status:'COMPLETED',mode:'BROWSER_AGENT',build:'original',result:{verdict:'PASSED',completedAt:current.at}};
  const classify=previewUrl=>classifyIssueRow({issue,reviewState:{...state,current},now,previewUrl,hostedJobs:[hosted]});
  assert.equal(classify(hosted.previewUrl).bucket,'VERIFIED_PASSED');
  assert.equal(classify('https://repair.vercel.app/').bucket,'APPROVED_PENDING_CHECK');
  assert.equal(row.manualCount,2);
  assert.equal(row.detectedGapCount,2);
  assert.equal(row.coverage,'PARTIAL');
  assert.equal(row.coverageReviewed,false);
  const {counts}=summarizeBoard('QA',[row],{});
  assert.equal(counts.partialPassed,1);
  assert.equal(counts.verifiedPassed,0);
 }
});

test('confirmation text cannot establish payment preconditions or visual styling',()=>{
 const check='From "Cart", click "Place order", then see "Confirmed".';
 const map=text=>mapRequirementsToChecks(text,[check]).items[0];
 const plain='Clicking "Place order" shows "Confirmed"';
 assert.equal(map(plain+'.').status,'matched');
 for(const clause of ['only after payment succeeds','even if payment fails','if the card is declined','when the order is approved','in a green banner','with a red border']){
  const item=map(plain+' '+clause+'.');
  assert.equal(item.status,'needs_person',clause);
  assert.match(item.reason,/condition|styling/);
 }
 const label='Payment failed after retry';
 assert.equal(mapRequirementsToChecks('The page shows "'+label+'".',['See "'+label+'".']).matchedCount,1);
});
