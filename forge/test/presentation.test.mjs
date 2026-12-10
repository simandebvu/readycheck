import test from 'node:test';import assert from 'node:assert/strict';import {resultReason,executionLabel} from '../src/execution/presentation.mjs';
test('legacy integrity summary uses recorded failure evidence without mutating historical result',()=>{const r={verdict:'INCONCLUSIVE',reason:'Browser reset or pinned preview verification failed.',evidence:['Execution stopped: Gemini request failed or timed out; no automatic retry.']};const before=structuredClone(r);assert.match(resultReason(r),/What the run saved: Gemini request failed/);assert.match(resultReason(r),/saved summary/);assert.deepEqual(r,before);});
test('current results and legacy records without specific evidence retain their own reasons',()=>{assert.equal(resultReason({verdict:'INCONCLUSIVE',reason:'Approval changed',evidence:['Execution stopped: timeout']}),'Approval changed');assert.equal(resultReason({verdict:'INCONCLUSIVE',reason:'Browser reset or pinned preview verification failed.',evidence:[]}), 'Browser reset or pinned preview verification failed.');});

test('provider labels follow saved evidence without guessing unknown providers',()=>{assert.equal(executionLabel({mode:'BROWSER_AGENT',result:{provenance:'SONNET'}}),'Playwright + Sonnet');assert.equal(executionLabel({result:{provenance:'GEMINI'}}),'Playwright + Gemini');assert.equal(executionLabel({result:{provenance:'RECORDED_RESPONSES'}}),'Recorded browser replay');assert.equal(executionLabel({}),'Browser agent');assert.equal(executionLabel({mode:'SCRIPTED_BROWSER'}),'Scripted Playwright');});

