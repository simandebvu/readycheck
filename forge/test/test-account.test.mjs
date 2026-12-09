import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {createTestAccountService,readTestAccount,testAccountSummaryKey,testAccountSecretKey,maskUser,base32Bytes,normalizeTotpSecret,totp,totpSecondsLeft} from '../src/review/test-account.mjs';
import {createProjectConfigService} from '../src/review/project-config.mjs';
import {createCustomerAdmission} from '../src/customer/admission.mjs';import {customerJobKey} from '../src/customer/history.mjs';
import {createCallbackHandler,callbackKey} from '../src/review/callback.mjs';import {signature} from '../src/execution/transport.mjs';
import {classify,eraseRecords} from '../src/privacy/records.mjs';
import {browserSteps} from '../src/execution/presentation.mjs';
// Obviously fake values, used only to prove they never appear where they must not.
const PASSWORD='FAKE-not-a-real-password-1',TOTP='JBSWY3DPEHPK3PXPJBSWY3DP',USER='tester@example.test';
const preview='https://test.vercel.app/',origin='https://test.vercel.app';
const memory=()=>{const data=new Map();return {data,get:async k=>structuredClone(data.get(k)),set:async(k,v)=>{data.set(k,structuredClone(v));},delete:async k=>{data.delete(k);},create:async(k,v)=>{if(data.has(k))throw Error('Collision');data.set(k,structuredClone(v));}};};
const absent=(value,label)=>{const text=JSON.stringify(value??null);for(const secret of [PASSWORD,TOTP])assert.equal(text.includes(secret),false,label);};

test('TOTP matches the RFC 6238 SHA-1 vector and base32 decodes',()=>{
 assert.equal(totp(Buffer.from('12345678901234567890','ascii'),59000),'287082');
 assert.equal(totp(Buffer.from('12345678901234567890','ascii'),59000,{digits:8}),'94287082');
 assert.equal(base32Bytes('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ').toString('ascii'),'12345678901234567890');
 assert.equal(totp(base32Bytes('gezd gnbv-gy3t qojq gezd gnbv gy3t qojq'),1111111109000),'081804');
 assert.equal(normalizeTotpSecret(''),'');assert.equal(normalizeTotpSecret('jbsw y3dp ehpk 3pxp'),'JBSWY3DPEHPK3PXP');
 for(const bad of ['JBSWY3DP','not base32 !!!!!!!!','0189018901890189'])assert.throws(()=>normalizeTotpSecret(bad),/letters A to Z and digits 2 to 7/,bad);
 assert.equal(totpSecondsLeft(59000),1);assert.equal(totpSecondsLeft(60000),30);
 assert.equal(maskUser(USER),'t•••@example.test');assert.equal(maskUser('qa-bot'),'q•••');
});

function accounts(previewUrl=preview,admin=true){
 const store=memory(),secrets=memory(),raw={set:secrets.set,delete:secrets.delete};
 const svc=createTestAccountService({store,secrets:raw,previewUrlFor:async()=>previewUrl,canAdminister:async()=>admin,newRevision:(()=>{let n=0;return ()=>'rev'+(++n);})()});
 return {store,secrets,svc};
}
const input=(extra={})=>({loginPath:'/login.html',username:USER,password:PASSWORD,totpSecret:TOTP,allowSubmissions:false,...extra});

