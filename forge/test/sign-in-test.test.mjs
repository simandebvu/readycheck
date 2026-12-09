import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {createTestAccountService,testAccountSecretKey} from '../src/review/test-account.mjs';
import {createSignInTestService,signInTestKey,signInLastKey,claimRate,currentConnection} from '../src/review/sign-in-test.mjs';
import {createSignInTestCallbacks} from '../src/review/sign-in-test-callbacks.mjs';
import {SIGN_IN_TEST_MESSAGES,HOSTED_RESULT_CODES,signInTestMessage,scrubLanded,validLanded} from '../src/review/sign-in-test-codes.mjs';
import {createCustomerAdmission} from '../src/customer/admission.mjs';import {customerJobKey} from '../src/customer/history.mjs';
import {createCallbackHandler,callbackKey} from '../src/review/callback.mjs';import {signature} from '../src/execution/transport.mjs';
import {classify,eraseRecords,requiresReview} from '../src/privacy/records.mjs';
import {personalDataInventory} from '../src/privacy/reporting.mjs';
import {hostedPath} from '../src/customer/remote-path.mjs';
import {setupSteps} from '../src/dashboard/setup-steps.mjs';
// Obviously fake values, used only to prove they never appear where they must not.
const PASSWORD='FAKE-not-a-real-password-1',TOTP='JBSWY3DPEHPK3PXPJBSWY3DP',USER='tester@example.test';
const preview='https://test.vercel.app/';
const T0=Date.parse('2026-12-08T10:20:00Z');
const memory=()=>{const data=new Map();return {data,get:async k=>structuredClone(data.get(k)),set:async(k,v)=>{data.set(k,structuredClone(v));},delete:async k=>{data.delete(k);},create:async(k,v)=>{if(data.has(k))throw Error('Collision');data.set(k,structuredClone(v));}};};
function setup({admin=true,enabled=true,reply={accepted:true},totpSecret=TOTP}={}){
 const store=memory(),secrets=memory(),clock={t:T0},state={preview,admin,reply,remoteFails:false},sent=[],secretReads=[];
 // The page side gets write-only secrets, exactly like the dashboard backend.
 const writeOnly={set:secrets.set,create:secrets.create,delete:secrets.delete};
 const previewUrlFor=async()=>state.preview,canAdminister=async()=>state.admin;
 let rev=0,hex=0;
 const accounts=createTestAccountService({store,secrets:writeOnly,previewUrlFor,canAdminister,newRevision:()=>'rev'+(++rev)});
 const tests=createSignInTestService({store,secrets:writeOnly,canAdminister,previewUrlFor,enabled:()=>enabled,now:()=>clock.t,newHex:()=>(++hex).toString(16).padStart(64,'0'),remote:async(path,body)=>{sent.push([path,body]);if(state.remoteFails)throw Error('offline');return state.reply;}});
 const reading={get:async k=>{secretReads.push(k);return secrets.get(k);}};
 const callbacks=createSignInTestCallbacks({store,secrets:reading,previewUrlFor,now:()=>clock.t,sleep:async()=>{}});
 const connect=async(n=1,operation='CONNECT')=>store.set(`hosted-setup-v1:ONE:${n}`,{revision:n,operation});
 const save=()=>accounts.save('ONE',{loginPath:'/login.html',username:USER,password:PASSWORD,totpSecret},'admin-1');
 const ready=async()=>{await connect();await save();};
 const base=async id=>({projectKey:'ONE',setupRevision:1,requestId:id});
 // Start, admit: returns what the browser service would hold.
 const begin=async()=>{const s=await tests.start('ONE','admin-1');assert.equal(s.state,'PENDING');const b=await base(s.requestId),a=await callbacks.admit(b);return {id:s.requestId,b,auth:{...b,token:a.token},admit:a};};
 const jobKeys=()=>[...store.data.keys()].filter(k=>k.startsWith('customer-job-v1:'));
 return {store,secrets,clock,state,sent,secretReads,accounts,tests,callbacks,connect,save,ready,begin,jobKeys};
}
const absent=(value,label)=>{const text=JSON.stringify(value??null);for(const secret of [PASSWORD,TOTP,USER])assert.equal(text.includes(secret),false,label);};

