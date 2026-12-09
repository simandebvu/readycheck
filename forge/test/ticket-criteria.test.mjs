import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {draftChecksFromTicket,criterionKind} from '../src/review/ticket-draft.mjs';
import {suggest,createReviewService,cleanNotCovered} from '../src/review/service.mjs';
import {criteriaIntro,CRITERION_BUTTON,CRITERION_DONE,CRITERION_FROM,CRITERIA_CUT,NOT_COVERED_TITLE,NOT_COVERED_NOTE,openCriteriaNote,openCriteriaHead,notCheckedLine,notCoveredOf,ticketStep} from '../src/execution/presentation.mjs';

const issue=description=>({id:'9',key:'SHOP-9',title:'Empty cart',description,status:'To Do'});
const plain=text=>draftChecksFromTicket(text).ticketCriteria;

test('a ticket with only plain criteria lists each one, and drafts no check from them',()=>{
 const d=suggest(issue('Opening the cart with nothing in it shows an empty-cart message.\nThe checkout button is disabled while the cart is empty.'));
 assert.deepEqual(d.ticketCriteria,['Opening the cart with nothing in it shows an empty-cart message.','The checkout button is disabled while the cart is empty.']);
 // The lines are still returned as written, as before; the panel never saves them as checks.
 assert.deepEqual(d.criteria,d.ticketCriteria);
});

test('quoted lines still draft as today; only the plain lines become criteria',()=>{
 const d=suggest(issue('The catalogue shows "3 products".\nRemoving the last item shows an empty-cart message.'));
 assert.deepEqual(d.criteria,['See "3 products".','Removing the last item shows an empty-cart message.']);
 assert.deepEqual(d.ticketCriteria,['Removing the last item shows an empty-cart message.']);
});

test('a ticket with no description has no criteria',()=>{
 assert.deepEqual(suggest(issue('')).ticketCriteria,[]);
 assert.deepEqual(plain(undefined),[]);
});

test('under an "Acceptance criteria" heading only that section counts',()=>{
 const text='Preview: https://shop-git-cart.vercel.app\nShoppers are confused by the empty cart.\nAcceptance criteria\nThe cart shows an empty-cart message.\nType a promo code and the total updates.\nNotes\nUse the new design tokens for the banner.';
 assert.deepEqual(plain(text),['The cart shows an empty-cart message.','Type a promo code and the total updates.']);
 assert.deepEqual(plain('## Acceptance criteria:\n- Cart page loads quickly\n- Shows a friendly message\nh3. Out of scope\nPayments are not changed.'),['Cart page loads quickly','Shows a friendly message']);
 assert.deepEqual(plain('Acceptance criteria: the cart shows a message when empty.'),['the cart shows a message when empty.']);
});

test('preview addresses, bare links, questions and user stories are not criteria',()=>{
 assert.deepEqual(plain('Preview: https://x.vercel.app/cart\nhttps://example.com/spec\nShould the message be red?\nAs a shopper I want a clear empty cart.\nThe empty cart shows a message.'),['The empty cart shows a message.']);
 // Without a heading, very short lines are headings or labels, not criteria.
 assert.deepEqual(plain('Cart\nEmpty state\nThe empty cart shows a message.'),['The empty cart shows a message.']);
});

test('criteria are de-duplicated and capped at twelve',()=>{
 assert.deepEqual(plain('The cart shows a message.\nThe cart shows a message.'),['The cart shows a message.']);
 const many=plain(Array.from({length:20},(_,i)=>`The page lists item number ${i}.`).join('\n'));
 assert.equal(many.length,12);assert.equal(many[11],'The page lists item number 11.');
 assert.equal(draftChecksFromTicket(Array.from({length:13},(_,i)=>`The page lists item number ${i}.`).join('\n')).ticketCriteriaCut,true);
 assert.equal(draftChecksFromTicket(Array.from({length:12},(_,i)=>`The page lists item number ${i}.`).join('\n')).ticketCriteriaCut,false);
 assert.equal(suggest(issue('The cart shows a message.')).ticketCriteriaCut,false);
});

