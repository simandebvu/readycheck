import test from 'node:test';import assert from 'node:assert/strict';
import {createApprovedExecutor} from './executor.mjs';import {createBrowserDriver,SIGN_IN_ERRORS,SignInError,secretVariants,hideSecrets,hideSecretsDeep} from './browser.mjs';import {PartialExecutionError} from './partial-evidence.mjs';
// Obviously fake values.
const PASSWORD='FAKE pass&word<1>',USER='tester@example.test',CODE='654321';
const url='https://test.vercel.app/',origin='https://test.vercel.app';

// A tiny fake site: each path is a page with inputs and buttons; submitting a form runs the page's handler.
function site(pages,{start='about:blank'}={}){
 let current=start,routeHandler=null,socketRoute=null;const typed=[],visits=[],posts=[],listeners={};
 const landed=()=>listeners.response?.({request:()=>({isNavigationRequest:()=>true}),status:()=>view().status??200});
 const view=()=>pages[new URL(current).pathname]??{text:'Not found',inputs:[],buttons:[]};
 const handle=(spec,kind)=>({spec,isVisible:async()=>spec.visible!==false,isEnabled:async()=>true,dispose:async()=>{},
  evaluate:async()=>({tag:kind==='button'?'button':'input',type:spec.type??(kind==='button'?'submit':'text'),role:'',auto:spec.auto??'',field:spec.name??'',name:spec.label??spec.name??'',label:[spec.name,spec.label].filter(Boolean).join(' '),href:null,form:spec.form??0,method:spec.method??'post',action:spec.action??current}),
  fill:async v=>{typed.push([new URL(current).pathname,spec.name,v]);spec.value=v;},
  press:async()=>{posts.push(new URL(current).pathname);current=new URL(view().submit(view()),origin).href;landed();},
  click:async()=>{posts.push(new URL(current).pathname);current=new URL(view().submit(view()),origin).href;landed();}});
 const page={setDefaultTimeout(){},on(name,h){listeners[name]=h;},url:()=>current,waitForLoadState:async()=>{},waitForTimeout:async()=>{},
  goto:async u=>{visits.push(u);current=u;landed();return {status:()=>view().status??200};},
  screenshot:async()=>Buffer.from('picture'),
  locator:sel=>sel==='body'?{innerText:async()=>view().text??''}:{elementHandles:async()=>sel==='input'?view().inputs.map(i=>handle(i,'input')):sel.startsWith('button,input[type="submit"]')?(view().buttons??[]).map(b=>handle(b,'button')):[...view().inputs.map(i=>handle(i,'input')),...(view().buttons??[]).map(b=>handle(b,'button'))]}};
 const context={route:async(_,h)=>{routeHandler=h;},routeWebSocket:async(pattern,h)=>{socketRoute={pattern,h};},newPage:async()=>page};
 const chromium={launch:async()=>({newContext:async()=>context,close:async()=>{}})};
 const request=async(method,target,navigation=false)=>{let outcome='';await routeHandler({request:()=>({url:()=>target,method:()=>method,isNavigationRequest:()=>navigation}),abort:async()=>{outcome='abort';},continue:async()=>{outcome='continue';}});return outcome;};
 return {chromium,typed,visits,posts,request,set current(v){current=v;},get current(){return current;},get socketRoute(){return socketRoute;}};
}
const loginPage=(next,extra={})=>({text:'Sign in',inputs:[{name:'email',type:'email',label:'Email'},{name:'password',type:'password',label:'Password'}],buttons:[{name:'go',label:'Sign in'}],submit:next,...extra});
const home={text:'Welcome Sample Shopper',inputs:[{name:'q',label:'Search'}],buttons:[]};
const driver=async(pages,opts={testAccount:true})=>{const s=site(pages),d=await createBrowserDriver(s.chromium,{origin,...opts});await d.open(url);return {s,d};};

