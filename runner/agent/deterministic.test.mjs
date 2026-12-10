import test from 'node:test';
import assert from 'node:assert/strict';
import {canRunDeterministically,runDeterministicLoop} from './deterministic.mjs';
import {createApprovedExecutor} from './executor.mjs';
import {createBrowserDriver} from './browser.mjs';
import {readConfig} from '../own/config.mjs';
import {createOwnExecutor} from '../own/executor.mjs';

test('canRunDeterministically accepts all structured browser rules and rejects free text',()=>{
 assert.equal(canRunDeterministically([
  'See "3 products".',
  'From "3 products", click "Available only", then see "2 products".',
  'From "3 products", click "Available only", then no longer see "Camp Mug".',
  'From "3 products", click "Available only", then still see "Trail Backpack".',
  'From "2 products", click "Checkout", then URL contains "/checkout".',
  'URL contains "/checkout".',
  'No console errors.',
  'No failed requests.'
 ]),true);
 assert.equal(canRunDeterministically(['See "3 products".','Make sure checkout feels fast']),false);
 assert.equal(canRunDeterministically(['Must not see "Error".']),false);
 assert.equal(canRunDeterministically([]),false);
});

test('runDeterministicLoop executes multi-step checks with 0 AI calls and continuous stage progress',async()=>{
 const states=[
  {url:'https://shop.example.test/',text:'Field Supply\n3 products\nCamp Mug\nTrail Backpack',controls:[{id:'c0',role:'button',name:'Available only',actions:['click']},{id:'c1',role:'link',name:'Checkout',actions:['click']}]},
  {url:'https://shop.example.test/?available=1',text:'Field Supply\n2 products\nTrail Backpack',controls:[{id:'c0',role:'link',name:'Checkout',actions:['click']}]},
  {url:'https://shop.example.test/checkout',text:'Field Supply\nCheckout summary',controls:[]}
 ];
 let idx=0,auths=0;
 const browser={
  async observe(id){return {id,...states[idx]};},
  async act(){idx++;},
  telemetry(){return {httpStatus:200,consoleErrors:[],pageErrors:[],failedRequests:[]};},
  async screenshot(){return {mime:'image/jpeg',data:'AAAA'};}
 };
 const mission={
  criteria:[
   'See "3 products".',
   'From "3 products", click "Available only", then see "2 products".',
   'From "3 products", click "Available only", then no longer see "Camp Mug".',
   'From "3 products", click "Available only", then still see "Trail Backpack".',
   'From "2 products", click "Checkout", then URL contains "/checkout".',
   'No console errors.',
   'No failed requests.'
  ]
 };
 const res=await runDeterministicLoop({mission,browser,authorize:async()=>{auths++;}});
 assert.equal(res.verdict,'PASSED');
 assert.equal(res.provenance,'DETERMINISTIC');
 assert.equal(res.modelCalls,0);
 assert.equal(res.history.length,2);
 assert.ok(auths>=5);
 assert.deepEqual(res.stageProgress,{
  passed:7,failed:0,inconclusive:0,total:7,percent:100,
  stages:[
   {criterion:0,status:'PASSED',kind:'state'},
   {criterion:1,status:'PASSED',kind:'transition'},
   {criterion:2,status:'PASSED',kind:'absence'},
   {criterion:3,status:'PASSED',kind:'persistence'},
   {criterion:4,status:'PASSED',kind:'url_transition'},
   {criterion:5,status:'PASSED',kind:'no_console_errors'},
   {criterion:6,status:'PASSED',kind:'no_failed_requests'}
  ]
 });
 assert.match(res.reason,/7\/7 criteria verified \(100%, 0 AI calls\)/);
});

test('runDeterministicLoop reports partial stage progress and surfaces console/network telemetry on failure',async()=>{
 const states=[
  {url:'https://shop.example.test/',text:'Field Supply\n3 products',controls:[{id:'c0',role:'button',name:'Checkout',actions:['click']}]},
  {url:'https://shop.example.test/',text:'Field Supply\n3 products\nSomething went wrong',controls:[]}
 ];
 let idx=0;
 const browser={
  async observe(id){return {id,...states[idx]};},
  async act(){idx++;},
  telemetry(){return {httpStatus:200,consoleErrors:['TypeError: cart is undefined'],pageErrors:[],failedRequests:[{method:'POST',path:'/api/checkout',status:500}]};}
 };
 const mission={
  criteria:[
   'See "3 products".',
   'From "3 products", click "Checkout", then URL contains "/checkout".',
   'No console errors.',
   'No failed requests.'
  ]
 };
 const res=await runDeterministicLoop({mission,browser,authorize:async()=>{}});
 assert.equal(res.verdict,'FAILED');
 assert.equal(res.stageProgress.passed,1);
 assert.equal(res.stageProgress.failed,3);
 assert.equal(res.stageProgress.percent,25);
 assert.ok(res.evidence.some(l=>l.includes('Telemetry: POST /api/checkout returned HTTP 500')));
 assert.ok(res.evidence.some(l=>l.includes('Telemetry: browser error — TypeError: cart is undefined')));
});