test('the fixed messages are exactly the agreed ones',()=>{
 assert.deepEqual(SIGN_IN_TEST_MESSAGES,{
  SIGN_IN_OK:'Signed in. The site went to {path}.',
  SIGN_IN_FAILED:'Sign-in did not complete.',
  SIGN_IN_FORM_UNSUPPORTED:'The sign-in page has no standard password form that posts to the preview site.',
  SIGN_IN_OTP_UNAVAILABLE:'The site asked for a one-time code that could not be supplied.',
  SIGN_IN_TEST_RATE_LIMITED:'You can test sign-in 3 times an hour for each project. Try again a little later.',
  SIGN_IN_TEST_BUSY:"ReadyCheck's browser is busy. Try again in a minute.",
  SIGN_IN_TEST_PREVIEW_UNVERIFIED:'The marker file was not found on the preview, or the preview did not pass its check.',
  SIGN_IN_TEST_CHANGED:'The test account or preview changed. Refresh and try again.',
  SIGN_IN_TEST_UNAVAILABLE:"ReadyCheck's browser could not run the test. Try again in a minute.",
  SIGN_IN_TEST_EXPIRED:'No result within 3 minutes. Try again.'
 });
 for(const m of Object.values(SIGN_IN_TEST_MESSAGES))assert.equal(m.includes('—'),false);
 assert.equal(signInTestMessage('SIGN_IN_OK','/dashboard'),'Signed in. The site went to /dashboard.');
 assert.equal(signInTestMessage('SIGN_IN_OK','/a?b=1'),'Signed in.');assert.equal(signInTestMessage('SIGN_IN_OK'),'Signed in.');
 assert.equal(signInTestMessage('SOMETHING_ELSE'),SIGN_IN_TEST_MESSAGES.SIGN_IN_TEST_UNAVAILABLE);
 assert.equal(signInTestMessage('SIGN_IN_OK','/$&'),'Signed in. The site went to /$&.');
 assert.equal(hostedPath('/v1/sign-in-test',''),'/v1/sign-in-test');assert.equal(hostedPath('/v1/sign-in-test','/production'),'/production/v1/sign-in-test');
});

test('a test reserves its own record, calls the browser service once, and never touches customer jobs or the allowance',async()=>{
 const f=setup();await f.ready();
 const admission=createCustomerAdmission({store:f.store,secrets:f.secrets,review:{},projectConfig:{},enabled:()=>true,runLimit:()=>5,now:()=>f.clock.t,remote:async()=>assert.fail('no run is requested'),preflight:async()=>assert.fail('no preflight'),verifyTarget:async()=>assert.fail('no target check from Jira')});
 const before=await admission.allowance();
 const s=await f.tests.start('ONE','admin-1');
 assert.deepEqual(Object.keys(s).sort(),['requestId','state']);assert.equal(s.state,'PENDING');
 const n=Math.floor(T0/3600000)*10+1;assert.equal(s.requestId,String(n));
 assert.deepEqual(f.sent,[['/v1/sign-in-test',{projectKey:'ONE',setupRevision:1,requestId:String(n)}]]);
 const record=f.store.data.get(signInTestKey('ONE',n));
 assert.deepEqual(record,{kind:'SIGN_IN_TEST',id:record.id,n,projectKey:'ONE',setupRevision:1,accountRevision:'rev1',loginPath:'/login.html',previewUrl:preview,origin:'https://test.vercel.app',actor:'admin-1',startedAt:new Date(T0).toISOString(),expiresAt:T0+180000});
 assert.match(record.id,/^[a-f0-9]{64}$/);assert.match(f.secrets.data.get(signInTestKey('ONE',n)).token,/^[a-f0-9]{64}$/);
 assert.ok(f.store.data.has('signin-rate-v1:ONE:2026-12-08T10:1'));assert.ok(f.store.data.has('signin-rate-v1:site:2026-12-08:1'));
 assert.deepEqual(f.jobKeys(),[]);assert.deepEqual(await admission.allowance(),before);assert.equal(before.remaining,5);
 absent([...f.store.data.entries()],'app storage');
 assert.deepEqual(await f.tests.status('ONE',s.requestId,'admin-1'),{state:'PENDING'});
 // Only the person who started the test can read it.
 assert.deepEqual(await f.tests.status('ONE',s.requestId,'someone-else'),{state:'EXPIRED',code:'SIGN_IN_TEST_EXPIRED'});
 assert.deepEqual(await f.tests.status('ONE','12','admin-1'),{state:'EXPIRED',code:'SIGN_IN_TEST_EXPIRED'});
});

