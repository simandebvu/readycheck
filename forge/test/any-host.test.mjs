import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {validatePreviewUrl,validateAnyHostUrl,isVercelPreview,validSiteToken,validBuildLabel,anyHostEnabled,validateProjectConfig,createProjectConfigService,extractPreviewContext} from '../src/review/project-config.mjs';
import {createSiteTokenService,readSiteToken,siteTokenKey,markerFor} from '../src/review/site-token.mjs';
import {createTargetCheck,NO_SITE_TOKEN} from '../src/customer/target-check.mjs';
import {createCustomerAdmission} from '../src/customer/admission.mjs';
import {createReviewService} from '../src/review/service.mjs';
import {createTestAccountService} from '../src/review/test-account.mjs';
import {createSignInTestService} from '../src/review/sign-in-test.mjs';
import {createSignInTestCallbacks} from '../src/review/sign-in-test-callbacks.mjs';
import {createInstantCheckService} from '../src/review/live-check.mjs';
import {onboardingState} from '../src/review/onboarding.mjs';
import {classify,requiresReview,eraseRecords} from '../src/privacy/records.mjs';
import {hostedPath} from '../src/customer/remote-path.mjs';
import {INSPECT_FAILED,remoteReceipt} from '../src/shared/target.mjs';
// "Any public https site" (READYCHECK_ANY_HOST_ENABLED). Nothing here touches the network.
const SITE='https://shop.example.com/',ORIGIN='https://shop.example.com';
const TOKEN='rc1_'+'A'.repeat(22),OTHER='rc1_'+'B'.repeat(22);
const NOW=Date.parse('2026-12-08T09:00:00.000Z');
const memory=()=>{const data=new Map();return {data,get:async k=>structuredClone(data.get(k)),set:async(k,v)=>{data.set(k,structuredClone(v));},delete:async k=>{data.delete(k);},deleteSecret:async()=>{},create:async(k,v)=>{if(data.has(k))throw Error('exists');data.set(k,structuredClone(v));}};};
const withSwitch=async(value,fn)=>{const old=process.env.READYCHECK_ANY_HOST_ENABLED;if(value===undefined)delete process.env.READYCHECK_ANY_HOST_ENABLED;else process.env.READYCHECK_ANY_HOST_ENABLED=value;try{return await fn();}finally{if(old===undefined)delete process.env.READYCHECK_ANY_HOST_ENABLED;else process.env.READYCHECK_ANY_HOST_ENABLED=old;}};
const on={anyHost:true},off={anyHost:false};

// ---- The switch ----
test('the switch is off unless the environment says exactly true',async()=>{
 await withSwitch(undefined,()=>assert.equal(anyHostEnabled(),false));
 for(const v of ['','1','TRUE','yes','false'])await withSwitch(v,()=>assert.equal(anyHostEnabled(),false,v));
 await withSwitch('true',()=>assert.equal(anyHostEnabled(),true));
});
test('switch off: only *.vercel.app, with the same answers and the same words as before',async()=>{
 await withSwitch(undefined,()=>{
  for(const url of [SITE,'https://example.com/','https://a.vercel.app.evil.example/','https://vercel.app/']){
   assert.throws(()=>validatePreviewUrl(url),{message:'Preview URL must be hosted on *.vercel.app.'});
   assert.throws(()=>validateProjectConfig({defaultPreviewUrl:url}),{message:'Preview URL must be hosted on *.vercel.app.'});
  }
  assert.equal(validatePreviewUrl('https://My-App.vercel.app/some/path?x=1'),'https://my-app.vercel.app/some/path?x=1');
  assert.throws(()=>validatePreviewUrl('http://app.vercel.app/'),{message:'Preview URL must use HTTPS.'});
  assert.throws(()=>validatePreviewUrl('https://u:p@app.vercel.app/'),{message:'Preview URL cannot include credentials, custom ports or fragments.'});
  assert.throws(()=>validatePreviewUrl(''),{message:'Enter a public HTTPS preview URL.'});
 });
 assert.throws(()=>validatePreviewUrl(SITE,off),{message:'Preview URL must be hosted on *.vercel.app.'});
});
test('switch on: *.vercel.app answers exactly as with the switch off',()=>{
 for(const url of ['https://app.vercel.app/','https://My-App.vercel.app/some/path?x=1','https://a-b-c.vercel.app'])assert.equal(validatePreviewUrl(url,on),validatePreviewUrl(url,off));
 for(const url of ['http://app.vercel.app/','https://u:p@app.vercel.app/','https://app.vercel.app:8443/','https://app.vercel.app/#x','']){
  let a,b;try{validatePreviewUrl(url,on);}catch(e){a=e.message;}try{validatePreviewUrl(url,off);}catch(e){b=e.message;}
  assert.ok(a);assert.equal(a,b,url);
 }
});

