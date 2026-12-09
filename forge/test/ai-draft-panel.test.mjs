import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {createReviewService,suggestionKey} from '../src/review/service.mjs';
import {createAiDraftService,AI_DRAFT_AGENT,AVAILABILITY_REASONS} from '../src/review/ai-draft.mjs';
import {ticketStep,checksFromAi,isAiDraft,AI_BUTTON,AI_NOTE,aiLeftLine,AI_PENDING,AI_CHAIN,AI_TAG,AI_UNSURE_TITLE,aiSourceLine,questionPrefill} from '../src/execution/presentation.mjs';
const source=p=>readFile(new URL(p,import.meta.url),'utf8');
const at='2026-12-09T09:00:00.000Z';
const memory=()=>{const data=new Map();return {data,get:async k=>structuredClone(data.get(k)),set:async(k,v)=>{data.set(k,structuredClone(v));},create:async(k,v)=>{if(data.has(k))throw Error('exists');data.set(k,structuredClone(v));},delete:async k=>{data.delete(k);},deleteSecret:async()=>{}};};
const CRIT=['The page shows "3 products"','Removing the last item shows an empty-cart message.'];
const CHECKS=[{kind:'SEE',text:'See "3 products".',source:CRIT[0]},{kind:'CLICK_THEN_SEE',text:'From "Cart (1)", click "Remove", then see "Your cart is empty".',source:CRIT[1]}];
function fixture(){
 const store=memory(),issue={id:'100',key:'TEST-1',projectKey:'TEST',title:'Cart',description:'Acceptance criteria:\n- '+CRIT.join('\n- '),status:'QA'};
 const service=createReviewService({store,readIssue:async()=>({...issue}),canEdit:async()=>true,clock:()=>at});
 return {store,service};
}
async function withDraft(f,extra={}){
 const s=await f.service.load('100');
 await f.store.set(suggestionKey('100'),{checks:CHECKS,agent:AI_DRAFT_AGENT,checksFrom:'AI_DRAFT',openQuestions:['From "Cart (0)", what does clicking "Apply" show?'],actor:'acct-1',at,sourceHash:s.sourceHash,...extra});
 return s;
}

