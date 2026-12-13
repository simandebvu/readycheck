import test from 'node:test';import assert from 'node:assert/strict';import {randomBytes} from 'node:crypto';
import {createOwnRunnerService,readOwnConfig,ownChainKey,ownConfigKey} from '../src/own-runner/service.mjs';
import {createOwnRunnerHandler,ownRunnerSignature} from '../src/own-runner/handler.mjs';
import {validateOwnTarget,enforceEvidencePolicy,needsMasking,maskLine,FIXED_REASONS} from '../src/own-runner/policy.mjs';
import {createCustomerAdmission} from '../src/customer/admission.mjs';import {customerJobKey} from '../src/customer/history.mjs';
import {createCallbackHandler} from '../src/review/callback.mjs';
import {classify,eraseRecords} from '../src/privacy/records.mjs';
import {checkedByText} from '../src/execution/presentation.mjs';
import {readinessOf} from '../src/review/readiness.mjs';
const memory=()=>{const data=new Map();return {data,get:async k=>structuredClone(data.get(k)),set:async(k,v)=>{data.set(k,structuredClone(v));},delete:async k=>{data.delete(k);},create:async(k,v)=>{if(data.has(k))throw Error('Collision');data.set(k,structuredClone(v));}};};
const TARGET='https://staging.corp.internal:8443/app/';
// One Jira site with two projects. `state` is what the fake review service reports for every ticket.
function site({hostedOn=false,ownOn=true,limit=9}={}){
 const store=memory(),secrets=memory(),clock={t:Date.parse('2026-12-08T12:00:00Z')},now=()=>clock.t,calls={remote:0,verify:0};
 const state={status:'APPROVED',revision:1,at:'2026-12-08T11:59:00Z',qa:'QA',mode:'BROWSER_AGENT'};
 const admins=createOwnRunnerService({store,secrets:{delete:secrets.delete},canAdminister:async(k,actor)=>actor==='admin',now});
 const runners=createOwnRunnerService({store,secrets,now});
 const review={load:async id=>({status:state.status,revision:state.revision,sourceHash:'source',canEdit:true,issue:{id,key:(String(id).startsWith('2')?'TWO-':'ONE-')+id,projectKey:String(id).startsWith('2')?'TWO':'ONE',status:state.qa},current:{executionMode:state.mode,at:state.at,actor:'reviewer',mission:{version:'m-'+id,criteria:['See "Welcome"','See "Orders"'],questions:[]}}})};
 const cfg={defaultPreviewUrl:'https://test.vercel.app/',qaStatus:'QA',signInPath:''};
 const jobs=createCustomerAdmission({store,secrets,now,enabled:()=>hostedOn,runPolicy:()=>({period:'UTC_MONTH',limit}),review,projectConfig:{get:async()=>cfg},
  ownRunner:{enabled:()=>ownOn,config:k=>readOwnConfig(store,k),runner:k=>runners.runner(k)},
  verifyTarget:async()=>{calls.verify++;return {sha:'a'.repeat(40)};},remote:async()=>{calls.remote++;return {id:'job'};}});
 const handler=createOwnRunnerHandler({store,runners,jobs,enabled:()=>ownOn,now});
 const post=async(body,headers={})=>{const r=await handler({method:'POST',headers,body:typeof body==='string'?body:JSON.stringify(body)});return {status:r.statusCode,...JSON.parse(r.body)};};
 const signed=(runner,body,{nonce=randomBytes(16).toString('base64url'),stamp=String(clock.t),secret=runner.secret,id=runner.runnerId}={})=>{const text=JSON.stringify(body);return post(text,{'X-ReadyCheck-Runner':id,'x-readycheck-timestamp':stamp,'x-readycheck-nonce':nonce,'x-readycheck-signature':ownRunnerSignature(secret,id,stamp,nonce,text)});};
 const configure=(k='ONE',extra={})=>admins.saveConfig(k,{executionMode:'OWN_RUNNER',targetUrl:TARGET,evidencePolicy:'REDACTED_LINES',...extra},'admin');
 const pair=async(k='ONE')=>{const {code}=await admins.createCode(k,'admin');const r=await post({action:'pair',code});assert.equal(r.ok,true,JSON.stringify(r));return r.data;};
 const request=async(id,extra={})=>{const s=await review.load(id),oc=await readOwnConfig(store,s.issue.projectKey);return jobs.request(id,{confirm:true,revision:s.revision,version:s.current.mission.version,sourceHash:'source',previewUrl:cfg.defaultPreviewUrl,ownRunnerRevision:oc?.revision??'',...extra},'reviewer');};
 const result=(job,extra={})=>({jobId:job.id,missionVersion:job.mission.version,mode:'BROWSER_AGENT',provenance:'CUSTOMER_MODEL',verdict:'PASSED',reason:'Both checks passed.',evidence:['PASSED: See "Welcome" [observation 1] Welcome back','PASSED: See "Orders" [observation 2] Orders'],steps:['Opened the page','Clicked "Orders"'],integrity:true,counts:{passed:2,failed:0,total:2},...extra});
 return {store,secrets,clock,state,cfg,calls,admins,runners,jobs,handler,post,signed,configure,pair,request,result};
}
// A paired project with one claimed job.
async function claimed(f=site(),id='101'){await f.configure();const runner=await f.pair();f.clock.t+=1000;f.state.at=new Date(f.clock.t).toISOString();await f.request(id);const next=await f.signed(runner,{action:'next'});assert.equal(next.ok,true,JSON.stringify(next));return {f,runner,job:next.data.job};}