// ---- Address rules ----
test('switch on: a public https home address is accepted and saved in one plain form',()=>{
 assert.equal(validatePreviewUrl(SITE,on),SITE);assert.equal(validatePreviewUrl('https://shop.example.com',on),SITE);assert.equal(validatePreviewUrl('  HTTPS://Shop.Example.COM/ ',on),SITE);
 assert.equal(validateAnyHostUrl('https://xn--bcher-kva.example/'),'https://xn--bcher-kva.example/');
 assert.equal(validateAnyHostUrl('https://a.b.c.d.example.co.uk/'),'https://a.b.c.d.example.co.uk/');
 assert.equal(validateAnyHostUrl('https://test.xn--p1ai/'),'https://test.xn--p1ai/');
 assert.equal(validateAnyHostUrl('https://'+'a'.repeat(63)+'.example.com/'),'https://'+'a'.repeat(63)+'.example.com/');
});
const REJECTED={
 'IPv4':['https://93.184.216.34/','https://127.0.0.1/','https://10.0.0.1/','https://169.254.169.254/','https://0.0.0.0/','https://1.2.3.4./'],
 'IPv4 as one decimal number':['https://2130706433/','https://3232235521/'],
 'IPv4 in octal':['https://0177.0.0.1/','https://017700000001/','https://0300.0250.0.1/'],
 'IPv4 in hex':['https://0x7f.0.0.1/','https://0x7f000001/','https://0xC0.0xA8.0x0.0x1/','https://0x7f.1/'],
 'short IPv4 forms':['https://127.1/','https://10.1/','https://1.2.3/'],
 'IPv6 in brackets':['https://[::1]/','https://[::ffff:127.0.0.1]/','https://[fd00:ec2::254]/','https://[2606:4700:4700::1111]/','https://[::]/','https://[fe80::1%25eth0]/'],
 'a name whose last part is a number':['https://example.123/','https://a.b.0x10/','https://example.com.1/'],
 'ports':['https://shop.example.com:443/','https://shop.example.com:8443/','https://shop.example.com:80/','https://shop.example.com:/'],
 'credentials':['https://user@shop.example.com/','https://user:pass@shop.example.com/','https://shop.example.com@evil.example/','https://:@shop.example.com/'],
 'query, fragment or path':['https://shop.example.com/?a=1','https://shop.example.com/?','https://shop.example.com/#top','https://shop.example.com/#','https://shop.example.com/admin','https://shop.example.com//','https://shop.example.com/index.html','https://shop.example.com/%2e%2e/'],
 'not https':['http://shop.example.com/','ftp://shop.example.com/','//shop.example.com/','shop.example.com','javascript:alert(1)','file:///etc/passwd','https:shop.example.com'],
 'single-label names':['https://localhost/','https://intranet/','https://shop/','https://com/'],
 'local and private names':['https://app.local/','https://db.internal/','https://x.localhost/','https://1.0.0.127.in-addr.arpa/','https://shop.test/','https://shop.invalid/','https://a.b.internal/','https://metadata.google.internal/'],
 'our own service':['https://readycheck-api.simakk.co.za/','https://simakk.co.za/','https://x.readycheck-api.simakk.co.za/'],
 'Atlassian':['https://acme.atlassian.net/','https://id.atlassian.com/','https://x.webtrigger.atlassian.app/','https://atlassian.net/','https://a.b.atlassian.net/'],
 'punycode and look-alike tricks':['https://ｌｏｃａｌｈｏｓｔ/','https://shop。example。com/','https://１２７.０.０.１/','https://bücher.example/','https://shop.example.com%2f/','https://%73hop.example.com/','https://shop.exa\tmple.com/','https://shop.example.com\\@evil.example/','https:\\\\shop.example.com/','https://xn--/','https://xn--a.example/','https://ⓔxample.com/','https://shop.example.com./','https://.example.com/','https://shop..example.com/','https://-shop.example.com/','https://shop-.example.com/','https://sh_op.example.com/','https://'+'a'.repeat(64)+'.example.com/','https://'+Array(60).fill('abcd').join('.')+'.example.com/'],
 'empty or huge':['',' ','https://','https://'+'a.'.repeat(260)+'com/']
};
for(const [kind,urls] of Object.entries(REJECTED))test('switch on: refused, '+kind,()=>withSwitch('true',()=>{
 for(const url of urls){assert.throws(()=>validateAnyHostUrl(url),Error,url);assert.throws(()=>validatePreviewUrl(url,on),Error,url);assert.throws(()=>validatePreviewUrl(url),Error,url);if(url.trim())assert.throws(()=>validateProjectConfig({defaultPreviewUrl:url}),Error,url);}
}));
test('switch on: the project settings accept a public site and keep its plain form',()=>withSwitch('true',()=>{
 assert.equal(validateProjectConfig({defaultPreviewUrl:'https://Shop.example.com'}).defaultPreviewUrl,SITE);
 assert.equal(validateProjectConfig({defaultPreviewUrl:SITE,signInPath:'/login'}).signInPath,'/login');
}));
test('a name that only looks like Vercel is not Vercel: it gets the rules, the token and the DNS check of any other site',()=>{
 for(const url of ['https://a.vercel.app.evil.example/','https://vercel.app.evil.example/','https://evilvercel.app/','https://vercel.app/']){assert.equal(isVercelPreview(url),false,url);assert.throws(()=>validatePreviewUrl(url,off),/hosted on \*\.vercel\.app/);}
 assert.equal(validatePreviewUrl('https://a.vercel.app.evil.example/',on),'https://a.vercel.app.evil.example/');
 assert.throws(()=>validatePreviewUrl('https://a.vercel.app.evil.test/',on),/public site name/,'and .test is refused outright');
 for(const url of ['https://app.vercel.app/','https://APP.vercel.app/x',' https://a.b.vercel.app/ '])assert.equal(isVercelPreview(url),true,url);
 for(const url of ['http://app.vercel.app/','app.vercel.app','',null])assert.equal(isVercelPreview(url),false);
});
test('token and build name formats',()=>{
 assert.equal(validSiteToken(TOKEN),true);
 for(const bad of ['','rc1_','rc1_'+'A'.repeat(21),'rc1_'+'A'.repeat(23),'rc2_'+'A'.repeat(22),'rc1_'+'A'.repeat(21)+'+','rc1_'+'A'.repeat(21)+' ',null,7,[TOKEN]])assert.equal(validSiteToken(bad),false,String(bad));
 for(const ok of ['1','v1.2.3','release_2026-12-08','a'.repeat(64)])assert.equal(validBuildLabel(ok),true,ok);
 for(const bad of ['','a'.repeat(65),'v1 2','<b>','a/b','é',null,12])assert.equal(validBuildLabel(bad),false,String(bad));
});