test('an AI draft reaches the panel with its mark, each check’s ticket line and its open questions',async()=>{
 const f=fixture();await withDraft(f);
 const a=(await f.service.load('100')).agentSuggestion;
 assert.deepEqual(a,{checks:CHECKS.map(c=>({kind:c.kind,text:c.text,source:c.source})),agent:AI_DRAFT_AGENT,at,stale:false,checksFrom:'AI_DRAFT',openQuestions:['From "Cart (0)", what does clicking "Apply" show?']});
 assert.equal(JSON.stringify(a).includes('acct-1'),false,'never the account id');
 assert.equal(isAiDraft(a),true);
});
test('a coding agent’s suggestion reads exactly as before: no mark, no source, no questions',async()=>{
 const f=fixture();const s=await f.service.load('100');
 await f.store.set(suggestionKey('100'),{checks:[{kind:'SEE',text:'See "x".'}],agent:'Codex',checksFrom:'EXAMPLES',openQuestions:[],at,sourceHash:s.sourceHash});
 const a=(await f.service.load('100')).agentSuggestion;
 assert.deepEqual(a,{checks:[{kind:'SEE',text:'See "x".'}],agent:'Codex',at,stale:false});
 assert.equal(isAiDraft(a),false);
});
test('accepting the draft saves with the AI_DRAFT mark and the criteria it did not cover; approval keeps both',async()=>{
 const f=fixture();const s=await withDraft(f);
 let next=await f.service.save('100',{revision:0,sourceHash:s.sourceHash,draft:{criteria:[CHECKS[0].text],assumptions:[],questions:[]},checksFrom:'AI_DRAFT',notCovered:[CRIT[1]]},'user-1');
 assert.equal(next.current.checksFrom,'AI_DRAFT');assert.deepEqual(next.current.notCovered,[CRIT[1]]);assert.equal(checksFromAi(next.current),true);
 next=await f.service.approve('100',{revision:1,sourceHash:s.sourceHash,version:next.current.mission.version,confirm:true},'user-1');
 assert.equal(next.current.checksFrom,'AI_DRAFT');assert.deepEqual(next.current.notCovered,[CRIT[1]]);
 // Saved again (as "Approve again" does) after the suggestion is gone: the mark stays because the checks came from the AI version.
 await f.store.delete(suggestionKey('100'));
 next=await f.service.save('100',{revision:2,sourceHash:s.sourceHash,draft:{criteria:[CHECKS[0].text],assumptions:[],questions:[]},checksFrom:'AI_DRAFT'},'user-1');
 assert.equal(next.current.checksFrom,'AI_DRAFT');
});
test('the mark is refused when no saved check came from an AI draft',async()=>{
 const f=fixture();const s=await withDraft(f);
 const next=await f.service.save('100',{revision:0,sourceHash:s.sourceHash,draft:{criteria:['See "Something else".'],assumptions:[],questions:[]},checksFrom:'AI_DRAFT'},'user-1');
 assert.equal(next.current.checksFrom,undefined);
 const g=fixture();const t=await g.service.load('100');
 const plain=await g.service.save('100',{revision:0,sourceHash:t.sourceHash,draft:{criteria:[CHECKS[0].text],assumptions:[],questions:[]},checksFrom:'AI_DRAFT'},'user-1');
 assert.equal(plain.current.checksFrom,undefined,'no AI draft was ever stored');
 // A draft for older ticket text does not count.
 const h=fixture();const u=await withDraft(h,{sourceHash:'older'});
 assert.equal((await h.service.save('100',{revision:0,sourceHash:u.sourceHash,draft:{criteria:[CHECKS[0].text],assumptions:[],questions:[]},checksFrom:'AI_DRAFT'},'user-1')).current.checksFrom,undefined);
});

