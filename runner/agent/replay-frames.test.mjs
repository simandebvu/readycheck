import test from 'node:test';import assert from 'node:assert/strict';
import {createBrowserDriver,MAX_FRAMES,FRAME_MAX_CHARS} from './browser.mjs';import {createApprovedExecutor} from './executor.mjs';import {recordedProvider} from './replay.mjs';
import {fixture} from '../../forge/test/execution-fixture.mjs';
const origin='https://preview.test';
// A fake chromium with one clickable button. `shots` lists what CDP returns for each capture attempt (string, Error or undefined for default).
function fakeChromium({shots=[],cdpFails=false,hang=false}={}){
 const asked=[],state={clicks:0};
 const handle={dispose:async()=>{},isVisible:async()=>true,isEnabled:async()=>true,boundingBox:async()=>({x:10.04,y:20.06,width:100,height:30}),scrollIntoViewIfNeeded:async()=>{},evaluate:async()=>({tag:'button',type:'',role:'',auto:'',field:' ',name:'Save name',href:null}),click:async()=>{state.clicks++;},fill:async()=>{}};
 const page={setDefaultTimeout(){},on(){},url:()=>origin+'/',goto:async()=>{},viewportSize:()=>({width:1280,height:800}),evaluate:async()=>[0,300],waitForLoadState:async()=>{},
  locator:sel=>sel==='body'?{innerText:async()=>'Hello'}:{elementHandles:async()=>[handle]}};
 const context={route:async()=>{},newPage:async()=>page,newCDPSession:async()=>({send:async(m,o)=>{if(cdpFails)throw Error('cdp gone');asked.push(o);if(hang)return new Promise(()=>{});const next=shots.length?shots.shift():'QUJD';if(next instanceof Error)throw next;return {data:next};},detach:async()=>{}})};
 return {chromium:{launch:async()=>({newContext:async()=>context,close:async()=>{}})},asked,state};
}
const act=async(d,id='c0')=>d.act({target:id,action:'click'});
async function driverWith(opts,env){const f=fakeChromium(env);const d=await createBrowserDriver(f.chromium,{origin,replay:true,...opts});await d.open(origin+'/');await d.observe(0);return {d,f};}

test('the driver captures one full-size frame before each act, with label, viewport and rounded box',async()=>{
 const {d,f}=await driverWith({});assert.deepEqual(d.frames(),[]);
 await act(d);await d.observe(1);await act(d);
 const fr=d.frames();assert.equal(fr.length,2);
 assert.deepEqual(fr[0],{mime:'image/jpeg',data:'QUJD',action:'click',label:'Save name',viewport:{width:1280,height:800},box:{x:10,y:20.1,width:100,height:30}});
 assert.equal(f.state.clicks,2);assert.equal(f.asked[0].clip.scale,1);assert.deepEqual([f.asked[0].clip.x,f.asked[0].clip.y,f.asked[0].clip.width,f.asked[0].clip.height],[0,300,1280,800]);assert.equal(f.asked[0].format,'jpeg');
 fr.pop();assert.equal(d.frames().length,2); // frames() returns a copy.
 await d.close();
});
test('at most MAX_FRAMES frames are kept and the run keeps working past the cap',async()=>{
 assert.equal(MAX_FRAMES,8);const {d,f}=await driverWith({});
 for(let i=0;i<MAX_FRAMES+3;i++){await d.observe(i+1);await act(d);}
 assert.equal(d.frames().length,8);assert.equal(f.state.clicks,11);assert.equal(f.asked.length,8);await d.close();
});
test('oversized shots are retried at lower quality, then skipped; capture failures never block the action',async()=>{
 assert.equal(FRAME_MAX_CHARS,60000);
 const big='A'.repeat(FRAME_MAX_CHARS+1),ok='A'.repeat(FRAME_MAX_CHARS);
 const a=await driverWith({},{shots:[big,ok]});await act(a.d);assert.equal(a.d.frames()[0].data.length,60000);assert.deepEqual(a.f.asked.map(o=>[o.clip.scale,o.quality]),[[1,70],[0.75,48]]);
 const b=await driverWith({},{shots:[big,big,big]});await act(b.d);assert.deepEqual(b.d.frames(),[]);assert.equal(b.f.asked.length,3);assert.equal(b.f.state.clicks,1);
 const c=await driverWith({},{cdpFails:true});await act(c.d);assert.deepEqual(c.d.frames(),[]);assert.equal(c.f.state.clicks,1);
 const e=await driverWith({},{shots:[Error('x')]});await act(e.d);assert.deepEqual(e.d.frames(),[]);assert.equal(e.f.state.clicks,1);
});
test('a signed-in (testAccount) browser captures nothing and returns no frames',async()=>{
 const {d,f}=await driverWith({testAccount:true});await act(d);assert.deepEqual(d.frames(),[]);assert.equal(f.asked.length,0);assert.equal(f.state.clicks,1);
});

