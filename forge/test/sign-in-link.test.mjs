import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {validateSignInPath} from '../src/review/sign-in-path.mjs';
import {validateProjectConfig,createProjectConfigService} from '../src/review/project-config.mjs';
import {createCustomerAdmission} from '../src/customer/admission.mjs';import {customerJobKey} from '../src/customer/history.mjs';
import {browserSteps} from '../src/execution/presentation.mjs';
const preview='https://test.vercel.app/';
test('the sign-in link is an optional same-origin path',()=>{
 assert.equal(validateSignInPath('',preview),'');assert.equal(validateSignInPath(undefined,preview),'');
 assert.equal(validateSignInPath(' /api/test-login?user=demo ',preview),'/api/test-login?user=demo');
 for(const bad of ['api/test-login','//evil.example/x','https://evil.example/x','/a b','/a\\b','/a@b','/a#b','/a\tb','/'+'a'.repeat(200)])assert.throws(()=>validateSignInPath(bad,preview),/sign-in link/,bad);
 assert.throws(()=>validateSignInPath('/login',''),/Save a preview site/);
});
test('project setup validates and keeps the link',async()=>{
 assert.equal(validateProjectConfig({defaultPreviewUrl:preview,signInPath:'/login'}).signInPath,'/login');
 assert.equal(validateProjectConfig({defaultPreviewUrl:preview}).signInPath,'');
 assert.throws(()=>validateProjectConfig({signInPath:'/login'}),/Save a preview site/);
 const data=new Map(),store={get:async k=>data.get(k),set:async(k,v)=>{data.set(k,v);}};
 const svc=createProjectConfigService({store,canAdminister:async()=>true});
 assert.equal((await svc.get('ONE')).signInPath,'');
 await svc.save('ONE',{defaultPreviewUrl:preview,signInPath:'/login'},'admin');assert.equal((await svc.get('ONE')).signInPath,'/login');
 // The ticket panel saves the preview without the field: the link is kept.
 await svc.save('ONE',{defaultPreviewUrl:preview},'admin');assert.equal((await svc.get('ONE')).signInPath,'/login');
 await svc.save('ONE',{defaultPreviewUrl:preview,signInPath:''},'admin');assert.equal((await svc.get('ONE')).signInPath,'');
 await svc.save('ONE',{defaultPreviewUrl:preview,signInPath:'/login'},'admin');await svc.save('ONE',{defaultPreviewUrl:''},'admin');assert.equal((await svc.get('ONE')).signInPath,'');
});
const memory=()=>{const data=new Map();return {data,get:async k=>structuredClone(data.get(k)),create:async(k,v)=>{if(data.has(k))throw Error('Collision');data.set(k,structuredClone(v));}};};
function setup(cfg){
 const store=memory(),secrets=memory();store.data.set('hosted-setup-v1:ONE:1',{operation:'CONNECT'});
 const customer=createCustomerAdmission({store,secrets,now:()=>Date.parse('2026-12-07T12:00:00Z'),enabled:()=>true,runPolicy:()=>({period:'UTC_MONTH',limit:5}),review:{load:async id=>({status:'APPROVED',revision:1,sourceHash:'source',canEdit:true,issue:{projectKey:'ONE',status:'QA'},current:{executionMode:'BROWSER_AGENT',at:'2026-12-07T12:00:00Z',actor:'reviewer',mission:{version:'m-'+id,questions:[]}}})},projectConfig:{get:async()=>cfg},verifyTarget:async()=>({sha:'a'.repeat(40)}),remote:async()=>({id:'job'})});
 const input=(id,extra={})=>({confirm:true,revision:1,version:'m-'+id,sourceHash:'source',previewUrl:preview,...extra});
 const admit=async id=>{const slot=(await customer.status(id)).at(-1).slot;return customer.admit({slot,token:secrets.data.get(customerJobKey(slot)).token});};
 const result=(job,extra={})=>({jobId:job.id,missionVersion:job.mission.version,build:job.deployment.sha,mode:'BROWSER_AGENT',provenance:'SONNET',verdict:'PASSED',reason:'offline fixture',evidence:['fixture'],integrity:true,...extra});
 return {customer,input,admit,result,store};
}
test('the link is bound into the reserved job and re-checked on every authorization',async()=>{
 const cfg={defaultPreviewUrl:preview,qaStatus:'QA',signInPath:'/login?user=demo'},f=setup(cfg);
 await assert.rejects(f.customer.request('7',f.input('7'),'reviewer'),/test sign-in link changed.*Nothing was started/);
 assert.equal((await f.customer.status('7')).length,0);
 await f.customer.request('7',f.input('7',{signInPath:'/login?user=demo'}),'reviewer');
 const job=await f.admit('7');assert.equal(job.deployment.signInPath,'/login?user=demo');
 assert.equal((await f.customer.status('7'))[0].signInPath,'/login?user=demo');
 assert.equal((await f.customer.authorize({slot:job.slot,token:job.token})).authorized,true);
 cfg.signInPath='/other';await assert.rejects(f.customer.authorize({slot:job.slot,token:job.token}),/Approval or target changed/);
 cfg.signInPath='';await assert.rejects(f.customer.authorize({slot:job.slot,token:job.token}),/Approval or target changed/);
 cfg.signInPath='/login?user=demo';
 await assert.rejects(f.customer.complete({slot:job.slot,token:job.token,result:f.result(job,{signIn:{path:'/other',landed:'/'}})}),/Invalid result/);
 const sent=f.result(job,{signIn:{path:'/login?user=demo',landed:'/account'}}),saved=await f.customer.complete({slot:job.slot,token:job.token,result:sent});
 assert.deepEqual(saved.signIn,{path:'/login?user=demo',landed:'/account'});assert.equal(saved.verdict,'PASSED');
 assert.deepEqual(await f.customer.complete({slot:job.slot,token:job.token,result:sent}),saved); // redelivery is idempotent
});
test('without a link the job is exactly as before and cannot carry a sign-in record',async()=>{
 const cfg={defaultPreviewUrl:preview,qaStatus:'QA'},f=setup(cfg);
 await f.customer.request('8',f.input('8'),'reviewer');const job=await f.admit('8');
 assert.equal('signInPath' in job.deployment,false);assert.equal('signInPath' in (await f.customer.status('8'))[0],false);
 await assert.rejects(f.customer.complete({slot:job.slot,token:job.token,result:f.result(job,{signIn:{path:'/x',landed:'/'}})}),/Invalid result/);
 cfg.signInPath='/added-later';await assert.rejects(f.customer.authorize({slot:job.slot,token:job.token}),/Approval or target changed/);
});
test('the sign-in link can be saved on its own: same admin check and validation, nothing else changes',async()=>{
 const data=new Map(),store={get:async k=>data.get(k)??null,set:async(k,v)=>{data.set(k,v);},delete:async k=>{data.delete(k);},deleteSecret:async()=>{}};
 const svc=createProjectConfigService({store,canAdminister:async(k,actor)=>actor==='admin'});
 await assert.rejects(svc.saveSignInPath('ONE','/login','admin'),/Save a preview site/);
 await svc.save('ONE',{defaultPreviewUrl:preview,repository:'org/repo',vercelProject:'my-app',vercelTeam:'team',qaStatus:'In QA'},'admin');
 data.set('project-test-account-v1:ONE',{usernameMasked:'t***'});
 const saved=await svc.saveSignInPath('ONE','/login?user=demo','admin');
 assert.equal(saved.signInPath,'/login?user=demo');assert.equal('testAccountRemoved' in saved,false);
 const {updatedAt,...rest}=await svc.get('ONE');
 assert.deepEqual(rest,{projectKey:'ONE',repository:'org/repo',vercelProject:'my-app',vercelTeam:'team',qaStatus:'In QA',defaultPreviewUrl:preview,signInPath:'/login?user=demo',updatedBy:'admin'});
 // The saved test account is left alone, and "Save preview" (which no longer sends the link) keeps the link.
 assert.deepEqual(data.get('project-test-account-v1:ONE'),{usernameMasked:'t***'});
 await svc.save('ONE',{defaultPreviewUrl:preview,repository:'org/repo',vercelProject:'my-app',vercelTeam:'team',qaStatus:'In QA'},'admin');assert.equal((await svc.get('ONE')).signInPath,'/login?user=demo');
 for(const bad of ['//evil.example/x','https://evil.example/x','login','/a b','/a#b'])await assert.rejects(svc.saveSignInPath('ONE',bad,'admin'),/sign-in link/,bad);
 for(const bad of [undefined,null,7,{},['/x']])await assert.rejects(svc.saveSignInPath('ONE',bad,'admin'),/Enter a sign-in link/);
 await assert.rejects(svc.saveSignInPath('ONE','/other','viewer'),/Jira administrator permission/);await assert.rejects(svc.saveSignInPath('ONE','/other',''),/Sign in to Jira/);
 await assert.rejects(svc.saveSignInPath('bad key','/other','admin'),/Invalid Jira project key/);
 assert.equal((await svc.get('ONE')).signInPath,'/login?user=demo');
 assert.equal((await svc.saveSignInPath('ONE','','admin')).signInPath,'');assert.equal((await svc.get('ONE')).defaultPreviewUrl,preview);
});
test('the steps list shows the sign-in and the setup form has the field without inline styles',async()=>{
 assert.deepEqual(browserSteps({signIn:{path:'/login',landed:'/'},observations:[{id:0,controls:[]}],history:[]}),['Opened the preview page','Signed in through the test link','Read the page once']);
 const app=await readFile(new URL('../src/dashboard/app.js',import.meta.url),'utf8'),main=await readFile(new URL('../src/main.js',import.meta.url),'utf8');
 assert.match(app,/id="cfg-signin"/);assert.match(app,/Test accounts only\. This link is visible to people who can view Setup\./);
 // One sign-in block with two options; the link has its own Save and no longer rides on "Save preview".
 assert.match(app,/<h3 id="rc-signin-h">Sign-in \(optional\)<\/h3>/);assert.match(app,/Test account \(username and password\)<\/button>/);assert.match(app,/data-signin-choice="LINK"[^>]*>Sign-in link<\/button>/);
 assert.match(app,/id="save-signin-link"/);assert.match(app,/call\('saveSignInLink',\{signInPath:/);assert.match(app,/In use now: /);
 assert.doesNotMatch(app,/Test sign-in link \(optional\)|Sign in with a test account/);
 const saveConfig=app.slice(app.indexOf("document.getElementById('save-config')"));assert.doesNotMatch(saveConfig.slice(0,saveConfig.indexOf("call('saveConfig'")),/signInPath/);
 // Choosing an option to look at calls nothing.
 const chooser=app.split('\n').find(l=>l.includes("querySelectorAll('[data-signin-choice]')"));assert.ok(chooser);assert.doesNotMatch(chooser,/call\(/);
 const backend=await readFile(new URL('../src/dashboard/backend.js',import.meta.url),'utf8');
 assert.match(backend,/resolver\.define\('dashboard\.saveSignInLink'[\s\S]{0,200}projectConfig\.saveSignInPath\(projectKey,payload\?\.signInPath,actor\)/);
 assert.match(app,/No real customer data\. Test accounts only\./);assert.doesNotMatch(app,/No passwords or real customer data/);
 assert.match(main,/Signs in first via/);assert.doesNotMatch(app,/style="/);
});
