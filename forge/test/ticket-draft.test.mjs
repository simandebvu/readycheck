import test from 'node:test';
import assert from 'node:assert/strict';
import {draftChecksFromTicket} from '../src/review/ticket-draft.mjs';
import {suggest,createReviewService,checksVersionOf,checksVersions} from '../src/review/service.mjs';
import {classifyCheck} from '../src/review/check-shapes.mjs';
import {ownWords,resultSummary,checksVersion} from '../src/execution/presentation.mjs';
import {classifyIssueRow} from '../src/dashboard/service.mjs';
import {formatEvidenceComment} from '../src/review/live-check.mjs';
import {evidenceRequirement} from '../../runner/agent/action-evidence.mjs';
import {issueFingerprint} from '../../runner/integration/core.mjs';

const draft=text=>draftChecksFromTicket(text).criteria;
const FIELD_SUPPLY='The catalogue lists "Trail Backpack", "Camp Mug" and "Rain Jacket" with a count of "3 products".\nSelecting "Available only" hides the sold-out mug and shows "2 products".\n"Clear filter" restores all three.';

test('the Field Supply ticket drafts checks the browser run can confirm exactly',()=>{
 const issue={id:'1',key:'KAN-12',title:'Catalogue filter',description:FIELD_SUPPLY,status:'QA'};
 const d=suggest(issue);
 assert.deepEqual(d.criteria,[
  'See "Trail Backpack".','See "Camp Mug".','See "Rain Jacket".','See "3 products".',
  'From "3 products", click "Available only", then see "2 products".',
  '"Clear filter" restores all three.'
 ]);
 const lines=FIELD_SUPPLY.split('\n');
 assert.deepEqual(d.sources,[lines[0],lines[0],lines[0],lines[0],lines[1],lines[2]]);
 // Every drafted check is in a form the runner parses, so none is tagged as own words.
 for(const c of d.criteria.slice(0,5)){assert.ok(evidenceRequirement(c),c);assert.equal(ownWords(c),false,c);}
 assert.equal(ownWords(d.criteria[5]),true);
 assert.deepEqual(evidenceRequirement(d.criteria[4]),{kind:'transition',before:'3 products',action:'click',control:'Available only',value:'',after:'2 products'});
 assert.deepEqual(Object.keys(d).sort(),['assumptions','criteria','method','questions','sourceHash','sources','ticketCriteria','ticketCriteriaCut']);
 assert.deepEqual(d.ticketCriteria,[lines[2]]);
 assert.equal(d.sourceHash,issueFingerprint(issue));assert.deepEqual(d.questions,[]);assert.deepEqual(d.assumptions,[]);
 assert.match(d.method,/quoted text in the ticket, without AI/);
 assert.deepEqual(suggest(issue),d,'deterministic');
});
test('a line with quoted text and no action becomes one See check per quoted string',()=>{
 assert.deepEqual(draft('The header shows "Field Supply" and "Pack for your next adventure."'),['See "Field Supply".','See "Pack for your next adventure.".']);
 assert.deepEqual(draft('"Camp Mug"'),['See "Camp Mug".']);
 assert.deepEqual(draft('- Lists "A"\n2) Lists "B"\n* Lists "C"\n• Lists "D"'),['See "A".','See "B".','See "C".','See "D".']);
});
test('curly quotes, guillemets and invisible marks are read like straight quotes',()=>{
 assert.deepEqual(draft('The count reads “3 products”.'),['See "3 products".']);
 assert.deepEqual(draft('Shows «Camp Mug» and „Rain Jacket”'),['See "Camp Mug".','See "Rain Jacket".']);
 assert.deepEqual(draft('Shows "Camp​ Mug"'),['See "Camp Mug".']);
 assert.deepEqual(draft('The count reads “3 products”.\nClicking “Available only” shows “2 products”.'),['See "3 products".','From "3 products", click "Available only", then see "2 products".']);
});
test('a click line gets a starting text only when a line stated the same label, with another number, on the initial page',()=>{
 assert.deepEqual(draft('Shows "3 products".\nClicking "Available only" shows "2 products".'),
  ['See "3 products".','From "3 products", click "Available only", then see "2 products".']);
 for(const verb of ['Click','Clicks','Clicking on','Select','Selecting','Press','Pressing','Choose','Choosing','Tap','Tapping on the'])
  assert.deepEqual(draft(`Lists "5 items".\n${verb} "Next" shows "6 items".`),['See "5 items".','From "5 items", click "Next", then see "6 items".'],verb);
 assert.deepEqual(draft('Lists "5 items".\nWhen the user clicks the link "Next", the list updates to "6 items".'),['See "5 items".','From "5 items", click "Next", then see "6 items".']);
});
test('a starting text is never carried forward from an earlier click line',()=>{
 // "2 products" is only known as the result of the first click, so the second click line stays as written.
 const second='Pressing the button "Clear filter" then shows "3 products".';
 assert.deepEqual(draft('Shows "3 products".\nClicking "Available only" shows "2 products".\n'+second),
  ['See "3 products".','From "3 products", click "Available only", then see "2 products".',second]);
 // The initial value is not reused either once a click has changed that label.
 const third='Clicking "Sort" shows "5 products".';
 assert.deepEqual(draft('Shows "3 products".\nClicking "Available only" shows "2 products".\n'+third),
  ['See "3 products".','From "3 products", click "Available only", then see "2 products".',third]);
 // The same holds after a line already written in the exact click form, and after a click line kept as prose.
 assert.deepEqual(draft('see "3 products"\nfrom "3 products" click "Available only" then see "2 products"\nPress "Clear filter" and see "3 products".'),
  ['See "3 products".','From "3 products", click "Available only", then see "2 products".','Press "Clear filter" and see "3 products".']);
 const two='Clicking "A" then clicking "B" shows "2 products".';
 assert.deepEqual(draft('Shows "3 products".\n'+two+'\n'+third),['See "3 products".',two,third]);
 // A label first named by a click and only later stated is not an initial-page value.
 assert.deepEqual(draft('Clicking "A" shows "2 items".\nClicking "B" shows "3 items".'),['Clicking "A" shows "2 items".','Clicking "B" shows "3 items".']);
});
test('a click line without a confident starting text is kept as written, never reduced to a plain See',()=>{
 for(const [ticket,expected] of [
  // Nothing stated before.
  ['Clicking "Save" shows "Saved".',['Clicking "Save" shows "Saved".']],
  // The earlier label has no number to tell the two states apart.
  ['Shows "Draft".\nClicking "Publish" shows "Published".',['See "Draft".','Clicking "Publish" shows "Published".']],
  // Two different numbers for the same label were stated, so the starting one is unknown.
  ['Shows "3 items" and "5 items".\nClicking "More" shows "6 items".',['See "3 items".','See "5 items".','Clicking "More" shows "6 items".']],
  // The outcome is what was already on the page. The click line is not lost by de-duplication against the See.
  ['Shows "3 products".\nClicking "Refresh" shows "3 products".',['See "3 products".','Clicking "Refresh" shows "3 products".']],
  ['Clicking "Refresh" shows "3 products".\nShows "3 products".',['See "3 products".','Clicking "Refresh" shows "3 products".']]
 ])assert.deepEqual(draft(ticket),expected,ticket);
 assert.equal(ownWords('Clicking "Save" shows "Saved".'),true);
});
test('a line with a negation, or that describes a change or a fix, never becomes a check',()=>{
 for(const line of [
  'Users must not be able to see "Admin"',
  '"Sold out" must be hidden',
  'Fix the bug where "Internal Server Error" is shown',
  'Stop showing "Beta"',
  '"Beta" label to be dropped',
  'Replace "Buy" with "Add to cart"',
  'Rename "Buy" to "Purchase"',
  'Change the label from "Buy" to "Purchase"',
  'Previously it showed "3 products"; now show "4 products"',
  'The banner no longer shows "Beta".',
  'There should be no more "Loading" text, only "Ready".',
  'The page used to show "Old price".',
  'Remove "Beta" so the header shows "Field Supply".',
  '"Camp Mug" is gone and "Rain Jacket" is shown.',
  'The total wrongly shows "0 items".',
  'The count incorrectly reads "3 products".',
  'The "Save" button is broken and shows "Error".',
  'There is an error where the page shows "undefined".',
  'When the user clicks the link "Next", the list changes to "6 items".',
  'It doesn’t show "Sold out".'
 ]){
  assert.deepEqual(draft(line),[line],line);
  assert.deepEqual(draft('Shows "3 products".\n'+line),['See "3 products".',line],line);
  assert.equal(ownWords(line),true,line);
 }
 // The stop words are looked for outside the quoted text only.
 assert.deepEqual(draft('Shows "Not found" and "Fix later".'),['See "Not found".','See "Fix later".']);
 // A line already written in the exact "Must not see" form is still read as that form.
 assert.deepEqual(draft('must not see "Error"'),['Must not see "Error".']);
});
test('lines that cannot be read with confidence are kept exactly as written',()=>{
 for(const line of [
  'Show three products.',                                  // no quoted text
  'The page does not show "Internal Server Error".',       // negation before
  'The page never displays "Sold out".',
  '"Camp Mug" is not shown.',                              // negation after
  '"Sold out" isn\'t visible',
  '"Camp Mug" disappears.',
  'The list hides "Camp Mug" and shows "Rain Jacket".',    // one quoted string is negated
  'Shows "Rain Jacket" instead of "Camp Mug".',
  'Shows "2 products" without "Camp Mug".',
  'Does the page show "3 products"?',                      // a question
  'Click "Delete".',                                       // an action with no outcome
  'Users can select "A" or "B".',                          // no outcome word
  'Clicking "A" then clicking "B" shows "C".',             // two actions
  'Clicking "A" shows "B" and "C".',                       // two outcomes
  'After a click, "Saved" appears next to "Save".',        // action without its control
  'A 13" laptop and a 15" laptop.',                        // inch marks, not quoted labels
  'The label is 5" wide.',                                 // unbalanced
  'Shows "" somewhere.'                                    // empty quoted text
 ]){
  assert.deepEqual(draft(line),[line],line);
  assert.equal(ownWords(line),true,line);
 }
 assert.deepEqual(draft('Shows "'+'x'.repeat(201)+'".'),['Shows "'+'x'.repeat(201)+'".']);
});
test('a state such as "is selected" is not treated as an action',()=>{
 assert.deepEqual(draft('"All products" is selected and shows "3 products".'),['See "All products".','See "3 products".']);
});
test('lines already in an exact form are kept in their strict spelling and never reinterpreted',()=>{
 assert.deepEqual(draft('see "3 products"\nfrom "3 products" click "Available only" then see "2 products"'),
  ['See "3 products".','From "3 products", click "Available only", then see "2 products".']);
 const kept=['Title contains "Field Supply"','HTTP 200','Has button "Available only"','From "a", fill "Name" with "Ada", then see "Hello Ada".'];
 assert.deepEqual(draft(kept.join('\n')),kept);
 assert.deepEqual(draft('must not see "Error"'),['Must not see "Error".']);
 assert.equal(classifyCheck(kept[3]),'FILL_THEN_SEE');
});
test('drafted checks are de-duplicated and capped at twelve, with sources kept in step',()=>{
 assert.deepEqual(draft('Shows "A".\nLists "A" and "B".\nShows "B".'),['See "A".','See "B".']);
 const many=draftChecksFromTicket(Array.from({length:20},(_,i)=>`Shows "Item ${i}".`).join('\n'));
 assert.equal(many.criteria.length,12);assert.equal(many.sources.length,12);
 assert.equal(many.criteria[11],'See "Item 11".');assert.equal(many.sources[11],'Shows "Item 11".');
 const mixed=draftChecksFromTicket('Heading\nShows "A" and "B".');
 // Exact checks first, then lines kept as prose.
 assert.deepEqual(mixed,{criteria:['See "A".','See "B".','Heading'],sources:['Shows "A" and "B".','Shows "A" and "B".','Heading'],ticketCriteria:[],ticketCriteriaCut:false});
 // The cap is applied after that ordering, so prose cannot crowd out an exact check.
 const crowded=draftChecksFromTicket([...Array.from({length:11},(_,i)=>`Prose line ${i}.`),'Shows "A".','Shows "B".','Clicking "Go" shows "Done".'].join('\n'));
 assert.equal(crowded.criteria.length,12);assert.deepEqual(crowded.criteria.slice(0,3),['See "A".','See "B".','Prose line 0.']);
 assert.deepEqual(crowded.sources.slice(0,3),['Shows "A".','Shows "B".','Prose line 0.']);assert.equal(crowded.criteria[11],'Prose line 9.');
 assert.deepEqual(draftChecksFromTicket(''),{criteria:[],sources:[],ticketCriteria:[],ticketCriteriaCut:false});assert.deepEqual(draftChecksFromTicket(null),{criteria:[],sources:[],ticketCriteria:[],ticketCriteriaCut:false});
 assert.equal(draft('x'.repeat(3000))[0].length,2000);
});
test('quoted text is only ever data inside a fixed sentence',()=>{
 const out=draft('Shows "<img src=x onerror=alert(1)>" and "See \'x\'".');
 assert.deepEqual(out,['See "<img src=x onerror=alert(1)>".','See "See \'x\'".']);
 assert.deepEqual(draft('Shows "line break".'),['Shows "line','break".']);
});
test('an empty ticket still asks what should be seen and invents nothing',()=>{
 const d=suggest({id:'1',key:'K-1',title:'T',description:'  ',status:'QA'});
 assert.deepEqual(d.criteria,[]);assert.deepEqual(d.sources,[]);assert.equal(d.questions.length,1);
});

