import test from 'node:test';import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {mkdtemp,readFile,writeFile,stat,rm,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';import {join} from 'node:path';
import {createOwnClient,pair,sign,CallError,PROTOCOL} from './client.mjs';
import {createState} from './state.mjs';
import {loadStorageState,runSignInCommand,createSignIn,sameSite} from './signin.mjs';
import {createCustomerModel,extractDecision} from './provider.mjs';
import {buildResult,effectivePolicy,mask,VERDICT_REASONS,STEP_KINDS} from './egress.mjs';
import {createOwnExecutor,normalOrigins} from './executor.mjs';
import {cycle,run,deliverPending,recoverInterrupted,exitCode,RunnerRevoked,VERSION} from './worker.mjs';
import {readConfig} from './config.mjs';
import {OwnRunnerError,classify,CODES} from './errors.mjs';
import {createBrowserDriver,SESSION_EXPIRED} from '../agent/browser.mjs';

// Obviously fake values throughout.
const URL_OK='https://11111111-2222-3333-4444-555555555555.webtrigger.atlassian.app/x/abc';
const SECRET='FAKEFAKEFAKEFAKEFAKEFAKEFAKEFAKEFAKEFAKE123',RUNNER='runner-1';
const SESSION='FAKE-session-cookie-value-123',MODEL_KEY='FAKE-model-key-abcdef',PAGE_TEXT='Internal dashboard for Sample Shopper';
const tmp=()=>mkdtemp(join(tmpdir(),'rc-own-test-'));
const reply=(status,data)=>({ok:status>=200&&status<300,status,json:async()=>data});
const criteria=['See "Cart (1)".','See "Welcome".'];
const job=(over={})=>({id:'job-1',slot:7,token:'FAKE-job-token-0123456789',issueKey:'SHOP-1',mission:{version:'v1',criteria},approval:{revision:3},target:{url:'https://staging.example.test/'},evidencePolicy:'REDACTED_LINES',allowSubmissions:false,expiresAt:Date.now()+600000,...over});

test('client signs every call with the own-runner label, a fresh nonce and the runner id',async()=>{
 const seen=[];const call=createOwnClient({url:URL_OK,runnerId:RUNNER,secret:SECRET,now:()=>1700000000000,fetcher:async(u,init)=>{seen.push(init);return reply(200,{ok:true,data:{job:null}});}});
 assert.deepEqual(await call('next',{}),{job:null});await call('heartbeat',{version:'0.1.0'});
 const h=seen[0].headers,body=seen[0].body;
 assert.equal(h['x-readycheck-runner'],RUNNER);assert.equal(h['x-readycheck-timestamp'],'1700000000000');assert.match(h['x-readycheck-nonce'],/^[A-Za-z0-9_-]{22,}$/);
 const expected=createHmac('sha256',SECRET).update(PROTOCOL+'\n'+RUNNER+'\n1700000000000\n'+h['x-readycheck-nonce']+'\n'+body).digest('hex');
 assert.equal(h['x-readycheck-signature'],expected);assert.equal(sign(SECRET,RUNNER,'1700000000000',h['x-readycheck-nonce'],body),expected);
 assert.notEqual(seen[0].headers['x-readycheck-nonce'],seen[1].headers['x-readycheck-nonce']);
 assert.equal(seen[0].redirect,'error');assert.equal(JSON.parse(body).action,'next');
 await assert.rejects(()=>call('credentials',{}),/Unknown runner action/);
});
test('client refuses non-Forge addresses, oversize bodies, and reports refusals without page text',async()=>{
 assert.throws(()=>createOwnClient({url:'https://evil.example/x',runnerId:RUNNER,secret:SECRET}),/web trigger/);
 assert.throws(()=>createOwnClient({url:URL_OK,runnerId:RUNNER,secret:'short'}),/not paired/);
 const call=createOwnClient({url:URL_OK,runnerId:RUNNER,secret:SECRET,fetcher:async()=>reply(409,{ok:false,error:'Approval or target changed'})});
 await assert.rejects(()=>call('authorize',{slot:1,token:'t'}),e=>e instanceof CallError&&e.status===409&&!e.retryable&&!e.unauthorized&&e.final);
 const down=createOwnClient({url:URL_OK,runnerId:RUNNER,secret:SECRET,fetcher:async()=>{throw Error('ECONNRESET secret-in-error');}});
 await assert.rejects(()=>down('next'),e=>e instanceof CallError&&e.status===0&&e.retryable&&!/secret-in-error/.test(e.message));
 let sent=0;const big=createOwnClient({url:URL_OK,runnerId:RUNNER,secret:SECRET,fetcher:async()=>{sent++;return reply(200,{ok:true,data:{}});}});
 await assert.rejects(()=>big('complete',{result:{x:'a'.repeat(70000)}}),e=>e.status===413);assert.equal(sent,0);
 const gone=createOwnClient({url:URL_OK,runnerId:RUNNER,secret:SECRET,fetcher:async()=>reply(401,{ok:false,error:'Invalid runner authentication.'})});
 await assert.rejects(()=>gone('next'),e=>e.unauthorized===true);
});
test('pairing is unsigned, validates the reply, and the pairing is stored 0600 in a 0700 folder',async()=>{
 let init;const fetcher=async(u,i)=>{init=i;return reply(200,{ok:true,data:{runnerId:RUNNER,secret:'A'.repeat(43),projectKey:'SHOP'}});};
 const p=await pair({url:URL_OK,code:'FAKE-pairing-code-0123456789abcdef',fetcher});
 assert.deepEqual(p,{runnerId:RUNNER,secret:'A'.repeat(43),projectKey:'SHOP'});
 assert.equal(init.headers['x-readycheck-signature'],undefined);assert.deepEqual(JSON.parse(init.body),{action:'pair',code:'FAKE-pairing-code-0123456789abcdef'});
 await assert.rejects(()=>pair({url:URL_OK,code:'x',fetcher}),/pairing code/);
 await assert.rejects(()=>pair({url:URL_OK,code:'FAKE-pairing-code-0123456789abcdef',fetcher:async()=>reply(200,{ok:true,data:{runnerId:RUNNER,secret:'short',projectKey:'SHOP'}})}),CallError);
 const dir=join(await tmp(),'state'),state=createState(dir);await state.savePairing({...p,url:URL_OK});
 assert.equal((await stat(join(dir,'runner.json'))).mode&0o777,0o600);assert.equal((await stat(dir)).mode&0o777,0o700);
 assert.equal((await state.pairing()).runnerId,RUNNER);
 const unlock=await state.lock();await assert.rejects(()=>state.lock(),/Another runner/);await unlock();await (await state.lock())();
 await rm(dir,{recursive:true});
});

test('storageState: accepts cookies for the target site, rejects other sites, oversize and malformed files',async()=>{
 const dir=await tmp(),file=join(dir,'s.json'),target='https://app.staging.example.test/';
 const good={cookies:[{name:'sid',value:SESSION,domain:'.example.test',path:'/'},{name:'t',value:'short',domain:'app.staging.example.test',path:'/'}],origins:[{origin:'https://app.staging.example.test',localStorage:[{name:'token',value:'FAKE-local-storage-token'}]}],extra:'dropped'};
 await writeFile(file,JSON.stringify(good));
 const loaded=await loadStorageState(file,target);
 assert.equal(loaded.state.cookies.length,2);assert.equal(loaded.state.extra,undefined);
 assert.ok(loaded.secrets.includes(SESSION));assert.ok(loaded.secrets.includes('FAKE-local-storage-token'));assert.ok(!loaded.secrets.includes('short'));
 const bad=async value=>{await writeFile(file,typeof value==='string'?value:JSON.stringify(value));await assert.rejects(()=>loadStorageState(file,target),e=>e instanceof OwnRunnerError&&e.code==='STORAGE_STATE_INVALID');};
 await bad({cookies:[{name:'sid',value:SESSION,domain:'evil.test'}],origins:[]});
 await bad({cookies:[{name:'sid',value:SESSION,domain:'test'}],origins:[]}); // a bare top-level name is not "the same site"
 await bad({cookies:[],origins:[{origin:'https://other.test',localStorage:[]}]});
 await bad({cookies:[],origins:[]});await bad('not json');await bad([1,2]);
 await bad(JSON.stringify({cookies:[{name:'a',value:'x'.repeat(1_000_100),domain:'example.test'}],origins:[]}));
 await assert.rejects(()=>loadStorageState(join(dir,'missing.json'),target),e=>e.code==='STORAGE_STATE_INVALID');
 assert.equal(sameSite('10.0.0.5','10.0.0.5'),true);assert.equal(sameSite('0.0.5','10.0.0.5'),false);assert.equal(sameSite('auth.app.example.test','app.example.test'),true);
 await rm(dir,{recursive:true});
});
test('sign-in command: gets job data only through the environment, never the keys; timeout and failure are fixed errors; temp files are removed',async()=>{
 const fakeSpawn=behaviour=>(cmd,opts)=>{const handlers={};const child={on:(n,h)=>{handlers[n]=h;},kill:()=>{child.killed=true;}};fakeSpawn.last={cmd,opts,child};queueMicrotask(()=>behaviour(handlers,opts));return child;};
 const env={PATH:'/bin',READYCHECK_MODEL_KEY:MODEL_KEY,READYCHECK_PAIRING_CODE:'code',VAULT_ADDR:'https://vault.test'};
 await runSignInCommand({cmd:'./login.sh',targetUrl:'https://staging.example.test/',jobId:'job-1',out:'/tmp/o.json',env,spawn:fakeSpawn(h=>h.exit(0))});
 const {cmd,opts}=fakeSpawn.last;
 assert.equal(cmd,'./login.sh');assert.equal(opts.env.TARGET_URL,'https://staging.example.test/');assert.equal(opts.env.JOB_ID,'job-1');assert.equal(opts.env.OUT,'/tmp/o.json');
 assert.equal(opts.env.READYCHECK_MODEL_KEY,undefined);assert.equal(opts.env.READYCHECK_PAIRING_CODE,undefined);assert.equal(opts.env.VAULT_ADDR,'https://vault.test');assert.equal(opts.stdio,'ignore');
 await assert.rejects(()=>runSignInCommand({cmd:'x',targetUrl:'u',jobId:'j',out:'o',env,spawn:fakeSpawn(h=>h.exit(1))}),e=>e.code==='SIGN_IN_CMD_FAILED');
 await assert.rejects(()=>runSignInCommand({cmd:'x',targetUrl:'u',jobId:'j',out:'o',env,spawn:fakeSpawn(h=>h.error(Error('ENOENT /secret/path')))}),e=>e.code==='SIGN_IN_CMD_FAILED'&&!/secret/.test(e.message));
 await assert.rejects(()=>runSignInCommand({cmd:'x',targetUrl:'u',jobId:'j',out:'o',env,timeoutMs:20,spawn:fakeSpawn(()=>{})}),e=>e.code==='SIGN_IN_CMD_TIMEOUT');
 assert.equal(fakeSpawn.last.child.killed,true);
 // Whole hand-off: the command writes the file; cleanup deletes the temp folder; a failing command leaves nothing behind.
 const base=await tmp();
 const writes=fakeSpawn((h,o)=>writeFile(o.env.OUT,JSON.stringify({cookies:[{name:'sid',value:SESSION,domain:'staging.example.test'}],origins:[]})).then(()=>h.exit(0)));
 const signIn=createSignIn({cmd:'./login.sh',spawn:writes,env,tmp:base});
 const session=await signIn({targetUrl:'https://staging.example.test/',jobId:'job-1'});
 assert.ok(session.secrets.includes(SESSION));assert.equal((await readdir(base)).length,1);await session.cleanup();assert.equal((await readdir(base)).length,0);
 await assert.rejects(()=>createSignIn({cmd:'x',spawn:fakeSpawn(h=>h.exit(2)),env,tmp:base})({targetUrl:'https://staging.example.test/',jobId:'job-1'}),e=>e.code==='SIGN_IN_CMD_FAILED');
 assert.equal((await readdir(base)).length,0);
 await assert.rejects(()=>signIn({targetUrl:'https://staging.example.test/',jobId:'bad id; rm -rf'}),e=>e.code==='JOB_INVALID');
 assert.equal(createSignIn({}),null);
 await rm(base,{recursive:true});
});

const finish={action:'finish',target:'',value:'',reason:'done',outcomes:[{criterion:0,status:'PASSED',observation:1,quote:'Cart (1)'},{criterion:1,status:'FAILED',observation:1,quote:'Hello'}]};
test('model adapters: Anthropic and OpenAI-compatible requests, tolerant parsing, fixed errors that never carry the key',async()=>{
 let seen;const input={mission:{criteria},observations:[],history:[],progress:{canFinish:true}};
 const a=createCustomerModel({kind:'anthropic',key:MODEL_KEY,name:'model-x',fetcher:async(u,i)=>{seen={u:String(u),i};return reply(200,{content:[{type:'text',text:'```json\n'+JSON.stringify(finish)+'\n```'}]});}});
 assert.equal(a.kind,'CUSTOMER_MODEL');assert.deepEqual(await a.decide(input),finish);
 assert.equal(seen.u,'https://api.anthropic.com/v1/messages');assert.equal(seen.i.headers['x-api-key'],MODEL_KEY);assert.equal(seen.i.headers['anthropic-version'],'2023-06-01');
 const body=JSON.parse(seen.i.body);assert.equal(body.model,'model-x');assert.match(body.system,/exactly one JSON object/);assert.equal(body.messages[0].role,'user');assert.ok(JSON.parse(body.messages[0].content).decisionSchema);
 const o=createCustomerModel({kind:'openai-compatible',url:'https://llm.internal.test/v1/chat/completions',key:MODEL_KEY,name:'m',fetcher:async(u,i)=>{seen={u:String(u),i};return reply(200,{choices:[{message:{content:JSON.stringify(finish)}}]});}});
 assert.deepEqual(await o.decide(input),finish);assert.equal(seen.i.headers.Authorization,'Bearer '+MODEL_KEY);assert.equal(JSON.parse(seen.i.body).messages[0].role,'system');
 const failing=f=>createCustomerModel({kind:'openai-compatible',url:'https://llm.internal.test/v1',key:MODEL_KEY,name:'m',fetcher:f});
 await assert.rejects(()=>failing(async()=>reply(500,{error:MODEL_KEY})).decide(input),e=>e.code==='MODEL_UNAVAILABLE'&&!e.message.includes(MODEL_KEY));
 await assert.rejects(()=>failing(async()=>{throw Error('connect '+MODEL_KEY);}).decide(input),e=>e.code==='MODEL_UNAVAILABLE'&&!e.message.includes(MODEL_KEY));
 await assert.rejects(()=>failing(async()=>reply(200,{choices:[{message:{content:'I think it passed'}}]})).decide(input),e=>e.code==='MODEL_BAD_RESPONSE');
 await assert.rejects(()=>failing(async()=>reply(200,{choices:[{message:{content:'{"action":"shell"}'}}]})).decide(input),e=>e.code==='MODEL_BAD_RESPONSE');
 const limited=createCustomerModel({kind:'anthropic',key:MODEL_KEY,name:'m',maxCalls:1,fetcher:async()=>reply(200,{content:[{type:'text',text:JSON.stringify(finish)}]})});
 await limited.decide(input);await assert.rejects(()=>limited.decide(input),e=>e.code==='MODEL_LIMIT');
 await assert.rejects(()=>a.decide({...input,observations:[{id:0,text:'x'.repeat(70000),controls:[]}]}),e=>e.code==='MODEL_INPUT_TOO_LARGE');
 assert.throws(()=>createCustomerModel({kind:'openai-compatible',url:'http://llm.internal.test/v1',key:MODEL_KEY,name:'m'}),/HTTPS/);
 assert.ok(createCustomerModel({kind:'openai-compatible',url:'http://llm.internal.test/v1',key:MODEL_KEY,name:'m',allowHttp:true}));
 assert.throws(()=>createCustomerModel({kind:'gemini',key:MODEL_KEY,name:'m'}),/MODEL_KIND/);
 assert.throws(()=>extractDecision('{bad'),e=>e.code==='MODEL_BAD_RESPONSE');
});

const loopResult=()=>({verdict:'FAILED',reason:'FAILED: 1/2 criteria verified; 1 failed, 0 blocked, 0 inconclusive.',
 evidence:[`PASSED: ${criteria[0]} [observation 1] Cart (1) for tester@example.test order 12345678 key ${SESSION}`,`FAILED: ${criteria[1]} [observation 1] ${PAGE_TEXT} ${'k'.repeat(30)}`],
 evidenceChecks:[{criterion:0,reportedStatus:'PASSED',reviewedStatus:'PASSED'},{criterion:1,reportedStatus:'FAILED',reviewedStatus:'FAILED'}],provenance:'CUSTOMER_MODEL',
 observations:[{id:0,url:'https://staging.example.test/?sid='+SESSION,text:PAGE_TEXT+' RAW-PAGE-MARKER',controls:[{id:'c0',name:'Add to cart for tester@example.test',actions:['click']},{id:'c1',name:'Search',actions:['fill']}]},{id:1,text:'Cart (1) RAW-PAGE-MARKER '+SESSION,controls:[]}],
 history:[{observation:0,action:'click',target:'c0',value:''},{observation:0,action:'fill',target:'c1',value:'order 12345678'}],screenshot:{mime:'image/jpeg',data:'AAAA'},screenshotObservation:1});
const KEYS=['counts','evidence','integrity','jobId','missionVersion','mode','provenance','reason','steps','verdict'];
test('egress VERDICT_ONLY: fixed lines only; no page text, names, values, secrets, observations or pictures',()=>{
 const r=buildResult({job:job(),loop:loopResult(),policy:'VERDICT_ONLY',secrets:[SESSION,MODEL_KEY],signedIn:true,submissions:['/api/orders']});
 assert.deepEqual(Object.keys(r).sort(),KEYS);
 assert.deepEqual(r.evidence,['PASSED: check 1','FAILED: check 2']);assert.equal(r.reason,VERDICT_REASONS.FAILED);
 assert.deepEqual(r.steps,[STEP_KINDS.open,STEP_KINDS.session,STEP_KINDS.click,STEP_KINDS.fill,STEP_KINDS.submit,STEP_KINDS.read]);
 assert.deepEqual(r.counts,{passed:1,failed:1,total:2});assert.equal(r.verdict,'FAILED');assert.equal(r.integrity,true);assert.equal(r.provenance,'CUSTOMER_MODEL');assert.equal(r.mode,'BROWSER_AGENT');
 const text=JSON.stringify(r);for(const leak of [SESSION,MODEL_KEY,'RAW-PAGE-MARKER',PAGE_TEXT,'tester@example.test','12345678','Add to cart','/api/orders','AAAA','observations','history','screenshot'])assert.ok(!text.includes(leak),leak);
});
test('egress REDACTED_LINES: masks emails, long digit runs and token-like strings, caps lines at 300, keeps the line format',()=>{
 const r=buildResult({job:job(),loop:loopResult(),policy:'REDACTED_LINES',secrets:[SESSION,MODEL_KEY],signedIn:true});
 assert.deepEqual(Object.keys(r).sort(),KEYS);
 assert.ok(r.evidence[0].startsWith(`PASSED: ${criteria[0]} [observation 1] Cart (1)`));assert.ok(r.evidence.every(l=>l.length<=300));
 assert.equal(r.steps[2],'Clicked “Add to cart for [hidden]”');assert.equal(r.steps[3],'Typed “order [hidden]” into “Search”');assert.equal(r.steps.at(-1),'Read the page 2 times, before and after each action');
 const text=JSON.stringify(r);for(const leak of [SESSION,MODEL_KEY,'RAW-PAGE-MARKER','tester@example.test','12345678','k'.repeat(30),'AAAA','"observations"','"history"','screenshot'])assert.ok(!text.includes(leak),leak);
 assert.ok(r.steps.every(x=>x.length<=160));assert.equal(buildResult({job:job(),loop:{...loopResult(),evidence:['PASSED: a\u0000b\u0007 x']},policy:'FULL'}).evidence[0],'PASSED: a b x');
 assert.equal(mask('mail a.b@c.example now 123456 and 12345 tok '+'Z'.repeat(24)),'mail [hidden] now [hidden] and 12345 tok [hidden]');
 const long=buildResult({job:job(),loop:{...loopResult(),evidence:['PASSED: '+'x '.repeat(400)]},policy:'REDACTED_LINES'});assert.equal(long.evidence[0].length,300);
});
test('egress FULL: keeps evidence lines and names but still scrubs secrets and never sends raw observations',()=>{
 const r=buildResult({job:job(),loop:loopResult(),policy:'FULL',secrets:[SESSION,MODEL_KEY]});
 assert.ok(r.evidence[0].includes('tester@example.test order 12345678 key [hidden]'));assert.equal(r.steps[1],'Clicked “Add to cart for tester@example.test”');
 const text=JSON.stringify(r);for(const leak of [SESSION,'RAW-PAGE-MARKER','AAAA','"observations"'])assert.ok(!text.includes(leak),leak);
 assert.ok(Buffer.byteLength(JSON.stringify(buildResult({job:job(),loop:{...loopResult(),evidence:Array.from({length:40},()=>'PASSED: '+'y'.repeat(5000))},policy:'FULL'})))<=48000);
});
test('egress failures: fixed code, INCONCLUSIVE, integrity false, at every policy; the tighter of the two policies wins',()=>{
 for(const policy of ['VERDICT_ONLY','REDACTED_LINES','FULL']){
  const r=buildResult({job:job(),loop:loopResult(),failure:'SIGN_IN_EXPIRED',policy,secrets:[SESSION]});
  assert.equal(r.verdict,'INCONCLUSIVE');assert.equal(r.integrity,false);assert.deepEqual(r.counts,{passed:0,failed:0,total:2});assert.ok(!JSON.stringify(r).includes('RAW-PAGE-MARKER'));
  if(policy==='VERDICT_ONLY'){assert.deepEqual(r.evidence,['INCONCLUSIVE: check 1','INCONCLUSIVE: check 2']);assert.equal(r.reason,VERDICT_REASONS.INCONCLUSIVE);}
  else{assert.equal(r.reason,'INCONCLUSIVE: '+CODES.SIGN_IN_EXPIRED+' [SIGN_IN_EXPIRED]');assert.deepEqual(r.evidence,['Execution stopped: '+r.reason]);}
 }
 const none=buildResult({job:job(),loop:null,policy:'FULL'});assert.equal(none.verdict,'INCONCLUSIVE');assert.equal(none.integrity,false);
 // A PASSED claim without a settled outcome for every check is never passed on as PASSED.
 assert.equal(buildResult({job:job(),loop:{...loopResult(),verdict:'PASSED',evidenceChecks:[{criterion:0,reviewedStatus:'PASSED'}]},policy:'FULL'}).verdict,'INCONCLUSIVE');
 assert.equal(effectivePolicy('FULL','VERDICT_ONLY'),'VERDICT_ONLY');assert.equal(effectivePolicy('REDACTED_LINES','FULL'),'REDACTED_LINES');assert.equal(effectivePolicy('FULL',undefined),'FULL');
 assert.equal(effectivePolicy('nonsense',undefined),'VERDICT_ONLY');assert.equal(effectivePolicy('FULL','nonsense'),'VERDICT_ONLY');assert.equal(effectivePolicy(undefined,undefined),'VERDICT_ONLY');
 assert.equal(classify(Error('net::ERR_FAILED at https://internal.test/?token=abc')),'RUN_STOPPED');assert.equal(classify(new OwnRunnerError('nope')),'RUN_STOPPED');
});

// A fake browser for the executor: two observations, one click.
function fakeBrowser(log,{failOpen=null,blocked=''}={}){
 let step=0;
 return {async open(u){log.push('open '+u);if(failOpen)throw failOpen;},async observe(id){log.push('observe');return id===0?{id,text:'Cart (0) Welcome '+PAGE_TEXT,controls:[{id:'c0',role:'button',name:'Add to cart',actions:['click']}]}:{id,text:'Cart (1)\nHello',controls:[]};},
  async act(){log.push('act');step++;},blocked:()=>blocked,submissions:()=>['/api/cart'],async close(){log.push('close');}};
}
const provider=decisions=>()=>{let n=0;return {kind:'CUSTOMER_MODEL',decide:async()=>decisions[n++]};};
const click={action:'click',target:'c0',value:'',reason:'add',outcomes:[]};
const done={action:'finish',target:'',value:'',reason:'done',outcomes:[{criterion:0,status:'PASSED',observation:1,quote:'Cart (1)'},{criterion:1,status:'FAILED',observation:1,quote:'Hello'}]};
const authOk=calls=>async(action,input)=>{calls.push(action);return {authorized:true,jobId:'job-1',missionVersion:'v1'};};
test('executor: refuses a target that is not on the runner\'s own list, before any sign-in, browser or model',async()=>{
 const calls=[],log=[];let signedIn=0;
 const execute=createOwnExecutor({call:authOk(calls),allowedOrigins:['https://other.example.test'],browserFactory:async()=>fakeBrowser(log),providerFactory:provider([click,done]),signIn:async()=>{signedIn++;return {state:{},secrets:[],cleanup:async()=>{}};}});
 const r=await execute(job());
 assert.equal(r.verdict,'INCONCLUSIVE');assert.match(r.reason,/TARGET_NOT_ALLOWED/);assert.equal(r.integrity,false);assert.deepEqual([calls.length,log.length,signedIn],[0,0,0]);
 assert.throws(()=>createOwnExecutor({call:authOk([]),allowedOrigins:[],browserFactory:null,providerFactory:null}),/ALLOWED_ORIGINS/);
 assert.throws(()=>normalOrigins('https://a.test/path'),/no path/);assert.deepEqual(normalOrigins('https://a.test, http://10.0.0.5:8080 ,https://a.test'),['https://a.test','http://10.0.0.5:8080']);
});
test('executor: authorizes before sign-in, around every model step and at the end; passes the session to the browser; sends only the envelope',async()=>{
 const calls=[],log=[];let options,cleaned=0;
 const execute=createOwnExecutor({call:authOk(calls),allowedOrigins:'https://staging.example.test',extraOrigins:'https://api.example.test',localPolicy:'REDACTED_LINES',allowSubmissions:true,secrets:[MODEL_KEY],
  browserFactory:async o=>{options=o;return fakeBrowser(log);},providerFactory:provider([click,done]),
  signIn:async({targetUrl,jobId})=>{log.push('signin '+jobId);assert.deepEqual(calls,['authorize']);return {state:{cookies:[{name:'sid',value:SESSION}]},secrets:[SESSION],cleanup:async()=>{cleaned++;}};}});
 const r=await execute(job({allowSubmissions:true}));
 assert.equal(r.verdict,'FAILED');assert.deepEqual(r.counts,{passed:1,failed:1,total:2});assert.equal(r.integrity,true);assert.equal(r.provenance,'CUSTOMER_MODEL');
 assert.deepEqual(Object.keys(r).sort(),KEYS);assert.ok(!JSON.stringify(r).includes(PAGE_TEXT));
 assert.deepEqual(r.steps,['Opened the target page','Used the saved sign-in session','Clicked “Add to cart”','Submitted a form to /api/cart','Read the page 2 times, before and after each action']);
 assert.equal(options.origin,'https://staging.example.test');assert.deepEqual(options.extraOrigins,['https://api.example.test']);assert.equal(options.allowSubmissions,true);assert.equal(options.sessionGuard,true);assert.ok(options.hide.includes(SESSION)&&options.hide.includes(MODEL_KEY));assert.equal(options.storageState.cookies[0].value,SESSION);
 assert.ok(calls.length>=8&&calls.every(c=>c==='authorize'));assert.equal(log[0],'signin job-1');assert.equal(log.at(-1),'close');assert.equal(cleaned,1);
 // Jira's switch alone is not enough for form submissions; the runner must opt in too.
 const exec2=createOwnExecutor({call:authOk([]),allowedOrigins:'https://staging.example.test',browserFactory:async o=>{options=o;return fakeBrowser([]);},providerFactory:provider([click,done])});
 const r2=await exec2(job({allowSubmissions:true}));assert.equal(options.allowSubmissions,false);assert.ok(!r2.steps.some(s=>s.includes('Submitted')));assert.equal(options.storageState,undefined);
});
test('executor: every failure is a fixed code; raw error text never leaves; the browser and temp session are always cleaned up',async()=>{
 const base={allowedOrigins:'https://staging.example.test',providerFactory:provider([click,done])};
 const run=async(over,j=job())=>{const log=[];const execute=createOwnExecutor({call:authOk([]),browserFactory:async()=>fakeBrowser(log),...base,...over});return {r:await execute(j),log};};
 let x=await run({call:async()=>{throw Error('409 secret detail');}});assert.match(x.r.reason,/APPROVAL_CHANGED/);assert.equal(x.log.length,0);
 x=await run({call:async()=>({authorized:true,jobId:'other',missionVersion:'v1'})});assert.match(x.r.reason,/APPROVAL_CHANGED/);
 x=await run({},job({expiresAt:Date.now()-1}));assert.match(x.r.reason,/JOB_EXPIRED/);
 x=await run({signIn:async()=>{throw new OwnRunnerError('SIGN_IN_CMD_TIMEOUT');}});assert.match(x.r.reason,/SIGN_IN_CMD_TIMEOUT/);assert.equal(x.log.length,0);
 let closed=0;x=await run({browserFactory:async()=>({...fakeBrowser([],{failOpen:Error('net::ERR_ABORTED https://idp.internal.test/login?secret=1'),blocked:SESSION_EXPIRED}),close:async()=>{closed++;}})});
 assert.match(x.r.reason,/SIGN_IN_EXPIRED/);assert.ok(!JSON.stringify(x.r).includes('idp.internal'));assert.equal(closed,1);
 x=await run({browserFactory:async()=>fakeBrowser([],{failOpen:Error('net::ERR_NAME_NOT_RESOLVED internal-host')})});assert.match(x.r.reason,/TARGET_UNREACHABLE/);assert.ok(!JSON.stringify(x.r).includes('internal-host'));
 x=await run({providerFactory:()=>({kind:'CUSTOMER_MODEL',decide:async()=>{throw new OwnRunnerError('MODEL_UNAVAILABLE');}})});assert.match(x.r.reason,/MODEL_UNAVAILABLE/);assert.equal(x.r.verdict,'INCONCLUSIVE');assert.equal(x.log.at(-1),'close');
 x=await run({providerFactory:provider([{...done,outcomes:[{criterion:0,status:'PASSED',observation:0,quote:'made up text'},{criterion:1,status:'PASSED',observation:0,quote:'Welcome'}]}])});assert.equal(x.r.verdict,'INCONCLUSIVE');assert.equal(x.r.integrity,false);
 let n=0;x=await run({call:async()=>{if(++n>6)throw Error('revoked');return {authorized:true,jobId:'job-1',missionVersion:'v1'};}});assert.match(x.r.reason,/APPROVAL_CHANGED/);assert.equal(x.r.verdict,'INCONCLUSIVE');
 x=await run({},job({target:{url:'https://user:pw@staging.example.test/'}}));assert.match(x.r.reason,/JOB_INVALID/);
 assert.equal((await run({},{id:'job-1'})).r,null);
});

// Worker: in-memory Jira.
const memoryState=()=>{const m={};const io=k=>[async()=>m[k]??null,async v=>{m[k]=structuredClone(v);},async()=>{delete m[k];}];const [started,saveStarted,clearStarted]=io('started'),[pending,savePending,clearPending]=io('pending');return {m,started,saveStarted,clearStarted,pending,savePending,clearPending};};
const envelope=verdict=>({jobId:'job-1',missionVersion:'v1',mode:'BROWSER_AGENT',provenance:'CUSTOMER_MODEL',verdict,reason:'r',evidence:['e'],steps:[],integrity:true,counts:{passed:0,failed:0,total:2}});
test('worker: claims one job, saves the result before sending, retries a lost reply with the same body, never runs the job twice',async()=>{
 const state=memoryState(),sent=[];let jobs=[job()],fail=true,executed=0;
 const call=async(action,input)=>{if(action==='heartbeat'){assert.equal(input.version,VERSION);return {};}if(action==='next')return {job:jobs.shift()??null};if(action==='complete'){sent.push(structuredClone(input));if(fail){fail=false;throw new CallError(0);}return {verdict:input.result.verdict};}};
 const execute=async j=>{executed++;assert.equal((await state.started()).jobId,'job-1');return envelope('PASSED');};
 assert.deepEqual(await cycle({state,call,execute}),{status:'DELIVERY_PENDING'});
 assert.ok(state.m.pending&&!state.m.started);
 assert.deepEqual(await cycle({state,call,execute}),{status:'IDLE'}); // delivered the saved result, then found no new job
 assert.equal(executed,1);assert.equal(sent.length,2);assert.deepEqual(sent[0],sent[1]);assert.equal(sent[0].slot,7);assert.equal(sent[0].token,'FAKE-job-token-0123456789');assert.ok(!state.m.pending);
 // A firm refusal is dropped, not retried for ever.
 await state.savePending({slot:1,token:'t',result:envelope('PASSED')});
 assert.equal((await deliverPending({state,call:async()=>{throw new CallError(409,'Conflicting result');}})).state,'REFUSED');assert.ok(!state.m.pending);
 // "Not switched on" (403) and outages keep the result for later.
 await state.savePending({slot:1,token:'t',result:envelope('PASSED')});
 assert.equal((await deliverPending({state,call:async()=>{throw new CallError(403,'not switched on');}})).state,'WAITING');assert.ok(state.m.pending);
 // A revoked runner stops, keeping the result on disk.
 await state.savePending({slot:1,token:'t',result:envelope('PASSED')});
 await assert.rejects(()=>cycle({state,call:async()=>{throw new CallError(403,'Runner revoked');},execute}),RunnerRevoked);assert.ok(state.m.pending);
 // Any other refusal of the runner's identity (a wrong clock, say) is not "revoked": the result is kept and sent again later.
 assert.deepEqual(await cycle({state,call:async()=>{throw new CallError(401,'Invalid runner authentication.');},execute}),{status:'DELIVERY_PENDING'});assert.ok(state.m.pending);
 assert.equal(new CallError(403,'Own-runner checks are not switched on for this site.').revoked,false);
});
test('worker: an interrupted run is reported as inconclusive and not run again',async()=>{
 const state=memoryState();await state.saveStarted({slot:7,token:'tok',jobId:'job-1',missionVersion:'v1',criteria:2,policy:'REDACTED_LINES'});
 const sent=[];let executed=0;
 const call=async(action,input)=>{if(action==='complete'){sent.push(input);return {verdict:'INCONCLUSIVE'};}if(action==='next')return {job:null};return {};};
 assert.deepEqual(await cycle({state,call,execute:async()=>{executed++;}}),{status:'IDLE'});
 assert.equal(executed,0);assert.equal(sent.length,1);assert.equal(sent[0].slot,7);assert.equal(sent[0].result.verdict,'INCONCLUSIVE');assert.match(sent[0].result.reason,/RUNNER_INTERRUPTED/);assert.equal(sent[0].result.integrity,false);assert.equal(sent[0].result.counts.total,2);
 assert.equal(await recoverInterrupted({state}),false);
});
test('--once: exit code 0 passed, 1 failed, 2 inconclusive or no job in time',async()=>{
 const once=async(verdict,{jobs=1}={})=>{const state=memoryState();let left=jobs,t=0;const call=async(a,i)=>a==='next'?{job:left-->0?job():null}:a==='complete'?{verdict:i.result.verdict}:{};
  return run({state,call,execute:async()=>envelope(verdict),once:true,onceMinutes:1,pollMs:20000,sleep:async ms=>{t+=ms;},now:()=>t});};
 assert.deepEqual(await once('PASSED'),{status:'PASSED',code:0});assert.deepEqual(await once('FAILED'),{status:'FAILED',code:1});
 assert.deepEqual(await once('INCONCLUSIVE'),{status:'INCONCLUSIVE',code:2});assert.equal((await once('BLOCKED')).code,2);
 assert.deepEqual(await once('PASSED',{jobs:0}),{status:'NONE',code:2});
 assert.deepEqual([exitCode('PASSED'),exitCode('FAILED'),exitCode('IDLE')],[0,1,2]);
 // Errors back off instead of hammering Jira, and a forever-runner stops when asked.
 const waits=[];let stop=false,n=0;
 const out=await run({state:memoryState(),call:async()=>{throw new CallError(503);},execute:async()=>null,pollMs:20000,sleep:async ms=>{waits.push(ms);if(++n===5)stop=true;},stopped:()=>stop});
 assert.deepEqual(waits,[40000,80000,160000,300000,300000]);assert.equal(out.status,'STOPPED');
});
test('config: required settings, origin lists, model settings and local evidence tightening',()=>{
 const env={READYCHECK_URL:URL_OK,READYCHECK_STATE_DIR:'/state',READYCHECK_ALLOWED_ORIGINS:'https://staging.example.test',READYCHECK_MODEL_KEY:MODEL_KEY,READYCHECK_MODEL_NAME:'model-x'};
 const c=readConfig(env,['--once']);
 assert.equal(c.once,true);assert.equal(c.pollMs,20000);assert.equal(c.model.kind,'anthropic');assert.equal(c.allowSubmissions,false);assert.equal(c.localPolicy,undefined);assert.deepEqual(c.allowedOrigins,['https://staging.example.test']);
 for(const [k,v,re] of [['READYCHECK_URL','https://evil.test/x',/web trigger/],['READYCHECK_ALLOWED_ORIGINS','',/ALLOWED_ORIGINS/],['READYCHECK_MODEL_KEY','',/MODEL_KEY/],['READYCHECK_MODEL_NAME','',/MODEL_NAME/],['READYCHECK_EVIDENCE','LOTS',/EVIDENCE/],['READYCHECK_POLL_SECONDS','2',/between/],['READYCHECK_MODEL_KIND','openai-compatible',/MODEL_URL/],['READYCHECK_STATE_DIR','',/STATE_DIR/]])assert.throws(()=>readConfig({...env,[k]:v},[]),re,k);
 assert.equal(readConfig({...env,READYCHECK_EVIDENCE:'VERDICT_ONLY',READYCHECK_ALLOW_SUBMISSIONS:'true'},[]).localPolicy,'VERDICT_ONLY');
});

// The shared browser driver: the new options are opt-in and the defaults are unchanged.
function fakeChromium(){
 let handler,contextOptions,current='about:blank';
 const page={setDefaultTimeout(){},on(){},url:()=>current,goto:async u=>{current=u;return {status:()=>200};},waitForLoadState:async()=>{},locator:s=>s==='body'?{innerText:async()=>'Hello '+SESSION}:{elementHandles:async()=>[]}};
 const chromium={launch:async()=>({newContext:async o=>{contextOptions=o;return {route:async(_,h)=>{handler=h;},newPage:async()=>page};},close:async()=>{}})};
 const request=async(method,target,navigation=false)=>{let outcome='';await handler({request:()=>({url:()=>target,method:()=>method,isNavigationRequest:()=>navigation}),abort:async()=>{outcome='abort';},continue:async()=>{outcome='continue';}});return outcome;};
 return {chromium,request,get contextOptions(){return contextOptions;},set current(v){current=v;}};
}
test('browser driver: extra origins are read-only, a saved session is passed in, and leaving the site reads as an expired sign-in',async()=>{
 const origin='https://staging.example.test',f=fakeChromium();
 const d=await createBrowserDriver(f.chromium,{origin,storageState:{cookies:[]},extraOrigins:['https://api.example.test'],hide:[SESSION],sessionGuard:true});
 assert.deepEqual(f.contextOptions.storageState,{cookies:[]});
 await d.open(origin+'/');
 assert.equal(await f.request('GET','https://api.example.test/v1/items'),'continue');
 assert.equal(await f.request('POST','https://api.example.test/v1/items'),'abort');
 assert.equal(await f.request('GET','https://api.example.test/page',true),'abort');
 assert.equal(await f.request('GET','https://tracker.example.net/p.gif'),'abort');
 assert.equal(d.blocked(),SESSION_EXPIRED);assert.equal(classify(Error('x'),{blocked:d.blocked()}),'SIGN_IN_EXPIRED'); // the navigation to the API origin was the first violation
 const g=fakeChromium(),e=await createBrowserDriver(g.chromium,{origin,hide:[SESSION],sessionGuard:true});await e.open(origin+'/');
 assert.equal((await e.observe(0)).text,'Hello [hidden]');
 assert.equal(await g.request('GET','https://idp.example.net/login',true),'abort');await assert.rejects(()=>e.observe(1),/SIGN_IN_EXPIRED/);
 // Defaults: exactly today's hosted behaviour.
 const h=fakeChromium(),hosted=await createBrowserDriver(h.chromium,{origin});await hosted.open(origin+'/');
 assert.equal(h.contextOptions.storageState,undefined);assert.equal(await h.request('GET','https://api.example.test/v1/items'),'abort');
 assert.equal(await h.request('GET','https://idp.example.net/login',true),'abort');await assert.rejects(()=>hosted.observe(0),/Unsupported navigation or server mutation was blocked\./);
 assert.equal((await (async()=>{const k=fakeChromium(),x=await createBrowserDriver(k.chromium,{origin});await x.open(origin+'/');return x.observe(0);})()).text,'Hello '+SESSION);
});
test('executor: the customer\'s signed-in proof is checked before the model sees anything, and a bounce to the signed-out path stops the run',async()=>{
 const base={call:authOk([]),allowedOrigins:'https://staging.example.test'};
 const browser=(log,{first='https://staging.example.test/',text='Signed in as Sample Shopper',later='https://staging.example.test/'}={})=>({...fakeBrowser(log),
  async glance(){log.push('glance');return {url:first,text};},
  async observe(id){log.push('observe');return id===0?{id,url:first,text:'Cart (0) Welcome '+PAGE_TEXT,controls:[{id:'c0',role:'button',name:'Add to cart',actions:['click']}]}:{id,url:later,text:'Cart (1)\nHello',controls:[]};}});
 const run=async(over,b)=>{const log=[];let asked=0;const r=await createOwnExecutor({...base,...over,browserFactory:async()=>browser(log,b),providerFactory:()=>({kind:'CUSTOMER_MODEL',decide:async()=>[click,done][asked++]})})(job());return {r,log,asked};};
 let x=await run({signedInText:'Signed in as'});assert.equal(x.r.verdict,'FAILED','the proof is present, so the run goes ahead');assert.ok(x.log.indexOf('glance')<x.log.indexOf('observe'));
 x=await run({signedInText:'Signed in as'},{text:'Please sign in'});assert.match(x.r.reason,/SIGN_IN_EXPIRED/);assert.equal(x.asked,0,'the model is never asked');assert.ok(!x.log.includes('observe'));assert.ok(x.log.includes('close'));
 x=await run({signedOutPath:'/login'},{first:'https://staging.example.test/login?next=%2F'});assert.match(x.r.reason,/SIGN_IN_EXPIRED/);assert.equal(x.asked,0);
 x=await run({signedOutPath:'/login'},{later:'https://staging.example.test/login'});assert.match(x.r.reason,/SIGN_IN_EXPIRED/);assert.equal(x.r.verdict,'INCONCLUSIVE','a mid-run bounce is not reported as a failed check');
 x=await run({});assert.ok(!x.log.includes('glance'),'no check unless the customer configures one');
});