test('saving keeps the password and key in secret storage only; the summary has six plain fields',async()=>{
 const f=accounts(),saved=await f.svc.save('one',input(),'admin');
 assert.deepEqual(saved,{loginPath:'/login.html',usernameMasked:'t•••@example.test',hasTotp:true,allowSubmissions:false,accountRevision:'rev1',origin});
 assert.deepEqual(await f.svc.get('ONE'),saved);assert.deepEqual(await readTestAccount(f.store,'ONE'),saved);
 for(const [k,v] of f.store.data)absent(v,'app storage '+k);
 assert.deepEqual(f.secrets.data.get(testAccountSecretKey('ONE')),{loginPath:'/login.html',username:USER,password:PASSWORD,totpSecret:TOTP,revision:'rev1',origin});
 const again=await f.svc.save('ONE',input({totpSecret:'',allowSubmissions:true}),'admin');
 assert.equal(again.accountRevision,'rev2');assert.equal(again.hasTotp,false);assert.equal(again.allowSubmissions,true);assert.equal('totpSecret' in f.secrets.data.get(testAccountSecretKey('ONE')),false);
 assert.equal(await f.svc.remove('ONE','admin'),null);assert.equal(await f.svc.get('ONE'),null);assert.equal(f.secrets.data.size,0);assert.equal(f.store.data.size,0);
});
test('saving is refused without admin rights, a preview, a path, a real password or a valid key',async()=>{
 await assert.rejects(accounts(preview,false).svc.save('ONE',input(),'user'),/administrator permission/);
 await assert.rejects(accounts(preview,false).svc.remove('ONE','user'),/administrator permission/);
 await assert.rejects(accounts().svc.save('ONE',input(),''),/Sign in to Jira/);
 await assert.rejects(accounts('').svc.save('ONE',input(),'admin'),/Save a preview site/);
 const f=accounts();
 for(const [extra,pattern] of [[{loginPath:''},/sign-in page/],[{loginPath:'//evil.example/login'},/sign-in link/],[{password:'short'},/Test password/],[{password:undefined},/Test password/],[{password:'has\nnewline-in-it'},/Test password/],[{username:' '},/Test username/],[{totpSecret:'ABC'},/letters A to Z and digits 2 to 7/]]){
  await assert.rejects(f.svc.save('ONE',input(extra),'admin'),pattern);assert.equal(f.store.data.size,0);assert.equal(f.secrets.data.size,0);
 }
 const fenced=accounts();fenced.store.data.set('privacy-erasure-v1',{state:'ERASED'});await assert.rejects(fenced.svc.save('ONE',input(),'admin'),/data removal/);
});
test('changing the preview address removes the test account before the new address is saved',async()=>{
 const f=accounts(),store={...f.store,deleteSecret:f.secrets.delete},cfg=createProjectConfigService({store,canAdminister:async()=>true});
 await cfg.save('ONE',{defaultPreviewUrl:preview},'admin');await f.svc.save('ONE',input(),'admin');
 const same=await cfg.save('ONE',{defaultPreviewUrl:preview,qaStatus:'QA'},'admin');assert.equal('testAccountRemoved' in same,false);assert.ok(await f.svc.get('ONE'));
 const moved=await cfg.save('ONE',{defaultPreviewUrl:'https://other.vercel.app/'},'admin');
 assert.equal(moved.testAccountRemoved,true);assert.equal(await f.svc.get('ONE'),null);assert.equal(f.secrets.data.size,0);
 assert.equal('testAccountRemoved' in (await cfg.get('ONE')),false);absent(await cfg.get('ONE'),'project config');
 // A store that cannot delete the secret refuses the change instead of leaving the password behind.
 await f.svc.save('ONE',input(),'admin');const weak=createProjectConfigService({store:f.store,canAdminister:async()=>true});
 await assert.rejects(weak.save('ONE',{defaultPreviewUrl:preview},'admin'),/saved test account/);
 assert.equal((await cfg.get('ONE')).defaultPreviewUrl,'https://other.vercel.app/');
});