function draftService({site=null,enabled=true,canEdit=true,connected=true,verified=true,desc='Acceptance criteria:\n- The page shows "3 products"'}={}){
 const store=memory();if(connected)store.data.set('hosted-setup-v1:ONE:1',{operation:'CONNECT'});
 const svc=createAiDraftService({store,enabled:()=>enabled,review:{load:async()=>({issue:{id:'10001',key:'ONE-1',projectKey:'ONE',title:'t',description:desc},sourceHash:'h1',canEdit})},previewUrlFor:async()=>site??(verified?'https://shop.vercel.app/':'https://shop.example.com/'),siteCheck:async()=>({ok:verified}),remote:async()=>assert.fail('not sent')});
 return {store,svc};
}
test('availability: switched off says nothing else; each reason is said before the click',async()=>{
 assert.deepEqual(await draftService({enabled:false}).svc.status('10001'),{enabled:false});
 const ok=await draftService().svc.status('10001');
 assert.equal(ok.enabled,true);assert.equal(ok.available,true);assert.equal(ok.blocked,null);assert.equal(ok.state,'none');assert.equal(ok.leftForVersion,3);assert.equal(ok.leftForSite,10);
 const cases=[[{canEdit:false},'EDIT',undefined],[{connected:false},'CONNECT',AVAILABILITY_REASONS.CONNECT],[{verified:false},'SITE','Verify your site in Setup first.'],[{desc:'Nothing here'},'CRITERIA',undefined]];
 for(const [opts,code,reason] of cases){const st=await draftService(opts).svc.status('10001');assert.equal(st.available,false);assert.equal(st.blocked,code);assert.equal(st.blockedReason,reason);}
 const used=draftService();for(let k=1;k<=10;k++)used.store.data.set('ai-draft-site-v1:'+k,{at});
 const st=await used.svc.status('10001');assert.equal(st.blocked,'USED_SITE');assert.equal(st.blockedReason,'This Jira site has used its 10 AI drafts.');
 // The panel's own load passes its state in, so the ticket is not read twice.
 const f=draftService();const reads=[];const svc=createAiDraftService({store:f.store,enabled:()=>true,review:{load:async()=>{reads.push(1);return null;}},previewUrlFor:async()=>'',siteCheck:async()=>({ok:true}),connectionFor:async()=>1});
 assert.equal((await svc.status('10001',{issue:{id:'10001',key:'ONE-1',description:'- The page shows "3 products"'},sourceHash:'h1',canEdit:true})).available,true);assert.equal(reads.length,0);
});
test('flag off: the panel load carries no aiDraft, and the panel shows nothing without it',async()=>{
 const backend=await source('../src/review/backend.js'),main=await source('../src/main.js');
 assert.match(backend,/if\(aiDraftEnabled\(\)\)data\.aiDraft=await aiDraft\.status\(data\.issue\.id,data\)/);
 assert.match(main,/const ai=editor&&s\.canEdit&&s\.aiDraft\?\.enabled===true\?s\.aiDraft:null;/);
 assert.match(main,/const aiHtml=\(\)=>aiVisible\?/);
 // Every AI string is escaped where it is drawn.
 for(const name of ['AI_BUTTON','AI_NOTE','AI_PENDING','AI_TAG','AI_UNSURE_TITLE','AI_UNSURE_NOTE','AI_FAILED_LEAD'])assert.match(main,new RegExp('esc\\('+name+'\\)'),name);
 assert.match(main,/esc\(aiSourceLine\(r\.criterion\)\)/);assert.match(main,/esc\(aiRun\.reason\)/);
 // The save sends the mark only when a kept check came from the draft (or the AI version being edited).
 assert.match(main,/\.\.\.\(fromAi\?\{checksFrom:'AI_DRAFT'\}:\{\}\)/);
 // Polling is bounded: every 4 seconds, for at most 3 minutes.
 assert.match(main,/AI_POLL_MS=4000,AI_WAIT_MS=180000/);
});
test('wording: button, note, drafts left, pending line, chain chip, source line',()=>{
 assert.equal(AI_BUTTON,'Draft checks with AI');
 assert.equal(AI_NOTE,'Sends this ticket’s text and the visible text of your preview page to Claude Sonnet (Anthropic) to suggest checks. Nothing runs until you approve.');
 assert.equal(aiLeftLine(3),'3 AI drafts left for this ticket version.');assert.equal(aiLeftLine(1),'1 AI draft left for this ticket version.');
 assert.equal(AI_PENDING,'Drafting checks from your preview… This takes up to a minute.');
 assert.equal(AI_TAG,'AI draft');assert.equal(AI_UNSURE_TITLE,'Could not draft');
 assert.equal(aiSourceLine(' The cart is empty. '),'From the ticket: The cart is empty.');
 assert.deepEqual(ticketStep({ai:true}),{text:'AI draft · reviewed by you',cls:''});assert.equal(AI_CHAIN,'AI draft · reviewed by you');
 assert.deepEqual(ticketStep({ai:true,partly:true}),{text:'Ticket partly covered',cls:''});
 assert.deepEqual(ticketStep({ai:true,stale:true}),{text:'Ticket edited',cls:'is-warn'});
 assert.equal(checksFromAi({checksFrom:'EXAMPLES'}),false);assert.equal(checksFromAi(null),false);
});
test('an open question pre-fills the builder only with what it quotes',()=>{
 assert.deepEqual(questionPrefill('From “Cart (0)”, what does clicking "Apply" show?'),{before:'Cart (0)',control:'Apply'});
 assert.deepEqual(questionPrefill('What should click "Save" show?'),{control:'Save'});
 assert.deepEqual(questionPrefill('Which message should the empty cart show?'),{});
});

test('availability: a *.vercel.app preview needs no saved site check, as for runs',async()=>{
 const st=await draftService({site:'https://shop.vercel.app/',verified:false}).svc.status('10001');
 assert.equal(st.available,true);assert.equal(st.blocked,null);
});
