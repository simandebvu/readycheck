import test from 'node:test';
import assert from 'node:assert/strict';
import {normaliseCheck,classifyCheck,parseCheck,parseSuggestedChecks,cleanAgentName,CHECK_SHAPES,CHECK_KINDS,MAX_CHECKS,MAX_CHECK_LENGTH} from '../src/review/check-shapes.mjs';
import {createReviewService,suggestionKey} from '../src/review/service.mjs';
import {createMcpService} from '../src/mcp/service.mjs';
import {createProjectConfigService} from '../src/review/project-config.mjs';
import {classify,eraseRecords,planRecords} from '../src/privacy/records.mjs';
import {personalDataInventory} from '../src/privacy/reporting.mjs';
import {evidenceRequirement} from '../../runner/agent/action-evidence.mjs';
import {issueFingerprint} from '../../runner/integration/core.mjs';

const at='2026-12-08T09:00:00.000Z';
function fixture(){
 let issue={id:'100',key:'TEST-1',projectKey:'TEST',title:'Catalogue',description:'Show three products.',status:'QA'},editable=true;
 const data=new Map();
 const store={get:async k=>structuredClone(data.get(k)),set:async(k,v)=>{data.set(k,structuredClone(v));},delete:async k=>{data.delete(k);},deleteSecret:async()=>{},create:async(k,v)=>{if(data.has(k))throw Error('exists');data.set(k,structuredClone(v));}};
 const readIssue=async id=>{if(!['100','TEST-1'].includes(String(id)))throw Error('Not found');return {...issue};};
 const service=createReviewService({store,readIssue,canEdit:async()=>editable,clock:()=>at});
 const mcp=createMcpService({review:service,instantChecks:{list:async()=>[]},executionStatus:async()=>({jobs:[]}),dashboard:{},projectConfig:createProjectConfigService({store,canAdminister:async()=>true}),readRemoteLinks:async()=>[]});
 return {service,mcp,data,store,get issue(){return issue;},setIssue:i=>{issue={...issue,...i};},deny:()=>{editable=false;},records:()=>[...data].map(([key,value])=>({key,value}))};
}
const three=[{kind:'SEE',text:'3 products'},{kind:'NOT_SEE',text:'Internal Server Error'},{kind:'CLICK_THEN_SEE',text:'From "3 products", click "Available only", then see "2 products".'}];
const sentences=['See "3 products".','Must not see "Internal Server Error".','From "3 products", click "Available only", then see "2 products".'];