function setup({account=input(),clock={t:Date.parse('2026-12-07T12:00:10Z')}}={}){
 const store=memory(),secrets=memory(),cfg={defaultPreviewUrl:preview,qaStatus:'QA',signInPath:''},slept=[];
 store.data.set('hosted-setup-v1:ONE:1',{operation:'CONNECT'});
 const svc=createTestAccountService({store,secrets:{set:secrets.set,delete:secrets.delete},previewUrlFor:async()=>cfg.defaultPreviewUrl,canAdminister:async()=>true});
 const customer=createCustomerAdmission({store,secrets,now:()=>clock.t,sleep:async ms=>{slept.push(ms);clock.t+=ms;},enabled:()=>true,runPolicy:()=>({period:'UTC_MONTH',limit:9}),review:{load:async id=>({status:'APPROVED',revision:1,sourceHash:'source',canEdit:true,issue:{projectKey:'ONE',status:'QA'},current:{executionMode:'BROWSER_AGENT',at:'2026-12-07T12:00:00Z',actor:'reviewer',mission:{version:'m-'+id,questions:[]}}})},projectConfig:{get:async()=>cfg},verifyTarget:async()=>({sha:'a'.repeat(40)}),remote:async()=>({id:'job'})});
 const request=async(id,extra={})=>{const a=await readTestAccount(store,'ONE');await customer.request(id,{confirm:true,revision:1,version:'m-'+id,sourceHash:'source',previewUrl:preview,testAccountRevision:a?.accountRevision??'',...extra},'reviewer');const slot=(await customer.status(id)).at(-1).slot;return customer.admit({slot,token:secrets.data.get(customerJobKey(slot)).token});};
 const result=(job,extra={})=>({jobId:job.id,missionVersion:job.mission.version,build:job.deployment.sha,mode:'BROWSER_AGENT',provenance:'SONNET',verdict:'PASSED',reason:'offline fixture',evidence:['fixture'],integrity:true,...extra});
 return {store,secrets,cfg,svc,customer,request,result,clock,slept,account,save:(extra={})=>svc.save('ONE',{...account,...extra},'admin')};
}
test('the job is bound to the saved account and carries no secret',async()=>{
 const f=setup();f.cfg.signInPath='/link';await f.save();
 await assert.rejects(f.customer.request('1',{confirm:true,revision:1,version:'m-1',sourceHash:'source',previewUrl:preview,signInPath:'/link'},'reviewer'),/saved test account changed.*Nothing was started/);
 const job=await f.request('1',{signInPath:'/link'}),t=await readTestAccount(f.store,'ONE');
 // The account wins over the link, and form submissions are off unless the admin switched them on.
 assert.deepEqual(job.deployment.testAccount,{loginPath:'/login.html',accountRevision:t.accountRevision,user:'t•••@example.test'});
 assert.equal('signInPath' in job.deployment,false);assert.equal('allowSubmissions' in job.deployment,false);
 absent(job,'job sent to the hosted service');absent(await f.customer.status('1'),'status');absent(await f.customer.statusPage('1'),'status page');
 for(const [k,v] of f.store.data)absent(v,'app storage '+k);
 const auth={slot:job.slot,token:job.token};
 assert.equal((await f.customer.authorize(auth)).authorized,true);
 await f.save();await assert.rejects(f.customer.authorize(auth),/Approval or target changed/); // new revision
 await f.svc.remove('ONE','admin');await assert.rejects(f.customer.authorize(auth),/Approval or target changed/);
 await assert.rejects(f.customer.credentials(auth),/Approval or target changed/);
});
test('the form-submission switch is bound into the job and re-checked',async()=>{
 const f=setup();await f.save({allowSubmissions:true});const job=await f.request('2'),auth={slot:job.slot,token:job.token};
 assert.equal(job.deployment.allowSubmissions,true);
 f.store.data.get(testAccountSummaryKey('ONE')).allowSubmissions=false;await assert.rejects(f.customer.authorize(auth),/Approval or target changed/);
});
test('an account saved for another preview origin blocks the run',async()=>{
 const f=setup();await f.save();f.store.data.get(testAccountSummaryKey('ONE')).origin='https://other.vercel.app';
 await assert.rejects(f.request('3'),/belongs to another preview site.*Nothing was started/);
});
test('credentials are disclosed once, only for the bound origin, and never after a result',async()=>{
 const f=setup();await f.save();const job=await f.request('4'),auth={slot:job.slot,token:job.token};
 await assert.rejects(f.customer.credentials({slot:job.slot,token:'wrong'}),/Invalid job credential/);
 await assert.rejects(f.customer.totp(auth),/not available yet/);
 assert.deepEqual(await f.customer.credentials(auth),{username:USER,password:PASSWORD});
 assert.ok(f.store.data.has(customerJobKey(job.slot)+':cred-fetched'));
 await assert.rejects(f.customer.credentials(auth),/already used for this run/);
 // Marker first: a secret bound to another origin fails closed and the single use is spent.
 const g=setup();await g.save();const j2=await g.request('5'),a2={slot:j2.slot,token:j2.token};
 g.secrets.data.get(testAccountSecretKey('ONE')).origin='https://evil.vercel.app';
 await assert.rejects(g.customer.credentials(a2),/Approval or target changed/);await assert.rejects(g.customer.credentials(a2),/already used/);
 // After a result nothing is disclosed.
 const h=setup();await h.save();const j3=await h.request('6'),a3={slot:j3.slot,token:j3.token};
 await h.customer.complete({...a3,result:h.result(j3)});
 await assert.rejects(h.customer.credentials(a3),/Job complete/);await assert.rejects(h.customer.totp(a3),/Job complete/);
 // A job without a test account has nothing to disclose.
 const n=setup();const j4=await n.request('7');await assert.rejects(n.customer.credentials({slot:j4.slot,token:j4.token}),/No test account/);await assert.rejects(n.customer.totp({slot:j4.slot,token:j4.token}),/No test account/);
});
test('one current code is issued once, after the password, and waits out the last seconds of a step',async()=>{
 const f=setup();await f.save();const job=await f.request('8'),auth={slot:job.slot,token:job.token};
 await f.customer.credentials(auth);
 const r=await f.customer.totp(auth);assert.deepEqual(r,{totpCode:totp(base32Bytes(TOTP),f.clock.t)});assert.deepEqual(f.slept,[]);absent(r,'totp reply');
 await assert.rejects(f.customer.totp(auth),/already used for this run/);
 const late=setup({clock:{t:Date.parse('2026-12-07T12:00:27Z')}});await late.save();const j=await late.request('9'),a={slot:j.slot,token:j.token};
 await late.customer.credentials(a);const code=(await late.customer.totp(a)).totpCode;
 assert.deepEqual(late.slept,[4000]);assert.equal(code,totp(base32Bytes(TOTP),Date.parse('2026-12-07T12:00:31Z')));
 const none=setup();await none.save({totpSecret:''});const j2=await none.request('10'),a2={slot:j2.slot,token:j2.token};
 await none.customer.credentials(a2);await assert.rejects(none.customer.totp(a2),/No authenticator key/);
});
test('results: the sign-in record is bound to the job, the password is removed again, and no picture is stored',async()=>{
 const f=setup();await f.save({allowSubmissions:true});const job=await f.request('11'),auth={slot:job.slot,token:job.token},good={method:'ACCOUNT',path:'/login.html',landed:'/',user:'t•••@example.test'};
 for(const bad of [{...good,path:'/other'},{...good,user:USER},{...good,extra:1},{path:'/login.html',landed:'/'},{...good,landed:'x'.repeat(301)}])await assert.rejects(f.customer.complete({...auth,result:f.result(job,{signIn:bad})}),/Invalid result/);
 for(const bad of [['/a','/b','/c','/d'],['no-slash'],'/a',[1]])await assert.rejects(f.customer.complete({...auth,result:f.result(job,{signIn:good,submissions:bad})}),/Invalid result/);
 const sent=f.result(job,{signIn:good,submissions:['/api/order'],reason:'page said '+PASSWORD,evidence:['saw '+PASSWORD+' and '+TOTP],observations:[{id:0,text:'echo '+PASSWORD,controls:[{id:'c0',name:PASSWORD}]}]});
 const saved=await f.customer.complete({...auth,result:sent,screenshot:{mime:'image/jpeg',data:'QUJD'}});
 absent(saved,'stored result');assert.equal(saved.reason,'page said [hidden]');assert.equal(saved.observations[0].controls[0].name,'[hidden]');assert.deepEqual(saved.signIn,good);assert.deepEqual(saved.submissions,['/api/order']);
 assert.equal(f.store.data.has(customerJobKey(job.slot)+':shot'),false);
 assert.deepEqual(await f.customer.complete({...auth,result:sent}),saved); // redelivery stays idempotent
 const status=await f.customer.status('11');absent(status,'status after result');assert.equal(status[0].screenshot,null);
 // Submissions are refused on a job that does not allow them; an account record is refused on a job without an account.
 const g=setup();await g.save();const j2=await g.request('12');await assert.rejects(g.customer.complete({slot:j2.slot,token:j2.token,result:g.result(j2,{submissions:['/x']})}),/Invalid result/);
 const n=setup();const j3=await n.request('13');await assert.rejects(n.customer.complete({slot:j3.slot,token:j3.token,result:n.result(j3,{signIn:good})}),/Invalid result/);
});
test('the signed callback serves credentials and codes only for customer jobs',async()=>{
 const f=setup();await f.save();const job=await f.request('14'),secret='s'.repeat(64),identity={appId:'app',environmentId:'env',installationId:'inst'};
 f.secrets.data.set(callbackKey('ONE',1),{secret,...identity});
 const handler=createCallbackHandler({secrets:f.secrets,store:f.store,identity:async()=>identity,customer:f.customer,execution:{},projectForJob:async()=>'ONE',now:()=>f.clock.t});
 const post=(body,key=secret)=>{const text=JSON.stringify(body),stamp=String(f.clock.t);return handler({method:'POST',body:text,headers:{'x-readycheck-time':[stamp],'x-readycheck-signature':[signature(key,stamp,text)]}});};
 const base={projectKey:'ONE',setupRevision:1,slot:job.slot,token:job.token};
 assert.equal((await post({action:'credentials',...base,jobKind:'CUSTOMER'},'x'.repeat(64))).statusCode,401);
 const legacy=await post({action:'credentials',...base});assert.equal(legacy.statusCode,409);absent(legacy,'legacy reply');
 const ok=await post({action:'credentials',...base,jobKind:'CUSTOMER'});assert.equal(ok.statusCode,200);assert.deepEqual(JSON.parse(ok.body).data,{username:USER,password:PASSWORD});assert.deepEqual(ok.headers['Cache-Control'],['no-store']);
 const twice=await post({action:'credentials',...base,jobKind:'CUSTOMER'});assert.equal(twice.statusCode,409);absent(twice,'second reply');
 const code=await post({action:'totp',...base,jobKind:'CUSTOMER'});assert.equal(code.statusCode,200);assert.match(JSON.parse(code.body).data.totpCode,/^\d{6}$/);absent(code,'totp reply');
 for(const action of ['authorize','admit']){const r=await post({action,...base,jobKind:'CUSTOMER'});absent(r,action+' reply');}
});
test('erasure covers the summary, the secret and the single-use markers',async()=>{
 assert.equal(classify('project-test-account-v1:ONE'),'CONTENT');assert.equal(classify('customer-job-v1:3:cred-fetched'),'CONTENT');assert.equal(classify('customer-job-v1:3:totp-fetched'),'CONTENT');
 const deleted=[],secretsDeleted=[],store={set:async()=>{},delete:async k=>{deleted.push(k);},deleteSecret:async k=>{secretsDeleted.push(k);}};
 await eraseRecords({records:[{key:'project-test-account-v1:ONE',value:{}},{key:'customer-job-v1:3:cred-fetched',value:{}}],store,executionDisabled:true,confirm:'ERASE READYCHECK CONTENT',hostedErased:true});
 assert.deepEqual(deleted,['project-test-account-v1:ONE','customer-job-v1:3:cred-fetched']);assert.deepEqual(secretsDeleted,['project-test-secret-v1:ONE']);
});
test('panel wording, and no inline styles or secret reads in the page code',async()=>{
 const obs=[{id:0,controls:[]}];
 assert.deepEqual(browserSteps({signIn:{method:'ACCOUNT',path:'/login.html',landed:'/',user:'t•••@example.test'},submissions:['/api/order'],observations:obs,history:[]}),['Opened the preview page','Signed in as t•••@example.test','Submitted a form to /api/order','Read the page once']);
 assert.deepEqual(browserSteps({signIn:{path:'/l',landed:'/'},observations:obs,history:[]})[1],'Signed in through the test link');
 const app=await readFile(new URL('../src/dashboard/app.js',import.meta.url),'utf8'),main=await readFile(new URL('../src/main.js',import.meta.url),'utf8'),backend=await readFile(new URL('../src/dashboard/backend.js',import.meta.url),'utf8'),review=await readFile(new URL('../src/review/backend.js',import.meta.url),'utf8');
 for(const id of ['ta-login','ta-user','ta-pass','ta-totp','ta-allow','save-test-account','remove-test-account'])assert.ok(app.includes(`id="${id}"`),id);
 assert.match(app,/id="ta-pass" type="password"/);assert.match(app,/Preview changed: test account removed, enter it again\./);assert.doesNotMatch(app,/style="/);
 assert.match(main,/Signs in first as /);assert.match(main,/testAccountRevision/);
 // The dashboard and panel backends can write or delete the secret, never read it.
 assert.doesNotMatch(backend,/getSecret/);assert.doesNotMatch(review,/getSecret/);
});