import {canonicalCheck,builderProblem,friendlyCheck,ownWords,suggestionSentence,perCheckResults,checksVersion,resultLabel,durationText,BUILDER_KINDS} from '../src/execution/presentation.mjs';
import {evidenceRequirement} from '../../runner/agent/action-evidence.mjs';
test('the picker only offers and saves sentence forms the browser runner parses',()=>{
 assert.deepEqual(BUILDER_KINDS,['SEE','CLICK_THEN_SEE','FILL_THEN_SEE','CLICK_THEN_NO_LONGER_SEE','CLICK_THEN_STILL_SEE','FILL_THEN_NO_LONGER_SEE','FILL_THEN_STILL_SEE','URL_CONTAINS','CLICK_THEN_URL','NO_CONSOLE_ERRORS','NO_FAILED_REQUESTS']);
 const see=canonicalCheck('SEE',{text:' \u201C3 products\u201D '}),click=canonicalCheck('CLICK_THEN_SEE',{before:'3 products',control:'Available only',after:'2 products'});
 assert.equal(see,'See "3 products".');assert.equal(click,'From "3 products", click "Available only", then see "2 products".');
 assert.deepEqual(evidenceRequirement(see),{kind:'state',after:'3 products'});assert.equal(evidenceRequirement(click).control,'Available only');
 assert.equal(canonicalCheck('NOT_SEE',{text:'Error'}),'');assert.equal(canonicalCheck('SEE',{text:'say "hi"'}),'');
 assert.match(builderProblem('SEE',{text:'say "hi"'}),/quotation marks/);assert.match(builderProblem('CLICK_THEN_SEE',{before:'a',control:'',after:'c'}),/Enter the/);
});
test('display wording never changes what is saved, and own-words checks are flagged',()=>{
 assert.equal(friendlyCheck('See "Camp Mug".'),'The page shows \u201CCamp Mug\u201D');
 assert.equal(friendlyCheck('Show all three products'),'Show all three products');
 assert.equal(ownWords('Show all three products'),true);assert.equal(ownWords('Must not see "Error"'),true);
 assert.equal(ownWords('See "x".'),false);assert.equal(ownWords('From "a", fill "b" with "c", then see "d".'),false);
 assert.equal(suggestionSentence({kind:'SEE',text:'See "x".'}),'See "x".');assert.equal(suggestionSentence({kind:'SEE'}),'');assert.equal(suggestionSentence(null),'');
});
test('saved evidence lines are paired with checks only when every check has one',()=>{
 const criteria=['See "3 products".','From "3 products", click "Available only", then see "2 products".'];
 const rows=perCheckResults(criteria,['PASSED: '+criteria[0]+' [observation 0] 3 products','INCONCLUSIVE: '+criteria[1]+' [observation 1] 2 products [MISSING_COMPLETED_ACTION]']);
 assert.deepEqual(rows.map(r=>r.status),['PASSED','INCONCLUSIVE']);assert.match(rows[1].observation,/click was not completed/);
 assert.equal(perCheckResults(criteria,['Three products were visible.']),null);assert.equal(perCheckResults([],[]),null);
});
test('the version people see is the saved checks, not the approval entry',()=>{
 const h=[{type:'DRAFT_SAVED'},{type:'APPROVED'},{type:'DRAFT_SAVED'},{type:'APPROVED'},{type:'APPROVED'}];
 assert.deepEqual([1,2,3,4,5].map(n=>checksVersion(h,n)),[1,1,2,2,2]);assert.equal(checksVersion([],0),0);assert.equal(checksVersion(undefined,7),7);
 assert.equal(resultLabel('PASSED'),'Passed');assert.equal(resultLabel('BLOCKED'),'Blocked');assert.equal(durationText('2026-12-08T09:10:23Z','2026-12-08T09:12:00Z'),'1 min 37 s');
});
import {hasRunnerReady,agentPrompt} from '../src/execution/presentation.mjs';
import {createReviewService} from '../src/review/service.mjs';
import {parseSuggestedChecks} from '../src/review/check-shapes.mjs';
test('a draft counts as runner-ready only when a line is in a form the browser run confirms',()=>{
 assert.equal(hasRunnerReady(['Show all three products','The sold-out mug is greyed out.']),false);
 assert.equal(hasRunnerReady(['Must not see "Error".']),false);
 assert.equal(hasRunnerReady(['Show all three products','See "3 products".']),true);
 assert.equal(hasRunnerReady(['From "3 products", click "Available only", then see "2 products".']),true);
 assert.equal(hasRunnerReady([]),false);assert.equal(hasRunnerReady(undefined),false);assert.equal(hasRunnerReady(['',null,'  ']),false);
});
test('the prompt for a coding agent names the ticket, the tool and only forms the tool accepts',()=>{
 const p=agentPrompt('KAN-12');
 assert.equal(p,'Read Jira ticket KAN-12 with the ReadyCheck MCP tools, then use "Suggest ReadyCheck checks" to propose up to 12 checks for it. Use only text that is actually visible on the preview page: See "exact text". or From "text before", click "control", then see "text after". For typing into a field: From "text before", fill "field name" with "text to type", then see "text after". Do not approve or run anything.');
 assert.deepEqual(parseSuggestedChecks('See "exact text".\nFrom "text before", click "control", then see "text after".\nFrom "text before", fill "field name" with "text to type", then see "text after".').map(c=>c.kind),['SEE','CLICK_THEN_SEE','FILL_THEN_SEE']);
 assert.ok(p.length<=420,'the prompt stays short enough to read in the panel');
 assert.match(agentPrompt('<img src=x>'),/^Read Jira ticket this ticket with/);assert.match(agentPrompt(undefined),/ticket this ticket /);
});