test('happy path: types the username and password into the real form, posts, and returns to the preview',async()=>{
 const {s,d}=await driver({'/':home,'/login.html':loginPage(()=>'/account'),'/account':{text:'Account',inputs:[],buttons:[]}});
 assert.equal(await d.signInAccount({path:'/login.html',url,username:USER,password:PASSWORD}),'/account');
 assert.deepEqual(s.typed,[['/login.html','email',USER],['/login.html','password',PASSWORD]]);
 assert.deepEqual(s.visits,[url,origin+'/login.html',url]);assert.equal(s.current,url);
 assert.equal(await d.screenshot(),null); // no picture on a run that used a test account
});
test('refuses pages without exactly one password field in a POST form on the preview origin',async()=>{
 const cases={
  none:{text:'x',inputs:[{name:'email',type:'email'}],buttons:[]},
  two:loginPage(()=>'/',{inputs:[{name:'p1',type:'password'},{name:'p2',type:'password'}]}),
  get:loginPage(()=>'/',{inputs:[{name:'email',type:'email',method:'get'},{name:'password',type:'password',method:'get'}]}),
  elsewhere:loginPage(()=>'/',{inputs:[{name:'password',type:'password',action:'https://evil.example/collect'}]}),
  noform:loginPage(()=>'/',{inputs:[{name:'password',type:'password',form:-1}]})};
 for(const [name,page] of Object.entries(cases)){
  const {s,d}=await driver({'/':home,'/login.html':page});
  await assert.rejects(d.signInAccount({path:'/login.html',url,username:USER,password:PASSWORD}),e=>e instanceof SignInError&&e.code==='SIGN_IN_FORM_UNSUPPORTED'&&e.message===SIGN_IN_ERRORS.SIGN_IN_FORM_UNSUPPORTED,name);
  assert.equal(s.typed.length,0,name+': nothing typed');
 }
});
test('one-time code: asked for only when the field is visible, typed once, then success',async()=>{
 const pages={'/':home,'/login.html':loginPage(()=>'/verify'),'/verify':{text:'Enter code',inputs:[{name:'otp',auto:'one-time-code',label:'Verification code'}],buttons:[{name:'ok'}],submit:()=>'/account'},'/account':{text:'Account',inputs:[],buttons:[]}};
 const {s,d}=await driver(pages);let asked=0;
 assert.equal(await d.signInAccount({path:'/login.html',url,username:USER,password:PASSWORD,getTotp:async()=>{asked++;return CODE;}}),'/account');
 assert.equal(asked,1);assert.deepEqual(s.typed.at(-1),['/verify','otp',CODE]);
 // No code source, a failing source, or a malformed code: fixed error, nothing typed into the code field.
 for(const getTotp of [undefined,async()=>{throw Error('secret detail '+PASSWORD);},async()=>'12ab']){
  const again=await driver(pages);
  await assert.rejects(again.d.signInAccount({path:'/login.html',url,username:USER,password:PASSWORD,getTotp}),e=>e.code==='SIGN_IN_OTP_UNAVAILABLE'&&!e.message.includes(PASSWORD));
  assert.equal(again.s.typed.some(t=>t[1]==='otp'),false);
 }
 // No code field: the code source is never called.
 const plain=await driver({'/':home,'/login.html':loginPage(()=>'/account'),'/account':{text:'ok',inputs:[],buttons:[]}});
 await plain.d.signInAccount({path:'/login.html',url,username:USER,password:PASSWORD,getTotp:async()=>assert.fail('not expected')});
});
test('failure needs no guesswork: a rejected login, an error page or a stay on the sign-in page never count as success',async()=>{
 const pages=next=>({'/':home,'/login.html':loginPage(next),'/error':{text:'Server error',status:500,inputs:[],buttons:[]},'/login-failed':loginPage(()=>'/login-failed',{text:'Wrong '+PASSWORD})});
 for(const next of [()=>'/login.html?error=1',()=>'/login-failed',()=>'/error',()=>'https://evil.example/']){
  const {d}=await driver(pages(next));
  await assert.rejects(d.signInAccount({path:'/login.html',url,username:USER,password:PASSWORD}),e=>e instanceof SignInError&&e.code==='SIGN_IN_FAILED'&&e.message===SIGN_IN_ERRORS.SIGN_IN_FAILED&&!e.message.includes(PASSWORD)&&e.cause===undefined);
 }
 const gone=await driver({'/':home});
 await assert.rejects(gone.d.signInAccount({path:'//evil.example/login',url,username:USER,password:PASSWORD}),e=>e.code==='SIGN_IN_FAILED');
 const missing=await driver({'/':home,'/login.html':{status:404,text:'',inputs:[],buttons:[]}});
 await assert.rejects(missing.d.signInAccount({path:'/login.html',url,username:USER,password:PASSWORD}),e=>e.code==='SIGN_IN_FAILED');
});
test('after sign-in the password and code are hidden in page text, control names and the address',async()=>{
 const echo={text:`You typed ${PASSWORD} / ${encodeURIComponent(PASSWORD)} / FAKE pass&amp;word&lt;1&gt; / code ${CODE}`,inputs:[{name:'q',label:'Search '+PASSWORD},{name:'otp2',label:'One-time code'},{name:'mfa',auto:'one-time-code',label:'Device'}],buttons:[{name:'b',label:'Copy '+CODE,type:''}]};
 const {s,d}=await driver({'/':echo,'/login.html':loginPage(()=>'/verify'),'/verify':{text:'code',inputs:[{name:'otp',auto:'one-time-code'}],buttons:[],submit:()=>'/account'},'/account':{text:'ok',inputs:[],buttons:[]}});
 await d.signInAccount({path:'/login.html',url,username:USER,password:PASSWORD,getTotp:async()=>CODE});
 s.current=origin+'/?echo='+encodeURIComponent(PASSWORD);
 const seen=await d.observe(0),text=JSON.stringify(seen);
 for(const v of [...secretVariants(PASSWORD),CODE])assert.equal(text.includes(v),false,v);
 assert.match(seen.text,/You typed \[hidden\] \/ \[hidden\] \/ \[hidden\] \/ code \[hidden\]/);assert.equal(seen.url,origin+'/?echo=[hidden]');
 // One-time-code inputs are never offered to the model.
 assert.deepEqual(seen.controls.map(c=>c.name),['Search [hidden]','Copy [hidden]']);
 assert.equal(hideSecrets('a'+PASSWORD+'b',secretVariants(PASSWORD)),'a[hidden]b');
 assert.deepEqual(hideSecretsDeep({n:654321,list:['x'+CODE],k:{[CODE]:CODE}},[CODE]),{n:654321,list:['x[hidden]'],k:{[CODE]:'[hidden]'}});
});
test('same-origin POST is allowed only while signing in, or up to three times when the admin switched it on',async()=>{
 const pages={'/':home,'/login.html':loginPage(()=>'/account'),'/account':{text:'ok',inputs:[],buttons:[]}};
 // No test account: as before, every POST is blocked.
 const off=await driver(pages,{});assert.equal(await off.s.request('POST',origin+'/api/login',true),'abort');assert.equal(await off.s.request('GET',origin+'/x'),'continue');
 await assert.rejects(off.d.observe(0),/server mutation was blocked/);
 // Test account, switch off: POST passes during sign-in only.
 const acct=await driver(pages);let during='';
 const original=pages['/login.html'].submit;pages['/login.html'].submit=()=>{during='pending';return original();};
 const p=acct.d.signInAccount({path:'/login.html',url,username:USER,password:PASSWORD});await p;assert.equal(during,'pending');
 assert.equal(await acct.s.request('POST',origin+'/api/order'),'abort');await assert.rejects(acct.d.observe(0),/server mutation was blocked/);
 // Checked from inside the sign-in window.
 const inside=await driver({...pages,'/login.html':loginPage(()=>'/account')});let seen=[];
 const lp=loginPage(()=>'/account');const s2=site({'/':home,'/login.html':lp,'/account':{text:'ok',inputs:[],buttons:[]}}),d2=await createBrowserDriver(s2.chromium,{origin,testAccount:true});await d2.open(url);
 lp.submit=()=>{seen.push(s2.request('POST',origin+'/api/login',true),s2.request('POST','https://evil.example/steal',true),s2.request('PUT',origin+'/api/login'));return '/account';};
 await assert.rejects(d2.signInAccount({path:'/login.html',url,username:USER,password:PASSWORD})); // the cross-origin and PUT attempts poison the run
 assert.deepEqual(await Promise.all(seen),['continue','abort','abort']);void inside;
 // Switch on: three recorded POSTs during the checks, the fourth stops the run. Cross-origin and other methods stay blocked.
 const on=await driver(pages,{testAccount:true,allowSubmissions:true});
 for(const path of ['/api/a?x=1','/api/b','/api/c'])assert.equal(await on.s.request('POST',origin+path),'continue');
 assert.deepEqual(on.d.submissions(),['/api/a','/api/b','/api/c']);
 assert.equal(await on.s.request('POST','https://evil.example/x'),'abort');assert.equal(await on.s.request('DELETE',origin+'/api/a'),'abort');
 const capped=await driver(pages,{testAccount:true,allowSubmissions:true});for(let n=0;n<3;n++)await capped.s.request('POST',origin+'/p'+n);
 assert.equal(await capped.s.request('POST',origin+'/p3'),'abort');await assert.rejects(capped.d.observe(0),/Form submission limit reached/);
 // The switch alone, without a test account in the job, changes nothing here: the executor only passes it with one.
 assert.ok(on.s.socketRoute,'web sockets are routed (and closed)');
});