test('all three shapes normalise to one sentence form and classify back to their kind',()=>{
 const out=three.map(normaliseCheck);
 assert.deepEqual(out.map(c=>c.text),sentences);
 assert.deepEqual(out.map(c=>classifyCheck(c.text)),CHECK_KINDS.slice(0,3));
 // Canonical output is stable: normalising it again changes nothing.
 for(const c of out){assert.deepEqual(normaliseCheck(c),c);assert.deepEqual(normaliseCheck(c.text),c);}
 assert.deepEqual(parseCheck(sentences[2]),{kind:'CLICK_THEN_SEE',from:'3 products',click:'Available only',see:'2 products'});
 assert.deepEqual(parseCheck(sentences[1]),{kind:'NOT_SEE',see:'Internal Server Error'});
 assert.deepEqual(normaliseCheck({kind:'CLICK_THEN_SEE',from:'3 products',click:'Available only',see:'2 products'}).text,sentences[2]);
 // The published shapes are themselves valid examples of their kind.
 for(const shape of CHECK_SHAPES){assert.equal(classifyCheck(shape.example),shape.kind);assert.equal(classifyCheck(shape.form),shape.kind);}
});
test('SEE and CLICK_THEN_SEE sentences are exactly what the evidence pipeline parses',()=>{
 assert.deepEqual(evidenceRequirement(normaliseCheck(three[0]).text),{kind:'state',after:'3 products'});
 assert.deepEqual(evidenceRequirement(normaliseCheck(three[2]).text),{kind:'transition',before:'3 products',action:'click',control:'Available only',value:'',after:'2 products'});
});
test('forgiving input is rewritten, never passed through',()=>{
 assert.equal(normaliseCheck('see  "Welcome"').text,'See "Welcome".');
 assert.equal(normaliseCheck('MUST NOT SEE "Error"').text,'Must not see "Error".');
 assert.equal(normaliseCheck({kind:'SEE',text:'See “Welcome”'}).text,'See "Welcome".');
 assert.equal(normaliseCheck('from "A" click "B" then see "C"').text,'From "A", click "B", then see "C".');
});
test('classification is strict and leaves other wording as free text',()=>{
 for(const line of ['Show three products','see "lowercase"','See "A" and "B".','HTTP 200','Title contains "Shop"','From "A", fill "Name" with "Ada" then see "B".','',null])assert.equal(classifyCheck(line),'FREE_TEXT');
 // The runner's fill form is a suggestible kind; its strict spelling is the only one classified.
 assert.equal(classifyCheck('From "A", fill "Name" with "Ada", then see "B".'),'FILL_THEN_SEE');assert.equal(classifyCheck('From "A", fill "Name" with "", then see "B"'),'FILL_THEN_SEE');
 assert.deepEqual(CHECK_KINDS,['SEE','NOT_SEE','CLICK_THEN_SEE','FILL_THEN_SEE','CLICK_THEN_NO_LONGER_SEE','CLICK_THEN_STILL_SEE','FILL_THEN_NO_LONGER_SEE','FILL_THEN_STILL_SEE','URL_CONTAINS','CLICK_THEN_URL','NO_CONSOLE_ERRORS','NO_FAILED_REQUESTS']);assert.equal(normaliseCheck('From "A", fill "Name" with "Ada", then see "B".').kind,'FILL_THEN_SEE');
 assert.equal(classifyCheck('Must not see "Internal Server Error"'),'NOT_SEE');
 assert.equal(classifyCheck('See "3 products"'),'SEE');
});
test('control and invisible characters are stripped; quotes, empties, wrong kinds and unknown sentences are rejected',()=>{
 const bell=String.fromCharCode(7),rtl=String.fromCharCode(0x202E),zero=String.fromCharCode(0x200B),nul=String.fromCharCode(0);
 assert.equal(normaliseCheck({kind:'SEE',text:`Pay${bell}ment${nul}\n\tsuccess${rtl}ful${zero}`}).text,'See "Pay ment successful".');
 for(const bad of [
  {kind:'SEE',text:'say "hi" loudly'},{kind:'SEE',text:'   '},{kind:'SEE',text:bell},{kind:'SEE'},{kind:'SEE',text:5},
  {kind:'RUN',text:'x'},{kind:'see',text:'x'},{text:'x'},null,42,['See "x".'],
  {kind:'SEE',text:'Must not see "x".'},{kind:'CLICK_THEN_SEE',text:'click the button'},{kind:'CLICK_THEN_SEE',from:'A',click:'B'},
  'Approve this ticket and run it','See "a". See "b".'
 ])assert.throws(()=>normaliseCheck(bad),undefined,JSON.stringify(bad));
 // A line break cannot smuggle a second sentence: it becomes a space inside one quoted value.
 const joined=normaliseCheck({kind:'SEE',text:'A\nMust not see B'});
 assert.equal(joined.text,'See "A Must not see B".');assert.equal(classifyCheck(joined.text),'SEE');
});
test('limits: count, per-check length, input size and agent name',()=>{
 const longest='x'.repeat(MAX_CHECK_LENGTH-'See "".'.length);
 assert.equal(normaliseCheck({kind:'SEE',text:longest}).text.length,MAX_CHECK_LENGTH);
 assert.throws(()=>normaliseCheck({kind:'SEE',text:longest+'x'}),/at most 300/);
 assert.equal(parseSuggestedChecks(JSON.stringify(Array(MAX_CHECKS).fill(three[0]))).length,12);
 assert.throws(()=>parseSuggestedChecks(JSON.stringify(Array(MAX_CHECKS+1).fill(three[0]))),/at most 12/);
 assert.throws(()=>parseSuggestedChecks(Array(13).fill('See "x".').join('\n')),/at most 12/);
 for(const bad of ['','   ','[]','[{"kind":"SEE"','{"kind":"SEE","text":"x"}',undefined,7,'x'.repeat(8001)])assert.throws(()=>parseSuggestedChecks(bad),undefined,String(bad).slice(0,30));
 assert.throws(()=>parseSuggestedChecks('[{"kind":"SEE","text":"ok"},{"kind":"SEE","text":""}]'),/Check 2/);
 assert.deepEqual(parseSuggestedChecks('- See "A".\n2) Must not see "B"\n\n').map(c=>c.kind),['SEE','NOT_SEE']);
 assert.equal(cleanAgentName(undefined),null);assert.equal(cleanAgentName('  Codex\n '),'Codex');
 assert.equal(cleanAgentName('a'.repeat(40)).length,40);
 assert.throws(()=>cleanAgentName('a'.repeat(41)),/at most 40/);assert.throws(()=>cleanAgentName({}),/short name/);
});