test('a quoted line that gives no exact check stays a criterion, kept as written',()=>{
 assert.deepEqual(plain('"Sold out" is not shown for the mug.'),['"Sold out" is not shown for the mug.']);
});

test('the builder tab is guessed from fixed words in the criterion',()=>{
 for(const t of ['Opening the cart with nothing in it shows an empty-cart message.','Click Apply and the total updates.','Pressing Save keeps the change.','Selecting a size shows the price.','Adding a mug shows Cart (1).','Removing the last item empties the cart.','Tap the menu to see links.','Choose a colour and the photo changes.'])assert.equal(criterionKind(t),'CLICK_THEN_SEE',t);
 for(const t of ['Type a promo code and the total updates.','Entering a wrong code shows an error.','Fill in the email and see a welcome line.','Searching for mugs lists two products.','Select the box, type 10 and see the total.'])assert.equal(criterionKind(t),'FILL_THEN_SEE',t);
 for(const t of ['The empty cart shows a friendly message.','The address line is visible.','The banner lists store hours.',''])assert.equal(criterionKind(t),'SEE',t);
});

test('panel wording for plain criteria',()=>{
 assert.equal(criteriaIntro(3),'This ticket has 3 acceptance criteria in plain words. Turn each one into a check the browser can confirm.');
 assert.equal(criteriaIntro(1),'This ticket has 1 acceptance criterion in plain words. Turn each one into a check the browser can confirm.');
 assert.equal(CRITERION_BUTTON,'Make this a check');assert.equal(CRITERION_DONE,'Check added');assert.equal(CRITERION_FROM,'From the ticket:');
 assert.equal(openCriteriaNote(2),'2 criteria are not checks yet. They stay listed as not covered; you can still approve.');
 assert.equal(openCriteriaNote(1),'1 criterion is not a check yet. It stays listed as not covered; you can still approve.');
 assert.equal(openCriteriaHead(2),'2 criteria below are not checks yet.');assert.equal(openCriteriaHead(1),'1 criterion below is not a check yet.');
 assert.equal(CRITERIA_CUT,'Only the first 12 criteria are listed.');
 assert.equal(NOT_COVERED_TITLE,'Not covered by a check');assert.equal(NOT_COVERED_NOTE,'ReadyCheck will not check these. Approving is still allowed.');
 assert.equal(notCheckedLine(2),'2 ticket criteria were not checked.');assert.equal(notCheckedLine(1),'1 ticket criterion was not checked.');
});