// ---- Site token ----
function tokens({admin=true,enabled=true,preview=SITE}={}){
 const store=memory(),state={admin,enabled,preview};
 const service=createSiteTokenService({store,canAdminister:async()=>state.admin,previewUrlFor:async()=>state.preview,enabled:()=>state.enabled,clock:()=>new Date(NOW).toISOString()});
 return {store,state,service};
}
test('a site token is 128 random bits, made by an administrator, for the exact saved address',async()=>{
 const f=tokens();
 const made=await f.service.create('shop','admin-1');
 assert.match(made.token,/^rc1_[A-Za-z0-9_-]{22}$/);assert.equal(Buffer.from(made.token.slice(4),'base64url').length,16);
 assert.equal(made.origin,ORIGIN);assert.equal(made.marker,markerFor(made.token));
 assert.deepEqual(JSON.parse(made.marker),{protocol:'readycheck-browser-v1',synthetic:true,reset:'fresh-browser-context',persistence:'browser-only',owners:[made.token]});
 assert.deepEqual(await f.store.get(siteTokenKey('SHOP')),{token:made.token,origin:ORIGIN,createdAt:'2026-12-08T09:00:00.000Z',createdBy:'admin-1'});
 assert.deepEqual(await f.service.get('SHOP'),made);
 const again=await f.service.create('SHOP','admin-1');assert.notEqual(again.token,made.token,'Replace makes a new token');assert.equal((await readSiteToken(f.store,'SHOP',SITE)).token,again.token);
 const many=new Set();for(let i=0;i<50;i++)many.add((await f.service.create('SHOP','admin-1')).token);assert.equal(many.size,50);
});
test('only an administrator can create a token, and only with the switch on',async()=>{
 const f=tokens({admin:false});
 await assert.rejects(f.service.create('SHOP','user-1'),/Jira administrator permission/);
 await assert.rejects(f.service.create('SHOP',''),/Sign in to Jira/);
 await assert.rejects(f.service.create('../x','admin-1'),/Invalid Jira project key/);
 assert.equal(f.store.data.size,0);
 f.state.admin=true;f.state.enabled=false;
 await assert.rejects(f.service.create('SHOP','admin-1'),/not available/);assert.equal(await f.service.get('SHOP'),null);assert.equal(f.store.data.size,0);
});
test('no token without a saved address, none for *.vercel.app, and none once erasure has started',async()=>{
 for(const preview of ['','https://10.0.0.1/','http://shop.example.com/'])await assert.rejects(tokens({preview}).service.create('SHOP','admin-1'),/Save a preview site/);
 await assert.rejects(tokens({preview:'https://app.vercel.app/'}).service.create('SHOP','admin-1'),/does not need a site token/);
 const f=tokens();await f.store.set('privacy-erasure-v1',{state:'ERASING'});
 await assert.rejects(f.service.create('SHOP','admin-1'));assert.equal(await f.store.get(siteTokenKey('SHOP')),undefined);
});
test('a token is bound to its project and its exact address',async()=>{
 const f=tokens();const made=await f.service.create('SHOP','admin-1');
 assert.equal((await readSiteToken(f.store,'SHOP',SITE)).token,made.token);
 for(const url of ['https://other.example.com/','http://shop.example.com/','https://shop.example.com:8443/','https://www.shop.example.com/','',null])assert.equal(await readSiteToken(f.store,'SHOP',url),null,String(url));
 assert.equal(await readSiteToken(f.store,'OTHER',SITE),null);assert.equal(await readSiteToken(f.store,'../x',SITE),null);
 f.state.preview='https://other.example.com/';assert.equal(await f.service.get('SHOP'),null,'not shown for another address');
 await f.store.set(siteTokenKey('SHOP'),{token:'not-a-token',origin:ORIGIN});assert.equal(await readSiteToken(f.store,'SHOP',SITE),null);
});
test('changing the saved preview address ends the token, also where the store cannot delete',async()=>{
 await withSwitch('true',async()=>{
  for(const canDelete of [true,false]){
   const store=memory();if(!canDelete){delete store.delete;delete store.deleteSecret;}
   const config=createProjectConfigService({store,canAdminister:async()=>true,clock:()=>new Date(NOW).toISOString()});
   assert.equal((await config.save('SHOP',{defaultPreviewUrl:SITE},'admin-1')).siteTokenRemoved,undefined);
   await store.set(siteTokenKey('SHOP'),{token:TOKEN,origin:ORIGIN,createdAt:'x',createdBy:'admin-1'});
   // Saving other settings with the same address keeps the token.
   assert.equal((await config.save('SHOP',{defaultPreviewUrl:SITE,qaStatus:'In QA'},'admin-1')).siteTokenRemoved,undefined);
   assert.equal((await readSiteToken(store,'SHOP',SITE)).token,TOKEN);
   const moved=await config.save('SHOP',{defaultPreviewUrl:'https://other.example.com/'},'admin-1');
   assert.equal(moved.siteTokenRemoved,true);assert.equal(moved.defaultPreviewUrl,'https://other.example.com/');
   // Going back to the first address does not bring the old token back.
   await config.save('SHOP',{defaultPreviewUrl:SITE},'admin-1');
   assert.equal(await readSiteToken(store,'SHOP',SITE),null,canDelete?'deleted':'invalidated');
   assert.ok(!JSON.stringify(await store.get(siteTokenKey('SHOP'))??null).includes(TOKEN));
  }
 });
});
test('the token record is content: it is removed with the rest on erasure',async()=>{
 assert.equal(classify('site-token-v1:SHOP'),'CONTENT');assert.equal(requiresReview('site-token-v1:SHOP'),false);
 const store=memory();await store.set('site-token-v1:SHOP',{token:TOKEN,origin:ORIGIN,createdBy:'admin-1'});
 const records=[{key:'site-token-v1:SHOP',value:await store.get('site-token-v1:SHOP')}];
 await eraseRecords({records,store,executionDisabled:true,confirm:'ERASE READYCHECK CONTENT',hostedErased:true});
 assert.equal(await store.get('site-token-v1:SHOP'),undefined);
});

