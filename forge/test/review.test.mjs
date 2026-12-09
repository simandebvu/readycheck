import test from 'node:test';import assert from 'node:assert/strict';
import {createReviewService,suggest,statusOf,LIMIT,panelRequest} from '../src/review/service.mjs';import {EXAMPLE_CHECKS} from '../src/review/check-shapes.mjs';
import {issueFingerprint} from '../../runner/integration/core.mjs';
function fixture(){let issue={id:'100',key:'TEST-1',title:'Catalogue',description:'Show three products.\nHide unavailable products when filtered.',status:'QA'},editable=true;const data=new Map();const service=createReviewService({store:{get:async k=>structuredClone(data.get(k)),create:async(k,v)=>{if(data.has(k))throw Error('exists');data.set(k,structuredClone(v));}},readIssue:async()=>({...issue}),canEdit:async()=>editable,clock:()=> '2026-12-04T18:00:00.000Z'});return {service,data,get issue(){return issue},setIssue:i=>issue={...issue,...i},deny:()=>editable=false};}
const draft={criteria:['Show three products','Filtering hides unavailable products'],questions:[],assumptions:['Synthetic account only']};
async function save(f,overrides={}){const s=await f.service.load('100');return f.service.save('100',{revision:s.revision,sourceHash:s.sourceHash,draft,...overrides},'user-1');}
async function approve(f,overrides={}){const s=await f.service.load('100');return f.service.approve('100',{revision:s.revision,sourceHash:s.sourceHash,version:s.current?.mission.version,confirm:true,...overrides},'user-1');}
test('fresh install needs no worker and reads do not persist anything',async()=>{const f=fixture(),s=await f.service.load('100');assert.equal(s.status,'EMPTY');assert.equal(s.execution,'DISABLED');assert.equal(f.data.size,0);});
test('draft save, reload and explicit approval preserve exact version and actor',async()=>{const f=fixture();const s=await save(f);assert.equal(s.status,'DRAFT');const a=await approve(f);assert.equal(a.status,'APPROVED');assert.equal(a.current.mission.version,s.current.mission.version);assert.equal(a.current.actor,'user-1');assert.equal(a.history.length,2);assert.equal(a.execution,'DISABLED');});
test('drafting is literal ticket text and invokes no model',()=>{const f=fixture(),d=suggest(f.issue);assert.deepEqual(d.criteria,['Show three products.','Hide unavailable products when filtered.']);assert.equal(d.sourceHash,issueFingerprint(f.issue));});
test('empty ticket asks for outcomes without inventing criteria',()=>{const d=suggest({...fixture().issue,description:''});assert.equal(d.criteria.length,0);assert.equal(d.questions.length,1);});
test('saving edits invalidates approval and keeps earlier history',async()=>{const f=fixture();await save(f);await approve(f);const s=await save(f,{draft:{...draft,criteria:['Show four products']}});assert.equal(s.status,'DRAFT');assert.equal(s.history[1].type,'APPROVED');assert.equal(s.history[0].mission.criteria[0],'Show three products');});
test('changed description immediately renders approval stale on load',async()=>{const f=fixture();await save(f);await approve(f);f.setIssue({description:'Changed requirement'});assert.equal((await f.service.load('100')).status,'STALE');await assert.rejects(approve(f),/Save and review/);});
test('stale editor save is rejected; fresh re-review can save',async()=>{const f=fixture(),s=await f.service.load('100');f.setIssue({title:'Updated'});await assert.rejects(f.service.save('100',{revision:0,sourceHash:s.sourceHash,draft},'user-1'),/ticket changed/);assert.equal((await save(f)).status,'DRAFT');});
test('open questions cannot be approved',async()=>{const f=fixture();await save(f,{draft:{...draft,questions:['Which audience?']}});await assert.rejects(approve(f),/Resolve the open questions/);});
test('explicit confirmation and matching version are required',async()=>{const f=fixture();await save(f);await assert.rejects(approve(f,{confirm:false}),/Explicit/);await assert.rejects(approve(f,{version:'forged'}),/Save and review/);assert.equal(f.data.size,1);});
test('Jira edit permission required for both save and approve',async()=>{const f=fixture();await save(f);f.deny();await assert.rejects(save(f),/Edit Issues/);await assert.rejects(approve(f),/Edit Issues/);});
test('unauthenticated mutations fail',async()=>{const f=fixture();await assert.rejects(f.service.save('100',{},null),/Sign in/);});
test('concurrent saves cannot overwrite a revision',async()=>{const f=fixture(),s=await f.service.load('100');const req={revision:0,sourceHash:s.sourceHash,draft};const result=await Promise.allSettled([f.service.save('100',req,'one'),f.service.save('100',req,'two')]);assert.equal(result.filter(r=>r.status==='fulfilled').length,1);assert.equal(f.data.size,1);});
test('concurrent approval and edit leave only one winning revision',async()=>{const f=fixture();await save(f);const s=await f.service.load('100');const base={revision:1,sourceHash:s.sourceHash};const result=await Promise.allSettled([f.service.save('100',{...base,draft:{...draft,criteria:['Changed']}},'editor'),f.service.approve('100',{...base,version:s.current.mission.version,confirm:true},'reviewer')]);assert.equal(result.filter(r=>r.status==='fulfilled').length,1);assert.equal(f.data.size,2);});
test('stale revision cannot approve a newly saved mission',async()=>{const f=fixture();await save(f);const s=await f.service.load('100');await save(f,{draft:{...draft,criteria:['Changed']}});await assert.rejects(approve(f,{revision:s.revision,version:s.current.mission.version}),/Another reviewer/);});
test('malformed and oversized draft rejected without a write',async()=>{const f=fixture();for(const d of [{criteria:[]},{criteria:['x'.repeat(2001)]},{criteria:['OK'],questions:[false]}])await assert.rejects(save(f,{draft:d}));assert.equal(f.data.size,0);});
test('source changes during mutation fail closed',async()=>{const f=fixture();let reads=0;const service=createReviewService({store:{get:async()=>null,create:()=>assert.fail('should not save')},readIssue:async()=>({...f.issue,title:++reads===1?'Catalogue':'Changed'}),canEdit:async()=>true});await assert.rejects(service.save('100',{revision:0,sourceHash:issueFingerprint(f.issue),draft},'one'),/changed while/);});
test('history cap fails closed without deleting old approvals',async()=>{const f=fixture();for(let n=0;n<LIMIT;n++)await save(f);await assert.rejects(save(f),/50 history/);assert.equal(f.data.size,LIMIT);});
test('duplicate approval cannot be silently recorded twice',async()=>{const f=fixture();await save(f);await approve(f);await assert.rejects(approve(f),/already approved/);});

