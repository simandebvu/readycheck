import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {createProjectConfigService} from '../src/review/project-config.mjs';
import {createSiteTokenService,siteTokenKey,siteCheckKey} from '../src/review/site-token.mjs';
import {createSiteCheckService,readSiteCheck,tokenRef,SITE_VERIFIED,SITE_VERIFIED_VERCEL,CHECK_RATE_LIMITED,CONNECT_FIRST,CHECK_CHANGED} from '../src/review/site-check.mjs';
import {createTargetCheck} from '../src/customer/target-check.mjs';
import {setupSteps,setupSummary} from '../src/dashboard/setup-steps.mjs';
import {classify,requiresReview} from '../src/privacy/records.mjs';
import {INSPECT_FAILED} from '../src/shared/target.mjs';
// "Check site": the inspection a run would make, asked for by an administrator. Nothing here touches the network.
const SITE='https://shop.example.com/',ORIGIN='https://shop.example.com',VERCEL='https://shop-demo.vercel.app/';
const TOKEN='rc1_'+'A'.repeat(22),OTHER='rc1_'+'B'.repeat(22);
const AT='2026-12-08T09:00:00.000Z',NOW=Date.parse(AT);
const memory=()=>{const data=new Map(),calls=[];return {data,calls,get:async k=>structuredClone(data.get(k)),set:async(k,v)=>{calls.push(['set',k]);data.set(k,structuredClone(v));},delete:async k=>{calls.push(['delete',k]);data.delete(k);},deleteSecret:async()=>{},create:async(k,v)=>{calls.push(['create',k]);if(data.has(k))throw Error('exists');data.set(k,structuredClone(v));}};};
const receipt=url=>({ok:true,receipt:{url,sha:'a'.repeat(40),fixtureHash:'b'.repeat(64),origin:new URL(url).origin,synthetic:true,reset:'fresh-browser-context',targetType:'CONTENT_FINGERPRINT'}});
// A project with a saved preview, a token and a connection, checked through the real targetCheck with stand-in inspectors.
function fixture({url=SITE,token=TOKEN,connected=true,admin=true,reply=()=>receipt(url),local=async u=>receipt(u).receipt,anyHost=true}={}){
 const store=memory(),asked=[],fetched=[];
 store.data.set('project-config-v1:SHOP',{projectKey:'SHOP',defaultPreviewUrl:url});
 if(token)store.data.set(siteTokenKey('SHOP'),{token,origin:new URL(url).origin,createdAt:AT,createdBy:'admin'});
 if(connected)store.data.set('hosted-setup-v1:SHOP:1',{revision:1,operation:'CONNECT'});
 const target=createTargetCheck({store,anyHost:()=>anyHost,inspectLocal:async(u,o)=>{fetched.push(u);return local(u,o);},inspectRemote:async body=>{asked.push(body);return reply();}});
 const canAdminister=async()=>admin,previewUrlFor=async()=>store.data.get('project-config-v1:SHOP')?.defaultPreviewUrl??'';
 const checks=createSiteCheckService({store,canAdminister,previewUrlFor,verifyTarget:target.verifyTarget,clock:()=>AT});
 const tokens=createSiteTokenService({store,canAdminister,previewUrlFor,enabled:()=>true,newToken:()=>OTHER,clock:()=>AT});
 const config=createProjectConfigService({store,canAdminister,clock:()=>AT});
 store.calls.length=0;
 return {store,asked,fetched,checks,tokens,config};
}