// ---- How Jira verifies the site ----
const RECEIPT={url:SITE,sha:'a'.repeat(40),fixtureHash:'b'.repeat(64),origin:ORIGIN,synthetic:true,reset:'fresh-browser-context',targetType:'CONTENT_FINGERPRINT'};
function checker({switchOn=true,reply={ok:true,receipt:RECEIPT},token=TOKEN}={}){
 const store=memory(),local=[],remote=[];
 if(token)store.data.set(siteTokenKey('SHOP'),{token,origin:ORIGIN});
 const check=createTargetCheck({store,anyHost:()=>switchOn,inspectLocal:async(url,options)=>{local.push([url,options]);return {local:true};},inspectRemote:async body=>{remote.push(body);if(reply instanceof Error)throw reply;return reply;}});
 return {check,local,remote,store};
}
test('switch off: Jira inspects every site itself, exactly as before, and never asks the service',async()=>{
 const f=checker({switchOn:false});
 assert.deepEqual(await f.check.verifyTarget('https://app.vercel.app/',{projectKey:'SHOP',setupRevision:1}),{local:true});
 assert.deepEqual(await f.check.verifyTarget(SITE,{projectKey:'SHOP',setupRevision:1}),{local:true},'the local inspection refuses it, as before');
 assert.deepEqual(f.local,[['https://app.vercel.app/',{}],[SITE,{}]]);assert.deepEqual(f.remote,[]);
 assert.equal(await f.check.siteToken('SHOP',SITE),null);
});
test('switch on: *.vercel.app is still inspected by Jira and needs no token',async()=>{
 const f=checker({token:null});
 assert.deepEqual(await f.check.verifyTarget('https://app.vercel.app/',{projectKey:'SHOP',setupRevision:1}),{local:true});
 assert.deepEqual(f.local,[['https://app.vercel.app/',{anyHost:true}]]);assert.deepEqual(f.remote,[]);assert.equal(await f.check.siteToken('SHOP','https://app.vercel.app/'),null);
});
test('switch on: any other site is inspected by the service through the signed request, with the project token',async()=>{
 const f=checker();
 assert.deepEqual(await f.check.verifyTarget(SITE,{projectKey:'SHOP',setupRevision:3}),RECEIPT);
 assert.deepEqual(f.remote,[{projectKey:'SHOP',setupRevision:3,siteToken:TOKEN}]);assert.deepEqual(f.local,[],'Jira never fetches it');
 assert.equal(await f.check.siteToken('SHOP',SITE),TOKEN);assert.equal(await f.check.siteToken('OTHER',SITE),null);
 const withBuild=checker({reply:{ok:true,receipt:{...RECEIPT,buildLabel:'v1.2'}}});
 assert.deepEqual(await withBuild.check.verifyTarget(SITE,{projectKey:'SHOP',setupRevision:1}),{...RECEIPT,buildLabel:'v1.2'});
});
test('a name that only looks like Vercel goes to the service and needs the token',async()=>{
 const f=checker({token:null});
 await assert.rejects(f.check.verifyTarget('https://a.vercel.app.evil.example/',{projectKey:'SHOP',setupRevision:1}),{message:NO_SITE_TOKEN});
 assert.deepEqual(f.local,[]);assert.deepEqual(f.remote,[]);
});
test('without a token for this project and address nothing is asked of the service',async()=>{
 for(const f of [checker({token:null}),checker({token:'bad'})]){await assert.rejects(f.check.verifyTarget(SITE,{projectKey:'SHOP',setupRevision:1}),{message:NO_SITE_TOKEN});assert.deepEqual(f.remote,[]);}
 const elsewhere=checker();await assert.rejects(elsewhere.check.verifyTarget('https://other.example.com/',{projectKey:'SHOP',setupRevision:1}),{message:NO_SITE_TOKEN});
 assert.ok(NO_SITE_TOKEN.endsWith('Nothing was started.'));
});
test('every failed answer from the service becomes the one fixed sentence',async()=>{
 const bad=[Error('offline'),null,{},{ok:false},{ok:false,error:'connect ECONNREFUSED 10.0.0.5:443'},{ok:true},{ok:true,receipt:{...RECEIPT,url:'https://other.example.com/'}},{ok:true,receipt:{...RECEIPT,origin:'https://other.example.com'}},{ok:true,receipt:{...RECEIPT,sha:'short'}},{ok:true,receipt:{...RECEIPT,fixtureHash:'x'}},{ok:true,receipt:{...RECEIPT,synthetic:'true'}},{ok:true,receipt:{...RECEIPT,reset:'none'}},{ok:true,receipt:{...RECEIPT,targetType:'OTHER'}},{ok:true,receipt:{...RECEIPT,buildLabel:'<b>'}}];
 for(const reply of bad){const f=checker({reply});await assert.rejects(f.check.verifyTarget(SITE,{projectKey:'SHOP',setupRevision:1}),{message:INSPECT_FAILED},JSON.stringify(reply));}
 const limited=checker({reply:{ok:false,error:'Too many checks of this site were asked for in the last hour. Try again later.'}});
 await assert.rejects(limited.check.verifyTarget(SITE,{projectKey:'SHOP',setupRevision:1}),{message:'Too many checks of this site were asked for in the last hour. Try again later. Nothing was started.'});
});
test('only known receipt fields come back from the service',()=>{
 assert.deepEqual(remoteReceipt({ok:true,receipt:{...RECEIPT,address:'93.184.216.34',token:TOKEN,extra:1}},SITE),RECEIPT);
 assert.deepEqual(Object.keys(remoteReceipt({ok:true,receipt:{...RECEIPT,buildLabel:'b1'}},SITE)),['url','sha','fixtureHash','origin','synthetic','reset','targetType','buildLabel']);
});
test('the signed remote route list includes inspect and nothing else new',()=>{
 assert.equal(hostedPath('/v1/inspect',''),'/v1/inspect');assert.equal(hostedPath('/v1/inspect','/production'),'/production/v1/inspect');
 for(const p of ['/v1/inspect/','/v1/inspect?x=1','/v1/inspection','/v2/inspect'])assert.throws(()=>hostedPath(p,''));
});