import {resultDetail,orderResults,resultCounts,checkedByText,OWN_WORDS_TAG} from '../src/execution/presentation.mjs';
test('result rows are ordered failed, not confirmed, passed, and the headline counts all three',()=>{
 const C=['See "A".','See "B".','From "3 products", click "Available only", then see "2 products".','From "2 products", click "Clear filter", then see "3 products".','See "E".'];
 const rows=perCheckResults(C,[`PASSED: ${C[0]} [observation 0] A`,`PASSED: ${C[1]} [observation 0] B`,`FAILED: ${C[2]} [observation 1] 3 products`,`INCONCLUSIVE: ${C[3]} [observation 2] 3 products [STARTING_STATE_NOT_ESTABLISHED]`,`BLOCKED: ${C[4]} [observation 3] `]);
 assert.deepEqual(orderResults(rows).map(r=>r.status),['FAILED','BLOCKED','INCONCLUSIVE','PASSED','PASSED']);
 assert.deepEqual(orderResults(rows).filter(r=>r.status==='PASSED').map(r=>r.criterion),[C[0],C[1]],'order within a group is kept');
 assert.equal(resultCounts(rows),'1 failed, 1 blocked, 1 could not be confirmed, 2 passed');
 assert.equal(resultCounts(rows.filter(r=>r.status==='PASSED')),'2 passed');assert.equal(resultCounts([]),'');
 assert.equal(rows.length,5,'the input is not reordered');assert.equal(rows[0].status,'PASSED');
 // Expected against seen, from the check and the saved line only.
 assert.equal(resultDetail(rows[2]),'Expected \u201C2 products\u201D after clicking \u201CAvailable only\u201D. Saw \u201C3 products\u201D.');
 // An older saved code where the text seen is the expected text reads as "already shown" (display only).
 assert.equal(resultDetail(rows[3]),'Expected \u201C3 products\u201D after clicking \u201CClear filter\u201D. Saw \u201C3 products\u201D. The expected text was already on the page before the click, so the click did not change anything this check can show. Pick text that only appears after the click.');
 // Evidence with no observation text says so and invents nothing.
 assert.equal(resultDetail(rows[4]),'Expected \u201CE\u201D. No matching text was found.');
 // Own words: no expectation can be quoted, so only what was saved is shown.
 assert.equal(resultDetail({criterion:'Looks tidy',status:'INCONCLUSIVE',seen:'a tidy page',why:''}),'Saw \u201Ca tidy page\u201D.');
 const legacy=perCheckResults(['See "A".'],['FAIL: See "A".. Observed nothing like it'])[0];
 assert.equal(legacy.status,'FAILED');assert.equal(resultDetail(legacy),'Expected \u201CA\u201D. Saw nothing like it');
});
test('labels people read: not confirmed, the own-words tag, and who checked',()=>{
 assert.equal(resultLabel('INCONCLUSIVE'),'Not confirmed');assert.equal(resultLabel('SOMETHING_ELSE'),'Not confirmed');assert.equal(resultLabel('FAILED'),'Failed');
 assert.equal(OWN_WORDS_TAG,'No exact text \u2014 a browser run may not be able to confirm this');
 assert.equal(checkedByText({mode:'BROWSER_AGENT',result:{provenance:'SONNET'}}),'Checked by an automated browser (Playwright)');
 assert.equal(checkedByText({mode:'SCRIPTED_BROWSER'}),'Checked by an automated browser (Playwright)');
 assert.equal(checkedByText({result:{provenance:'RECORDED_RESPONSES'}}),'Replayed from a recorded browser run');
 assert.equal(checkedByText({}),'Checked by an automated browser');assert.equal(checkedByText(undefined),'Checked by an automated browser');
 for(const j of [{mode:'BROWSER_AGENT',result:{provenance:'SONNET'}},{result:{provenance:'GEMINI'}}])assert.doesNotMatch(checkedByText(j),/Sonnet|Gemini/);
});