// Executor
const mission={criteria:['c'],questions:[],assumptions:[]};
const controls=[{id:'c0',role:'button',name:'Go',actions:['click']}];
const stopAfter=[{action:'finish',target:'',value:'',reason:'done',outcomes:[{criterion:0,status:'PASSED',observation:0,quote:'Hello'}]}];
const frame={mime:'image/jpeg',data:'QUJD',action:'click',label:'Go',viewport:{width:1280,height:800}};
const browserWith=(framesFn,extra={})=>({open:async()=>{},observe:async id=>({id,text:'Hello',controls}),act:async()=>{},close:async()=>{},...(framesFn?{frames:framesFn}:{}),...extra});
async function exec(browser,deployment=null,kind='CUSTOMER',seen={}){
 const f=await fixture(),job=await f.claim();if(kind)job.jobKind=kind;if(deployment)job.deployment={...job.deployment,...deployment};
 const verify=async()=>({origin:new URL(job.deployment.url).origin,synthetic:true,reset:'fresh-browser-context',fixtureHash:'pinned'});
 const call=async(a,i)=>{if(a==='authorize')return f.service.authorize(i);if(a==='credentials')return {username:'tester',password:'correct-horse-battery'};throw Error('unexpected '+a);};
 return createApprovedExecutor({call,verify,browserFactory:async o=>{seen.opts=o;return browser;},providerFactory:()=>recordedProvider(stopAfter)})(job);
}
test('executor attaches frames to a normal run and omits the key when there are none',async()=>{
 const r=await exec(browserWith(()=>[frame,frame]));assert.deepEqual(r.frames,[frame,frame]);assert.equal(r.integrity,true);
 for(const none of [browserWith(()=>[]),browserWith(null),browserWith(()=>'nope')])assert.equal('frames' in await exec(none),false);
});
test('executor strips frames on an account run, whatever the browser returns',async()=>{
 const f=await fixture(),job=await f.claim();
 const deployment={testAccount:{loginPath:'/login',accountRevision:'r1',user:'tester'}};
 const b=browserWith(()=>[frame],{signInAccount:async()=>job.deployment.url,screenshot:async()=>({mime:'image/jpeg',data:'QUJD'})});
 let r;try{r=await exec(b,deployment);}catch(e){assert.fail('account run should complete: '+e.message);}
 assert.equal('frames' in r,false);assert.equal('screenshot' in r,false);assert.equal('signIn' in r,true);
});

test('frame capture is opt-in: without replay:true nothing is captured',async()=>{
 const {d,f}=await driverWith({replay:false});await act(d);assert.deepEqual(d.frames(),[]);assert.equal(f.asked.length,0);assert.equal(f.state.clicks,1);
});
test('a CDP call that never answers is cut off at about 4 seconds; the action completes, no frame, no unhandled rejection',async()=>{
 const rejections=[];const on=e=>rejections.push(e);process.on('unhandledRejection',on);
 try{const {d,f}=await driverWith({},{hang:true});const t=Date.now();await act(d);const ms=Date.now()-t;
  assert.ok(ms>=3500&&ms<8000,'took '+ms);assert.equal(f.state.clicks,1);assert.deepEqual(d.frames(),[]);
  await new Promise(r=>setTimeout(r,50));assert.deepEqual(rejections,[]);}
 finally{process.removeListener('unhandledRejection',on);}
});
test('a non-CUSTOMER job gets no replay option and no frames; a CUSTOMER job gets replay:true',async()=>{
 for(const kind of [null,'OWN']){const seen={};const r=await exec(browserWith(()=>[frame]),null,kind,seen);assert.equal('replay' in seen.opts,false);assert.equal('frames' in r,false);}
 const seen={};const r=await exec(browserWith(()=>[frame]),null,'CUSTOMER',seen);assert.equal(seen.opts.replay,true);assert.deepEqual(r.frames,[frame]);
});