test('only an administrator can check the site, and nothing is asked or stored for anyone else',async()=>{
 const f=fixture({admin:false});
 await assert.rejects(f.checks.check('SHOP','user'),{message:'Jira administrator permission and Administer Projects permission are required to check the site.'});
 await assert.rejects(f.checks.check('SHOP',''),{message:'Sign in to Jira before checking the site.'});
 await assert.rejects(f.checks.check('bad key','user'),{message:'Invalid Jira project key.'});
 assert.deepEqual(f.asked,[]);assert.deepEqual(f.fetched,[]);assert.deepEqual(f.store.calls,[]);
 const backend=await readFile(new URL('../src/dashboard/backend.js',import.meta.url),'utf8');
 const resolver=backend.slice(backend.indexOf("resolver.define('dashboard.checkSite'"),backend.indexOf("resolver.define('dashboard.testSignIn'"));
 assert.match(resolver,/siteChecks\.check\(projectKey,actor\)/);assert.doesNotMatch(resolver,/payload/,'the page sends no address');
 assert.match(backend,/createSiteCheckService\(\{store:kvStore,canAdminister,/);assert.doesNotMatch(backend,/getSecret/);
});
test('a verified site: the fixed sentence, the same signed inspection a run makes, and a stored outcome',async()=>{
 const f=fixture();
 const r=await f.checks.check('shop','admin');
 assert.deepEqual(r,{ok:true,text:SITE_VERIFIED,check:{hasToken:true,ok:true,at:AT,origin:ORIGIN}});
 assert.equal(SITE_VERIFIED,'Site verified. The marker file and token are in place.');
 assert.deepEqual(f.asked,[{projectKey:'SHOP',setupRevision:1,siteToken:TOKEN}]);assert.deepEqual(f.fetched,[]);
 assert.deepEqual(f.store.data.get(siteCheckKey('SHOP')),{ok:true,at:AT,origin:ORIGIN,tokenRef:tokenRef(TOKEN)});
 assert.ok(!JSON.stringify(f.store.data.get(siteCheckKey('SHOP'))).includes(TOKEN),'the token is not stored a second time');
 assert.deepEqual(await f.checks.view('SHOP'),{hasToken:true,ok:true,at:AT,origin:ORIGIN});
});
test('a check reserves no run, changes no allowance and creates no job',async()=>{
 for(const f of [fixture(),fixture({reply:()=>({ok:false,error:INSPECT_FAILED})}),fixture({url:VERCEL,token:null})]){
  await f.checks.check('SHOP','admin');
  assert.deepEqual(f.store.calls,[['set',siteCheckKey('SHOP')]],'one write: the outcome');
  assert.ok(![...f.store.data.keys()].some(k=>/job|execution|allowance|budget|signin/.test(k)));
 }
 const service=(await readFile(new URL('../src/review/site-check.mjs',import.meta.url),'utf8')).split('\n').filter(l=>!l.trim().startsWith('//')).join('\n');
 assert.doesNotMatch(service,/store\.create|customer-job|allowance|Secret|fetch\(|invokeRemote/);
});
test('every failure is the one fixed sentence, and nothing from the site reaches the page',async()=>{
 const cases=[
  fixture({reply:()=>({ok:false,error:INSPECT_FAILED})}),
  fixture({reply:()=>({ok:false,error:'<html>secret page text</html>'})}),
  fixture({reply:()=>{throw Error('ECONNREFUSED 10.0.0.1:443');}}),
  fixture({reply:()=>({...receipt(SITE),receipt:{...receipt(SITE).receipt,origin:'https://other.example.com'}})}),
  fixture({token:null})
 ];
 for(const f of cases){
  const r=await f.checks.check('SHOP','admin');
  assert.equal(r.ok,false);assert.equal(r.text,'The site could not be verified. Check the address and the marker file.');
  assert.deepEqual(Object.keys(r).sort(),['check','ok','text']);assert.deepEqual(Object.keys(r.check).sort(),['at','hasToken','ok','origin']);
  assert.equal(f.store.data.get(siteCheckKey('SHOP')).ok,false);
 }
 assert.deepEqual(cases[4].asked,[],'without a token nothing is asked of the service');
 // A failed check replaces an earlier success.
 const f=fixture();await f.checks.check('SHOP','admin');
 const again=createSiteCheckService({store:f.store,canAdminister:async()=>true,previewUrlFor:async()=>SITE,verifyTarget:async()=>{throw Error('raw text');},clock:()=>AT});
 assert.equal((await again.check('SHOP','admin')).text,INSPECT_FAILED);assert.equal((await f.checks.view('SHOP')).ok,false);
});
test('the rate limit answers with its own sentence and stores nothing',async()=>{
 const f=fixture({reply:()=>({ok:false,error:'Too many checks of this site were asked for in the last hour. Try again later.'})});
 assert.deepEqual(await f.checks.check('SHOP','admin'),{ok:false,text:CHECK_RATE_LIMITED});
 assert.equal(CHECK_RATE_LIMITED,'Too many checks of this site were asked for in the last hour. Try again later.');
 assert.deepEqual(f.store.calls,[]);
});
test('a site outside *.vercel.app needs the project connected first; nothing is asked or stored until then',async()=>{
 const f=fixture({connected:false});
 assert.deepEqual(await f.checks.check('SHOP','admin'),{ok:false,text:CONNECT_FIRST});
 assert.deepEqual(f.asked,[]);assert.deepEqual(f.store.calls,[]);
 f.store.data.set('hosted-setup-v1:SHOP:1',{revision:1,operation:'CONNECT'});f.store.data.set('hosted-setup-v1:SHOP:2',{revision:2,operation:'DISCONNECT'});
 assert.equal((await f.checks.check('SHOP','admin')).text,CONNECT_FIRST);
 f.store.data.set('hosted-setup-v1:SHOP:3',{revision:3,operation:'CONNECT'});
 assert.equal((await f.checks.check('SHOP','admin')).ok,true);assert.equal(f.asked[0].setupRevision,3);
});
test('a *.vercel.app site is inspected by Jira, needs no token or connection, and has its own sentence',async()=>{
 for(const anyHost of [true,false]){
  const f=fixture({url:VERCEL,token:null,connected:false,anyHost});
  assert.deepEqual(await f.checks.check('SHOP','admin'),{ok:true,text:'Site verified. The marker file is in place.',check:{hasToken:false,ok:true,at:AT,origin:'https://shop-demo.vercel.app'}});
  assert.deepEqual(f.fetched,[VERCEL]);assert.deepEqual(f.asked,[]);
  assert.deepEqual(f.store.data.get(siteCheckKey('SHOP')),{ok:true,at:AT,origin:'https://shop-demo.vercel.app'});
 }
 assert.equal(SITE_VERIFIED_VERCEL,'Site verified. The marker file is in place.');
 const bad=fixture({url:VERCEL,token:null,local:async()=>{throw Error('Unexpected token < in JSON at position 0');}});
 assert.deepEqual(await bad.checks.check('SHOP','admin'),{ok:false,text:INSPECT_FAILED,check:{hasToken:false,ok:false,at:AT,origin:'https://shop-demo.vercel.app'}});
});
test('no saved preview, or erasure started: refused before anything is asked',async()=>{
 const f=fixture();f.store.data.delete('project-config-v1:SHOP');
 await assert.rejects(f.checks.check('SHOP','admin'),{message:'Save a preview site before checking it.'});
 const g=fixture();g.store.data.set('privacy-erasure-v1',{state:'ERASING'});
 await assert.rejects(g.checks.check('SHOP','admin'),/data removal/);
 assert.deepEqual(f.asked,[]);assert.deepEqual(g.asked,[]);
});
test('the stored outcome is cleared when the token is replaced',async()=>{
 const f=fixture();await f.checks.check('SHOP','admin');
 assert.equal((await f.checks.view('SHOP')).ok,true);
 await f.tokens.create('SHOP','admin');
 assert.equal(f.store.data.has(siteCheckKey('SHOP')),false);
 assert.deepEqual(await f.checks.view('SHOP'),{hasToken:true,ok:null,at:null,origin:ORIGIN});
 // Even a record that was left behind does not count for another token.
 f.store.data.set(siteCheckKey('SHOP'),{ok:true,at:AT,origin:ORIGIN,tokenRef:tokenRef(TOKEN)});
 assert.equal((await f.checks.view('SHOP')).ok,null);
});
test('the stored outcome is cleared when the preview address changes',async()=>{
 const before=process.env.READYCHECK_ANY_HOST_ENABLED;process.env.READYCHECK_ANY_HOST_ENABLED='true';
 try{
 const f=fixture();await f.checks.check('SHOP','admin');
 await f.config.save('SHOP',{defaultPreviewUrl:'https://other.example.com/'},'admin');
 assert.equal(f.store.data.has(siteCheckKey('SHOP')),false);assert.equal(f.store.data.has(siteTokenKey('SHOP')),false);
 assert.deepEqual(await f.checks.view('SHOP'),{hasToken:false,ok:null,at:null,origin:'https://other.example.com'});
 // Saving the same address keeps it.
 const g=fixture();await g.checks.check('SHOP','admin');
 await g.config.save('SHOP',{defaultPreviewUrl:SITE},'admin');
 assert.equal((await g.checks.view('SHOP')).ok,true);
 // A store that cannot delete: the record is overwritten and no longer counts.
 const h=fixture();await h.checks.check('SHOP','admin');
 const {delete:_,...noDelete}=h.store;
 await createProjectConfigService({store:noDelete,canAdminister:async()=>true,clock:()=>AT}).save('SHOP',{defaultPreviewUrl:'https://other.example.com/'},'admin');
 assert.deepEqual(h.store.data.get(siteCheckKey('SHOP')),{invalidatedAt:AT});
 assert.equal(await readSiteCheck(h.store,'SHOP','https://other.example.com/').then(v=>v.ok),null);
 // An outcome for another address never counts.
 const i=fixture();i.store.data.set(siteCheckKey('SHOP'),{ok:true,at:AT,origin:'https://old.example.com',tokenRef:tokenRef(TOKEN)});
 assert.equal((await i.checks.view('SHOP')).ok,null);
 }finally{if(before===undefined)delete process.env.READYCHECK_ANY_HOST_ENABLED;else process.env.READYCHECK_ANY_HOST_ENABLED=before;}
});
test('an outcome is not kept when the address or the token changed while the site was being checked',async()=>{
 const f=fixture();
 const slow=createSiteCheckService({store:f.store,canAdminister:async()=>true,previewUrlFor:async()=>f.store.data.get('project-config-v1:SHOP').defaultPreviewUrl,verifyTarget:async()=>{f.store.data.set(siteTokenKey('SHOP'),{token:OTHER,origin:ORIGIN,createdAt:AT});},clock:()=>AT});
 assert.deepEqual(await slow.check('SHOP','admin'),{ok:false,text:CHECK_CHANGED});assert.equal(f.store.data.has(siteCheckKey('SHOP')),false);
});
test('the outcome record is content: it is removed on erasure',()=>{
 assert.equal(classify(siteCheckKey('SHOP')),'CONTENT');assert.equal(requiresReview(siteCheckKey('SHOP')),false);
});

// ---- Checklist ----
const board=(extra={})=>({anyHost:true,config:{defaultPreviewUrl:SITE},hostedSetup:{state:'CONNECTED_PAUSED'},rows:[],...extra});
const preview=b=>setupSteps(b,NOW).find(s=>s.key==='preview');
test('checklist: a site outside *.vercel.app is not done until it has a token and a successful check',()=>{
 assert.deepEqual(preview(board({siteCheck:{hasToken:false,ok:null,at:null,origin:ORIGIN}})),{key:'preview',title:'Preview site',state:'attention',status:'shop.example.com · no site token',action:'Create a site token',go:{focus:'site-token-block'}});
 for(const check of [{hasToken:true,ok:null,at:null,origin:ORIGIN},{hasToken:true,ok:false,at:AT,origin:ORIGIN},{hasToken:true,ok:true,at:AT,origin:'https://old.example.com'}])
  assert.deepEqual(preview(board({siteCheck:check})),{key:'preview',title:'Preview site',state:'attention',status:'shop.example.com · not verified',action:'Add the token to the marker file, then check the site',go:{focus:'site-token-block'}});
 assert.deepEqual(preview(board({siteCheck:{hasToken:true,ok:true,at:AT,origin:ORIGIN}})),{key:'preview',title:'Preview site',state:'done',status:'shop.example.com · verified',action:'',go:null});
 // Connected but not verified: the checklist is not complete.
 const steps=setupSteps(board({siteCheck:{hasToken:false,ok:null,at:null,origin:ORIGIN},rows:[{key:'SHOP-1',latestVerdict:'PASSED'}]}),NOW);
 assert.equal(steps.find(s=>s.key==='location').state,'done');assert.equal(setupSummary(steps).complete,false);
});
test('checklist: *.vercel.app, own-runner and switch-off projects behave as before',()=>{
 const plain={key:'preview',title:'Preview site',state:'done',status:'shop-demo.vercel.app',action:'',go:null};
 assert.deepEqual(preview(board({config:{defaultPreviewUrl:VERCEL},siteCheck:{hasToken:false,ok:null,at:null,origin:'https://shop-demo.vercel.app'}})),plain);
 assert.deepEqual(preview({config:{defaultPreviewUrl:VERCEL},rows:[]}),plain);
 // No `siteCheck` from the server (the ticket panel, or the switch off): the step is as it was.
 assert.equal(preview(board()).state,'done');assert.equal(preview(board()).status,'shop.example.com');
 assert.equal(preview({config:{defaultPreviewUrl:SITE},siteCheck:{hasToken:false},rows:[]}).state,'done');
 const own=preview(board({siteCheck:{hasToken:false},ownRunner:{available:true,config:{executionMode:'OWN_RUNNER',targetUrl:'https://intranet.example.com/'}}}));
 assert.equal(own.state,'done');assert.equal(own.status,'intranet.example.com');
 assert.equal(preview(board({config:{},siteCheck:null})).state,'todo');
});

// ---- The page ----
test('Setup offers Check site, says what to do after a token is made, and uses classes only',async()=>{
 const [app,backend]=await Promise.all(['../src/dashboard/app.js','../src/dashboard/backend.js'].map(f=>readFile(new URL(f,import.meta.url),'utf8')));
 assert.equal([...app.matchAll(/<button id="check-site" \$\{busy\?'disabled':''\}>Check site<\/button>/g)].length,2,'in the Site token block and beside a *.vercel.app preview');
 assert.match(app,/const checkVercel=canConfigure&&Boolean\(savedPreview\)&&isVercel\(savedPreview\);/);
 assert.match(app,/\$\{canConfigure\?`<div class="actions"><button id="create-site-token"[^\n]*id="check-site"/,'only administrators see the button in the Site token block');
 assert.ok(app.includes("(replaced?'New token created.':'Token created.')+' Add it to the marker file, then press Check site.'"));
 assert.ok(app.includes('id="site-token-block" tabindex="-1"'));
 const handler=app.slice(app.indexOf("const checkSite=document.getElementById('check-site')"),app.indexOf("const copyMarker="));
 assert.match(handler,/await call\('checkSite'\)/);assert.match(handler,/text:r\.text/);
 assert.ok(backend.includes("siteCheck:await siteChecks.view(projectKey).catch(()=>null)"));
 const added=[...app.matchAll(/.*(?:check-site|checkSite|checkNote|siteCheck|Check site).*/g)].map(m=>m[0]).join('\n');
 assert.ok(!/style=/.test(added),'no inline styles');assert.ok(!/[—–]/.test(added),'no dashes in new text');
});