import {approvalTooOld,agentTag,mergeAgentRows,runBlock,allowanceLine,nothingWasStarted,isDuplicateRun} from '../src/execution/presentation.mjs';
import {createCustomerAdmission} from '../src/customer/admission.mjs';
test('agent rows with no exact text come in unticked, and an agent "must not see" is not lost in a hidden ticket row',()=>{
 let id=10;const newId=()=>++id;
 // The ticket drafted one exact check and the same "must not see" line the agent suggests.
 const rows=[{id:1,text:'See "3 products".',keep:true,source:'ticket',agent:'',from:''},{id:2,text:'Must not see "Internal Server Error".',keep:true,source:'ticket',agent:'',from:'must not see "Internal Server Error"'}];
 const shown=mergeAgentRows(rows,['Must not see "Internal Server Error".','See "Camp Mug".','Looks tidy','See "3 products".','Must not see "Beta".'],'Claude Code',newId);
 assert.equal(shown,true);
 assert.deepEqual(rows.map(r=>[r.text,r.source,r.keep,Boolean(r.optional)]),[
  ['See "3 products".','ticket',true,false],                           // an exact ticket row is left alone
  ['Must not see "Internal Server Error".','agent',false,true],        // the ticket's twin becomes the agent's row
  ['See "Camp Mug".','agent',true,false],
  ['Looks tidy','agent',false,true],                                   // FREE_TEXT
  ['Must not see "Beta".','agent',false,true]                          // NOT_SEE
 ]);
 assert.equal(rows[1].hidden,false);assert.equal(rows[1].agent,'Claude Code');assert.equal(rows[1].id,2);
 // The panel hides ticket prose beside an agent's suggestions by source: no agent row matches that rule.
 assert.equal(rows.filter(r=>r.source==='ticket'&&ownWords(r.text)).length,0);
 // A row the person already saved or added is never taken over.
 const saved=[{id:1,text:'Must not see "x".',keep:true,source:'saved'}];
 assert.equal(mergeAgentRows(saved,['Must not see "x".'],'A',newId),false);assert.deepEqual(saved,[{id:1,text:'Must not see "x".',keep:true,source:'saved'}]);
 assert.equal(mergeAgentRows([],[],'A',newId),false);
});
test('an agent name is always shown as an agent name',()=>{
 assert.equal(agentTag('Jira admin'),'Suggested by agent: Jira admin');assert.equal(agentTag(' Claude Code '),'Suggested by agent: Claude Code');
 for(const none of [null,undefined,'','   ',7,{}])assert.equal(agentTag(none),'Suggested by an agent');
});
test('an approval is too old after 24 hours, or when its time cannot be trusted',()=>{
 const now=Date.parse('2026-12-08T09:00:00.000Z');
 assert.equal(approvalTooOld('2026-12-07T09:00:00.000Z',now),false);assert.equal(approvalTooOld('2026-12-07T08:59:59.999Z',now),true);
 assert.equal(approvalTooOld('2026-12-08T09:00:00.001Z',now),true);assert.equal(approvalTooOld(undefined,now),true);assert.equal(approvalTooOld('nonsense',now),true);
});
test('a disabled Run button gets one reason: site off, then setup, then allowance; setup is never "no runs left"',()=>{
 const on={limit:3,remaining:2,executionEnabled:true,period:'LIFETIME',scope:'INSTALLATION'},used={...on,remaining:0},off={...on,limit:0,remaining:0,executionEnabled:false};
 const runner={id:'runner',detail:'This project is not connected to the browser service yet.',next:'n'},qa={id:'status',detail:'The ticket is not in the status your project uses for QA.',next:'Move the ticket to “Ready for QA”.'};
 const CONNECT="Browser checks aren't connected for this project yet.";
 assert.equal(runBlock({customer:true,allowance:on,customerPath:true,setupBlockers:[]}),null);
 // Not connected: the same reason whether or not runs are left.
 for(const [customer,allowance] of [[true,on],[false,used]]){
  const b=runBlock({customer,allowance,customerPath:true,setupBlockers:[qa,runner],boardLink:true});
  assert.deepEqual(b,{kind:'connect',text:CONNECT,next:'A Jira admin can connect them.'});assert.doesNotMatch(b.text+b.next,/runs? left|used/i);
 }
 assert.match(runBlock({customer:true,allowance:on,customerPath:true,setupBlockers:[runner]}).next,/release board, in this project’s Apps menu\.$/);
 // Switched off for the site outranks setup.
 assert.deepEqual(runBlock({allowance:off,customerPath:true,setupBlockers:[runner]}),{kind:'paused',text:'Browser checks are switched off for this site. Your approved checks and saved results are kept.'});
 assert.equal(runBlock({allowance:null,customer:false}).kind,'paused');assert.equal(runBlock({allowance:null,customer:true}),null);
 // Another unfinished setup item is given in the backend's own words.
 assert.deepEqual(runBlock({customer:true,allowance:on,customerPath:true,setupBlockers:[qa]}),{kind:'setup',text:qa.detail,next:qa.next});
 // Setup rows from the older path do not disable the button.
 assert.equal(runBlock({customer:true,allowance:on,customerPath:false,setupBlockers:[runner]}),null);
 // Allowance.
 assert.deepEqual(runBlock({allowance:used,customerPath:true}),{kind:'used',text:'All 3 free runs on this site are used. Saved results stay available.'});
 assert.equal(runBlock({allowance:{...used,period:'UTC_MONTH',resetsAt:'2027-01-01T00:00:00.000Z'},dayText:()=>'Jan 1, 2027'}).text,'All 3 runs for this month are used. More are available on Jan 1, 2027 (UTC). Saved results stay available.');
 assert.match(runBlock({allowance:{...used,scope:'SUBSCRIPTION',period:'UTC_MONTH'}}).text,/^No runs are left this month on this site or on your shared subscription\./);
 assert.equal(runBlock({allowance:{...used,billingStatus:'PENDING'}}).kind,'billing');
 // The older GitHub Actions path keeps its own button.
 assert.equal(runBlock({judge:true,allowance:off}),null);
 for(const b of [runBlock({allowance:off}),runBlock({allowance:used}),runBlock({customer:true,allowance:on,customerPath:true,setupBlockers:[runner]})])assert.doesNotMatch(JSON.stringify(b),/spending limit/);
});
test('the allowance line comes from the real allowance fields',()=>{
 assert.equal(allowanceLine({customer:true,allowance:{limit:3,remaining:2,period:'LIFETIME'}}),'2 of 3 free runs left on this Jira site. Each run uses one, even if it is interrupted.');
 assert.equal(allowanceLine({customer:true,allowance:{limit:20,remaining:1,period:'UTC_MONTH'}}),'1 of 20 runs left this month on this Jira site. Each run uses one, even if it is interrupted.');
 assert.equal(allowanceLine({judge:true,execution:{enabled:true,remaining:1}}),'1 run left. Each run uses one, even if it is interrupted.');
 assert.equal(allowanceLine({}),'');assert.equal(allowanceLine({judge:true,execution:{enabled:false,remaining:4}}),'');
});
test('approving the same checks again keeps their fingerprint, and admission refuses a second run on the same build',async()=>{
 // What the panel says about "Approve again" rests on this: admission identifies a run by ticket, checks and build.
 const data=new Map(),secrets=new Map();let now=Date.parse('2026-12-08T09:00:00.000Z');
 const store={get:async k=>structuredClone(data.get(k)),set:async(k,v)=>{data.set(k,structuredClone(v));},create:async(k,v)=>{if(data.has(k))throw Error('exists');data.set(k,structuredClone(v));}};
 const issue={id:'100',key:'APP-1',projectKey:'APP',title:'T',description:'Shows "3 products".',status:'Ready for QA'};
 const review=createReviewService({store,readIssue:async()=>({...issue}),canEdit:async()=>true,executionMode:()=>'BROWSER_AGENT',clock:()=>new Date(now).toISOString()});
 const draft={criteria:['See "3 products".'],assumptions:[],questions:[]};
 const approve=async()=>{let s=await review.load('100');s=await review.save('100',{revision:s.revision,sourceHash:s.sourceHash,draft},'u');return review.approve('100',{revision:s.revision,sourceHash:s.sourceHash,version:s.current.mission.version,confirm:true},'u');};
 data.set('hosted-setup-v1:APP:1',{revision:1,operation:'CONNECT'});
 let sha='a'.repeat(40);
 const admission=createCustomerAdmission({store,secrets:{get:async k=>secrets.get(k),create:async(k,v)=>{secrets.set(k,v);}},review,projectConfig:{get:async()=>({defaultPreviewUrl:'https://app.vercel.app/',qaStatus:'Ready for QA'})},enabled:()=>true,runLimit:()=>5,remote:async()=>({id:'r'}),verifyTarget:async()=>({sha}),now:()=>now});
 const request=s=>admission.request('100',{confirm:true,revision:s.revision,version:s.current.mission.version,sourceHash:s.sourceHash,previewUrl:'https://app.vercel.app/'},'u');
 const first=await approve();
 assert.deepEqual(await request(first),{status:'QUEUED',id:'r'});
 now+=25*3600000;                                   // the approval expires
 await assert.rejects(request(first),/need a current approval/);
 const second=await approve();                      // "Approve again": the same checks, saved and approved again
 assert.equal(second.current.mission.version,first.current.mission.version,'identical checks keep the same fingerprint');
 assert.notEqual(second.revision,first.revision);
 const slotKey=[...data.keys()].find(k=>data.get(k)?.jobKind==='CUSTOMER'&&data.get(k).slot===1);
 data.set(slotKey+':result',{verdict:'PASSED',reason:'ok',evidence:['PASSED: See "3 products".']}); // the first run reported back
 let refusal;await request(second).catch(e=>{refusal=e;});
 assert.match(refusal.message,/duplicate run of these checks on this build/);
 assert.equal(isDuplicateRun(refusal.message),true);assert.equal(nothingWasStarted(refusal.message),true);
 assert.equal((await admission.allowance()).reserved,1,'the refused duplicate used no run');
 // A run that stopped before any check was tried may run again on the same build; one that tried a check may not.
 data.set(slotKey+':result',{verdict:'INCONCLUSIVE',reason:'x',evidence:['PASSED: See "3 products".','Execution stopped: later']});
 await assert.rejects(request(second),/duplicate run of these checks on this build/);
 data.set(slotKey+':result',{verdict:'INCONCLUSIVE',reason:'Global judge window expired.',evidence:['Execution stopped without a verified outcome.']});
 assert.deepEqual(await request(second),{status:'QUEUED',id:'r'});
 assert.equal((await admission.allowance()).reserved,2,'the retry is a new run and uses the allowance');
 await assert.rejects(request(second),/duplicate run of these checks on this build/,'the retry itself has no result yet, so it blocks');
 // A run that never reported back may run again once its time has run out, and not a moment before.
 now+=900000;await assert.rejects(request(second),/duplicate run of these checks on this build/,'still inside its time');
 now+=1;assert.deepEqual(await request(second),{status:'QUEUED',id:'r'});
 assert.equal((await admission.allowance()).reserved,3,'it is a new run and uses the allowance');
 sha='b'.repeat(40);                                // a new build on the preview
 assert.deepEqual(await request(second),{status:'QUEUED',id:'r'});
 assert.equal((await admission.allowance()).reserved,4);
 // Refusals given before anything is reserved, against failures after which a run may exist.
 for(const m of ['Browser checks are paused on this site. Nothing was started.','No runs are left on this Jira site. Nothing was started.','The saved preview address changed. Refresh, check the address and start the run again.','The approved checks changed, or the run was not confirmed. Refresh, read the approved checks and start the run again.'])assert.equal(nothingWasStarted(m),true,m);
 for(const m of ['Admission not confirmed. Refresh; do not automatically retry.','Approval or target changed',undefined])assert.equal(nothingWasStarted(m),false,String(m));
});

