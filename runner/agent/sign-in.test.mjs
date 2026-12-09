import test from 'node:test';import assert from 'node:assert/strict';
import {createApprovedExecutor} from './executor.mjs';import {createBrowserDriver} from './browser.mjs';import {PartialExecutionError} from './partial-evidence.mjs';
const url='https://test.vercel.app/',origin='https://test.vercel.app';
const job=(signInPath)=>({mode:'BROWSER_AGENT',token:'t',slot:1,id:'job',mission:{version:'m',criteria:['The page shows "Hello"'],questions:[]},deployment:{url,sha:'s',...(signInPath===undefined?{}:{signInPath})}});
const receipt={synthetic:true,reset:'fresh-browser-context',origin,fixtureHash:'f'};
function harness(j,browserExtra={}){
 const calls=[];
 const browser={open:async u=>{calls.push('open '+u);},observe:async id=>({id,text:'Hello',controls:[]}),act:async()=>{},close:async()=>{calls.push('close');},...browserExtra};
 const provider={kind:'SONNET',decide:async()=>{calls.push('decide');return {action:'finish',target:'',value:'',reason:'seen',outcomes:[{criterion:0,observation:0,status:'PASSED',quote:'Hello'}]};}};
 const execute=createApprovedExecutor({call:async()=>({authorized:true,jobId:j.id,missionVersion:j.mission.version,build:j.deployment.sha}),verify:async()=>receipt,browserFactory:async()=>browser,providerFactory:()=>provider});
 return {calls,run:()=>execute(j)};
}
test('the browser signs in after opening the preview and before any model decision',async()=>{
 const j=job('/login?user=demo'),h=harness(j,{signIn:async(p,u)=>{h.calls.push('signIn '+p+' '+u);return '/account';}});
 const r=await h.run();
 assert.deepEqual(h.calls,['open '+url,'signIn /login?user=demo '+url,'decide','close']);
 assert.deepEqual(r.signIn,{path:'/login?user=demo',landed:'/account'});assert.equal(r.integrity,true);assert.ok(['PASSED','FAILED','INCONCLUSIVE'].includes(r.verdict));
});
test('a failed, unsupported or invalid sign-in stops the run before the model is asked',async()=>{
 for(const [path,extra] of [['/login',{signIn:async()=>{throw Error('Browser left the approved preview origin.');}}],['/login',{}],['//evil.example/x',{signIn:async()=>'/'}],['',{signIn:async()=>'/'}],['/login',{signIn:async()=>undefined}]]){
  const h=harness(job(path),extra);
  await assert.rejects(h.run(),e=>e instanceof PartialExecutionError);
  assert.equal(h.calls.includes('decide'),false);assert.equal(h.calls.at(-1),'close');
 }
});
test('a job without a link never calls signIn',async()=>{
 const h=harness(job(),{signIn:async()=>assert.fail('not expected')});
 const r=await h.run();assert.equal('signIn' in r,false);assert.deepEqual(h.calls,['open '+url,'decide','close']);
});
test('the driver follows the link on the same origin, reports where it landed and returns to the preview',async()=>{
 const visits=[];let current='about:blank',status=200,redirect=null;
 const page={setDefaultTimeout(){},on(){},url:()=>current,goto:async u=>{visits.push(u);current=redirect??u;redirect=null;return {status:()=>status};},locator:()=>({elementHandles:async()=>[],innerText:async()=>''}),waitForLoadState:async()=>{}};
 const chromium={launch:async()=>({newContext:async()=>({route:async()=>{},newPage:async()=>page}),close:async()=>{}})};
 const d=await createBrowserDriver(chromium,{origin});await d.open(url);
 redirect=origin+'/account';assert.equal(await d.signIn('/login?user=demo',url),'/account');
 assert.deepEqual(visits,[url,origin+'/login?user=demo',url]);assert.equal(current,url);
 status=404;await assert.rejects(d.signIn('/login',url),/did not load \(HTTP 404\)/);
 status=200;redirect='https://evil.example/';await assert.rejects(d.signIn('/login',url),/left the approved preview origin/);
 current=url;await assert.rejects(d.signIn('//evil.example/x',url),/left the approved preview/);
});