function reviewFixture(){
 const data=new Map(),issue={id:'100',key:'SHOP-9',projectKey:'SHOP',title:'Empty cart',description:'Opening the cart with nothing in it shows an empty-cart message.\nThe empty cart keeps the header.',status:'QA'};
 const store={get:async k=>structuredClone(data.get(k)),set:async(k,v)=>{data.set(k,structuredClone(v));},delete:async k=>{data.delete(k);},deleteSecret:async()=>{},create:async(k,v)=>{if(data.has(k))throw Error('exists');data.set(k,structuredClone(v));}};
 return createReviewService({store,readIssue:async()=>structuredClone(issue),canEdit:async()=>true,clock:()=>'2026-12-09T09:00:00.000Z',executionMode:()=>'BROWSER_AGENT'});
}
test('criteria left open are saved beside the checks, never as checks or questions, and do not block approval',async()=>{
 const CHECK='From "Cart (0)", click "Cart", then see "Your cart is empty".',OPEN='The empty cart keeps the header.';
 const service=reviewFixture();let s=await service.load('100');
 s=await service.save('100',{revision:s.revision,sourceHash:s.sourceHash,draft:{criteria:[CHECK]},notCovered:[OPEN,' '+OPEN,'',42]},'acct-1');
 assert.equal(s.status,'DRAFT');assert.deepEqual(s.current.notCovered,[OPEN]);
 assert.deepEqual(s.current.mission.criteria,[CHECK]);assert.deepEqual(s.current.mission.questions,[]);
 assert.equal('notCovered' in s.current.mission,false);assert.deepEqual(notCoveredOf(s.current),[OPEN]);
 s=await service.approve('100',{revision:s.revision,sourceHash:s.sourceHash,version:s.current.mission.version,confirm:true},'acct-1');
 assert.equal(s.status,'APPROVED');assert.deepEqual(s.current.notCovered,[OPEN]);
 // Not part of the checks: the checks version matches a save of the same checks without the list.
 const other=reviewFixture();let o=await other.load('100');
 o=await other.save('100',{revision:o.revision,sourceHash:o.sourceHash,draft:{criteria:[CHECK]}},'acct-1');
 assert.equal(o.current.mission.version,s.current.mission.version);assert.equal('notCovered' in o.current,false);
 // Older saves have no list and read as none.
 assert.deepEqual(notCoveredOf(o.current),[]);assert.deepEqual(notCoveredOf(null),[]);
});
test('the chain chip is neutral "Ticket partly covered" while criteria are not covered',async()=>{
 assert.deepEqual(ticketStep({partly:true}),{text:'Ticket partly covered',cls:''});
 assert.deepEqual(ticketStep({partly:true,examples:true}),{text:'Example checks',cls:''});
 assert.deepEqual(ticketStep({partly:true,stale:true}),{text:'Ticket edited',cls:'is-warn'});
 assert.deepEqual(ticketStep({partly:false}),{text:'Ticket unchanged',cls:'is-ok'});
 const main=await readFile(new URL('../src/main.js',import.meta.url),'utf8');
 assert.match(main,/partly:notCoveredOf\(s\.current\)\.length>0/);
});
test('the saved list is cleaned and capped at twelve',()=>{
 assert.deepEqual(cleanNotCovered('x'),[]);assert.deepEqual(cleanNotCovered(['a',' a ','b',null]),['a','b']);
 assert.equal(cleanNotCovered(Array.from({length:20},(_,i)=>'c'+i)).length,12);
 assert.equal(cleanNotCovered(['x'.repeat(3000)])[0].length,2000);
});

test('the panel lists criteria with escaped text and saves the open ones beside the checks',async()=>{
 const main=await readFile(new URL('../src/main.js',import.meta.url),'utf8');
 assert.match(main,/<span class="rc-grow">\$\{esc\(c\.text\)\}<\/span>/);
 assert.match(main,/\$\{esc\(fromCriterion\.text\)\}/);
 assert.match(main,/ed\.kind=criterionKind\(c\.text\)/);
 assert.match(main,/const notCovered=openCriteria\(\)\.map\(c=>c\.text\);/);
 assert.match(main,/\.\.\.\(notCovered\.length\?\{notCovered\}:\{\}\)\}\);/);
 assert.doesNotMatch(main,/withOpenCriteria|Not a check yet/);
 // Listed in the saved card, the approved card and the result view, with escaped text.
 assert.match(main,/notCovered\.map\(t=>'<li>'\+esc\(t\)\+'<\/li>'\)/);
 assert.match(main,/<\/section>\$\{uncoveredHtml\(\)\}`;/);
 assert.match(main,/body=runBox\(\)\+agentHint\+uncoveredHtml\(\)\+viewChecks\(\);/);
 assert.match(main,/esc\(notCheckedLine\(notCovered\.length\)\)/);
 // Not shown when an agent suggested checks, and only for a ticket with nothing saved.
 assert.match(main,/const plain=unsaved&&!suggested&&Array\.isArray\(d\?\.ticketCriteria\)/);
 // The demo store button clears them.
 assert.match(main,/ed\.criteria=\[\];ed\.fromCriterion=null;for\(const c of SAMPLE_CRITERIA\)/);
});

test('quick draft: no heading and no intro line is offered as a check when the ticket has a criteria section',async()=>{
 const {draftChecksFromTicket}=await import('../src/review/ticket-draft.mjs');
 const d=draftChecksFromTicket('Test ticket for the preview.\nAcceptance criteria\nThe catalogue shows "3 products".\nThe cart count goes back to zero.');
 assert.deepEqual(d.criteria,['See "3 products".','The cart count goes back to zero.']);
 // Without a criteria section every non-heading line is still offered.
 assert.deepEqual(draftChecksFromTicket('Notes:\nShow the banner on load.').criteria,['Show the banner on load.']);
});