test('the picker writes the fill sentence the runner parses, with the same validation as the click type',()=>{
 const vals={before:' Total $80.00 ',field:'\u201CPromo code\u201D',value:'SAVE10',after:'Code ready: SAVE10'};
 const fill=canonicalCheck('FILL_THEN_SEE',vals);
 assert.equal(fill,'From "Total $80.00", fill "Promo code" with "SAVE10", then see "Code ready: SAVE10".');
 assert.equal(builderProblem('FILL_THEN_SEE',vals),'');
 assert.deepEqual(evidenceRequirement(fill),{kind:'transition',before:'Total $80.00',action:'fill',control:'Promo code',value:'SAVE10',after:'Code ready: SAVE10'});
 assert.equal(friendlyCheck(fill),'Starting from \u201CTotal $80.00\u201D, typing \u201CSAVE10\u201D into \u201CPromo code\u201D then shows \u201CCode ready: SAVE10\u201D');
 assert.equal(ownWords(fill),false);assert.equal(hasRunnerReady([fill]),true);
 for(const k of ['before','field','value','after']){
  assert.match(builderProblem('FILL_THEN_SEE',{...vals,[k]:' '}),/Enter the/,k);assert.equal(canonicalCheck('FILL_THEN_SEE',{...vals,[k]:''}),'',k);
  assert.match(builderProblem('FILL_THEN_SEE',{...vals,[k]:'say "hi"'}),/quotation marks/,k);assert.equal(canonicalCheck('FILL_THEN_SEE',{...vals,[k]:'say "hi"'}),'',k);
 }
 assert.match(builderProblem('FILL_THEN_SEE',{...vals,value:'x'.repeat(300)}),/at most 300/);
 // A field that looks like a password, card or secret field is refused in the picker too.
 const refusal='Remove this fill check. A run never types into a password, card, key, secret or token field.';
 for(const field of ['Password','Card number','API key']){assert.equal(builderProblem('FILL_THEN_SEE',{...vals,field}),refusal);assert.equal(canonicalCheck('FILL_THEN_SEE',{...vals,field}),'');}
 // The click type is unaffected by the extra boxes.
 assert.equal(canonicalCheck('CLICK_THEN_SEE',{...vals,control:'Apply'}),'From "Total $80.00", click "Apply", then see "Code ready: SAVE10".');
});
test('a fill check that did not pass is explained as typing, not clicking',()=>{
 const F='From "Total $80.00", fill "Promo code" with "SAVE10", then see "Code ready: SAVE10".',K='From "3 products", click "Available only", then see "2 products".';
 const rows=perCheckResults([F,K],[`INCONCLUSIVE: ${F} [observation 1] Total $80.00 [REQUIRED_ACTION_NOT_PERFORMED]`,`INCONCLUSIVE: ${K} [observation 2] 3 products [REQUIRED_ACTION_NOT_PERFORMED]`]);
 assert.equal(rows[0].why,'The typing this check asks for was not performed.');assert.equal(rows[1].why,'The click this check asks for was not performed.');
 assert.match(rows[0].observation,/^Saw \u201CTotal \$80\.00\u201D\. The typing this check/);
 assert.match(resultDetail(rows[0]),/Expected \u201CCode ready: SAVE10\u201D after typing into \u201CPromo code\u201D\./);
 const other=perCheckResults([F],[`INCONCLUSIVE: ${F} [observation 1] x [EXPECTED_RESULT_NOT_CITED]`]);assert.equal(other[0].why,'The expected text was not seen exactly as written.');
});