test('target addresses: internal hosts and ports are allowed; credentials, fragments and other schemes are not',()=>{
 for(const ok of [TARGET,'http://10.2.3.4:3000/','http://localhost:8080/x?y=1','https://intranet/'])assert.equal(validateOwnTarget(ok),new URL(ok).href);
 for(const bad of ['','ftp://host/','javascript:alert(1)','https://user:pw@host/','https://host/#frag','https://host/a b','https://'+'a'.repeat(300)+'/',null])assert.throws(()=>validateOwnTarget(bad),undefined,String(bad));
});
test('settings: admin only, own storage key, HOSTED by default, and a change gets a new revision',async()=>{
 const f=site();
 assert.equal((await f.admins.config('ONE')).executionMode,'HOSTED');
 await assert.rejects(f.admins.saveConfig('ONE',{executionMode:'OWN_RUNNER',targetUrl:TARGET},'user'),/administrator permission/);
 await assert.rejects(f.admins.saveConfig('ONE',{executionMode:'OWN_RUNNER',targetUrl:TARGET},''),/Sign in to Jira/);
 await assert.rejects(f.admins.saveConfig('ONE',{executionMode:'OWN_RUNNER',targetUrl:'https://u:p@x/'},'admin'),/sign-in details/);
 await assert.rejects(f.admins.saveConfig('ONE',{executionMode:'OWN_RUNNER',targetUrl:TARGET,evidencePolicy:'EVERYTHING'},'admin'),/evidence/);
 assert.equal(f.store.data.size,0);
 const a=await f.configure();assert.equal(a.evidencePolicy,'REDACTED_LINES');assert.equal(a.approvalsReset,true);
 assert.deepEqual([...f.store.data.keys()],[ownConfigKey('ONE')]);assert.equal(JSON.stringify([...f.store.data.values()]).includes('admin'),false);
 const same=await f.configure();assert.equal(same.revision,a.revision);assert.equal(same.approvalsReset,false);
 const b=await f.configure('ONE',{evidencePolicy:'VERDICT_ONLY'});assert.notEqual(b.revision,a.revision);
 const fenced=site();fenced.store.data.set('privacy-erasure-v1',{state:'ERASED'});await assert.rejects(fenced.configure(),/data removal/);
});
test('pairing: the code works once, expires after ten minutes, and is stored only as a hash',async()=>{
 const f=site();await f.configure();
 await assert.rejects(f.admins.createCode('ONE','user'),/administrator permission/);
 const {code}=await f.admins.createCode('ONE','admin');assert.match(code,/^[A-Za-z0-9_-]{22}$/);
 assert.equal(JSON.stringify([...f.store.data]).includes(code),false);
 assert.equal((await f.admins.status('ONE')).state,'CODE_PENDING');
 const first=await f.post({action:'pair',code});
 assert.equal(first.ok,true);assert.equal(first.data.projectKey,'ONE');assert.match(first.data.runnerId,/^[a-f0-9]{16}$/);assert.equal(Buffer.from(first.data.secret,'base64url').length,32);
 assert.equal(JSON.stringify([...f.store.data]).includes(first.data.secret),false,'the runner secret is not in app storage');
 assert.deepEqual([...f.secrets.data.keys()],[ownChainKey('ONE',2)]);
 const again=await f.post({action:'pair',code});assert.deepEqual([again.status,again.ok,again.error],[403,false,'Pairing code is not valid.']);
 assert.equal((await f.admins.status('ONE')).state,'PAIRED');
 // Expiry.
 const g=site();await g.configure();const late=(await g.admins.createCode('ONE','admin')).code;g.clock.t+=600000;
 assert.equal((await g.post({action:'pair',code:late})).error,'Pairing code is not valid.');assert.equal(g.secrets.data.size,0);
 // A newer code replaces an older one, and extra fields are refused.
 const h=site();await h.configure();const old=(await h.admins.createCode('ONE','admin')).code,fresh=(await h.admins.createCode('ONE','admin')).code;
 assert.equal((await h.post({action:'pair',code:old})).ok,false);assert.equal((await h.post({action:'pair',code:fresh,projectKey:'TWO'})).status,400);assert.equal((await h.post({action:'pair',code:fresh})).ok,true);
});
test('pairing fails closed after five bad codes in ten minutes, then opens again',async()=>{
 const f=site();await f.configure();const {code}=await f.admins.createCode('ONE','admin');
 for(let i=0;i<5;i++)assert.equal((await f.post({action:'pair',code:randomBytes(16).toString('base64url')})).error,'Pairing code is not valid.');
 const blocked=await f.post({action:'pair',code});assert.deepEqual([blocked.status,blocked.error],[403,'Pairing is paused. Try again in 10 minutes.']);assert.equal(f.secrets.data.size,0);
 f.clock.t+=600000;const fresh=(await f.admins.createCode('ONE','admin')).code;assert.equal((await f.post({action:'pair',code:fresh})).ok,true);
});
test('two runners racing for one code: exactly one is paired',async()=>{
 const f=site();await f.configure();const {code}=await f.admins.createCode('ONE','admin');
 const both=await Promise.all([f.post({action:'pair',code}),f.post({action:'pair',code})]);
 assert.equal(both.filter(r=>r.ok).length,1);assert.equal(f.secrets.data.size,1);
});
test('signed requests: wrong secret, old timestamp, tampered body, unknown runner and a reused nonce are refused',async()=>{
 const f=site();await f.configure();const runner=await f.pair();
 const beat=await f.signed(runner,{action:'heartbeat',version:'0.1.0'});
 assert.equal(beat.ok,true);assert.deepEqual(Object.keys(beat.data).sort(),['evidencePolicy','mode','projectKey','time']);assert.deepEqual([beat.data.projectKey,beat.data.mode,beat.data.evidencePolicy],['ONE','OWN_RUNNER','REDACTED_LINES']);
 const status=await f.admins.status('ONE');assert.equal(status.version,'0.1.0');assert.equal(status.lastSeen,new Date(f.clock.t).toISOString());
 const denied={status:401,ok:false,error:'Invalid runner authentication.'};
 assert.deepEqual(await f.signed(runner,{action:'heartbeat'},{secret:'x'.repeat(43)}),denied);
 assert.deepEqual(await f.signed(runner,{action:'heartbeat'},{stamp:String(f.clock.t-61000)}),denied);
 assert.deepEqual(await f.signed(runner,{action:'heartbeat'},{stamp:String(f.clock.t+61000)}),denied);
 assert.deepEqual(await f.signed(runner,{action:'heartbeat'},{id:'0'.repeat(16)}),denied);
 assert.deepEqual(await f.signed(runner,{action:'heartbeat'},{nonce:'short'}),denied);
 const nonce=randomBytes(16).toString('base64url'),stamp=String(f.clock.t),text=JSON.stringify({action:'heartbeat'}),sig=ownRunnerSignature(runner.secret,runner.runnerId,stamp,nonce,text);
 const headers={'x-readycheck-runner':runner.runnerId,'x-readycheck-timestamp':stamp,'x-readycheck-nonce':nonce,'x-readycheck-signature':sig};
 assert.deepEqual(await f.post(JSON.stringify({action:'next'}),headers),denied,'a signature covers its body');
 assert.equal((await f.post(text,headers)).ok,true);
 assert.deepEqual(await f.post(text,headers),{status:401,ok:false,error:'Request already used.'},'replay');
 assert.equal((await f.post({action:'next'})).status,401,'unsigned');
 assert.equal((await f.post('{"action":"heartbeat","pad":"'+'x'.repeat(64000)+'"}',headers)).status,413);
 assert.equal((await f.post({action:'credentials'},headers)).status,400);
 const get=await f.handler({method:'GET',headers:{},body:''});assert.equal(get.statusCode,405);
 // The label keeps these signatures apart from the hosted callbacks, and the switch closes the whole trigger.
 const off=site({ownOn:false});assert.deepEqual(await off.post({action:'pair',code:'x'.repeat(22)}),{status:403,ok:false,error:'Own-runner checks are not switched on for this site.'});
});
test('a run on an own-runner project never touches the hosted service, the target or the hosted switch',async()=>{
 const f=site({hostedOn:false});await f.configure();
 await assert.rejects(f.request('101'),/run location changed after these checks were approved/i,'approval predates the setting');
 f.clock.t+=1000;f.state.at=new Date(f.clock.t).toISOString();
 await assert.rejects(f.request('101'),/No runner is paired/);
 const runner=await f.pair();
 await assert.rejects(f.request('101',{ownRunnerRevision:'stale'}),/settings changed/);
 assert.deepEqual(await f.request('101'),{status:'QUEUED',id:(await f.jobs.status('101'))[0].id,location:'OWN_RUNNER'});
 assert.deepEqual(f.calls,{remote:0,verify:0});
 const stored=f.store.data.get(customerJobKey(1));
 assert.equal(stored.location,'OWN_RUNNER');assert.equal(stored.deployment.url,TARGET);assert.equal(stored.expiresAt-Date.parse(stored.startedAt),1800000);
 await assert.rejects(f.request('102'),/already waiting for your runner/);
 const next=await f.signed(runner,{action:'next'});
 assert.deepEqual(Object.keys(next.data.job).sort(),['allowSubmissions','approval','evidencePolicy','expiresAt','id','issueKey','mission','slot','target','token']);
 assert.deepEqual(next.data.job.mission,{version:'m-101',criteria:['See "Welcome"','See "Orders"']});assert.deepEqual(next.data.job.target,{url:TARGET});assert.equal(next.data.job.issueKey,'ONE-101');
 assert.deepEqual((await f.signed(runner,{action:'next'})).data,{job:null},'a claimed job is never handed out again');
 await assert.rejects(f.request('101'),/still in progress on your runner/,'no second run while one is running');
 f.clock.t+=1800001;f.state.at=f.state.at;
 const again=await f.request('101');
 assert.equal(again.status,'QUEUED');assert.notEqual(again.id,stored.id,'a repeat run is a separate job');assert.equal(f.store.data.get(customerJobKey(2)).base,stored.id);
 assert.equal((await f.jobs.allowance()).reserved,0,'own-runner runs do not count against the site allowance');assert.equal('allowance' in stored,false);
});
test('the hosted service cannot see, admit, authorize or complete an own-runner job',async()=>{
 const {f,job}=await claimed();
 for(const call of [f.jobs.admit,f.jobs.authorize,f.jobs.credentials,f.jobs.totp,f.jobs.projectForJob])await assert.rejects(call({slot:job.slot,token:job.token}),/Unknown customer job/);
 await assert.rejects(f.jobs.complete({slot:job.slot,token:job.token,result:{...f.result(job),provenance:'SONNET',build:'a'.repeat(40)}}),/Unknown customer job/);
 assert.equal(f.store.data.has(customerJobKey(job.slot)+':result'),false);
});
test('claims are single use and never cross projects',async()=>{
 const f=site();await f.configure('ONE');await f.configure('TWO',{targetUrl:'https://two.internal/'});
 const one=await f.pair('ONE'),two=await f.pair('TWO');f.clock.t+=1000;f.state.at=new Date(f.clock.t).toISOString();
 await f.request('101');
 assert.deepEqual((await f.signed(two,{action:'next'})).data,{job:null},'project TWO sees nothing of project ONE');
 const [a,b]=await Promise.all([f.signed(one,{action:'next'}),f.signed(one,{action:'next'})]);
 assert.equal([a,b].filter(r=>r.data.job).length,1);const job=(a.data.job??b.data.job);
 for(const action of ['authorize','complete']){const r=await f.signed(two,{action,slot:job.slot,token:job.token,result:f.result(job)});assert.deepEqual([r.status,r.error],[409,'Job belongs to another runner'],action);}
 await f.request('201');const other=(await f.signed(two,{action:'next'})).data.job;assert.equal(other.issueKey,'TWO-201');assert.equal(other.target.url,'https://two.internal/');
 assert.equal((await f.signed(one,{action:'authorize',slot:other.slot,token:other.token})).error,'Job belongs to another runner');
});
test('authorize succeeds for the claimer and fails when anything it depends on changed',async()=>{
 const ok=await claimed();
 assert.deepEqual((await ok.f.signed(ok.runner,{action:'authorize',slot:ok.job.slot,token:ok.job.token})).data,{authorized:true,jobId:ok.job.id,missionVersion:'m-101'});
 assert.equal((await ok.f.signed(ok.runner,{action:'authorize',slot:ok.job.slot,token:'f'.repeat(64)})).error,'Invalid job credential');
 assert.equal((await ok.f.signed(ok.runner,{action:'authorize',slot:99,token:ok.job.token})).error,'Request refused.');
 const cases={
  'approval revision':x=>{x.f.state.revision=2;},'approval withdrawn':x=>{x.f.state.status='DRAFT';},'ticket left QA':x=>{x.f.state.qa='Done';},
  'mode back to hosted':x=>x.f.admins.saveConfig('ONE',{executionMode:'HOSTED'},'admin'),'target changed':x=>x.f.configure('ONE',{targetUrl:'https://other.internal/'}),'evidence setting changed':x=>x.f.configure('ONE',{evidencePolicy:'FULL'}),
  'approval older than a day':x=>{x.f.state.at='2026-12-07T11:00:00Z';}};
 for(const [name,change] of Object.entries(cases)){
  const x=await claimed();await change(x);
  const r=await x.f.signed(x.runner,{action:'authorize',slot:x.job.slot,token:x.job.token});assert.deepEqual([r.status,r.ok,r.error],[409,false,'Approval or target changed'],name);
 }
 const late=await claimed();late.f.clock.t+=1800000;assert.equal((await late.f.signed(late.runner,{action:'authorize',slot:late.job.slot,token:late.job.token})).error,'Job expired');
});
test('revoking a runner stops heartbeat, next, authorize and complete at once; a new pairing cannot take over its job',async()=>{
 const {f,runner,job}=await claimed();
 await assert.rejects(f.admins.revoke('ONE','user'),/administrator permission/);
 await f.admins.revoke('ONE','admin');assert.equal(f.secrets.data.has(ownChainKey('ONE',2)),false,'the secret is deleted');
 for(const body of [{action:'heartbeat'},{action:'next'},{action:'authorize',slot:job.slot,token:job.token},{action:'complete',slot:job.slot,token:job.token,result:f.result(job)}])assert.deepEqual(await f.signed(runner,body),{status:403,ok:false,error:'Runner revoked'},body.action);
 assert.equal((await f.admins.status('ONE')).state,'NOT_PAIRED');assert.equal(f.store.data.has(customerJobKey(job.slot)+':result'),false);
 const replacement=await f.pair('ONE');
 assert.equal((await f.signed(replacement,{action:'authorize',slot:job.slot,token:job.token})).error,'Job belongs to another runner');
 assert.deepEqual((await f.signed(replacement,{action:'next'})).data,{job:null});
});
test('complete: stores the attested result once; identical retries are idempotent and a different result is refused',async()=>{
 const {f,runner,job}=await claimed(),body={action:'complete',slot:job.slot,token:job.token,result:f.result(job)};
 const first=await f.signed(runner,body);assert.equal(first.ok,true,JSON.stringify(first));
 assert.equal(first.data.verdict,'PASSED');assert.equal(first.data.attestation,'OWN_RUNNER');assert.equal(first.data.provenance,'CUSTOMER_MODEL');
 assert.deepEqual((await f.signed(runner,body)).data,first.data);
 const conflict=await f.signed(runner,{...body,result:f.result(job,{verdict:'FAILED',counts:{passed:1,failed:1,total:2}})});assert.deepEqual([conflict.status,conflict.error],[409,'Conflicting result']);
 assert.equal((await f.signed(runner,{action:'authorize',slot:job.slot,token:job.token})).error,'Job complete');
 const shown=(await f.jobs.status('101'))[0];assert.equal(shown.result.verdict,'PASSED');assert.equal(shown.previewUrl,TARGET);assert.equal(checkedByText(shown),'Verified by your runner');
 assert.doesNotMatch(checkedByText({jobKind:'CUSTOMER',result:{provenance:'SONNET'}}),/your runner/,'hosted wording unchanged');
});
test('complete: binding mismatches and raw page data are refused',async()=>{
 const {f,runner,job}=await claimed(),send=result=>f.signed(runner,{action:'complete',slot:job.slot,token:job.token,result});
 for(const [extra,error] of [[{jobId:'other'},'Result binding mismatch'],[{missionVersion:'m-999'},'Result binding mismatch'],[{provenance:'SONNET'},'Result binding mismatch'],[{mode:'SCRIPTED'},'Result binding mismatch'],
  [{observations:[{text:'page'}]},'Result does not meet the evidence setting'],[{history:[]},'Result does not meet the evidence setting'],[{screenshot:'abc'},'Result does not meet the evidence setting'],[{build:'a'.repeat(40)},'Result does not meet the evidence setting'],
  [{counts:{passed:3,failed:0,total:3}},'Result does not meet the evidence setting'],[{evidence:[]},'Result does not meet the evidence setting'],[{verdict:'GREAT'},'Result does not meet the evidence setting'],[{submissions:['/orders']},'Result does not meet the evidence setting']]){
  const r=await send(f.result(job,extra));assert.deepEqual([r.status,r.error],[409,error],JSON.stringify(extra).slice(0,60));
 }
 assert.equal(f.store.data.has(customerJobKey(job.slot)+':result'),false);
 // A result that arrives after the approval changed is stored, but never as a pass.
 f.state.revision=2;const late=await send(f.result(job));assert.equal(late.data.verdict,'INCONCLUSIVE');assert.equal(late.data.reason,'Approval or target changed');
});
test('evidence settings are applied again by Forge',()=>{
 const base={jobId:'j',missionVersion:'m',mode:'BROWSER_AGENT',provenance:'CUSTOMER_MODEL',verdict:'FAILED',integrity:true,counts:{passed:1,failed:1,total:2}};
 const lines={...base,reason:'One check failed.',evidence:['PASSED: See "Welcome" [observation 1] Welcome','FAILED: See "Orders" [observation 2] not found'],steps:['Clicked "Orders"']};
 assert.deepEqual(enforceEvidencePolicy('REDACTED_LINES',lines,{criteria:2}),lines);
 for(const leak of ['Signed in as jo@example.com','Card 4111111111111111','token eyJhbGciOiJIUzI1NiJ9.payload','x'.repeat(301)]){
  assert.throws(()=>enforceEvidencePolicy('REDACTED_LINES',{...lines,evidence:['PASSED: '+leak]}),/evidence setting/,leak);
  if(leak.length<300){assert.throws(()=>enforceEvidencePolicy('REDACTED_LINES',{...lines,steps:[leak]}),/evidence setting/);assert.throws(()=>enforceEvidencePolicy('REDACTED_LINES',{...lines,reason:leak}),/evidence setting/);}
 }
 assert.equal(needsMasking(maskLine('jo@example.com paid 12345678 with eyJhbGciOiJIUzI1NiJ9.payload')),false);
 assert.equal(maskLine('Order 12345 for jo@example.com'),'Order 12345 for [hidden]');
 const full={...lines,evidence:['PASSED: jo@example.com '+'y'.repeat(1500)]};
 assert.deepEqual(enforceEvidencePolicy('FULL',full),full);assert.throws(()=>enforceEvidencePolicy('FULL',{...lines,evidence:['z'.repeat(2001)]}),/evidence setting/);assert.throws(()=>enforceEvidencePolicy('FULL',{...lines,evidence:Array(25).fill('PASSED: x')}),/evidence setting/);
 const bare={...base,reason:'One check failed.',evidence:['PASSED: check 1','FAILED: check 2'],steps:['Clicked a control','Typed into a field']};
 assert.deepEqual(enforceEvidencePolicy('VERDICT_ONLY',bare),{...bare,reason:FIXED_REASONS.FAILED},'the stored reason is written by Forge');
 for(const bad of [{evidence:lines.evidence},{evidence:['PASSED: check 1 Welcome']},{evidence:['PASSED: check 13']},{steps:['Clicked "Orders"']},{reason:'Saw "secret plan" on the page'},{submissions:['/x']}])assert.throws(()=>enforceEvidencePolicy('VERDICT_ONLY',{...bare,...bad},{allowSubmissions:true}),/evidence setting/,JSON.stringify(bad));
 assert.deepEqual(enforceEvidencePolicy('FULL',{...lines,submissions:['/orders']},{allowSubmissions:true}).submissions,['/orders']);
 assert.throws(()=>enforceEvidencePolicy('NOPE',lines),/evidence setting/);
});
test('the job keeps the evidence setting it was approved under: VERDICT_ONLY refuses page text at completion',async()=>{
 const f=site();await f.configure('ONE',{evidencePolicy:'VERDICT_ONLY'});const runner=await f.pair();f.clock.t+=1000;f.state.at=new Date(f.clock.t).toISOString();await f.request('101');
 const job=(await f.signed(runner,{action:'next'})).data.job;assert.equal(job.evidencePolicy,'VERDICT_ONLY');
 assert.equal((await f.signed(runner,{action:'complete',slot:job.slot,token:job.token,result:f.result(job)})).error,'Result does not meet the evidence setting');
 const ok=await f.signed(runner,{action:'complete',slot:job.slot,token:job.token,result:f.result(job,{evidence:['PASSED: check 1','PASSED: check 2'],steps:['Clicked a control'],reason:'All checks passed.'})});
 assert.equal(ok.data.reason,FIXED_REASONS.PASSED);assert.equal(JSON.stringify(f.store.data.get(customerJobKey(job.slot)+':result')).includes('Welcome'),false);
});
test('HOSTED projects are unchanged: the own-runner switch cannot start a hosted run or skip its checks',async()=>{
 // Hosted off, own-runner on, project still HOSTED: the hosted switch still decides.
 const off=site({hostedOn:false});await assert.rejects(off.request('101'),/Browser checks are paused on this site/);assert.equal(off.store.data.has(customerJobKey(1)),false);
 // Hosted on: the hosted request still verifies the target and calls the hosted service.
 const on=site({hostedOn:true});on.store.data.set('hosted-setup-v1:ONE:1',{operation:'CONNECT'});
 const r=await on.request('101');assert.equal(on.calls.verify>0,true);assert.equal(on.calls.remote,1);assert.notEqual(r.location,'OWN_RUNNER');
 const job=on.store.data.get(customerJobKey(1));assert.equal('location' in job,false);assert.equal(job.expiresAt-Date.parse(job.startedAt),900000);
 // The runner trigger offers nothing for it, even to a runner paired with the same project.
 const runner=await on.pair('ONE');assert.deepEqual((await on.signed(runner,{action:'next'})).data,{job:null});
 const token=on.secrets.data.get(customerJobKey(1)).token;
 assert.equal((await on.signed(runner,{action:'authorize',slot:1,token})).error,'Unknown job');
 assert.equal((await on.signed(runner,{action:'complete',slot:1,token,result:on.result(job)})).error,'Unknown job');
 // Switching a project to its own runner after a hosted approval stops hosted authorization too.
 await on.configure();await assert.rejects(on.jobs.authorize({slot:1,token}),/Approval or target changed/);
});
test('the hosted callback handler has no own-runner action',async()=>{
 const f=site();const handler=createCallbackHandler({store:f.store,secrets:f.secrets,customer:f.jobs,now:()=>f.clock.t});
 const r=await handler({method:'POST',headers:{},body:JSON.stringify({action:'next'}),queryParameters:{}}).catch(e=>({statusCode:500,body:String(e)}));
 assert.notEqual(r.statusCode,200);
});
test('every new record is classified for data removal and the runner secret is erased with its record',async()=>{
 const {f,runner,job}=await claimed();await f.signed(runner,{action:'heartbeat',version:'0.1.0'});await f.post({action:'pair',code:'x'.repeat(22)});
 const fresh=[...f.store.data.keys()].filter(k=>/own-runner|:claimed$/.test(k));
 assert.equal(fresh.length>=8,true);for(const k of fresh)assert.equal(classify(k),'CONTENT',k);
 for(const family of ['config','code','id','seen','nonce','pair-fail','pending'])assert.equal(fresh.some(k=>k.startsWith('own-runner-'+family+'-v1:')),true,family);
 const deleted=[];await eraseRecords({records:fresh.map(key=>({key,value:f.store.data.get(key)})),store:{...f.store,deleteSecret:async k=>{deleted.push(k);await f.secrets.delete(k);}},executionDisabled:true,confirm:'ERASE READYCHECK CONTENT',hostedErased:true});
 assert.equal(deleted.includes(ownChainKey('ONE',2)),true);assert.equal(f.secrets.data.has(ownChainKey('ONE',2)),false);assert.equal(fresh.some(k=>f.store.data.has(k)),false);assert.ok(job);
});
test('the panel readiness list describes the runner instead of the hosted connection',()=>{
 const state={status:'APPROVED',issue:{id:'1',status:'QA'},current:{at:new Date().toISOString(),executionMode:'BROWSER_AGENT',mission:{criteria:['See "Welcome"']}},customerAllowance:{executionEnabled:true,remaining:3}};
 const paired=readinessOf({...state,ownRunner:{targetUrl:TARGET,paired:true}},{customer:{state:'OWN_RUNNER'},policy:{qaStatus:'QA'},mode:'BROWSER_AGENT'});
 assert.equal(paired.rows.some(r=>r.status==='blocked'),false);assert.equal(paired.rows.some(r=>r.id==='runner'),false);
 const unpaired=readinessOf({...state,ownRunner:{targetUrl:TARGET,paired:false}},{customer:{state:'OWN_RUNNER'},policy:{qaStatus:'QA'},mode:'BROWSER_AGENT'});
 assert.deepEqual(unpaired.rows.filter(r=>r.status==='blocked').map(r=>r.id),['own-runner']);
});