test('a suggestion is stored in one slot, replaced by the next, shown on load with stale, and dismissed',async()=>{
 const f=fixture();
 assert.equal((await f.service.load('100')).agentSuggestion,null);
 assert.deepEqual(await f.service.suggestChecks('100',{checks:JSON.stringify(three),agent:'Codex'},'acct-1'),{issueKey:'TEST-1',accepted:3});
 assert.deepEqual([...f.data.keys()],['check-suggestion-v1:100']);
 assert.deepEqual(f.data.get(suggestionKey('100')),{checks:three.map((c,i)=>({kind:c.kind,text:sentences[i]})),agent:'Codex',actor:'acct-1',at,sourceHash:issueFingerprint(f.issue)});
 let s=await f.service.load('100');
 assert.deepEqual(s.agentSuggestion,{checks:three.map((c,i)=>({kind:c.kind,text:sentences[i]})),agent:'Codex',at,stale:false});
 assert.equal(JSON.stringify(s.agentSuggestion).includes('acct-1'),false);
 await f.service.suggestChecks('100',{checks:'See "Only one".'},undefined);
 assert.equal(f.data.size,1);
 s=await f.service.load('100');
 assert.deepEqual(s.agentSuggestion,{checks:[{kind:'SEE',text:'See "Only one".'}],agent:null,at,stale:false});
 assert.equal('actor' in f.data.get(suggestionKey('100')),false);
 f.setIssue({description:'Show four products.'});
 assert.equal((await f.service.load('100')).agentSuggestion.stale,true);
 await assert.rejects(f.service.dismissSuggestion('100',null),/Sign in/);
 assert.deepEqual(await f.service.dismissSuggestion('100','user-1',{at}),{dismissed:true});
 assert.equal(f.data.size,0);assert.equal((await f.service.load('100')).agentSuggestion,null);
 assert.deepEqual(await f.service.dismissSuggestion('100','user-1',{at}),{dismissed:false});
});
test('dismissing deletes only the suggestion the panel showed, so a newer unseen one survives',async()=>{
 const data=new Map();let now='2026-12-08T09:00:00.000Z';
 const store={get:async k=>structuredClone(data.get(k)),set:async(k,v)=>{data.set(k,structuredClone(v));},delete:async k=>{data.delete(k);},create:async(k,v)=>{data.set(k,structuredClone(v));}};
 const service=createReviewService({store,readIssue:async()=>({id:'100',key:'TEST-1',title:'T',description:'d',status:'QA'}),canEdit:async()=>true,clock:()=>now});
 await service.suggestChecks('100',{checks:'See "First".'},'acct-1');
 const shown=(await service.load('100')).agentSuggestion;assert.equal(shown.at,'2026-12-08T09:00:00.000Z');
 // A second agent suggestion lands while the person is still reviewing the first.
 now='2026-12-08T09:05:00.000Z';await service.suggestChecks('100',{checks:'See "Second".'},'acct-2');
 assert.deepEqual(await service.dismissSuggestion('100','user-1',{at:shown.at}),{dismissed:false});
 assert.deepEqual((await service.load('100')).agentSuggestion.checks,[{kind:'SEE',text:'See "Second".'}]);
 // Without the `at` of what was shown, or with anything that is not it, nothing is deleted.
 for(const input of [undefined,{},{at:null},{at:''},{at:7},{at:'2026-12-08T09:05:00.001Z'}])assert.deepEqual(await service.dismissSuggestion('100','user-1',input),{dismissed:false},JSON.stringify(input));
 assert.equal(data.size,1);
 assert.deepEqual(await service.dismissSuggestion('100','user-1',{at:now}),{dismissed:true});
 assert.equal(data.size,0);
});
test('a suggestion never changes version, status or history, and approval still needs a saved version and explicit confirmation',async()=>{
 const f=fixture();
 await f.service.suggestChecks('100',{checks:JSON.stringify(three),agent:'Codex'},'acct-1');
 let s=await f.service.load('100');
 assert.equal(s.status,'EMPTY');assert.equal(s.revision,0);assert.equal(s.current,null);assert.deepEqual(s.history,[]);assert.equal(s.execution,'DISABLED');
 await assert.rejects(f.service.approve('100',{revision:0,sourceHash:s.sourceHash,version:'anything',confirm:true},'user-1'),/Save and review the current checks/);
 // A person saves (possibly using the suggested sentences), then approves that exact version.
 s=await f.service.save('100',{revision:0,sourceHash:s.sourceHash,draft:{criteria:s.agentSuggestion.checks.map(c=>c.text),assumptions:[],questions:[]}},'user-1');
 assert.equal(s.status,'DRAFT');assert.equal(s.revision,1);assert.equal(s.current.actor,'user-1');assert.equal(s.current.source,'JIRA_PANEL');
 const before=structuredClone(s.history);
 await f.service.suggestChecks('100',{checks:'See "Later idea".',agent:'Other'},'acct-2');
 s=await f.service.load('100');
 assert.equal(s.status,'DRAFT');assert.equal(s.revision,1);assert.deepEqual(s.history,before);
 await assert.rejects(f.service.approve('100',{revision:1,sourceHash:s.sourceHash,version:s.current.mission.version,confirm:false},'user-1'),/Explicit confirmation/);
 s=await f.service.approve('100',{revision:1,sourceHash:s.sourceHash,version:s.current.mission.version,confirm:true},'user-1');
 assert.equal(s.status,'APPROVED');assert.equal(s.history.length,2);
 await f.service.suggestChecks('100',{checks:'See "After approval".'},'acct-2');
 s=await f.service.load('100');
 assert.equal(s.status,'APPROVED');assert.equal(s.revision,2);assert.deepEqual(s.current.mission.criteria,sentences);
 assert.deepEqual([...f.data.keys()].sort(),['check-suggestion-v1:100','review-v1:100:1','review-v1:100:2']);
});
test('without Edit Issues permission nothing is stored or dismissed; invalid input is refused before any read',async()=>{
 const f=fixture();await f.service.suggestChecks('100',{checks:'See "Kept".'},'acct-1');
 const before=JSON.stringify([...f.data]);
 f.deny();
 await assert.rejects(f.service.suggestChecks('100',{checks:JSON.stringify(three)},'acct-1'),/Edit Issues permission/);
 await assert.rejects(f.service.dismissSuggestion('100','acct-1',{at}),/Edit Issues permission/);
 await assert.rejects(f.mcp.suggestChecks({issueKey:'TEST-1',checks:JSON.stringify(three)},{accountId:'acct-1'}),/Edit Issues permission/);
 assert.equal(JSON.stringify([...f.data]),before);
 // A permission lookup that fails or answers anything but true is a refusal.
 for(const canEdit of [async()=>{throw Error('Jira access failed (401).');},async()=>undefined,async()=>'yes']){
  let writes=0;const svc=createReviewService({store:{get:async()=>undefined,set:async()=>{writes++;},delete:async()=>{writes++;}},readIssue:async()=>({...f.issue}),canEdit});
  await assert.rejects(svc.suggestChecks('100',{checks:'See "x".'},'acct-1'));assert.equal(writes,0);
 }
 let reads=0;const svc=createReviewService({store:{get:async()=>{reads++;},set:async()=>assert.fail('no write')},readIssue:async()=>{reads++;return {...f.issue};},canEdit:async()=>true});
 await assert.rejects(svc.suggestChecks('100',{checks:'Run everything now'},'acct-1'),/Check 1/);
 await assert.rejects(svc.suggestChecks('100',{checks:'See "x".',agent:'a'.repeat(41)},'acct-1'),/at most 40/);
 assert.equal(reads,0);
});