test('panel identity and provenance cannot be spoofed by client payload',()=>{const r=panelRequest({accountId:'actual',extension:{issue:{id:'123'}}},{actor:'forged',issueId:'999',origin:'ROVO'});assert.equal(r.actor,'actual');assert.equal(r.id,'123');assert.equal(r.input.origin,'JIRA_PANEL');});
test('panel requests without trusted Jira context fail closed',()=>{assert.throws(()=>panelRequest({accountId:'actual'},{issueId:'123'}),/Open ReadyCheck/);assert.throws(()=>panelRequest({extension:{issue:{id:'123'}}}),/signed in/);});
test('approval is bound to trusted execution mode and switching modes requires a new confirmation',async()=>{
 let mode='SCRIPTED_BROWSER';const f=fixture();const store={get:async k=>structuredClone(f.data.get(k)),create:async(k,v)=>{if(f.data.has(k))throw Error('exists');f.data.set(k,structuredClone(v));}};
 const review=createReviewService({store,readIssue:async()=>({...f.issue}),canEdit:async()=>true,executionMode:()=>mode});
 let s=await review.load('100');s=await review.save('100',{revision:s.revision,sourceHash:s.sourceHash,draft},'reviewer');s=await review.approve('100',{revision:s.revision,sourceHash:s.sourceHash,version:s.current.mission.version,confirm:true,executionMode:'BROWSER_AGENT'},'reviewer');
 assert.equal(s.current.executionMode,'SCRIPTED_BROWSER');mode='BROWSER_AGENT';s=await review.load('100');assert.equal(s.status,'MODE_CHANGED');
 s=await review.approve('100',{revision:s.revision,sourceHash:s.sourceHash,version:s.current.mission.version,confirm:true},'reviewer');assert.equal(s.status,'APPROVED');assert.equal(s.current.executionMode,'BROWSER_AGENT');
});
// A lapsed approval is approved again as it stands: same version, same tick, no new save.
function lapsing(target=null){const f=fixture();let now='2026-12-04T18:00:00.000Z',where=target;const store={get:async k=>structuredClone(f.data.get(k)),create:async(k,v)=>{if(f.data.has(k))throw Error('exists');f.data.set(k,structuredClone(v));}};
 const review=createReviewService({store,readIssue:async()=>({...f.issue}),canEdit:async()=>true,runTarget:async()=>where,clock:()=>now});
 const approveAs=async(actor,o={})=>{const s=await review.load('100');return review.approve('100',{revision:s.revision,sourceHash:s.sourceHash,version:s.current.mission.version,confirm:true,...o},actor);};
 return {f,review,approveAs,at:t=>now=t,moveTo:t=>where=t};}
