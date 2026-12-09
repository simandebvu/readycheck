import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createInstantCheckService,formatEvidenceComment} from '../src/review/live-check.mjs';
import {createReviewService} from '../src/review/service.mjs';
import {previewPlan} from '../src/review/preview-plan.mjs';
import {classifyIssueRow,summarizeBoard} from '../src/dashboard/service.mjs';
const html=await readFile(new URL('./fixtures/appointment-desk.html',import.meta.url),'utf8');
const target='https://appointment-desk-synthetic.vercel.app/'; // Mocked only; never fetched.
const criteria=['HTTP 200','Title contains "Appointment Desk"','Click "Book appointment", then see "Booking confirmed"'];
async function fixture({enabled=true,body=html,status=200}={}){
 const values=new Map();let requests=0;
 let issue={id:'901',key:'DEMO-2',projectKey:'DEMO',title:'Book a fictional appointment',description:'Booking must confirm the selected slot.',status:'In QA'};
 const store={get:async k=>structuredClone(values.get(k)),create:async(k,v)=>{if(values.has(k))throw Error('exists');values.set(k,structuredClone(v));},set:async(k,v)=>values.set(k,structuredClone(v))};
 const at=Date.parse('2026-12-05T10:00:00Z');
 const review=createReviewService({store,readIssue:async()=>({...issue}),canEdit:async()=>true,clock:()=>new Date(at).toISOString()});
 const check=createInstantCheckService({store,review,executionAllowed:()=>enabled,now:()=>at+1000,clock:()=>new Date(at+1000).toISOString(),fetcher:async(url,options)=>{
  requests++;assert.equal(url,target);assert.equal(options.method,'GET');assert.equal(options.redirect,'manual');
  return {status,ok:status>=200&&status<300,text:async()=>body};
 }});
 async function save(cs){const s=await review.load('901');return review.save('901',{revision:s.revision,sourceHash:s.sourceHash,draft:{criteria:cs,assumptions:[],questions:[]}},'reviewer');}
 async function approve(){const s=await review.load('901');return review.approve('901',{revision:s.revision,sourceHash:s.sourceHash,version:s.current.mission.version,confirm:true},'reviewer');}
 return {review,check,save,approve,run:()=>check.run('901',{previewUrl:target},'reviewer'),requests:()=>requests,issue:()=>issue,change:()=>{issue={...issue,description:'Updated requirement'};}};
}
test('second app: classify supported checks without executing or treating a plan as evidence',()=>{
 const plan=previewPlan(criteria);
 assert.deepEqual(plan.map(c=>c.kind),['HTTP_STATUS','DOCUMENT_TITLE','BROWSER_REQUIRED']);
 assert.ok(plan.every(c=>c.status==='UNVERIFIED'));
 assert.equal(previewPlan(['Title contains "Appointment Desk" and click "Book"'])[0].kind,'BROWSER_REQUIRED');
});
test('second app: approved mixed mission checks title, but broken booking remains unverified',async()=>{
 const f=await fixture();await f.save(criteria);
 await assert.rejects(f.run(),/Approve/);assert.equal(f.requests(),0);
 await f.approve();const r=await f.run();
 assert.equal(r.verdict,'PARTIAL');assert.equal(r.browserBehavior,'UNVERIFIED');
 assert.deepEqual(r.coverage,{previewPassed:2,previewFailed:0,browserRequired:1});
 assert.deepEqual(r.criteriaResults.map(c=>c.status),['PASSED','PASSED','NEEDS_BROWSER']);
 assert.match(JSON.stringify(formatEvidenceComment(r)),/Nothing was checked in a browser/);
 const row=classifyIssueRow({issue:f.issue(),reviewState:await f.review.load('901'),instantChecks:[r]});
 assert.equal(row.bucket,'NEEDS_BROWSER');assert.equal(summarizeBoard('DEMO',[row],{}).shipConfidence,'UNVERIFIED');
 f.change();await assert.rejects(f.run(),/Approve/);
 assert.equal(classifyIssueRow({issue:f.issue(),reviewState:await f.review.load('901'),instantChecks:[r]}).bucket,'STALE');
});
test('second app: a passing preview-only mission never becomes a verified browser pass',async()=>{
 const f=await fixture();await f.save(criteria.slice(0,2));await f.approve();const r=await f.run();
 assert.equal(r.verdict,'PASSED');assert.equal(r.browserBehavior,'UNVERIFIED');
 const row=classifyIssueRow({issue:f.issue(),reviewState:await f.review.load('901'),instantChecks:[r]});
 assert.equal(row.bucket,'NEEDS_BROWSER');assert.equal(summarizeBoard('DEMO',[row],{}).counts.verifiedPassed,0);
 await f.save(criteria);await assert.rejects(f.run(),/Approve/);
});
test('second app: wrong title fails independently of HTTP success',async()=>{
 const f=await fixture({body:html.replace('<title>Appointment Desk','<title>Wrong app')});await f.save(criteria);await f.approve();const r=await f.run();
 assert.equal(r.verdict,'FAILED');assert.equal(r.criteriaResults[2].status,'NEEDS_BROWSER');
});
test('second app: disabled execution blocks even an approved mission without a request',async()=>{
 const f=await fixture({enabled:false});await f.save(criteria);await f.approve();await assert.rejects(f.run(),/quick page check is paused/);assert.equal(f.requests(),0);assert.deepEqual(await f.check.list('901'),[]);
});
for(const status of [302,401,500])test(`second app: HTTP ${status} cannot become passing evidence`,async()=>{
 const f=await fixture({status});await f.save(criteria);await f.approve();const r=await f.run();assert.equal(r.verdict,'BLOCKED');assert.equal(r.browserBehavior,'UNVERIFIED');
});