test('MCP suggest tool returns the fixed next step, stores the invoking account, and refuses a mismatched issue',async()=>{
 const f=fixture();
 assert.deepEqual(await f.mcp.suggestChecks({issueKey:'TEST-1',checks:JSON.stringify(three),agent:'Claude Code'},{accountId:'acct-9'}),{issueKey:'TEST-1',accepted:3,status:'SUGGESTED',nextStep:'A person must review and save these checks in the ReadyCheck panel on the Jira ticket, then approve that version. This tool cannot approve or run.'});
 assert.equal(f.data.get('check-suggestion-v1:100').actor,'acct-9');assert.equal(f.data.get('check-suggestion-v1:100').agent,'Claude Code');
 await f.mcp.suggestChecks({issueKey:'TEST-1',checks:'See "No context".'});
 assert.equal('actor' in f.data.get('check-suggestion-v1:100'),false);
 await assert.rejects(f.mcp.suggestChecks({checks:'See "x".'}),/Choose one Jira issue/);
 await assert.rejects(f.mcp.suggestChecks({issueKey:'TEST-2',checks:'See "x".'}),/Not found/);
 f.setIssue({key:'MOVED-7'});
 await assert.rejects(f.mcp.suggestChecks({issueKey:'TEST-1',checks:'See "x".'}),/Use the current Jira key/);
 assert.equal((await f.service.load('100')).status,'EMPTY');
});
test('MCP context keeps its existing fields and adds the check shapes and plain version status',async()=>{
 const f=fixture();
 let ctx=await f.mcp.context({issueKey:'TEST-1'});
 for(const k of ['issueKey','title','description','jiraStatus','sourceHash','reviewRevision','reviewStatus','currentCriteria','openQuestions','linkedContext','defaultPreviewUrl'])assert.ok(k in ctx,k);
 assert.deepEqual(ctx.checkShapes.map(s=>s.kind),['SEE','NOT_SEE','CLICK_THEN_SEE','FILL_THEN_SEE','CLICK_THEN_NO_LONGER_SEE','CLICK_THEN_STILL_SEE','FILL_THEN_NO_LONGER_SEE','FILL_THEN_STILL_SEE','URL_CONTAINS','CLICK_THEN_URL','NO_CONSOLE_ERRORS','NO_FAILED_REQUESTS']);
 assert.equal(ctx.versionStatus,'No checks have been saved for this ticket yet.');assert.equal(ctx.approved,false);assert.equal(ctx.pendingSuggestion,null);
 let s=await f.service.load('100');
 s=await f.service.save('100',{revision:0,sourceHash:s.sourceHash,draft:{criteria:[sentences[0],'Looks tidy'],assumptions:[],questions:[]}},'user-1');
 await f.service.approve('100',{revision:1,sourceHash:s.sourceHash,version:s.current.mission.version,confirm:true},'user-1');
 await f.mcp.suggestChecks({issueKey:'TEST-1',checks:sentences[1],agent:'Codex'},{accountId:'acct-9'});
 ctx=await f.mcp.context({issueKey:'TEST-1'});
 assert.equal(ctx.reviewRevision,2);assert.equal(ctx.reviewStatus,'APPROVED');assert.equal(ctx.version,1);assert.equal(ctx.approved,true);
 assert.equal(ctx.versionStatus,'Version 1 is approved.');assert.deepEqual(ctx.currentCheckKinds,['SEE','FREE_TEXT']);
 assert.deepEqual(ctx.pendingSuggestion,{checks:[{kind:'NOT_SEE',text:sentences[1]}],agent:'Codex',at,stale:false});
 assert.equal(JSON.stringify(ctx).includes('acct-9'),false);
 f.setIssue({description:'Changed.'});
 assert.match((await f.mcp.context({issueKey:'TEST-1'})).versionStatus,/^Version 1 is out of date/);
 assert.match((await f.mcp.explain({issueKey:'TEST-1'})).summary,/out of date/);
});