// ---- Own-runner runs and the site's run allowance ----
// Project ONE runs on its own runner, project TWO on the hosted browser, on one Jira site with `limit` hosted runs.
async function mixed(limit){
 const f=site({hostedOn:true,limit});await f.configure('ONE');const runner=await f.pair('ONE');
 f.store.data.set('hosted-setup-v1:TWO:1',{operation:'CONNECT'});
 f.clock.t+=1000;f.state.at=new Date(f.clock.t).toISOString();
 const own=async id=>{const r=await f.request(id);assert.equal(r.location,'OWN_RUNNER');const n=await f.signed(runner,{action:'next'});assert.equal(n.ok,true,JSON.stringify(n));return n.data.job;};
 return {f,runner,own};
}
test('own-runner runs never count against, use up or free the hosted run allowance',async()=>{
 const {f,own}=await mixed(2);
 const first=await own('101');
 assert.deepEqual([(await f.jobs.allowance()).reserved,(await f.jobs.allowance()).remaining],[0,2]);
 assert.notEqual((await f.request('201')).location,'OWN_RUNNER');
 const second=await own('102');
 await f.request('202');
 assert.deepEqual([(await f.jobs.allowance()).reserved,(await f.jobs.allowance()).remaining],[2,0]);
 // Hosted is refused exactly as before once its own runs are used; nothing is reserved for it.
 await assert.rejects(f.request('203'),/No runs are left on this Jira site/);
 assert.equal(f.store.data.has(customerJobKey(5)),false);
 // Slots stay unique across both kinds, in one append-only history.
 assert.deepEqual([1,2,3,4].map(n=>f.store.data.get(customerJobKey(n)).location??'HOSTED'),['OWN_RUNNER','HOSTED','OWN_RUNNER','HOSTED']);
 assert.deepEqual([first.slot,second.slot],[1,3]);
 // More own-runner runs do not push a hosted job out of the allowance or make room for another one.
 await own('103');await own('104');
 assert.equal((await f.jobs.allowance()).reserved,2);await assert.rejects(f.request('204'),/No runs are left on this Jira site/);
});
test('own-runner request, authorize and complete work when the hosted allowance is zero or used up',async()=>{
 const {f,runner,own}=await mixed(0);
 assert.equal((await f.jobs.allowance()).remaining,0);
 await assert.rejects(f.request('201'),/No runs are left on this Jira site/);
 const job=await own('101');
 const ok=await f.signed(runner,{action:'authorize',slot:job.slot,token:job.token});assert.equal(ok.ok,true,JSON.stringify(ok));
 const done=await f.signed(runner,{action:'complete',slot:job.slot,token:job.token,result:f.result(job)});assert.equal(done.ok,true,JSON.stringify(done));
 assert.equal(f.store.data.get(customerJobKey(job.slot)+':result').verdict,'PASSED');
 assert.equal((await f.jobs.allowance()).reserved,0);
});
test('a hosted job stays inside its allowance however many own-runner jobs came before it',async()=>{
 const {f,own}=await mixed(1);
 await own('101');await own('102');await f.request('201');
 const {jobWithinAllowance}=await import('../src/customer/allowance.mjs');
 const all=[1,2,3].map(n=>f.store.data.get(customerJobKey(n))),hosted=all.filter(j=>j.location!=='OWN_RUNNER');
 assert.equal(hosted.length,1);assert.equal(jobWithinAllowance({period:'UTC_MONTH',limit:1},hosted,hosted[0]),true);
 // The hosted authorize path still passes: two earlier own-runner jobs do not push it past a limit of one.
 const token=f.secrets.data.get(customerJobKey(3)).token;
 assert.equal((await f.jobs.authorize({slot:3,token})).authorized,true);
});
test('own-runner daily guard: 200 reservations per project per UTC day',async()=>{
 const {f,own}=await mixed(0);
 const day=new Date(f.clock.t).toISOString();
 const seed=(from,count,projectKey,startedAt)=>{for(let n=from;n<from+count;n++)f.store.data.set(customerJobKey(n),{id:'seed-'+n,jobKind:'CUSTOMER',location:'OWN_RUNNER',slot:n,issueId:'9'+n,projectKey,mission:{version:'x',criteria:['a']},approval:{revision:1},mode:'BROWSER_AGENT',deployment:{url:TARGET,targetType:'RUNNER_ATTESTED'},ownRunner:{},startedAt,expiresAt:0});};
 // Another project's runs and yesterday's runs do not count.
 seed(1,200,'TWO',day);seed(201,200,'ONE',new Date(f.clock.t-86400000).toISOString());
 const job=await own('101');assert.equal(job.slot,401);
 seed(402,199,'ONE',day); // 200 today for ONE, including the one above
 await assert.rejects(f.request('102'),/Daily limit for your own runner reached\. Nothing was started\./);
 assert.equal(f.store.data.has(customerJobKey(601)),false);
 f.clock.t+=86400000;f.state.at=new Date(f.clock.t).toISOString();
 assert.equal((await f.request('102')).location,'OWN_RUNNER');
 assert.equal((await f.jobs.allowance()).reserved,0);
});
test('the ticket panel shows no run-allowance wording for an own-runner project',async()=>{
 const {readFile}=await import('node:fs/promises');
 const main=await readFile(new URL('../src/main.js',import.meta.url),'utf8'),backend=await readFile(new URL('../src/review/backend.js',import.meta.url),'utf8');
 assert.match(main,/const allowanceLine=own\?'':allowanceLineOf\(/);
 assert.match(main,/!own&&testedBuildRef\?`[\s\S]*?`:own\?'':`<p class="muted">This uses 1 of your /);
 // Whether a run can start on an own-runner project depends on pairing, not on runs left.
 assert.match(backend,/customerExecutionAvailable=!data\.serviceUnavailable&&\(data\.ownRunner\?data\.ownRunner\.paired===true:customerEnabled\(\)&&data\.customerAllowance\.remaining>0/);
});
test('revoking the runner ends its unfinished run at once, and the same checks can be run on a newly paired runner',async()=>{
 const {f}=await claimed();
 assert.equal((await f.jobs.status('101'))[0].status,'RUNNING');
 await assert.rejects(f.request('101'),/still in progress/);
 await f.admins.revoke('ONE','admin');
 assert.equal((await f.jobs.status('101'))[0].status,'INCONCLUSIVE','the ticket does not stay "running" for a runner that can never report');
 await assert.rejects(f.request('101'),/No runner is paired/);
 await f.pair();
 const again=await f.request('101');assert.equal(again.status,'QUEUED');
 const all=await f.jobs.status('101');assert.equal(all.length,2);assert.equal(all[0].status,'INCONCLUSIVE');assert.equal(all[1].status,'RUNNING');
});
test('a run still waiting when its runner is revoked does not block a new run on the next runner, and the new runner cannot pick the old run up',async()=>{
 const f=site();await f.configure();await f.pair();f.clock.t+=1000;f.state.at=new Date(f.clock.t).toISOString();
 await f.request('101');
 await f.admins.revoke('ONE','admin');
 const fresh=await f.pair();
 const again=await f.request('101');assert.equal(again.status,'QUEUED');
 const next=await f.signed(fresh,{action:'next'});assert.equal(next.data.job.id,again.id,'the new runner gets the new run, not the revoked one');
 const all=await f.jobs.status('101');assert.deepEqual(all.map(j=>j.status),['INCONCLUSIVE','RUNNING']);assert.equal(all[0].stopped,'RUNNER_REVOKED');
});

test('public own-runner phase follows the authenticated claim and disappears on completion or expiry',async()=>{
 const f=site({hostedOn:false});await f.configure();const runner=await f.pair();f.clock.t+=1000;f.state.at=new Date(f.clock.t).toISOString();
 await f.request('101');
 let status=(await f.jobs.status('101'))[0];assert.equal(status.status,'RUNNING');assert.equal(status.executionPhase,'QUEUED');assert.equal(status.claimedAt,null);
 const job=(await f.signed(runner,{action:'next'})).data.job;
 status=(await f.jobs.status('101'))[0];assert.equal(status.executionPhase,'EXECUTING');assert.equal(status.claimedAt,new Date(f.clock.t).toISOString());
 assert.equal((await f.signed(runner,{action:'complete',slot:job.slot,token:job.token,result:f.result(job)})).ok,true);
 status=(await f.jobs.status('101'))[0];assert.equal(status.status,'COMPLETED');assert.equal(status.executionPhase,undefined);
 await f.request('101');f.clock.t+=1800001;
 status=(await f.jobs.status('101')).at(-1);assert.equal(status.status,'INCONCLUSIVE');assert.equal(status.executionPhase,undefined);
 assert.equal((await f.jobs.allowance()).reserved,0);assert.deepEqual(f.calls,{remote:0,verify:0});
});

test('new private targets default to verdicts and existing choices survive a mode switch',async()=>{
 const {admins,configure}=site();
 const save=()=>admins.saveConfig('ONE',{executionMode:'OWN_RUNNER',targetUrl:TARGET},'admin');
 assert.equal((await save()).evidencePolicy,'VERDICT_ONLY');
 await configure('ONE',{evidencePolicy:'FULL'});
 await admins.saveConfig('ONE',{executionMode:'HOSTED'},'admin');
 assert.equal((await save()).evidencePolicy,'FULL');
});