// ---- Version numbers ----
const H=['DRAFT_SAVED','APPROVED','DRAFT_SAVED','APPROVED','APPROVED','DRAFT_SAVED'].map(type=>({type}));
test('the version is the number of saves up to and including the entry, so it never skips',()=>{
 assert.deepEqual([1,2,3,4,5,6].map(n=>checksVersionOf(H,n)),[1,1,2,2,2,3]);
 assert.deepEqual(checksVersions(H),[1,1,2,2,2,3]);
 assert.equal(checksVersionOf(H),3);assert.equal(checksVersionOf(H,0),0);assert.equal(checksVersionOf(H,99),3);assert.equal(checksVersionOf(H,-4),0);
 assert.equal(checksVersionOf([]),0);assert.equal(checksVersionOf(undefined,3),0);assert.deepEqual(checksVersions(undefined),[]);
 // The panel helper uses the same rule and shows the given number when it has no history.
 assert.deepEqual([1,2,3,4].map(n=>checksVersion(H,n)),[1,1,2,2]);assert.equal(checksVersion([],4),4);
});
test('load, save and approve report checksVersion while revision stays the concurrency token',async()=>{
 const data=new Map(),issue={id:'100',key:'TEST-1',title:'Catalogue',description:'Shows "3 products".',status:'QA'};
 const service=createReviewService({store:{get:async k=>structuredClone(data.get(k)),create:async(k,v)=>{if(data.has(k))throw Error('exists');data.set(k,structuredClone(v));}},readIssue:async()=>({...issue}),canEdit:async()=>true,clock:()=>'2026-12-08T09:00:00.000Z'});
 let s=await service.load('100');
 assert.equal(s.revision,0);assert.equal(s.checksVersion,0);assert.deepEqual(s.checksVersions,[]);
 const seen=[];
 for(const step of ['save','approve','save','approve']){
  s=step==='save'
   ?await service.save('100',{revision:s.revision,sourceHash:s.sourceHash,draft:{criteria:['See "3 products".'],assumptions:[],questions:[]}},'u')
   :await service.approve('100',{revision:s.revision,sourceHash:s.sourceHash,version:s.current.mission.version,confirm:true},'u');
  seen.push([s.revision,s.checksVersion,s.status]);
 }
 assert.deepEqual(seen,[[1,1,'DRAFT'],[2,1,'APPROVED'],[3,2,'DRAFT'],[4,2,'APPROVED']]);
 assert.deepEqual(s.checksVersions,[1,1,2,2]);
 // The raw revision is still what a write must present.
 await assert.rejects(service.save('100',{revision:s.checksVersion,sourceHash:s.sourceHash,draft:{criteria:['x'],assumptions:[],questions:[]}},'u'),/Another reviewer changed/);
 // Stored history entries are not given a new field.
 assert.equal('checksVersion' in s.history[0],false);
});
test('release board rows carry the same number and keep the raw revision',()=>{
 const issue={id:'1',key:'K-1',title:'T',status:'QA'},mission={version:'v',criteria:['See "x".'],sourceHash:issueFingerprint({id:'1',key:'K-1',title:'T',status:'QA'})};
 const history=[{type:'DRAFT_SAVED',mission},{type:'APPROVED',mission},{type:'DRAFT_SAVED',mission},{type:'APPROVED',mission}];
 const row=classifyIssueRow({issue,reviewState:{status:'APPROVED',revision:4,checksVersion:2,current:history[3],history}});
 assert.equal(row.checksVersion,2);assert.equal(row.revision,4);
 // An older caller that passes no checksVersion still gets the same rule from the history.
 assert.equal(classifyIssueRow({issue,reviewState:{status:'APPROVED',revision:4,current:history[3],history}}).checksVersion,2);
 assert.equal(classifyIssueRow({issue,reviewState:{status:'EMPTY',revision:0,current:null,history:[]}}).checksVersion,0);
});
test('the Jira comment for a quick page check names the version people see',()=>{
 const record={verdict:'PASSED',summary:'s',previewUrl:'https://x.vercel.app/',httpStatus:200,elapsedMs:5,approvalRevision:4,checksVersion:2,missionVersion:'a'.repeat(64),contentSha256:'b'.repeat(64),criteriaResults:[]};
 assert.match(JSON.stringify(formatEvidenceComment(record)),/Approved version: 2 /);
 const {checksVersion:_,...older}=record;
 assert.match(JSON.stringify(formatEvidenceComment(older)),/Approved version: 4 /);
});