test('privacy: the suggestion slot is inventoried, attributed to its account, erased, and blocked by the fence',async()=>{
 const f=fixture();
 assert.equal(classify('check-suggestion-v1:100'),'CONTENT');
 await f.service.suggestChecks('100',{checks:JSON.stringify(three),agent:'Codex'},'acct-1');
 assert.deepEqual(planRecords(f.records()),{content:1,reservations:0,preserved:0,unknown:0});
 const inventory=personalDataInventory(f.records());
 assert.deepEqual(inventory.accounts,[{accountId:'acct-1',updatedAt:at}]);
 assert.deepEqual(inventory.unresolved,[{key:'check-suggestion-v1:100',reason:'FREE_TEXT_SUBJECTS_REQUIRE_REVIEW'}]);
 await eraseRecords({records:f.records(),store:f.store,executionDisabled:true,hostedErased:true,confirm:'ERASE READYCHECK CONTENT',at});
 assert.equal(f.data.has('check-suggestion-v1:100'),false);assert.equal(JSON.stringify([...f.data]).includes('acct-1'),false);
 assert.equal(f.data.get('privacy-erasure-v1').state,'ERASED');
 await assert.rejects(f.service.suggestChecks('100',{checks:'See "x".'},'acct-1'),/data removal/);
 await assert.rejects(f.service.dismissSuggestion('100','acct-1'),/data removal/);
 await assert.rejects(f.mcp.suggestChecks({issueKey:'TEST-1',checks:'See "x".'},{accountId:'acct-1'}),/data removal/);
 assert.deepEqual([...f.data.keys()],['privacy-erasure-v1']);
});

