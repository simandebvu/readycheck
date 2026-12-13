import test from 'node:test';
import assert from 'node:assert/strict';
import {setupSteps,setupSummary,isSetUp,ownRunnerSaved} from '../src/dashboard/setup-steps.mjs';
import {onboardingState,onboardingHtml} from '../src/review/onboarding.mjs';

const NOW=Date.parse('2026-01-01T12:00:00Z');
const hosted=(over={})=>({config:{defaultPreviewUrl:'https://my-app.vercel.app/x'},hostedSetup:{state:'CONNECTED_PAUSED'},testAccount:null,ownRunner:{available:true,config:{executionMode:'HOSTED'},runner:null},rows:[],...over});
const own=(runner,over={})=>({config:{},hostedSetup:{state:'NOT_CONNECTED'},ownRunner:{available:true,config:{executionMode:'OWN_RUNNER',targetUrl:'https://staging.example.internal/'},runner},rows:[],...over});
const by=(b,k)=>setupSteps(b,NOW).find(s=>s.key===k);

test('always five steps in a fixed order',()=>{
 assert.deepEqual(setupSteps({},NOW).map(s=>s.key),['preview','signin','location','status','ticket']);
 assert.equal(setupSteps(null,NOW).length,5);
});
test('preview step',()=>{
 assert.deepEqual([by(hosted(),'preview').state,by(hosted(),'preview').status],['done','my-app.vercel.app']);
 const todo=by(hosted({config:{}}),'preview');
 assert.equal(todo.state,'todo');assert.equal(todo.action,'Enter the address of the site to check.');
 assert.deepEqual([by(own(null),'preview').state,by(own(null),'preview').status],['done','staging.example.internal']);
 assert.equal(by(own(null,{ownRunner:{available:true,config:{executionMode:'OWN_RUNNER',targetUrl:''},runner:null}}),'preview').state,'todo');
});
test('sign-in step',()=>{
 assert.deepEqual([by(own(null),'signin').state,by(own(null),'signin').status],['optional','Not verified by Jira. If sign-in is required, validate a local session and run a signed-in assertion.']);
 assert.equal(by(hosted({testAccount:{usernameMasked:'q•••@x',hasTotp:true}}),'signin').status,'Test account q•••@x · password · authenticator key');
 assert.equal(by(hosted({testAccount:{usernameMasked:'q•••@x',hasTotp:false}}),'signin').status,'Test account q•••@x · password · no authenticator key');
 const link=by(hosted({config:{defaultPreviewUrl:'https://a.vercel.app',signInPath:'/login'}}),'signin');
 assert.deepEqual([link.state,link.status],['done','Sign-in link /login']);
 const none=by(hosted(),'signin');
 assert.equal(none.state,'optional');assert.match(none.status,/^Not set\. Only needed if the site asks visitors to sign in\.$/);
});
test('where checks run, hosted',()=>{
 assert.equal(by(hosted(),'location').state,'done');
 const changed=by(hosted({hostedSetup:{state:'PREVIEW_CHANGED'}}),'location');
 assert.equal(changed.state,'attention');assert.match(changed.action,/Connect again: the preview address changed/);
 const unknown=by(hosted({hostedSetup:{state:'SETUP_UNCONFIRMED'}}),'location');
 assert.equal(unknown.state,'attention');assert.equal(unknown.action,'Recheck status');assert.deepEqual(unknown.go,{focus:'recheck-service'});
 for(const state of ['NOT_CONNECTED','UNAVAILABLE']){const s=by(hosted({hostedSetup:{state}}),'location');assert.equal(s.state,'todo');assert.equal(s.action,'Connect ReadyCheck’s browser');assert.deepEqual(s.go,{focus:'connect-hosted'});}
});
test('where checks run, own runner',()=>{
 const recent=new Date(NOW-60000).toISOString();
 const ok=by(own({state:'PAIRED',lastSeen:recent,version:'0.1.0'}),'location');
 assert.deepEqual([ok.state,ok.status],['done','Runner connected · v0.1.0']);
 assert.equal(by(own({state:'PAIRED',lastSeen:recent,version:'v0.1.0'}),'location').status,'Runner connected · v0.1.0');
 const old=by(own({state:'PAIRED',lastSeen:new Date(NOW-7*60000).toISOString()}),'location');
 assert.equal(old.state,'attention');assert.equal(old.status,'Runner paired · currently offline');
 assert.equal(by(own({state:'PAIRED',lastSeen:null}),'location').state,'attention');
 for(const runner of [null,{state:'NOT_PAIRED'},{state:'CODE_PENDING'}]){const s=by(own(runner),'location');assert.equal(s.state,'todo');assert.equal(s.action,'Pair a runner');}
});
test('first check step',()=>{
 const done=by(hosted({rows:[{key:'A-1',bucket:'NOT_STARTED'},{key:'A-2',bucket:'VERIFIED_PASSED',latestSummary:{x:1}},{key:'A-3',bucket:'FAILED',latestVerdict:'FAILED'}]}),'ticket');
 assert.deepEqual([done.state,done.status],['done','2 tickets have results']);
 assert.equal(by(hosted({rows:[{key:'A-2',latestVerdict:'PASSED'}]}),'ticket').status,'1 ticket has a result');
 const approved=by(hosted({rows:[{key:'A-1',bucket:'AWAITING_APPROVAL'},{key:'KEY-1',bucket:'APPROVED_PENDING_CHECK'}]}),'ticket');
 assert.equal(approved.state,'todo');assert.equal(approved.action,'Open KEY-1 and run its approved checks');
 assert.equal(by(hosted({rows:[{key:'A-1',bucket:'NOT_STARTED'}]}),'ticket').action,'Open a ticket and write its checks');
 assert.equal(by(hosted(),'ticket').action,'Open a ticket and write its checks');
});
test('summary counts optional as done',()=>{
 assert.deepEqual(setupSummary(setupSteps({},NOW)),{done:2,total:5,complete:false});
 const all=setupSteps(hosted({rows:[{key:'A-1',latestVerdict:'PASSED'}]}),NOW);
 assert.deepEqual(setupSummary(all),{done:5,total:5,complete:true});
 assert.deepEqual(setupSummary([{state:'attention'},{state:'optional'},{state:'todo'},{state:'done'}]),{done:2,total:4,complete:false});
 assert.equal(setupSteps(hosted(),NOW).every(s=>!/—|–/.test(s.status+s.action)),true);
});
test('an own-runner project with a saved site and no preview is set up',()=>{
 const b=own(null);
 assert.equal(b.config.defaultPreviewUrl,undefined);
 assert.equal(ownRunnerSaved(b),true);assert.equal(isSetUp(b),true);
 // The checklist shows, with the site and sign-in done and pairing as the step left.
 assert.deepEqual(setupSteps(b,NOW).map(s=>[s.key,s.state]),[['preview','done'],['signin','optional'],['location','todo'],['status','done'],['ticket','todo']]);
 assert.deepEqual(by(b,'location').go,{focus:'pair-own-runner'});
 assert.deepEqual(setupSummary(setupSteps(b,NOW)),{done:3,total:5,complete:false});
 // Not set up: nothing saved, own runner chosen without an address, own runner switched off, or hosted mode without a preview.
 assert.equal(isSetUp({}),false);assert.equal(isSetUp(null),false);
 assert.equal(isSetUp(own(null,{ownRunner:{available:true,config:{executionMode:'OWN_RUNNER',targetUrl:''},runner:null}})),false);
 assert.equal(isSetUp(own(null,{ownRunner:{available:false,config:{executionMode:'OWN_RUNNER',targetUrl:'https://staging.example.internal/'},runner:null}})),false);
 assert.equal(isSetUp(hosted({config:{}})),false);
 assert.equal(isSetUp(hosted()),true);assert.equal(ownRunnerSaved(hosted()),false);
 // The own-runner address step points at its own field, not the preview field.
 assert.deepEqual(by(own(null,{ownRunner:{available:true,config:{executionMode:'OWN_RUNNER',targetUrl:''},runner:null}}),'preview').go,{focus:'own-target'});
});
test('the card for an own-runner project never talks about connecting ReadyCheck’s browser',()=>{
 const unpaired=own(null,{permissions:{canConfigure:true}}),state=onboardingState(unpaired);
 assert.deepEqual([state.ownRunner,state.needsConnect,state.title,state.connection[0]],[true,false,'Pair your runner to finish setup','Runner not paired']);
 const html=onboardingHtml(unpaired);
 assert.doesNotMatch(html,/connect-hosted|not connected|cfg-preview/);assert.match(html,/id="start-setup"/);
 const paired=own({state:'PAIRED',lastSeen:new Date(NOW).toISOString()},{rows:[{key:'A-1',criteriaCount:2}]});
 assert.deepEqual([onboardingState(paired).title,onboardingState(paired).folded],['Ready to review tickets',true]);
});
test('actions lead somewhere: a control under Setup or the named ticket',()=>{
 assert.deepEqual(by(hosted({config:{}}),'preview').go,{focus:'cfg-preview'});
 assert.deepEqual(by(hosted(),'signin').go,{focus:'ta-login'});
 assert.equal(by(hosted({config:{}}),'signin').action,'','a test account needs a saved preview first');
 assert.deepEqual(by(hosted({hostedSetup:{state:'PREVIEW_CHANGED'}}),'location').go,{focus:'connect-hosted'});
 assert.deepEqual(by(hosted({rows:[{key:'KEY-1',bucket:'NEEDS_BROWSER'}]}),'ticket').go,{issue:'KEY-1'});
 assert.equal(by(hosted(),'ticket').go,null);
 for(const s of setupSteps(hosted({rows:[{key:'A-1',latestVerdict:'PASSED'}]}),NOW).filter(s=>s.state==='done'))assert.equal(s.go,null,s.key+' is done');
});
test('the card title and steps follow the checklist',()=>{
 const board=state=>({config:{defaultPreviewUrl:'https://example.vercel.app/'},hostedSetup:{state},rows:[]});
 assert.equal(onboardingState(board('NOT_CONNECTED')).title,'Connect the browser to finish setup');
 assert.equal(onboardingState(board('PREVIEW_CHANGED')).title,'Connect the browser to finish setup');
 assert.equal(onboardingState(board('CONNECTED_PAUSED')).title,'Ready to review tickets');
 assert.equal(onboardingState({}).title,'Get started with ReadyCheck');
 const titles=[...onboardingHtml(board('NOT_CONNECTED')).matchAll(/<li><strong>([^<]+)<\/strong>/g)].map(m=>m[1]);
 assert.deepEqual(titles,setupSteps(board('NOT_CONNECTED'),NOW).map(s=>s.title));
 assert.deepEqual(titles,['Preview site','Sign-in','Where checks run','Ticket status','First check']);
});
test('"Test connection" says one of three things from the runner record, and re-reads it from the server',async()=>{
 const {runnerConnection}=await import('../src/dashboard/setup-steps.mjs'),{readFile}=await import('node:fs/promises');
 const now=Date.parse('2026-12-08T12:00:00Z'),at=ms=>new Date(now-ms).toISOString();
 assert.deepEqual(runnerConnection({state:'PAIRED',lastSeen:at(12000),version:'v1.4.0'},now),{ok:true,text:'Runner connected. Last seen 12 s ago, version 1.4.0.'});
 assert.deepEqual(runnerConnection({state:'PAIRED',lastSeen:at(0),version:null},now),{ok:true,text:'Runner connected. Last seen 0 s ago.'});
 assert.deepEqual(runnerConnection({state:'PAIRED',lastSeen:at(120000),version:'2'},now),{ok:true,text:'Runner connected. Last seen 120 s ago, version 2.'});
 assert.deepEqual(runnerConnection({state:'PAIRED',lastSeen:at(7*60000+5000),version:'2'},now),{ok:false,text:'Runner paired but not seen for 7 min. Start it.'});
 assert.deepEqual(runnerConnection({state:'PAIRED',lastSeen:null,version:null},now),{ok:false,text:'Runner paired but not seen yet. Start it.'});
 for(const runner of [null,undefined,{state:'NOT_PAIRED'},{state:'CODE_PENDING',expiresAt:at(-1000)}])assert.deepEqual(runnerConnection(runner,now),{ok:false,text:'No runner paired.'});
 // The version is text the runner reported: only plain version characters are shown.
 assert.equal(runnerConnection({state:'PAIRED',lastSeen:at(1000),version:'<b>1.0</b> x'},now).text,'Runner connected. Last seen 1 s ago, version b1.0bx.');
 // A clock that is behind never shows a negative time.
 assert.equal(runnerConnection({state:'PAIRED',lastSeen:at(-5000)},now).text,'Runner connected. Last seen 0 s ago.');
 const app=await readFile(new URL('../src/dashboard/app.js',import.meta.url),'utf8'),backend=await readFile(new URL('../src/dashboard/backend.js',import.meta.url),'utf8');
 assert.match(app,/id="test-own-runner"[^>]*>Test connection<\/button>/);
 const handler=app.slice(app.indexOf("const testOwn=document.getElementById('test-own-runner')"),app.indexOf("const revokeOwn="));
 assert.match(handler,/await call\('ownRunnerStatus'\)/);assert.match(handler,/runnerConnection\(r\.runner,Date\.parse\(r\.checkedAt\)\)/);
 const resolver=backend.slice(backend.indexOf("resolver.define('dashboard.ownRunnerStatus'"),backend.indexOf("resolver.define('dashboard.revokeOwnRunner'"));
 assert.match(resolver,/permissions\(projectKey,actor\)\)\.canConfigure!==true\)throw/);assert.match(resolver,/ownRunnerView\(projectKey\)/);
 assert.doesNotMatch(resolver,/Secret|fetch|invokeRemote|\.set\(|\.delete\(|create/);assert.doesNotMatch(backend,/getSecret/);
});