// ---- Executor ----
const job=(extra={})=>({mode:'BROWSER_AGENT',token:'t',slot:1,id:'job',mission:{version:'m',criteria:['The page shows "Hello"'],questions:[]},deployment:{url,sha:'s',testAccount:{loginPath:'/login.html',accountRevision:'rev1',user:'t•••@example.test'},...extra}});
const receipt={synthetic:true,reset:'fresh-browser-context',origin,fixtureHash:'f'};
function harness(j,{browser:extra={},creds={username:USER,password:PASSWORD},totp={totpCode:CODE}}={}){
 const calls=[],factory=[];
 const browser={open:async u=>{calls.push('open');},observe:async id=>({id,url,text:'Hello '+PASSWORD,controls:[]}),act:async()=>{},close:async()=>{calls.push('close');},screenshot:async()=>({mime:'image/jpeg',data:'QUJD'}),...extra};
 const provider={kind:'SONNET',decide:async input=>{calls.push('decide');assert.equal(JSON.stringify(input).includes(CODE),false);return {action:'finish',target:'',value:'',reason:'seen',outcomes:[{criterion:0,observation:0,status:'PASSED',quote:'Hello'}]};}};
 const call=async(action)=>{calls.push(action);if(action==='credentials'){if(creds instanceof Error)throw creds;return creds;}if(action==='totp')return totp;return {authorized:true,jobId:j.id,missionVersion:j.mission.version,build:j.deployment.sha};};
 const execute=createApprovedExecutor({call,verify:async()=>receipt,browserFactory:async r=>{factory.push(r);return browser;},providerFactory:()=>provider});
 return {calls,factory,run:()=>execute(j)};
}
test('the executor fetches the password just in time, signs in before any model request, and returns no secret or picture',async()=>{
 const j=job(),h=harness(j,{browser:{signInAccount:async a=>{h.calls.push('signIn');assert.equal(a.password,PASSWORD);assert.equal(a.username,USER);assert.equal(await a.getTotp(),CODE);return '/account';}}});
 const r=await h.run();
 const order=h.calls.filter(c=>c!=='authorize');assert.deepEqual(order,['open','credentials','signIn','totp','decide','close']);
 assert.deepEqual(r.signIn,{method:'ACCOUNT',path:'/login.html',landed:'/account',user:'t•••@example.test'});
 assert.equal('screenshot' in r,false);assert.equal('screenshotObservation' in r,false);assert.equal('submissions' in r,false);
 const text=JSON.stringify(r);assert.equal(text.includes(PASSWORD),false);assert.equal(text.includes(CODE),false);assert.equal(r.observations[0].text,'Hello [hidden]');
 assert.equal(h.factory[0].testAccount,true);assert.equal('allowSubmissions' in h.factory[0],false);
 const on=harness(job({allowSubmissions:true}),{browser:{signInAccount:async()=>'/',submissions:()=>['/api/order']}}),r2=await on.run();
 assert.equal(on.factory[0].allowSubmissions,true);assert.deepEqual(r2.submissions,['/api/order']);
});
test('every sign-in failure is one fixed message with no secret, before any model request',async()=>{
 const leaky=Error('fill failed for value '+PASSWORD);
 const cases=[
  [{browser:{signInAccount:async()=>{throw leaky;}}},SIGN_IN_ERRORS.SIGN_IN_FAILED],
  [{browser:{signInAccount:async()=>{throw new SignInError('SIGN_IN_FORM_UNSUPPORTED');}}},SIGN_IN_ERRORS.SIGN_IN_FORM_UNSUPPORTED],
  [{browser:{signInAccount:async()=>{throw new SignInError('SIGN_IN_OTP_UNAVAILABLE');}}},SIGN_IN_ERRORS.SIGN_IN_OTP_UNAVAILABLE],
  [{browser:{signInAccount:async()=>undefined}},SIGN_IN_ERRORS.SIGN_IN_FAILED],
  [{browser:{}},SIGN_IN_ERRORS.SIGN_IN_FAILED],
  [{browser:{signInAccount:async()=>'/'},creds:Error('Test account already used for this run '+PASSWORD)},SIGN_IN_ERRORS.SIGN_IN_FAILED],
  [{browser:{signInAccount:async()=>'/'},creds:{username:USER,password:'short'}},SIGN_IN_ERRORS.SIGN_IN_FAILED],
  [{browser:{signInAccount:async()=>'/'},creds:{username:USER}},SIGN_IN_ERRORS.SIGN_IN_FAILED]];
 for(const [options,message] of cases){
  const h=harness(job(),options);
  await assert.rejects(h.run(),e=>e instanceof PartialExecutionError&&e.message===message&&!JSON.stringify(e.partial).includes(PASSWORD)&&e.partial.verdict==='INCONCLUSIVE');
  assert.equal(h.calls.includes('decide'),false);assert.equal(h.calls.at(-1),'close');
 }
 // An invalid binding never asks for the password at all.
 for(const bad of [job({testAccount:{loginPath:'//evil.example/x',accountRevision:'r',user:'u'}}),job({signInPath:'/link'}),job({testAccount:{loginPath:'/login.html'}})]){
  const h=harness(bad,{browser:{signInAccount:async()=>'/'}});await assert.rejects(h.run(),e=>e.message===SIGN_IN_ERRORS.SIGN_IN_FAILED);assert.equal(h.calls.includes('credentials'),false);
 }
});
test('a later failure in the run still carries no secret',async()=>{
 const h=harness(job(),{browser:{signInAccount:async()=>'/',observe:async()=>{throw Error('page crashed showing '+PASSWORD);}}});
 await assert.rejects(h.run(),e=>e instanceof PartialExecutionError&&e.message==='page crashed showing [hidden]'&&!JSON.stringify(e.partial).includes(PASSWORD));
});
test('a job without a test account never asks for credentials and keeps its picture',async()=>{
 const j=job();delete j.deployment.testAccount;const h=harness(j,{browser:{signInAccount:async()=>assert.fail('not expected')}});
 const r=await h.run();assert.equal(h.calls.includes('credentials'),false);assert.deepEqual(r.screenshot,{mime:'image/jpeg',data:'QUJD'});assert.equal('testAccount' in h.factory[0],false);
});
test('a control parked off the page or collapsed to a dot is not offered, and a control that does not respond is named in plain words',async()=>{
 const src=await import('node:fs').then(f=>f.readFileSync(new URL('./browser.mjs',import.meta.url),'utf8'));
 assert.match(src,/box\.x\+box\.width<=0\|\|box\.y\+box\.height<=0/);assert.match(src,/box\.width<2\|\|box\.height<2/);
 assert.match(src,/did not respond to a /);assert.doesNotMatch(src.slice(src.indexOf('async act(d)'),src.indexOf('async signIn(')),/e\.message|error\.message/,'the browser\'s own error text never reaches the result');
});