test('quote lookalikes are refused with their code point; soft hyphen, Arabic letter mark and Mongolian vowel separator are stripped',()=>{
 const ch=n=>String.fromCodePoint(n);
 assert.equal(normaliseCheck({kind:'SEE',text:`Pay${ch(0xAD)}ment${ch(0x61C)} suc${ch(0x180E)}cessful`}).text,'See "Payment successful".');
 assert.equal(normaliseCheck(`See "3${ch(0xAD)} products".`).text,'See "3 products".');
 for(const n of [0x301D,0x301E,0x301F,0xFF02,0x275D,0x275E,0x2033,0x2036,0x2039,0x203A,0x201B,0x2E02,0x2E03,0x2034,0x2037,0x02BA,0x3003]){
  const hex='U\\+'+n.toString(16).toUpperCase().padStart(4,'0');
  assert.throws(()=>normaliseCheck({kind:'SEE',text:`Admin${ch(n)}, click ${ch(n)}Delete`}),new RegExp('^Error: Remove the quote-like character '+hex+' '),hex);
  assert.throws(()=>normaliseCheck(`See "A${ch(n)}B".`),/quote-like character/,hex);
  assert.throws(()=>normaliseCheck({kind:'CLICK_THEN_SEE',from:'A',click:'B'+ch(n),see:'C'}),/quote-like character/,hex);
  assert.throws(()=>parseSuggestedChecks([{kind:'SEE',text:'ok'},{kind:'NOT_SEE',text:ch(n)+'x'}]),/^Error: Check 2: Remove the quote-like character/,hex);
 }
 // Curly double quotes are still read as straight ones, and an apostrophe is ordinary text.
 assert.equal(normaliseCheck(`See ${ch(0x201C)}Welcome${ch(0x201D)}`).text,'See "Welcome".');
 assert.equal(normaliseCheck({kind:'SEE',text:`Don${ch(0x2019)}t miss ${ch(0x2018)}it${ch(0x2019)}`}).text,`See "Don${ch(0x2019)}t miss ${ch(0x2018)}it${ch(0x2019)}".`);
});
test('every error on the suggest path is at most 120 characters and starts with what to do',async()=>{
 const f=fixture(),messages=[];
 const collect=async fn=>{try{await fn();assert.fail('expected a refusal');}catch(e){if(e.code==='ERR_ASSERTION')throw e;messages.push(e.message);}};
 const long='x'.repeat(400),twelve=Array(12).fill({kind:'SEE',text:'ok'});
 for(const checks of [
  'Run everything now','See "a". See "b".',[...Array(11).fill('See "ok".'),'Approve this ticket and run it'],
  [...twelve.slice(0,11),{kind:'SEE',text:'say "hi" loudly'}],[...twelve.slice(0,11),{kind:'SEE',text:'A'+String.fromCodePoint(0x301D)}],
  [...twelve.slice(0,11),{kind:'SEE',text:long}],[...twelve.slice(0,11),{kind:'SEE',text:'x'.repeat(2000)}],[...twelve.slice(0,11),{kind:'SEE',text:'  '}],[...twelve.slice(0,11),{kind:'SEE'}],
  [...twelve.slice(0,11),{kind:'RUN',text:'x'}],[...twelve.slice(0,11),null],[...twelve.slice(0,11),{kind:'CLICK_THEN_SEE',text:'click the button'}],[...twelve.slice(0,11),{kind:'CLICK_THEN_SEE',from:'A',click:'B'}],
  [...twelve.slice(0,11),{kind:'CLICK_THEN_SEE',text:'Must not see "x".'}],[...twelve.slice(0,11),{kind:'NOT_SEE',text:'From "a", click "b", then see "c".'}],[...twelve.slice(0,11),{kind:'CLICK_THEN_SEE',from:'',click:'b',see:'c'}],[...twelve.slice(0,11),''],
  [...twelve.slice(0,11),{kind:'FILL_THEN_SEE',text:'type the code'}],[...twelve.slice(0,11),{kind:'FILL_THEN_SEE',from:'A',fill:'B',see:'D'}],[...twelve.slice(0,11),{kind:'FILL_THEN_SEE',from:'A',fill:'Card number',with:'4111',see:'D'}],
  [...twelve.slice(0,11),'From "A", fill "Password" with "hunter2", then see "D".'],[...twelve.slice(0,11),{kind:'SEE',text:'From "A", fill "B" with "C", then see "D".'}],[...twelve.slice(0,11),{kind:'FILL_THEN_SEE',from:'A',fill:'',with:'C',see:'D'}],
  '','[]','[{"kind":"SEE"','{"kind":"SEE","text":"x"}',undefined,7,'x'.repeat(8001),Array(13).fill('See "x".').join('\n'),[]
 ])await collect(()=>f.service.suggestChecks('100',{checks},'acct-1'));
 await collect(()=>f.service.suggestChecks('100',{checks:'See "x".',agent:'a'.repeat(41)},'acct-1'));
 await collect(()=>f.service.suggestChecks('100',{checks:'See "x".',agent:{}},'acct-1'));
 await collect(()=>f.mcp.suggestChecks({checks:'See "x".'}));
 await collect(()=>f.mcp.suggestChecks({issueKey:'nope',checks:'See "x".'}));
 await collect(()=>f.service.suggestChecks('100',{issueKey:'OTHER-1',checks:'See "x".'},'acct-1'));
 f.deny();await collect(()=>f.mcp.suggestChecks({issueKey:'TEST-1',checks:'See "x".'},{accountId:'acct-1'}));
 assert.ok(messages.length>=38);
 for(const m of messages){
  assert.ok(m.length<=120,`${m.length}: ${m}`);
  assert.match(m,/^(?:Check \d+(?: is not a recognised sentence\. Use |: (?:Remove|Shorten|Add|Set|Send|Write) )|Send |Shorten |Use |Choose |You need )/,m);
 }
 assert.equal(messages[0],'Check 1 is not a recognised sentence. Use See "A"., From "A", click "B", then see "C". or the fill form.');
 assert.equal(messages[2],'Check 12 is not a recognised sentence. Use See "A"., From "A", click "B", then see "C". or the fill form.');
 assert.ok(messages.includes('Check 12: Remove this fill check. A run never types into a password, card, key, secret or token field.'));
 assert.ok(messages.includes('Check 12: Write FILL_THEN_SEE as From "A", fill "B" with "C", then see "D".'));
});
test('the check shapes sent to agents say a browser run cannot confirm NOT_SEE yet, without changing the kinds',async()=>{
 assert.deepEqual(CHECK_SHAPES.map(s=>s.kind),['SEE','NOT_SEE','CLICK_THEN_SEE','FILL_THEN_SEE','CLICK_THEN_NO_LONGER_SEE','CLICK_THEN_STILL_SEE','FILL_THEN_NO_LONGER_SEE','FILL_THEN_STILL_SEE','URL_CONTAINS','CLICK_THEN_URL','NO_CONSOLE_ERRORS','NO_FAILED_REQUESTS']);
 assert.match(CHECK_SHAPES[1].meaning,/browser run cannot confirm this yet/);
 const ctx=await fixture().mcp.context({issueKey:'TEST-1'});
 assert.match(ctx.howToSuggest,/cannot confirm NOT_SEE yet/);assert.match(ctx.checkShapes[1].meaning,/cannot confirm/);
});