// ---- Admission ----
async function admissionSetup({preview=SITE,token=TOKEN}={}){
 const data=new Map(),secrets=new Map(),calls={verify:[],remote:0};
 const store={data,get:async k=>structuredClone(data.get(k)),set:async(k,v)=>{data.set(k,structuredClone(v));},create:async(k,v)=>{if(data.has(k))throw Error('exists');data.set(k,structuredClone(v));}};
 const issue={id:'100',key:'SHOP-1',projectKey:'SHOP',title:'T',description:'Shows "3 products".',status:'Ready for QA'};
 const review=createReviewService({store,readIssue:async()=>({...issue}),canEdit:async()=>true,executionMode:()=>'BROWSER_AGENT',clock:()=>new Date(NOW).toISOString()});
 let s=await review.load('100');s=await review.save('100',{revision:s.revision,sourceHash:s.sourceHash,draft:{criteria:['See "3 products".'],assumptions:[],questions:[]}},'u');
 s=await review.approve('100',{revision:s.revision,sourceHash:s.sourceHash,version:s.current.mission.version,confirm:true},'u');
 data.set('hosted-setup-v1:SHOP:1',{revision:1,operation:'CONNECT'});
 if(token)data.set(siteTokenKey('SHOP'),{token,origin:ORIGIN});
 const state={sha:'a'.repeat(40),buildLabel:'build-1'};
 const check=createTargetCheck({store,anyHost:anyHostEnabled,inspectLocal:async()=>assert.fail('Jira never fetches this site'),inspectRemote:async body=>({ok:true,receipt:{...RECEIPT,url:preview,origin:new URL(preview).origin,sha:state.sha,buildLabel:state.buildLabel,address:'93.184.216.34'}})});
 const admission=createCustomerAdmission({store,secrets:{get:async k=>secrets.get(k),create:async(k,v)=>{secrets.set(k,v);}},review,projectConfig:{get:async()=>({defaultPreviewUrl:preview,qaStatus:'Ready for QA'})},enabled:()=>true,runLimit:()=>5,remote:async()=>{calls.remote++;return {id:'r'};},verifyTarget:async(url,binding)=>{calls.verify.push([url,binding]);return check.verifyTarget(url,binding);},siteToken:check.siteToken,now:()=>NOW});
 const request=()=>admission.request('100',{confirm:true,revision:s.revision,version:s.current.mission.version,sourceHash:s.sourceHash,previewUrl:preview},'u');
 return {admission,request,calls,state,data,secrets};
}
test('switch on: a run on another site is reserved once per build; the same-build rule holds',async()=>{await withSwitch('true',async()=>{
 const f=await admissionSetup();
 assert.deepEqual(await f.request(),{status:'QUEUED',id:'r'});
 assert.deepEqual(f.calls.verify,[[SITE,{projectKey:'SHOP',setupRevision:1}]]);
 const job=f.data.get('customer-job-v1:1');
 assert.equal(job.deployment.url,SITE);assert.equal(job.deployment.sha,'a'.repeat(40));assert.equal(job.deployment.buildLabel,'build-1');
 assert.ok(!('address' in job.deployment),'the address the service connected to never reaches Jira storage');assert.ok(!JSON.stringify(job).includes(TOKEN));
 await assert.rejects(f.request(),/duplicate run of these checks on this build/);assert.equal(f.calls.remote,1);
 f.state.sha='c'.repeat(40);f.state.buildLabel='build-2';
 assert.deepEqual(await f.request(),{status:'QUEUED',id:'r'});assert.equal(f.calls.remote,2);
 // What the ticket shows: the fingerprint and the build name. Never the token.
 const shown=await f.admission.status('100');
 assert.deepEqual(shown.map(j=>[j.build,j.buildLabel,j.previewUrl]),[['a'.repeat(40),'build-1',SITE],['c'.repeat(40),'build-2',SITE]]);assert.ok(!JSON.stringify(shown).includes(TOKEN));
 // What the browser service is handed with the job: the token, read at that moment.
 const admitted=await f.admission.admit({slot:2});assert.equal(admitted.siteToken,TOKEN);
 f.data.set(siteTokenKey('SHOP'),{token:OTHER,origin:ORIGIN});assert.equal((await f.admission.admit({slot:2})).siteToken,OTHER,'a replaced token is used at once');
 f.data.delete(siteTokenKey('SHOP'));assert.ok(!('siteToken' in await f.admission.admit({slot:2})));
});});
test('switch on: no token means nothing is reserved and nothing is sent',async()=>{await withSwitch('true',async()=>{
 const f=await admissionSetup({token:null});
 await assert.rejects(f.request(),{message:NO_SITE_TOKEN});
 assert.equal(f.calls.remote,0);assert.equal([...f.data.keys()].filter(k=>k.startsWith('customer-job-v1:')).length,0);
});});
test('switch off: a project whose saved address is another site cannot start a run',async()=>{await withSwitch(undefined,async()=>{
 const f=await admissionSetup();
 await assert.rejects(f.request(),{message:'Preview URL must be hosted on *.vercel.app.'});
 assert.deepEqual(f.calls.verify,[]);assert.equal(f.calls.remote,0);
});});
test('a *.vercel.app job is handed over without a token, switch on or off',async()=>{
 for(const value of ['true',undefined])await withSwitch(value,async()=>{
  const data=new Map(),secrets=new Map();
  const store={get:async k=>structuredClone(data.get(k)),set:async(k,v)=>{data.set(k,structuredClone(v));},create:async(k,v)=>{if(data.has(k))throw Error('exists');data.set(k,structuredClone(v));}};
  const issue={id:'100',key:'APP-1',projectKey:'APP',title:'T',description:'Shows "3 products".',status:'Ready for QA'};
  const review=createReviewService({store,readIssue:async()=>({...issue}),canEdit:async()=>true,executionMode:()=>'BROWSER_AGENT',clock:()=>new Date(NOW).toISOString()});
  let s=await review.load('100');s=await review.save('100',{revision:s.revision,sourceHash:s.sourceHash,draft:{criteria:['See "3 products".'],assumptions:[],questions:[]}},'u');
  s=await review.approve('100',{revision:s.revision,sourceHash:s.sourceHash,version:s.current.mission.version,confirm:true},'u');
  data.set('hosted-setup-v1:APP:1',{revision:1,operation:'CONNECT'});data.set(siteTokenKey('APP'),{token:TOKEN,origin:'https://app.vercel.app'});
  const check=createTargetCheck({store,inspectLocal:async()=>({sha:'a'.repeat(40)}),inspectRemote:async()=>assert.fail('never asked')});
  const admission=createCustomerAdmission({store,secrets:{get:async k=>secrets.get(k),create:async(k,v)=>{secrets.set(k,v);}},review,projectConfig:{get:async()=>({defaultPreviewUrl:'https://app.vercel.app/',qaStatus:'Ready for QA'})},enabled:()=>true,runLimit:()=>5,remote:async()=>({id:'r'}),verifyTarget:check.verifyTarget,siteToken:check.siteToken,now:()=>NOW});
  await admission.request('100',{confirm:true,revision:s.revision,version:s.current.mission.version,sourceHash:s.sourceHash,previewUrl:'https://app.vercel.app/'},'u');
  const admitted=await admission.admit({slot:1});
  assert.ok(!('siteToken' in admitted));assert.deepEqual(Object.keys(data.get('customer-job-v1:1').deployment),['sha','url']);
  assert.ok(!('buildLabel' in (await admission.status('100'))[0]));
 });
});