test('own-runner deterministic mode boots without any LLM API key and completes deterministically',async()=>{
 const cfg=readConfig({
  READYCHECK_URL:'https://abc.atlassian-dev.net/x1/trigger',
  READYCHECK_STATE_DIR:'/tmp/rc-state',
  READYCHECK_ALLOWED_ORIGINS:'https://staging.example.test',
  READYCHECK_MODEL_KIND:'deterministic'
 },['--once']);
 assert.equal(cfg.model,null);
 assert.equal(cfg.deterministicFirst,true);
 assert.equal(cfg.maxSteps,12);

 const states=[
  {url:'https://staging.example.test/',text:'Shop\n3 products',controls:[{id:'c0',role:'button',name:'Filter',actions:['click']}]},
  {url:'https://staging.example.test/?f=1',text:'Shop\n2 products',controls:[]}
 ];
 let step=0;
 const execute=createOwnExecutor({
  call:async()=>({authorized:true,jobId:'job-1',missionVersion:'v1'}),
  allowedOrigins:['https://staging.example.test'],
  providerFactory:null,
  preferDeterministic:true,
  browserFactory:async()=>({
   open:async()=>{},
   observe:async id=>({id,...states[step]}),
   act:async()=>{step++;},
   telemetry:()=>({httpStatus:200,consoleErrors:[],pageErrors:[],failedRequests:[]}),
   close:async()=>{}
  })
 });
 const result=await execute({
  id:'job-1',slot:1,token:'t'.repeat(24),
  mission:{version:'v1',criteria:['See "3 products".','From "3 products", click "Filter", then see "2 products".','No console errors.']},
  target:{url:'https://staging.example.test/'},
  evidencePolicy:'FULL',
  expiresAt:Date.now()+60000
 });
 assert.equal(result.verdict,'PASSED');
 assert.equal(result.provenance,'DETERMINISTIC');
 assert.equal(result.integrity,true);
 assert.deepEqual(result.counts,{passed:3,failed:0,total:3});
});

test('hosted createApprovedExecutor uses deterministic execution with 0 model calls when preferDeterministic is true',async()=>{
 let providerConstructed=0;
 const job={
  id:'j-det-1',slot:1,token:'tok-1',mode:'BROWSER_AGENT',jobKind:'CUSTOMER',
  mission:{version:'mv1',criteria:['See "3 products".','From "3 products", click "Filter", then see "2 products".']},
  deployment:{url:'https://preview.vercel.app/',sha:'abc1234'}
 };
 const states=[
  {url:'https://preview.vercel.app/',text:'Store\n3 products',controls:[{id:'c0',role:'button',name:'Filter',actions:['click']}]},
  {url:'https://preview.vercel.app/',text:'Store\n2 products',controls:[]}
 ];
 let step=0;
 const exec=createApprovedExecutor({
  preferDeterministic:true,
  call:async()=>({authorized:true,jobId:job.id,missionVersion:'mv1',build:'abc1234'}),
  verify:async()=>({synthetic:true,reset:'fresh-browser-context',origin:'https://preview.vercel.app',fixtureHash:'h1'}),
  browserFactory:async()=>({
   open:async()=>{},
   observe:async id=>({id,...states[step]}),
   act:async()=>{step++;},
   telemetry:()=>({httpStatus:200,consoleErrors:[],pageErrors:[],failedRequests:[]}),
   frames:()=>[],
   close:async()=>{}
  }),
  providerFactory:()=>{providerConstructed++;throw Error('Model must not be called');}
 });
 const res=await exec(job);
 assert.equal(providerConstructed,0);
 assert.equal(res.verdict,'PASSED');
 assert.equal(res.provenance,'DETERMINISTIC');
 assert.equal(res.modelCalls,0);
 assert.equal(res.integrity,true);
});