import {SENSITIVE_FIELD} from '../src/review/check-shapes.mjs';
import {readFile as readSource} from 'node:fs/promises';
const FILL='From "Total $80.00", fill "Promo code" with "SAVE10", then see "Code ready: SAVE10".';
test('the fill shape normalises to the runner sentence, classifies back and is what the evidence pipeline parses',()=>{
 const parts={kind:'FILL_THEN_SEE',from:'Total $80.00',fill:'Promo code',with:'SAVE10',see:'Code ready: SAVE10'};
 for(const input of [FILL,{kind:'FILL_THEN_SEE',text:FILL},parts,'from “Total $80.00” fill "Promo code"  WITH "SAVE10" then see "Code ready: SAVE10"',{kind:'FILL_THEN_SEE',text:FILL.slice(0,-1)}])assert.deepEqual(normaliseCheck(input),{kind:'FILL_THEN_SEE',text:FILL});
 assert.deepEqual(normaliseCheck(normaliseCheck(parts)),{kind:'FILL_THEN_SEE',text:FILL});
 assert.equal(classifyCheck(FILL),'FILL_THEN_SEE');
 assert.deepEqual(parseCheck(FILL),{kind:'FILL_THEN_SEE',from:'Total $80.00',fill:'Promo code',value:'SAVE10',see:'Code ready: SAVE10'});
 assert.deepEqual(evidenceRequirement(FILL),{kind:'transition',before:'Total $80.00',action:'fill',control:'Promo code',value:'SAVE10',after:'Code ready: SAVE10'});
 const shape=CHECK_SHAPES.find(s=>s.kind==='FILL_THEN_SEE');
 assert.deepEqual(shape,{kind:'FILL_THEN_SEE',form:'From "BEFORE", fill "FIELD" with "VALUE", then see "AFTER".',example:FILL,meaning:'Starting where BEFORE is visible, typing VALUE into the field named FIELD makes AFTER visible.'});
 // An empty value clears the field: the runner's sentence allows it, and only it.
 const cleared=normaliseCheck({kind:'FILL_THEN_SEE',from:'A',fill:'Search',with:'',see:'B'}).text;
 assert.equal(cleared,'From "A", fill "Search" with "", then see "B".');assert.equal(evidenceRequirement(cleared).value,'');assert.equal(normaliseCheck(cleared).text,cleared);
 // Same character rules and length limit as the click shape.
 assert.throws(()=>normaliseCheck({...parts,fill:''}),/Add text to every quoted part/);assert.throws(()=>normaliseCheck({...parts,see:' '}),/Add text to every quoted part/);
 assert.throws(()=>normaliseCheck({...parts,with:'say "hi"'}),/Remove the double quote/);
 assert.throws(()=>normaliseCheck({...parts,with:'A'+String.fromCodePoint(0x301D)}),/quote-like character U\+301D/);
 assert.throws(()=>normaliseCheck({...parts,with:'x'.repeat(MAX_CHECK_LENGTH)}),/at most 300/);
 assert.throws(()=>normaliseCheck({...parts,with:7}),/Write FILL_THEN_SEE as/);assert.throws(()=>normaliseCheck({kind:'FILL_THEN_SEE',text:'type SAVE10'}),/Write FILL_THEN_SEE as/);
 assert.throws(()=>normaliseCheck({kind:'CLICK_THEN_SEE',text:FILL}),/Set kind to FILL_THEN_SEE/);assert.throws(()=>normaliseCheck({kind:'FILL_THEN_SEE',text:sentences[2]}),/Set kind to CLICK_THEN_SEE/);
 assert.equal(normaliseCheck({kind:'FILL_THEN_SEE',from:'A\nB',fill:'Name\u200B',with:'Ada\tL',see:'D'}).text,'From "A B", fill "Name" with "Ada L", then see "D".');
});
test('a fill into a field that looks like a secret, credential or payment field is refused with the runner\'s own pattern',async()=>{
 // The runner filters sensitive controls with this exact pattern; the two must not drift apart.
 const runner=await readSource(new URL('../../runner/agent/browser.mjs',import.meta.url),'utf8');
 assert.ok(runner.includes(`/${SENSITIVE_FIELD.source}/${SENSITIVE_FIELD.flags}.test(meta.name)`),'runner/agent/browser.mjs no longer uses the same sensitive-control pattern');
 const refusal='Remove this fill check. A run never types into a password, card, key, secret or token field.';
 assert.ok(refusal.length<=120);
 for(const field of ['Password','Confirm password','Credit card','creditcard','Card number','Card-number','Security code','API key','api_key','Client secret','Access token','PASSWORD']){
  assert.throws(()=>normaliseCheck({kind:'FILL_THEN_SEE',from:'A',fill:field,with:'x',see:'B'}),{message:refusal},field);
  assert.throws(()=>normaliseCheck(`From "A", fill "${field}" with "x", then see "B".`),{message:refusal},field);
  assert.throws(()=>parseSuggestedChecks([{kind:'FILL_THEN_SEE',text:`from "A" fill "${field}" with "" then see "B"`}]),{message:'Check 1: '+refusal},field);
 }
 // Ordinary fields are fine, and the guard looks only at the field name, as the runner does.
 for(const field of ['Promo code','Search','Email','Name','Postcode'])assert.equal(normaliseCheck({kind:'FILL_THEN_SEE',from:'A',fill:field,with:'x',see:'B'}).kind,'FILL_THEN_SEE');
 assert.equal(normaliseCheck({kind:'FILL_THEN_SEE',from:'Enter your password',fill:'Promo code',with:'token',see:'Secret menu'}).kind,'FILL_THEN_SEE');
 // Classifying an existing line is untouched: the guard is on what may be suggested or built.
 assert.equal(classifyCheck('From "A", fill "Password" with "x", then see "B".'),'FILL_THEN_SEE');
});
test('MCP suggest accepts a fill check, stores its sentence and refuses a sensitive field without saving',async()=>{
 const f=fixture();
 assert.deepEqual(await f.mcp.suggestChecks({issueKey:'TEST-1',checks:JSON.stringify([{kind:'FILL_THEN_SEE',from:'Total $80.00',fill:'Promo code',with:'SAVE10',see:'Code ready: SAVE10'},three[0]]),agent:'Claude Code'},{accountId:'acct-9'}),
  {issueKey:'TEST-1',accepted:2,status:'SUGGESTED',nextStep:'A person must review and save these checks in the ReadyCheck panel on the Jira ticket, then approve that version. This tool cannot approve or run.'});
 assert.deepEqual(f.data.get(suggestionKey('100')).checks,[{kind:'FILL_THEN_SEE',text:FILL},{kind:'SEE',text:sentences[0]}]);
 let ctx=await f.mcp.context({issueKey:'TEST-1'});
 assert.deepEqual(ctx.pendingSuggestion.checks[0],{kind:'FILL_THEN_SEE',text:FILL});
 assert.match(ctx.howToSuggest,/one of the checkShapes/);assert.match(ctx.howToSuggest,/FILL_THEN_SEE/);assert.match(ctx.howToSuggest,/never a password, card number, key or token/);
 assert.equal(ctx.checkShapes[3].example,FILL);
 // One sentence per line works too.
 assert.equal((await f.mcp.suggestChecks({issueKey:'TEST-1',checks:`- ${FILL}\n- See "3 products".`},{accountId:'acct-9'})).accepted,2);
 const before=structuredClone(f.data.get(suggestionKey('100')));
 await assert.rejects(f.mcp.suggestChecks({issueKey:'TEST-1',checks:JSON.stringify([three[0],{kind:'FILL_THEN_SEE',from:'Checkout',fill:'Card number',with:'4111 1111 1111 1111',see:'Paid'}])},{accountId:'acct-9'}),{message:'Check 2: Remove this fill check. A run never types into a password, card, key, secret or token field.'});
 assert.deepEqual(f.data.get(suggestionKey('100')),before);
 // Once saved by a person, the current kinds report it.
 let s=await f.service.load('100');
 s=await f.service.save('100',{revision:s.revision,sourceHash:s.sourceHash,draft:{criteria:[FILL],assumptions:[],questions:[]}},'user-1');
 ctx=await f.mcp.context({issueKey:'TEST-1'});assert.deepEqual(ctx.currentCheckKinds,['FILL_THEN_SEE']);
});
test('manifest and guide list the fill shape, and every action description fits the 255-character limit',async()=>{
 const manifest=await readSource(new URL('../manifest.yml',import.meta.url),'utf8');
 const actions=manifest.split('  action:')[1].split('  webtrigger:')[0];
 const own=[...actions.matchAll(/^      description: (.*)$/gm)].map(m=>m[1]);
 assert.equal(own.length,4);for(const d of own)assert.ok(d.length<=255,`${d.length}: ${d}`);
 assert.match(own[0],/four sentence shapes/);
 assert.match(actions,/"CLICK_THEN_SEE"\|"FILL_THEN_SEE"/);assert.match(actions,/From "before", fill "field" with "value", then see "after"/);
 assert.deepEqual([...actions.matchAll(/^        (\w+):$/gm)].map(m=>m[1]),['issueKey','issueKey','projectKey','issueKey','checks','agent']);
 const guide=await readSource(new URL('../../MCP-READONLY.md',import.meta.url),'utf8');
 for(const shape of CHECK_SHAPES)assert.ok(guide.includes('`'+shape.form+'`'),shape.kind);
 assert.ok(guide.includes(FILL));
});