// ---- Sign-in test ----
test('a sign-in test on another site is handed the project token at admit, and only then',async()=>{await withSwitch('true',async()=>{
 const store=memory(),secrets=memory(),state={preview:SITE};let hex=0;
 const previewUrlFor=async()=>state.preview,canAdminister=async()=>true;
 const accounts=createTestAccountService({store,secrets,previewUrlFor,canAdminister,newRevision:()=>'rev1'});
 const sent=[];
 const tests=createSignInTestService({store,secrets,canAdminister,previewUrlFor,enabled:()=>true,now:()=>NOW,newHex:()=>(++hex).toString(16).padStart(64,'0'),remote:async(path,body)=>{sent.push([path,body]);return {accepted:true};}});
 const check=createTargetCheck({store,inspectLocal:async()=>({}),inspectRemote:async()=>({})});
 const callbacks=createSignInTestCallbacks({store,secrets,previewUrlFor,siteToken:check.siteToken,now:()=>NOW,sleep:async()=>{}});
 await store.set('hosted-setup-v1:SHOP:1',{revision:1,operation:'CONNECT'});await store.set(siteTokenKey('SHOP'),{token:TOKEN,origin:ORIGIN});
 await accounts.save('SHOP',{loginPath:'/login.html',username:'tester@example.test',password:'FAKE-not-a-real-password-1'},'admin-1');
 const started=await tests.start('SHOP','admin-1');assert.equal(started.state,'PENDING');
 assert.ok(!JSON.stringify(sent).includes(TOKEN),'the start request carries no token');
 const admit=await callbacks.admit({projectKey:'SHOP',setupRevision:1,requestId:started.requestId});
 assert.equal(admit.siteToken,TOKEN);assert.equal(admit.previewUrl,SITE);
 for(const [k,v] of store.data)if(k!==siteTokenKey('SHOP'))assert.ok(!JSON.stringify(v).includes(TOKEN),k);
});});