// ---- Run summaries ----
test('a saved run summary is shown in plain words and anything else is shown as saved',()=>{
 assert.equal(resultSummary('PASSED: 6/6 criteria verified; 0 failed, 0 blocked, 0 inconclusive.'),'6 of 6 checks passed');
 assert.equal(resultSummary('FAILED: 2/3 criteria verified; 1 failed, 0 blocked, 0 inconclusive.'),'2 of 3 checks passed, 1 failed');
 assert.equal(resultSummary('FAILED: 4/6 criteria verified; 1 failed, 0 blocked, 1 inconclusive.'),'4 of 6 checks passed, 1 failed, 1 could not be confirmed');
 assert.equal(resultSummary('BLOCKED: 0/2 criteria verified; 0 failed, 2 blocked, 0 inconclusive.'),'0 of 2 checks passed, 2 blocked');
 assert.equal(resultSummary('PASSED: 1/1 criteria verified; 0 failed, 0 blocked, 0 inconclusive.'),'1 of 1 check passed');
 for(const raw of ['The Available only filter did not meet the acceptance criteria.','PASSED: 6/6 criteria verified','PASSED: 6/6 criteria verified; 0 failed, 0 blocked, 0 inconclusive. Extra',''])assert.equal(resultSummary(raw),raw);
 assert.equal(resultSummary(undefined),'');assert.equal(resultSummary(null),'');
});
