import test from 'node:test';
import assert from 'node:assert/strict';
import {splitTicketRequirements,mapRequirementsToChecks,suggestedMissingChecks} from '../src/review/requirement-coverage.mjs';
import {draftChecksFromTicket} from '../src/review/ticket-draft.mjs';
import {classifyIssueRow,summarizeBoard} from '../src/dashboard/service.mjs';
import {createReviewService} from '../src/review/service.mjs';

const click='Clicking "Submit" shows "Saved".';
const checks=['From "Draft", click "Submit", then see "Saved".'];
const label='The page shows "Ready".';
const see=['See "Ready".'];
const split=t=>splitTicketRequirements(t).requirements;
for(const term of ['emails','notifications','redirects','charges','refunds','substitutions']){
 const guard='No '+term+'.',ticket=click+' '+guard;
 test('A passing Submit check leaves '+guard+' open',()=>{
  assert.deepEqual(split(ticket),[click,guard]);
  const {coverage,direct,guided}=suggestedMissingChecks(ticket,checks);
  assert.deepEqual(coverage.items.map(i=>i.status),['matched','needs_person']);
  assert.ok(coverage.items[1].reason);
  assert.deepEqual([...direct,...guided],[]);
  assert.ok(draftChecksFromTicket(ticket).ticketCriteria.includes(guard));
 });
}
for(const boundary of ['\n','\r','\r\n','\u2028','\u2029','\n- ','\n• ','\n1) ','\n(2) ','\n- [ ] ','\n☑ ','\n# ']){
 test('Preserve a two-word restriction across '+JSON.stringify(boundary),()=>{
  const text=label+boundary+'No charges';
  assert.deepEqual(split(text),[label,'No charges']);
  assert.deepEqual(draftChecksFromTicket(text).ticketCriteria,['No charges']);
 });
}
test('Lowercase and semicolon restrictions are independently reviewable',()=>{
 assert.deepEqual(split(label+' no charges;no redirects! no refunds.'),[label,'no charges','no redirects!','no refunds.']);
});
test('Single words and unfamiliar directives survive with or without a section',()=>{
 for(const text of ['Exportable.','Audit everything.','Rotate keys','Tamperproof']){
  for(const ticket of [text+'\n'+label,label+'\n'+text,'AC: '+label+'\n'+text]){
   assert.ok(split(ticket).includes(text),ticket);
   assert.ok(draftChecksFromTicket(ticket).ticketCriteria.includes(text),ticket);
   assert.equal(mapRequirementsToChecks(ticket,see).uncheckedCount,1,ticket);
  }
 }
});
test('AC headings, checklists and sublabels retain scope and protect literal quotes',()=>{
 const s='Context\nIgnore this intro.\n**Acceptance criteria:**\n- [x] '+label+'\nSide effects:\n- **No emails.**\nNotes:\nIgnore this text.';
 assert.deepEqual(split(s),[label,'No emails.']);
 assert.deepEqual(draftChecksFromTicket(s).ticketCriteria,['No emails.']);
 assert.deepEqual(split('h2. Acceptance criteria\n1. '+label+'\n2. No emails.\nh2. Out of scope\nNo refunds.'),[label,'No emails.']);
 assert.deepEqual(split('Acceptance criteria: - The page shows "__ref__".\nNo fees.'),['The page shows "__ref__".','No fees.']);
});
test('False alarms stay out of the ticket and quoted punctuation stays literal',()=>{
 const text='The page shows "No emails. No refunds; why?".';
 const t=['Preview: https://example.test/demo','Synthetic test only.','Is this needed?',text,text,'No real customers, payments or emails.'].join('\n');
 assert.deepEqual(split(t),[text]);
 assert.equal(mapRequirementsToChecks(t,['See "No emails. No refunds; why?".']).matchedCount,1);
 assert.equal(mapRequirementsToChecks('No console errors. No failed requests.',['No console errors.','No failed requests.']).matchedCount,2);
});
test('Mixed short criteria preserve ambiguity and keep the cap visible',()=>{
 const r=mapRequirementsToChecks([label,...Array.from({length:15},(_,i)=>'Prohibit '+i)].join('\n'),see);
 assert.equal(r.cut,true);
 assert.equal(r.items.at(-1).status,'needs_person');
 assert.equal(r.matchedCount,1);
});
test('Short restrictions survive approval and disqualify a previously confirmed pass',async()=>{
 const issue={id:'22',key:'QA-22',projectKey:'QA',title:'Submission',status:'Ready for QA',description:click+' No emails.'};
 const data=new Map(),store={get:async k=>structuredClone(data.get(k)),create:async(k,v)=>data.set(k,structuredClone(v))};
 const now=Date.now();
 const review=createReviewService({store,readIssue:async()=>issue,canEdit:async()=>true,executionMode:()=>'BROWSER_AGENT',clock:()=>new Date(now).toISOString()});
 const initial=await review.load('22');
 const saved=await review.save('22',{revision:initial.revision,sourceHash:initial.sourceHash,draft:{criteria:checks},coverageReviewed:true},'reviewer');
 assert.equal(saved.current.coverageReviewed,undefined);
 const state=await review.approve('22',{revision:saved.revision,sourceHash:saved.sourceHash,version:saved.current.mission.version,confirm:true,coverageReviewed:true},'reviewer');
 assert.equal(state.current.coverageReviewed,undefined);
 const current={...state.current,coverageReviewed:true};
 const row=classifyIssueRow({issue,reviewState:{...state,current},now,hostedJobs:[{missionVersion:current.mission.version,approvalRevision:state.revision,status:'COMPLETED',mode:'BROWSER_AGENT',result:{verdict:'PASSED',completedAt:current.at}}]});
 assert.equal(row.coverage,'PARTIAL');
 assert.equal(row.coverageReviewed,false);
 assert.equal(row.manualCount,1);
 assert.equal(summarizeBoard('QA',[row],{}).counts.verifiedPassed,0);
});
test('Nested topics stay inside the acceptance section until a sibling or excluded section',()=>{
 for(const [start,topic,end] of [
  ['## Acceptance criteria','### Fulfilment','## Future work'],
  ['h2. Done when','h3. Dispatch','h2. Follow up'],
  ['AC:','### Messaging','### Out of scope']
 ]){
  const text=[start,label,topic,'No receipts',end,'No returns'].join('\n');
  assert.deepEqual(split(text),[label,'No receipts']);
  assert.deepEqual(draftChecksFromTicket(text).ticketCriteria,['No receipts']);
 }
});
test('Jira numbered sentences retain a positive check and an independent prohibition',()=>{
 const text='# The form shows "Ready".\n# No payments';
 assert.deepEqual(split(text),['The form shows "Ready".','No payments']);
 assert.deepEqual(mapRequirementsToChecks(text,see).items.map(i=>i.status),['matched','needs_person']);
 assert.deepEqual(draftChecksFromTicket(text).ticketCriteria,['No payments']);
});
test('Empty placeholders cannot become AI draft criteria',()=>{
 for(const text of ['Nothing here','TBD','N/A','No description yet.']){
  assert.deepEqual(draftChecksFromTicket(text).ticketCriteria,[]);
  assert.deepEqual(split(text),[]);
 }
});