// ---- Things that stay on *.vercel.app ----
test('the quick page check stays on *.vercel.app with the switch on',async()=>{await withSwitch('true',async()=>{
 const service=createInstantCheckService({store:memory(),review:{load:async()=>assert.fail('never loaded')},fetcher:async()=>assert.fail('never fetched'),executionAllowed:async()=>true});
 await assert.rejects(service.run('100',{previewUrl:SITE},'u'),{message:'Preview URL must be hosted on *.vercel.app.'});
});});
test('links found on a ticket are offered as previews only for *.vercel.app',async()=>{await withSwitch('true',()=>{
 const found=extractPreviewContext({title:'',description:'See https://shop.example.com/ and https://app.vercel.app/ and https://a.vercel.app.evil.example/'});
 assert.deepEqual(found.previews.map(p=>p.url),['https://app.vercel.app/']);
});});
test('the Setup card follows the flag the server sends, not the browser environment',()=>{
 assert.equal(onboardingState({config:{defaultPreviewUrl:SITE}}).reviewReady,false);
 assert.equal(onboardingState({anyHost:true,config:{defaultPreviewUrl:SITE}}).preview,SITE);
 assert.equal(onboardingState({anyHost:'true',config:{defaultPreviewUrl:SITE}}).reviewReady,false);
 assert.equal(onboardingState({anyHost:true,config:{defaultPreviewUrl:'https://10.0.0.1/'}}).reviewReady,false);
});