test('only an administrator can start a test, and only with an account, a preview and a connection',async()=>{
 const f=setup({admin:false});await f.connect();f.state.admin=true;await f.save();f.state.admin=false;
 await assert.rejects(f.tests.start('ONE','viewer-1'),/Jira administrator permission and Administer Projects permission are required/);
 await assert.rejects(f.tests.start('ONE',''),/Sign in to Jira/);await assert.rejects(f.tests.start('one two','admin-1'),/Invalid Jira project key/);
 assert.deepEqual(f.sent,[]);assert.equal([...f.store.data.keys()].some(k=>k.startsWith('signin-')),false);
 const off=setup({enabled:false});await off.ready();await assert.rejects(off.tests.start('ONE','admin-1'),/not available on this site yet/);
 const none=setup();await none.connect();await assert.rejects(none.tests.start('ONE','admin-1'),/Save a test account/);
 const loose=setup();await loose.save();await assert.rejects(loose.tests.start('ONE','admin-1'),/Connect ReadyCheck's browser/);
 const gone=setup();await gone.ready();await gone.connect(2,'DISCONNECT');await assert.rejects(gone.tests.start('ONE','admin-1'),/Connect ReadyCheck's browser/);
 // An account saved for another preview is refused before anything is reserved.
 const moved=setup();await moved.ready();moved.state.preview='https://other.vercel.app/';
 assert.deepEqual(await moved.tests.start('ONE','admin-1'),{state:'DONE',code:'SIGN_IN_TEST_CHANGED'});
 for(const x of [off,none,loose,gone,moved]){assert.deepEqual(x.sent,[]);assert.equal([...x.store.data.keys()].some(k=>k.startsWith('signin-')),false);}
 const frozen=setup();await frozen.ready();await frozen.store.set('privacy-erasure-v1',{state:'ERASED'});await assert.rejects(frozen.tests.start('ONE','admin-1'),/data removal/);
});

test('three tests an hour per project: the fourth is refused, and a new hour allows more',async()=>{
 const f=setup();await f.ready();
 for(let i=0;i<3;i++){const t=await f.begin();await f.callbacks.complete({...t.auth,code:'SIGN_IN_FAILED'});f.clock.t+=1000;}
 assert.deepEqual(await f.tests.start('ONE','admin-1'),{state:'DONE',code:'SIGN_IN_TEST_RATE_LIMITED'});
 assert.equal(f.sent.length,3);
 f.clock.t=T0+3600000;assert.equal((await f.tests.start('ONE','admin-1')).state,'PENDING');
});
test('concurrent claims allow exactly three per project per hour and twenty per site per day',async()=>{
 const store=memory();
 const won=await Promise.all(Array.from({length:12},()=>claimRate(store,'ONE','2026-12-08T10',3,'x',60)));
 assert.deepEqual(won.filter(Boolean).sort(),[1,2,3]);assert.equal(won.filter(n=>n===0).length,9);
 const site=await Promise.all(Array.from({length:30},()=>claimRate(store,'site','2026-12-08',20,'x',60)));
 assert.equal(site.filter(Boolean).length,20);assert.equal(new Set(site.filter(Boolean)).size,20);
 // Starting many at once never reserves more than three, and no two tests share a number.
 const f=setup();await f.ready();
 const all=await Promise.all(Array.from({length:8},()=>f.tests.start('ONE','admin-1').catch(()=>({state:'ERROR'}))));
 const started=all.filter(r=>r.state==='PENDING');
 assert.ok(started.length>=1&&started.length<=3);assert.equal(new Set(started.map(r=>r.requestId)).size,started.length);
 assert.ok(f.sent.length<=3);assert.equal([...f.store.data.keys()].filter(k=>/^signin-test-v1:ONE:\d+$/.test(k)).length,started.length);
});
test('the site limit of twenty a day applies across projects',async()=>{
 const f=setup();await f.ready();
 for(let n=1;n<=20;n++)await f.store.create(`signin-rate-v1:site:2026-12-08:${n}`,{at:'x'});
 assert.deepEqual(await f.tests.start('ONE','admin-1'),{state:'DONE',code:'SIGN_IN_TEST_RATE_LIMITED'});assert.deepEqual(f.sent,[]);
});
test('one test at a time per project; a busy or unreachable browser service is recorded as the outcome',async()=>{
 const f=setup();await f.ready();
 const first=await f.tests.start('ONE','admin-1');
 assert.deepEqual(await f.tests.start('ONE','admin-1'),{state:'DONE',code:'SIGN_IN_TEST_BUSY'});assert.equal(f.sent.length,1);
 const b=setup({reply:{accepted:false,code:'SIGN_IN_TEST_BUSY'}});await b.ready();
 assert.deepEqual(await b.tests.start('ONE','admin-1'),{state:'DONE',code:'SIGN_IN_TEST_BUSY'});
 const n=Math.floor(T0/3600000)*10+1;assert.equal(b.store.data.get(signInTestKey('ONE',n)+':result').code,'SIGN_IN_TEST_BUSY');
 // The browser service's own hourly limit is passed on as the fixed rate-limit code.
 const rl=setup({reply:{accepted:false,code:'SIGN_IN_TEST_RATE_LIMITED'}});await rl.ready();
 assert.deepEqual(await rl.tests.start('ONE','admin-1'),{state:'DONE',code:'SIGN_IN_TEST_RATE_LIMITED'});assert.equal(rl.store.data.get(signInTestKey('ONE',n)+':result').code,'SIGN_IN_TEST_RATE_LIMITED');
 // A late callback for that test is refused: it already has an outcome.
 await assert.rejects(b.callbacks.admit({projectKey:'ONE',setupRevision:1,requestId:String(n)}),/Sign-in test complete/);
 const u=setup({reply:{accepted:true}});await u.ready();u.state.remoteFails=true;
 assert.deepEqual(await u.tests.start('ONE','admin-1'),{state:'DONE',code:'SIGN_IN_TEST_UNAVAILABLE'});
 const odd=setup({reply:{accepted:false,code:'<b>anything</b>',text:'page text'}});await odd.ready();
 assert.deepEqual(await odd.tests.start('ONE','admin-1'),{state:'DONE',code:'SIGN_IN_TEST_UNAVAILABLE'});
 assert.equal(first.state,'PENDING');
});

test('the full callback path: admit once, credentials once, code once, one outcome',async()=>{
 const f=setup();await f.ready();const t=await f.begin();
 assert.deepEqual(Object.keys(t.admit).sort(),['accountRevision','id','loginPath','previewUrl','token']);
 assert.equal(t.admit.previewUrl,preview);assert.equal(t.admit.loginPath,'/login.html');absent(t.admit,'admit reply');
 await assert.rejects(f.callbacks.admit(t.b),/already started/);
 await assert.rejects(f.callbacks.totp(t.auth),/not available yet/);
 await assert.rejects(f.callbacks.credentials({...t.auth,token:'0'.repeat(64)}),/Invalid sign-in test credential/);
 await assert.rejects(f.callbacks.credentials(t.b),/Invalid sign-in test credential/);
 assert.deepEqual(await f.callbacks.credentials(t.auth),{username:USER,password:PASSWORD});
 await assert.rejects(f.callbacks.credentials(t.auth),/already used/);
 assert.match((await f.callbacks.totp(t.auth)).totpCode,/^\d{6}$/);
 await assert.rejects(f.callbacks.totp(t.auth),/already used/);
 assert.deepEqual(await f.callbacks.complete({...t.auth,code:'SIGN_IN_OK',landed:'/dashboard'}),{recorded:true});
 await assert.rejects(f.callbacks.complete({...t.auth,code:'SIGN_IN_FAILED'}),/complete/);
 const stored=f.store.data.get(signInTestKey('ONE',t.id)+':result');
 assert.deepEqual(stored,{code:'SIGN_IN_OK',landed:'/dashboard',at:new Date(T0).toISOString()});
 assert.deepEqual(await f.tests.status('ONE',t.id,'admin-1'),{state:'DONE',code:'SIGN_IN_OK',landed:'/dashboard'});
 assert.deepEqual(await f.tests.last('ONE'),{code:'SIGN_IN_OK',at:new Date(T0).toISOString()});
 absent([...f.store.data.entries()],'app storage after a test');
 assert.deepEqual(f.jobKeys(),[]);
 // The next test removes the finished one, including its credential.
 f.clock.t+=5000;const next=await f.tests.start('ONE','admin-1');assert.equal(next.state,'PENDING');
 assert.equal(f.store.data.has(signInTestKey('ONE',t.id)),false);assert.equal(f.secrets.data.has(signInTestKey('ONE',t.id)),false);
 assert.equal(f.store.data.get(signInLastKey('ONE')).n,Number(next.requestId));
});
test('an account without an authenticator key gives no code',async()=>{
 const f=setup({totpSecret:''});await f.ready();const t=await f.begin();await f.callbacks.credentials(t.auth);
 await assert.rejects(f.callbacks.totp(t.auth),/No authenticator key/);
});

test('an expired test is refused everywhere and reads as expired',async()=>{
 const f=setup();await f.ready();const t=await f.begin();f.clock.t=T0+180000;
 await assert.rejects(f.callbacks.credentials(t.auth),/SIGN_IN_TEST_EXPIRED/);await assert.rejects(f.callbacks.totp(t.auth),/SIGN_IN_TEST_EXPIRED/);
 await assert.rejects(f.callbacks.complete({...t.auth,code:'SIGN_IN_OK',landed:'/x'}),/SIGN_IN_TEST_EXPIRED/);
 assert.deepEqual(await f.tests.status('ONE',t.id,'admin-1'),{state:'EXPIRED',code:'SIGN_IN_TEST_EXPIRED'});
 assert.deepEqual(f.secretReads.filter(k=>k===testAccountSecretKey('ONE')),[]);
 const g=setup();await g.ready();const s=await g.tests.start('ONE','admin-1');g.clock.t=T0+180001;
 await assert.rejects(g.callbacks.admit({projectKey:'ONE',setupRevision:1,requestId:s.requestId}),/SIGN_IN_TEST_EXPIRED/);
});
const CHANGES=[
 ['the test account was saved again',async f=>{await f.save();}],
 ['the test account was removed',async f=>{await f.accounts.remove('ONE','admin-1');}],
 ['the preview moved to another site',async f=>{f.state.preview='https://other.vercel.app/';}],
 ['the preview address changed on the same site',async f=>{f.state.preview='https://test.vercel.app/app/';}],
 ['the project was disconnected',async f=>{await f.connect(2,'DISCONNECT');}],
 ['the project was connected again',async f=>{await f.connect(2,'DISCONNECT');await f.connect(3);}],
 ['the sign-in page changed under the same revision',async f=>{const k='project-test-account-v1:ONE';await f.store.set(k,{...f.store.data.get(k),loginPath:'/other'});}],
 ['the account origin changed under the same revision',async f=>{const k='project-test-account-v1:ONE';await f.store.set(k,{...f.store.data.get(k),origin:'https://evil.vercel.app'});}]
];
for(const [name,change] of CHANGES)test('a test is refused once '+name,async()=>{
 const f=setup();await f.ready();const t=await f.begin();await change(f);
 await assert.rejects(f.callbacks.credentials(t.auth),/SIGN_IN_TEST_CHANGED|Unknown sign-in test/);
 await assert.rejects(f.callbacks.totp(t.auth),/SIGN_IN_TEST_CHANGED|Unknown sign-in test/);
 await assert.rejects(f.callbacks.complete({...t.auth,code:'SIGN_IN_OK',landed:'/x'}),/SIGN_IN_TEST_CHANGED|Unknown sign-in test/);
 assert.deepEqual(f.secretReads.filter(k=>k===testAccountSecretKey('ONE')),[],'the saved account is never read');
 assert.deepEqual(await f.tests.status('ONE',t.id,'admin-1'),{state:'DONE',code:'SIGN_IN_TEST_CHANGED'});
 const g=setup();await g.ready();const s=await g.tests.start('ONE','admin-1');await change(g);
 await assert.rejects(g.callbacks.admit({projectKey:'ONE',setupRevision:1,requestId:s.requestId}),/SIGN_IN_TEST_CHANGED/);
});
test('a secret saved for another account revision is never handed out',async()=>{
 const f=setup();await f.ready();const t=await f.begin();
 await f.secrets.set(testAccountSecretKey('ONE'),{...f.secrets.data.get(testAccountSecretKey('ONE')),revision:'rev9'});
 await assert.rejects(f.callbacks.credentials(t.auth),/SIGN_IN_TEST_CHANGED/);
 // The single-use marker was spent: there is no second attempt.
 await assert.rejects(f.callbacks.credentials(t.auth),/already used/);
});
test('a wrong setup revision or another project is an unknown test',async()=>{
 const f=setup();await f.ready();const t=await f.begin();
 await assert.rejects(f.callbacks.credentials({...t.auth,setupRevision:2}),/Unknown sign-in test/);
 await assert.rejects(f.callbacks.credentials({...t.auth,projectKey:'TWO'}),/Unknown sign-in test/);
 await assert.rejects(f.callbacks.credentials({...t.auth,requestId:Number(t.id)}),/Unknown sign-in test/);
 await assert.rejects(f.callbacks.credentials({...t.auth,requestId:'../'+t.id}),/Unknown sign-in test/);
});

test('sign-in test callbacks refuse a customer job, and customer callbacks refuse a sign-in test',async()=>{
 const f=setup();await f.ready();const t=await f.begin();
 // A customer job in slot 1 with its own credential.
 const jobToken='j'.repeat(64);
 await f.store.set(customerJobKey(1),{id:'a'.repeat(64),jobKind:'CUSTOMER',slot:1,projectKey:'ONE',setupRevision:1,issueId:'10',mission:{version:'v'},approval:{revision:1},deployment:{url:preview,sha:'x',testAccount:{loginPath:'/login.html',accountRevision:'rev1',user:'t'}},startedAt:new Date(T0).toISOString(),expiresAt:T0+900000});
 await f.secrets.set(customerJobKey(1),{token:jobToken});
 for(const op of ['credentials','totp'])await assert.rejects(f.callbacks[op]({projectKey:'ONE',setupRevision:1,requestId:'1',token:jobToken}),/Unknown sign-in test/,op);
 await assert.rejects(f.callbacks.admit({projectKey:'ONE',setupRevision:1,requestId:'1'}),/Unknown sign-in test/);
 await assert.rejects(f.callbacks.complete({projectKey:'ONE',setupRevision:1,requestId:'1',token:jobToken,code:'SIGN_IN_OK'}),/Unknown sign-in test/);
 for(const extra of [{slot:1},{jobKind:'CUSTOMER'},{slot:Number(t.id)}])await assert.rejects(f.callbacks.credentials({...t.auth,...extra}),/Not a sign-in test/);
 // The customer callbacks never find a sign-in test, whichever way it is addressed.
 const admission=createCustomerAdmission({store:f.store,secrets:f.secrets,review:{load:async()=>assert.fail('never reaches approval')},projectConfig:{},enabled:()=>true,runLimit:()=>5,now:()=>f.clock.t});
 const token=f.secrets.data.get(signInTestKey('ONE',t.id)).token;
 for(const op of ['credentials','totp','admit','authorize'])for(const input of [{slot:Number(t.id),token},{requestId:t.id,token},{slot:Number(t.id),token,jobKind:'CUSTOMER'}])await assert.rejects(admission[op](input),/Unknown customer job|Invalid customer job/,op);
 assert.deepEqual(f.secretReads.filter(k=>k===testAccountSecretKey('ONE')),[]);
 // The test itself still works afterwards.
 assert.deepEqual(await f.callbacks.credentials(t.auth),{username:USER,password:PASSWORD});
});

test('the signed callback routes the four operations and keeps the two kinds apart',async()=>{
 const f=setup();await f.ready();const s=await f.tests.start('ONE','admin-1'),secret='s'.repeat(64),identity={appId:'app',environmentId:'env',installationId:'inst'};
 f.secrets.data.set(callbackKey('ONE',1),{secret,...identity});
 const customer={projectForJob:async()=>{throw Error('Unknown customer job');}};for(const op of ['admit','authorize','complete','credentials','totp'])customer[op]=async()=>assert.fail('customer '+op+' must not run');
 const make=signInTest=>createCallbackHandler({secrets:f.secrets,store:f.store,identity:async()=>identity,customer,signInTest,execution:{},projectForJob:async()=>{throw Error('Unknown job');},now:()=>f.clock.t});
 const post=(handler,body,key=secret)=>{const text=JSON.stringify(body),stamp=String(f.clock.t);return handler({method:'POST',body:text,headers:{'x-readycheck-time':[stamp],'x-readycheck-signature':[signature(key,stamp,text)]}});};
 const handler=make(f.callbacks),base={projectKey:'ONE',setupRevision:1,requestId:s.requestId};
 assert.equal((await post(handler,{action:'signin-admit',...base},'x'.repeat(64))).statusCode,401);
 assert.equal((await post(make(null),{action:'signin-admit',...base})).statusCode,409);
 assert.equal((await post(handler,{action:'signin-admit',...base,jobKind:'CUSTOMER'})).statusCode,409);
 assert.equal((await post(handler,{action:'signin-admit',...base,slot:1})).statusCode,409);
 const admitted=await post(handler,{action:'signin-admit',...base});assert.equal(admitted.statusCode,200);assert.deepEqual(admitted.headers['Cache-Control'],['no-store']);
 const token=JSON.parse(admitted.body).data.token,auth={...base,token};
 // The job operations are refused for a sign-in test, with or without the customer marker.
 for(const action of ['credentials','totp','admit'])for(const extra of [{},{jobKind:'CUSTOMER'},{jobKind:'CUSTOMER',slot:Number(s.requestId)}]){const r=await post(handler,{action,...auth,...extra});assert.equal(r.statusCode,409,action);absent(r,action);}
 assert.equal((await post(handler,{action:'signin-secrets',...auth})).statusCode,400);
 const cred=await post(handler,{action:'signin-credentials',...auth});assert.equal(cred.statusCode,200);assert.deepEqual(JSON.parse(cred.body).data,{username:USER,password:PASSWORD});
 assert.equal((await post(handler,{action:'signin-credentials',...auth})).statusCode,409);
 const code=await post(handler,{action:'signin-totp',...auth});assert.match(JSON.parse(code.body).data.totpCode,/^\d{6}$/);
 assert.equal((await post(handler,{action:'signin-totp',...auth})).statusCode,409);
 const done=await post(handler,{action:'signin-complete',...auth,code:'SIGN_IN_OK',landed:'/home'});assert.equal(done.statusCode,200);absent(done,'complete reply');
 // A disconnected project is refused before the service is reached.
 const g=setup();await g.ready();const s2=await g.tests.start('ONE','admin-1');g.secrets.data.set(callbackKey('ONE',1),{secret,...identity});await g.connect(2,'DISCONNECT');
 const h2=createCallbackHandler({secrets:g.secrets,store:g.store,identity:async()=>identity,customer,signInTest:g.callbacks,execution:{},projectForJob:async()=>'ONE',now:()=>g.clock.t});
 assert.equal((await post(h2,{action:'signin-admit',projectKey:'ONE',setupRevision:1,requestId:s2.requestId})).statusCode,409);
});

test('the outcome is a fixed code and a clean path: extra fields, other codes and anything else are rejected',async()=>{
 const f=setup();await f.ready();const t=await f.begin();await f.callbacks.credentials(t.auth);
 for(const extra of [{text:'page text'},{status:500},{error:'TimeoutError: page.goto'},{screenshot:{mime:'image/jpeg',data:'AAAA'}},{cookies:[]},{durationMs:1200},{result:{}},{at:'2020-01-01T00:00:00Z'}])
  await assert.rejects(f.callbacks.complete({...t.auth,code:'SIGN_IN_OK',landed:'/x',...extra}),/Not a sign-in test/,JSON.stringify(extra));
 for(const code of ['SIGN_IN_TEST_RATE_LIMITED','SIGN_IN_TEST_BUSY','SIGN_IN_TEST_EXPIRED','PASSED','sign_in_ok','',null,undefined,7,['SIGN_IN_OK']])
  await assert.rejects(f.callbacks.complete({...t.auth,code}),/Invalid result/,String(code));
 for(const landed of ['/a?token=1','/a#frag','https://test.vercel.app/a','a','','/'+'a'.repeat(120),'/a b','/a\nb',5,null,{path:'/a'}])
  await assert.rejects(f.callbacks.complete({...t.auth,code:'SIGN_IN_OK',landed}),/Invalid result/,String(landed));
 // A path is only ever stored for a successful sign-in.
 await assert.rejects(f.callbacks.complete({...t.auth,code:'SIGN_IN_FAILED',landed:'/login.html'}),/Invalid result/);
 assert.equal(f.store.data.has(signInTestKey('ONE',t.id)+':result'),false);
 // Secrets are removed again inside Jira, whatever the browser service sent.
 await f.callbacks.complete({...t.auth,code:'SIGN_IN_OK',landed:'/welcome/'+encodeURIComponent(USER)+'/'+PASSWORD});
 const stored=f.store.data.get(signInTestKey('ONE',t.id)+':result');
 assert.deepEqual(Object.keys(stored).sort(),['at','code','landed']);assert.equal(stored.landed,'/welcome/[hidden]/[hidden]');absent(stored,'stored result');
 assert.deepEqual(HOSTED_RESULT_CODES,['SIGN_IN_OK','SIGN_IN_FAILED','SIGN_IN_FORM_UNSUPPORTED','SIGN_IN_OTP_UNAVAILABLE','SIGN_IN_TEST_PREVIEW_UNVERIFIED','SIGN_IN_TEST_CHANGED','SIGN_IN_TEST_UNAVAILABLE']);
});
test('a success cannot be recorded before the credentials were issued, and nothing before the test was admitted',async()=>{
 const f=setup();await f.ready();const t=await f.begin();
 await assert.rejects(f.callbacks.complete({...t.auth,code:'SIGN_IN_OK',landed:'/x'}),/Invalid result/);
 assert.deepEqual(await f.callbacks.complete({...t.auth,code:'SIGN_IN_TEST_PREVIEW_UNVERIFIED'}),{recorded:true});
 assert.deepEqual(await f.tests.status('ONE',t.id,'admin-1'),{state:'DONE',code:'SIGN_IN_TEST_PREVIEW_UNVERIFIED'});
 assert.deepEqual(f.secretReads.filter(k=>k===testAccountSecretKey('ONE')),[]);
 const g=setup();await g.ready();const s=await g.tests.start('ONE','admin-1'),token=g.secrets.data.get(signInTestKey('ONE',s.requestId)).token;
 await assert.rejects(g.callbacks.credentials({projectKey:'ONE',setupRevision:1,requestId:s.requestId,token}),/not started/);
 await assert.rejects(g.callbacks.complete({projectKey:'ONE',setupRevision:1,requestId:s.requestId,token,code:'SIGN_IN_FAILED'}),/not started/);
});

test('the landing path is scrubbed of the password, the code and the username in every spelling',()=>{
 const s={password:PASSWORD,username:USER,codes:['123456']};
 assert.equal(scrubLanded('/dashboard',s),'/dashboard');
 assert.equal(scrubLanded('/dashboard?session=abc#top',s),'/dashboard');
 assert.equal(scrubLanded('/u/'+USER,s),'/u/[hidden]');assert.equal(scrubLanded('/u/'+encodeURIComponent(USER),s),'/u/[hidden]');
 assert.equal(scrubLanded('/u/TESTER%40Example.Test/home',s),'/u/[hidden]/home');assert.equal(scrubLanded('/u/tester/home',s),'/u/[hidden]/home');
 assert.equal(scrubLanded('/p/'+PASSWORD.toLowerCase(),s),'/p/[hidden]');assert.equal(scrubLanded('/otp/123456/done',s),'/otp/[hidden]/done');
 const spaced={password:'pass word & <more>',username:'qa',codes:[]};
 for(const spelling of ['pass%20word%20%26%20%3Cmore%3E','pass+word+%26+%3Cmore%3E','PASS%20WORD%20%26%20%3cmore%3e'])assert.equal(scrubLanded('/x/'+spelling+'/y',spaced).includes('word'),false,spelling);
 // Never longer than 120 characters, always a plain path, and nothing at all when it cannot be shown safely.
 assert.equal(scrubLanded('/'+'a'.repeat(200),s).length,120);
 for(const bad of ['dashboard','','/a b',null,undefined,42,'/'+'a'.repeat(299)])assert.equal(scrubLanded(bad,s),'',String(bad));
 assert.equal(scrubLanded('/x/%70%61%73%73%77%6f%72%64-long-1',{password:'password-long-1',username:'u',codes:[]}),'');
 assert.equal(validLanded('/ok/path'),true);for(const bad of ['/a?b','/a#b','x','/'+'a'.repeat(120),'/a b'])assert.equal(validLanded(bad),false);
});

test('erasure and the personal data report cover every new record, marker and secret',async()=>{
 const f=setup();await f.ready();const t=await f.begin();await f.callbacks.credentials(t.auth);await f.callbacks.totp(t.auth);await f.callbacks.complete({...t.auth,code:'SIGN_IN_OK',landed:'/x'});
 const keys=[...f.store.data.keys()].filter(k=>k.startsWith('signin-'));
 assert.deepEqual(keys.map(k=>k.replace(t.id,'N')).sort(),['signin-rate-v1:ONE:2026-12-08T10:1','signin-rate-v1:site:2026-12-08:1','signin-test-last-v1:ONE','signin-test-v1:ONE:N','signin-test-v1:ONE:N:admitted','signin-test-v1:ONE:N:cred-fetched','signin-test-v1:ONE:N:result','signin-test-v1:ONE:N:totp-fetched']);
 for(const k of keys){assert.equal(classify(k),'CONTENT',k);assert.equal(requiresReview(k),false,k);}
 const records=[...f.store.data.entries()].map(([key,value])=>({key,value}));
 const report=personalDataInventory(records);assert.ok(report.accounts.some(a=>a.accountId==='admin-1'));assert.deepEqual(report.unresolved,[]);
 const deleted=[],secretsDeleted=[],store={set:async()=>{},delete:async k=>{deleted.push(k);},deleteSecret:async k=>{secretsDeleted.push(k);}};
 await eraseRecords({records,store,executionDisabled:true,confirm:'ERASE READYCHECK CONTENT',hostedErased:true});
 for(const k of keys)assert.ok(deleted.includes(k),k);
 assert.ok(secretsDeleted.includes(signInTestKey('ONE',t.id)));assert.ok(secretsDeleted.includes(testAccountSecretKey('ONE')));
 assert.equal(secretsDeleted.some(k=>/:(result|admitted|cred-fetched|totp-fetched)$/.test(k)),false);
});

test('the setup checklist shows the last test in a few words',()=>{
 const now=Date.parse('2026-12-08T12:00:00Z'),board=last=>({config:{defaultPreviewUrl:preview},testAccount:{usernameMasked:'t•••@example.test',hasTotp:false},signInTest:{available:true,last},rows:[]});
 const status=last=>setupSteps(board(last),now).find(s=>s.key==='signin').status,plain='Test account t•••@example.test · password · no authenticator key';
 assert.equal(status(null),plain);assert.equal(status({code:'SIGN_IN_OK'}),plain);
 assert.equal(status({code:'SIGN_IN_OK',at:'2026-12-08T11:55:00Z'}),plain+' · Last test signed in, 5 min ago');
 assert.equal(status({code:'SIGN_IN_FAILED',at:'2026-12-08T09:00:00Z'}),plain+' · Last test did not sign in, 3 h ago');
 assert.equal(status({code:'SIGN_IN_TEST_BUSY',at:'2026-12-08T11:59:50Z'}),plain+' · Last test did not run, just now');
});

test('the page code: admins only, classes only, fixed wording, and the dashboard never reads a secret',async()=>{
 const read=p=>readFile(new URL(p,import.meta.url),'utf8');
 const app=await read('../src/dashboard/app.js'),backend=await read('../src/dashboard/backend.js'),starter=await read('../src/review/sign-in-test.mjs'),codes=await read('../src/review/sign-in-test-codes.mjs');
 assert.doesNotMatch(backend,/getSecret/);assert.doesNotMatch(starter,/getSecret|secrets\.get/);assert.doesNotMatch(codes,/node:/);
 assert.match(backend,/dashboard\.testSignIn/);assert.match(backend,/dashboard\.signInTestStatus/);
 assert.match(app,/id="test-sign-in"/);assert.match(app,/account&&canConfigure&&board\.signInTest\?\.available===true/);assert.match(app,/Testing…/);assert.match(app,/Runs left on this Jira site: /);
 assert.doesNotMatch(app,/style="/);
 // The test path never builds a customer job, asks for a run, or reads the allowance.
 for(const text of [starter,await read('../src/review/sign-in-test-callbacks.mjs')]){assert.doesNotMatch(text,/customer-job-v1|customerJobKey|allowance|\/v1\/run|preflight/);}
 assert.equal(await currentConnection({get:async()=>undefined},'ONE'),0);
});