test('a current approval still refuses a second approval of the same version',async()=>{
 const l=lapsing();let s=await l.review.load('100');await l.review.save('100',{revision:s.revision,sourceHash:s.sourceHash,draft},'user-1');await l.approveAs('user-1');
 l.at('2026-12-05T17:00:00.000Z');await assert.rejects(l.approveAs('user-2'),/already approved/);assert.equal(l.f.data.size,2);
});
test('an expired approval is approved again without a new save, with its own actor and time',async()=>{
 const l=lapsing();let s=await l.review.load('100');await l.review.save('100',{revision:s.revision,sourceHash:s.sourceHash,draft},'user-1');const first=await l.approveAs('user-1');
 l.at('2026-12-05T18:00:01.000Z');
 await assert.rejects(l.approveAs('user-2',{confirm:false}),/Explicit/);await assert.rejects(l.approveAs('user-2',{version:'forged'}),/Save and review/);
 s=await l.approveAs('user-2');
 assert.equal(s.status,'APPROVED');assert.deepEqual(s.history.map(e=>e.type),['DRAFT_SAVED','APPROVED','APPROVED']);
 assert.equal(s.checksVersion,1);assert.deepEqual(s.checksVersions,[1,1,1]);assert.equal(s.current.mission.version,first.current.mission.version);
 assert.equal(s.current.actor,'user-2');assert.equal(s.current.at,'2026-12-05T18:00:01.000Z');assert.equal(s.history[1].actor,'user-1');assert.equal(s.history[1].at,'2026-12-04T18:00:00.000Z');
 // The fresh approval is current again, so a third one is refused.
 await assert.rejects(l.approveAs('user-1'),/already approved/);
});
test('an approval whose run target changed since may be approved again; an older change does not count',async()=>{
 const l=lapsing({executionMode:'OWN_RUNNER',changedAt:'2026-12-04T17:00:00.000Z'});let s=await l.review.load('100');await l.review.save('100',{revision:s.revision,sourceHash:s.sourceHash,draft},'user-1');await l.approveAs('user-1');
 l.at('2026-12-04T19:00:00.000Z');await assert.rejects(l.approveAs('user-1'),/already approved/);
 l.moveTo({executionMode:'OWN_RUNNER',changedAt:'2026-12-04T18:30:00.000Z'});s=await l.approveAs('user-1');
 assert.deepEqual(s.history.map(e=>e.type),['DRAFT_SAVED','APPROVED','APPROVED']);assert.equal(s.current.at,'2026-12-04T19:00:00.000Z');
});
test('approving again keeps the example mark and the not-covered list of the approved save',async()=>{
 const l=lapsing();let s=await l.review.load('100');
 await l.review.save('100',{revision:s.revision,sourceHash:s.sourceHash,draft:{criteria:[EXAMPLE_CHECKS[1]],assumptions:[],questions:[]},examples:true,notCovered:['Hide sold out items']},'user-1');await l.approveAs('user-1');
 l.at('2026-12-06T09:00:00.000Z');s=await l.approveAs('user-1');
 assert.equal(s.current.checksFrom,'EXAMPLES');assert.deepEqual(s.current.notCovered,['Hide sold out items']);
});
test('a target that cannot be read keeps a current approval from being recorded twice',async()=>{
 const f=fixture();const store={get:async k=>structuredClone(f.data.get(k)),create:async(k,v)=>{if(f.data.has(k))throw Error('exists');f.data.set(k,structuredClone(v));}};
 const review=createReviewService({store,readIssue:async()=>({...f.issue}),canEdit:async()=>true,runTarget:async()=>{throw Error('down');},clock:()=>'2026-12-04T18:00:00.000Z'});
 let s=await review.load('100');s=await review.save('100',{revision:s.revision,sourceHash:s.sourceHash,draft},'u');s=await review.approve('100',{revision:s.revision,sourceHash:s.sourceHash,version:s.current.mission.version,confirm:true},'u');
 await assert.rejects(review.approve('100',{revision:s.revision,sourceHash:s.sourceHash,version:s.current.mission.version,confirm:true},'u'),/already approved/);
});
