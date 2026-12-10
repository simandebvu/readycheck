import test from 'node:test';import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createReviewService} from '../src/review/service.mjs';
import {createCustomerAdmission} from '../src/customer/admission.mjs';
import {createOwnRunnerService,readOwnConfig} from '../src/own-runner/service.mjs';
import {readinessOf} from '../src/review/readiness.mjs';
import {passBlocker} from '../src/review/panel-status.mjs';
import {approvalLapse,APPROVAL_HOURS} from '../src/execution/presentation.mjs';
import {classifyIssueRow} from '../src/dashboard/service.mjs';

// Panel, server re-approve and admission share one rule: run target settings saved after an approval end it, in every mode.
test('a run target change in hosted mode: the panel, the server re-approve and admission agree',async()=>{
 let t=Date.parse('2026-12-09T10:00:00.000Z');const iso=()=>new Date(t).toISOString();
 const data=new Map(),secrets=new Map(),remote=[];
 const store={get:async k=>structuredClone(data.get(k)),set:async(k,v)=>{data.set(k,structuredClone(v));},create:async(k,v)=>{if(data.has(k))throw Error('exists');data.set(k,structuredClone(v));}};
 const issue={id:'100',key:'APP-1',projectKey:'APP',title:'T',description:'Shows "3 products".',status:'Ready for QA'};
 const runTarget=i=>readOwnConfig(store,i.projectKey);
 const review=createReviewService({store,readIssue:async()=>({...issue}),canEdit:async()=>true,executionMode:()=>'BROWSER_AGENT',runTarget,clock:iso});
 const own=createOwnRunnerService({store,secrets:{get:async()=>null},canAdminister:async()=>true,now:()=>t});
 const admission=createCustomerAdmission({store,secrets:{get:async k=>secrets.get(k),create:async(k,v)=>{secrets.set(k,v);}},review,projectConfig:{get:async()=>({defaultPreviewUrl:'https://app.vercel.app/',qaStatus:'Ready for QA'})},enabled:()=>true,runLimit:()=>5,remote:async()=>{remote.push(t);return {id:'r'+remote.length};},verifyTarget:async()=>({sha:String(remote.length).repeat(40)}),ownRunner:{enabled:()=>false,config:k=>readOwnConfig(store,k)},now:()=>t});
 data.set('hosted-setup-v1:APP:1',{revision:1,operation:'CONNECT'});
 const approve=s=>review.approve('100',{revision:s.revision,sourceHash:s.sourceHash,version:s.current.mission.version,confirm:true},'u');
 const run=s=>admission.request('100',{confirm:true,revision:s.revision,version:s.current.mission.version,sourceHash:s.sourceHash,previewUrl:'https://app.vercel.app/'},'u');
 // What the panel sees: the state as enrich() hands it over, with the run target's changedAt in every mode.
 const panel=async()=>{const s=await review.load('100'),cfg=await readOwnConfig(store,'APP');s.runTargetChangedAt=cfg?.changedAt??null;const r=readinessOf(s,{mode:'BROWSER_AGENT',customer:{state:'CONNECTED_PAUSED'},now:t}).rows.find(x=>x.id==='mission');return {s,r,lapse:approvalLapse({at:s.current.at,target:{changedAt:s.runTargetChangedAt},now:t})};};

 let s=await review.load('100');s=await review.save('100',{revision:s.revision,sourceHash:s.sourceHash,draft:{criteria:['See "3 products".'],assumptions:[],questions:[]}},'u');
 s=await approve(s);
 let p=await panel();assert.equal(p.r.status,'ready');assert.deepEqual(p.lapse,{expired:false,moved:false});
 await assert.rejects(approve(p.s),/already approved/);

 // A Jira admin saves "ReadyCheck's browser" over the default settings: that records a change, and the project stays hosted.
 t+=60000;const saved=await own.saveConfig('APP',{executionMode:'HOSTED'},'admin');assert.equal(saved.executionMode,'HOSTED');assert.ok(saved.changedAt);
 t+=60000;p=await panel();
 assert.equal(p.r.status,'blocked');assert.equal(p.r.detail,'Where these checks run changed after they were approved.');assert.match(p.r.next,/Approve the checks again in this panel/);
 assert.deepEqual(p.lapse,{expired:false,moved:true});
 assert.equal(passBlocker({moved:p.lapse.moved}).pill,'Approve again');
 await assert.rejects(run(p.s),/run location changed/i);assert.equal(remote.length,0);

 // The server accepts the re-approval the panel offers, and admission then accepts the run.
 t+=60000;s=await approve(p.s);assert.equal(s.status,'APPROVED');
 p=await panel();assert.equal(p.r.status,'ready');assert.deepEqual(p.lapse,{expired:false,moved:false});
 const queued=await run(p.s);assert.equal(queued.status,'QUEUED');assert.equal(remote.length,1);

 // The board reads the same settings once per project and shows the pass as lapsed only while the change is newer.
 const reviewState={status:'APPROVED',revision:p.s.revision,current:p.s.current};
 const row=target=>classifyIssueRow({issue:{...issue,statusCategory:'indeterminate'},reviewState,hostedJobs:[{missionVersion:p.s.current.mission.version,approvalRevision:p.s.revision,mode:'BROWSER_AGENT',startedAt:iso(),result:{verdict:'PASSED',completedAt:iso()}}],runTarget:target,now:t});
 assert.equal(row(await readOwnConfig(store,'APP')).approvalLapsed,false);
 assert.equal(row({changedAt:new Date(t+1000).toISOString()}).approvalLapsed,true);
});

test('the panel, the re-approve check and admission share one configurable approval expiry boundary',async()=>{
 const at='2026-12-09T10:00:00.000Z',edge=Date.parse(at)+APPROVAL_HOURS*3600000;
 assert.equal(approvalLapse({at,now:edge}).expired,false);assert.equal(approvalLapse({at,now:edge+1}).expired,true);
 // Configurable 72h and no-time-expiry (0) policies.
 assert.equal(approvalLapse({at,now:edge+3600000,expiryHours:72}).expired,false);
 assert.equal(approvalLapse({at,now:Date.parse(at)+72*3600000+1,expiryHours:72}).expired,true);
 assert.equal(approvalLapse({at,now:Date.parse(at)+365*86400000,expiryHours:0}).expired,false);
 assert.equal(approvalLapse({at,target:{changedAt:'2026-12-09T11:00:00.000Z'},now:Date.parse(at)+365*86400000,expiryHours:0}).moved,true,'target changes still invalidate even with no time expiry');
 const admission=await readFile(new URL('../src/customer/admission.mjs',import.meta.url),'utf8');
 assert.match(admission,/approvalTooOld\(s\.current\.at,now\(\),expiryHours\)/);assert.match(admission,/targetChangedSince\(oc,s\.current\.at\)/);
 // The panel judges expiry on server time (the last answer's readiness.checkedAt plus the time since), not the browser clock.
 const main=await readFile(new URL('../src/main.js',import.meta.url),'utf8');
 assert.match(main,/approvalLapse\(\{at:s\.current\?\.at,target:\{changedAt:s\.runTargetChangedAt\?\?s\.ownRunner\?\.changedAt\},now:serverNow\(\),expiryHours\}\)/);
 assert.match(main,/approvalTooOld\(s\.current\?\.at,serverNow\(\),expiryHours\)/);assert.doesNotMatch(main,/approvalTooOld\(s\.current\?\.at\)/);
});
