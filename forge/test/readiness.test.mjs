import test from 'node:test';import assert from 'node:assert/strict';import {readinessOf} from '../src/review/readiness.mjs';
const now=Date.parse('2026-12-04T10:00:00Z');
const state=()=>({issue:{id:'1',status:'Ready for QA'},status:'APPROVED',revision:2,current:{type:'APPROVED',at:new Date(now).toISOString(),executionMode:'BROWSER_AGENT',mission:{criteria:['See "3 products".'],questions:[]}},execution:{enabled:false,remaining:0}});
const options={now,mode:'BROWSER_AGENT',secretConfigured:true,policy:{issueIds:['1'],qaStatus:'Ready for QA',repository:'owner/repo',vercelProject:'demo',vercelTeam:'team'}};
const row=(r,id)=>r.rows.find(x=>x.id===id);
test('configured and approved is still paused, with external checks unverified; input unchanged',()=>{const s=state(),before=structuredClone(s);const r=readinessOf(s,options);assert.equal(row(r,'mission').status,'ready');assert.equal(row(r,'execution').status,'paused');assert.equal(row(r,'preview').status,'unknown');assert.equal(row(r,'runner').status,'unknown');assert.deepEqual(s,before);assert.equal(r.readOnly,true);});
test('fresh install identifies missing setup separately from pause',()=>{const r=readinessOf({...state(),status:'EMPTY',current:null},{now,mode:'BROWSER_AGENT'});for(const id of ['mission','criteria','scope','preview','runner'])assert.equal(row(r,id).status,'blocked');assert.equal(row(r,'execution').status,'paused');});
for(const status of ['DRAFT','STALE','MODE_CHANGED','NEEDS_CLARIFICATION'])test(status+' cannot show approved readiness',()=>assert.equal(row(readinessOf({...state(),status},options),'mission').status,'blocked'));
for(const at of ['invalid',new Date(now-86400001).toISOString(),new Date(now+1).toISOString()])test('invalid or expired approval '+at,()=>{const s=state();s.current.at=at;assert.equal(row(readinessOf(s,options),'mission').status,'blocked');});
test('unsupported criteria and QA mismatch are actionable',()=>{const s=state();s.current.mission.criteria.push('It should look good');s.issue.status='To Do';const r=readinessOf(s,options);assert.match(row(r,'criteria').detail,/2/);assert.equal(row(r,'status').status,'blocked');});
test('old job never makes current preview ready; no secret or configuration values returned',()=>{const s=state();s.execution.jobs=[{previewUrl:'https://old.example',build:'old'}];const r=readinessOf(s,options);assert.equal(row(r,'preview').status,'unknown');assert.ok(!JSON.stringify(r).includes('owner/repo'));});

const customerState=()=>({...state(),projectConfig:{defaultPreviewUrl:'https://synthetic.vercel.app/'},customerAllowance:{executionEnabled:false,remaining:0}});
const customerOptions={...options,policy:{qaStatus:'Ready for QA'},secretConfigured:false,customer:{state:'CONNECTED_PAUSED'}};
test('customer connection does not require legacy issue allowlist or GitHub mapping',()=>{
 const s=customerState(),before=structuredClone(s),r=readinessOf(s,customerOptions);
 assert.equal(r.path,'CUSTOMER');assert.equal(row(r,'scope'),undefined);assert.equal(row(r,'runner').status,'ready');assert.equal(row(r,'preview').status,'unknown');assert.equal(row(r,'execution').status,'paused');assert.deepEqual(s,before);
 assert.doesNotMatch(JSON.stringify(r),/HOSTED-SETUP|operator.*configure this synthetic issue/);
});
for(const connection of ['NOT_CONNECTED','DISCONNECTED','REVOKED','PREVIEW_CHANGED','SETUP_UNCONFIRMED','UNAVAILABLE'])test('customer connection fails closed: '+connection,()=>{
 const r=readinessOf(customerState(),{...customerOptions,customer:{state:connection}});assert.equal(row(r,'runner').status,'blocked');assert.equal(row(r,'execution').status,'paused');
});
test('customer preview and approval still required despite confirmed connection',()=>{
 const s=customerState();s.projectConfig={};s.status='STALE';const r=readinessOf(s,customerOptions);
 assert.equal(row(r,'preview').status,'blocked');assert.equal(row(r,'mission').status,'blocked');
});
test('customer allowance determines pause independently of legacy execution',()=>{
 const s=customerState();s.execution={enabled:true,remaining:10};assert.equal(row(readinessOf(s,customerOptions),'execution').status,'paused');
 s.customerAllowance={executionEnabled:true,remaining:1};s.execution={enabled:false,remaining:0};assert.equal(row(readinessOf(s,customerOptions),'execution').status,'unknown');
 s.customerAllowance.remaining=0;assert.equal(row(readinessOf(s,customerOptions),'execution').status,'paused');
});
test('appointment transitions require starting states even on customer path',()=>{
 const s=customerState();s.current.mission.criteria=['See "Appointment Desk".','See "No appointment booked".','From "No appointment booked", click "Book appointment", then see "Booking confirmed: Tuesday 10:00".','From "Booking confirmed: Tuesday 10:00", click "Clear booking", then see "No appointment booked".'];
 assert.equal(row(readinessOf(s,customerOptions),'criteria').status,'ready');
 s.current.mission.criteria[2]='Click "Book appointment", then see "Booking confirmed: Tuesday 10:00".';
 assert.equal(row(readinessOf(s,customerOptions),'criteria').status,'blocked');
});