// ---- Source checks ----
test('the Forge manifest is unchanged: egress is still GitHub and *.vercel.app only',async()=>{
 const manifest=await readFile(new URL('../manifest.yml',import.meta.url),'utf8');
 const block=manifest.slice(manifest.indexOf('external:'),manifest.indexOf('scopes:'));
 assert.deepEqual(block.split('\n').filter(l=>l.trim().startsWith('-')).map(l=>l.trim()),['- https://api.github.com','- https://raw.githubusercontent.com','- "https://*.vercel.app"']);
});
test('Setup and the panel say what is agreed, in classes only',async()=>{
 const [app,panel,backend]=await Promise.all(['../src/dashboard/app.js','../src/main.js','../src/dashboard/backend.js'].map(f=>readFile(new URL(f,import.meta.url),'utf8')));
 assert.ok(app.includes('A public https test site that has the ReadyCheck marker file. No real customer data. Test accounts only.'));
 assert.ok(app.includes('A public <code>*.vercel.app</code> test site that has the ReadyCheck marker file. No real customer data. Test accounts only.'),'the switch-off sentence is kept');
 for(const text of ['<strong>Site token</strong>','id="create-site-token"',"'Replace':'Create'",'Vercel project slug (optional, Vercel only)','Vercel team slug (optional, Vercel only)'])assert.ok(app.includes(text),text);
 assert.ok(!panel.includes('safeVercelUrl'));assert.ok(panel.includes('function safePreviewUrl('));assert.ok(panel.includes('It works for *.vercel.app sites only.'));
 assert.ok(backend.includes("resolver.define('dashboard.createSiteToken'"));
 const added=[...app.matchAll(/.*(?:site-token|Site token|siteToken|anyHost).*/g)].map(m=>m[0]).join('\n')+[...panel.matchAll(/.*(?:safePreviewUrl|buildName|anyHost).*/g)].map(m=>m[0]).join('\n');
 assert.ok(!/style=/.test(added),'no inline styles');assert.ok(!/[—–]/.test(added),'no dashes in new text');
});