test('release board setup offers a connect button when the project is not connected',async()=>{
 const {readFile}=await import('node:fs/promises');
 const src=await readFile(new URL('../src/dashboard/app.js',import.meta.url),'utf8');
 assert.match(src,/id="connect-hosted"/);assert.match(src,/id="disconnect-hosted"/);
});

test('the release board uses no inline style attribute, which Jira would drop',async()=>{
 const src=await (await import('node:fs/promises')).readFile(new URL('../src/dashboard/app.js',import.meta.url),'utf8');
 assert.ok(!/style="/.test(src));
});

test('result rows lead with the action and the one fact that differs',async()=>{
 const {shortCheck,resultLine}=await import('../src/execution/presentation.mjs');
 const C='From "Total $80.00", click "Apply code", then see "Total $72.00".';
 assert.equal(shortCheck(C),'Clicking “Apply code” shows “Total $72.00”');
 assert.equal(shortCheck('From "Total $80.00", fill "Promo code" with "SAVE10", then see "Code ready: SAVE10".'),'Typing “SAVE10” into “Promo code” shows “Code ready: SAVE10”');
 assert.equal(shortCheck('See "Total $80.00".'),'The page shows “Total $80.00”');
 assert.equal(resultLine({criterion:C,seen:'Total $80.00',why:''}),'Expected “Total $72.00” · Saw “Total $80.00”');
 assert.equal(resultLine({criterion:C,seen:'',why:''}),'Expected “Total $72.00” · No matching text found');
});

test('browser steps come from the recorded actions and control names, and are empty without a record',async()=>{
 const {browserSteps}=await import('../src/execution/presentation.mjs');
 const result={observations:[{id:0,controls:[{id:'c0',name:'Add to cart: Field Backpack'}]},{id:1,controls:[{id:'c0',name:'Promo code'},{id:'c1',name:'Apply code'}]},{id:2,controls:[{id:'c4',name:'Apply code'}]},{id:3,controls:[]}],
  history:[{observation:0,action:'click',target:'c0',value:''},{observation:1,action:'fill',target:'c0',value:'SAVE10'},{observation:2,action:'click',target:'c4',value:''}]};
 assert.deepEqual(browserSteps(result),['Opened the preview page','Clicked “Add to cart: Field Backpack”','Typed “SAVE10” into “Promo code”','Clicked “Apply code”','Read the page 4 times, before and after each action']);
 assert.deepEqual(browserSteps({evidence:['x']}),[]);assert.deepEqual(browserSteps(undefined),[]);
 assert.equal(browserSteps({observations:[{id:0,controls:[]}],history:[{observation:0,action:'click',target:'c9'}]})[1],'Clicked a control');
});
test('an already-shown result has its own reason for clicks and typing',async()=>{
 const {perCheckResults}=await import('../src/execution/presentation.mjs');
 const click='From "3 products", click "Available only", then see "Rain Jacket".';
 const fill='From "Search", fill "Search" with "mug", then see "Camp Mug".';
 const rows=perCheckResults([click,fill],[`INCONCLUSIVE: ${click} [observation 1] Rain Jacket [RESULT_ALREADY_SHOWN]`,`INCONCLUSIVE: ${fill} [observation 1] Camp Mug [RESULT_ALREADY_SHOWN]`]);
 const text=JSON.stringify(rows);
 assert.match(text,/already on the page before the click/);assert.match(text,/already on the page before typing/);
});
