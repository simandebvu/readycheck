import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {setupSteps,setupSummary,statusMatch,qaStatusOf} from '../src/dashboard/setup-steps.mjs';
import {createDashboardService,statusNames} from '../src/dashboard/service.mjs';
import {createProjectConfigService} from '../src/review/project-config.mjs';
const NOW=Date.parse('2026-01-01T12:00:00Z'),preview='https://test.vercel.app/';
const hosted=(over={})=>({config:{defaultPreviewUrl:preview,qaStatus:'Ready for QA'},hostedSetup:{state:'CONNECTED_PAUSED'},testAccount:null,ownRunner:{available:true,config:{executionMode:'HOSTED'},runner:null},rows:[{key:'A-1',latestVerdict:'PASSED'}],...over});
const own=(over={})=>({config:{qaStatus:'Ready for QA'},hostedSetup:{state:'NOT_CONNECTED'},ownRunner:{available:true,config:{executionMode:'OWN_RUNNER',targetUrl:'https://staging.example.internal/'},runner:{state:'PAIRED',lastSeen:new Date(NOW).toISOString()}},rows:[{key:'A-1',latestVerdict:'PASSED'}],...over});
const status=b=>setupSteps(b,NOW).find(s=>s.key==='status');
test('the ticket status step: done, needs attention, or not known',()=>{
 const done=status(hosted({statuses:['To Do','Ready for QA','Done']}));
 assert.deepEqual(done,{key:'status',title:'Ticket status',state:'done',status:'Runs start from tickets in "Ready for QA".',action:'',go:null});
 const missing=status(hosted({statuses:['Waiting for support','Resolved']}));
 assert.deepEqual(missing,{key:'status',title:'Ticket status',state:'attention',status:'This project has no status called "Ready for QA".',action:'Choose a status',go:{focus:'cfg-qa'}});
 // The comparison is the one a run makes: exact, case and all.
 assert.equal(status(hosted({statuses:['ready for qa','Ready for QA ']})).state,'attention');
 // Not known (the list could not be read): the saved name, no warning.
 for(const statuses of [null,undefined,'Ready for QA',{}]){const s=status(hosted({statuses}));assert.deepEqual([s.state,s.status,s.action,s.go],['done','Runs start from tickets in "Ready for QA".','',null]);}
 assert.equal(status({}).status,'Runs start from tickets in "Ready for QA".');
 assert.equal(status(hosted({config:{defaultPreviewUrl:preview,qaStatus:'In QA'},statuses:['In QA']})).status,'Runs start from tickets in "In QA".');
 // The rule applies on your own runner too.
 assert.equal(status(own({statuses:['Ready for QA']})).state,'done');assert.deepEqual(status(own({statuses:['Open']})).go,{focus:'cfg-qa'});
 // It sits just before "First check".
 assert.deepEqual(setupSteps(hosted(),NOW).map(s=>s.key).slice(-2),['status','ticket']);
 assert.deepEqual([statusMatch(['A'],'A'),statusMatch(['A'],'a'),statusMatch([],'A'),statusMatch(null,'A'),qaStatusOf({}),qaStatusOf({config:{qaStatus:'X'}})],[true,false,false,null,'Ready for QA','X']);
});
test('the summary counts the ticket status step',()=>{
 assert.deepEqual(setupSummary(setupSteps(hosted({statuses:['Ready for QA']}),NOW)),{done:5,total:5,complete:true});
 assert.deepEqual(setupSummary(setupSteps(hosted({statuses:null}),NOW)),{done:5,total:5,complete:true});
 assert.deepEqual(setupSummary(setupSteps(hosted({statuses:['Resolved']}),NOW)),{done:4,total:5,complete:false});
 assert.deepEqual(setupSummary(setupSteps(own({statuses:['Resolved']}),NOW)),{done:4,total:5,complete:false});
});
test('status names: each once, in order, at most 50, none over 80 characters',()=>{
 assert.deepEqual(statusNames([{name:'Task',statuses:[{name:'To Do'},{name:'Ready for QA'}]},{name:'Bug',statuses:[{name:'Ready for QA'},{name:'Done'},{name:'To Do'}]}]),['To Do','Ready for QA','Done']);
 // Case is kept apart: a run compares names exactly.
 assert.deepEqual(statusNames([{statuses:[{name:'Done'},{name:'done'}]}]),['Done','done']);
 const many=statusNames([{statuses:Array.from({length:70},(_,i)=>({name:'S'+i}))}]);
 assert.equal(many.length,50);assert.deepEqual([many[0],many[49]],['S0','S49']);
 assert.deepEqual(statusNames([{statuses:[{name:'a'.repeat(81)},{name:'b'.repeat(80)},{name:''},{name:' Open '},{name:7},null,{}]},null,{statuses:'x'}]),['b'.repeat(80)]);
 for(const bad of [null,undefined,{},'x',[],[{statuses:[]}],{errorMessages:['No project']}])assert.equal(statusNames(bad),null);
 assert.deepEqual(statusNames([{statuses:[{name:'<img src=x onerror=alert(1)>'}]}]),['<img src=x onerror=alert(1)>']);
});
const service=(listProjectStatuses,config={qaStatus:'Ready for QA'})=>createDashboardService({listProjectIssues:async()=>[],...(listProjectStatuses?{listProjectStatuses}:{}),review:{},instantChecks:{},executionStatus:async()=>({jobs:[]}),projectConfig:{get:async()=>config},staleStore:{},clock:()=>'2026-12-09T00:00:00.000Z'});
test('the board carries the status names and whether the saved one is among them',async()=>{
 const body=[{statuses:[{name:'Open'},{name:'Ready for QA'}]},{statuses:[{name:'Open'}]}];let asked;
 const yes=await service(async k=>{asked=k;return body;}).loadBoard('app');
 assert.equal(asked,'APP');assert.deepEqual([yes.statuses,yes.qaStatusInProject],[['Open','Ready for QA'],true]);
 const no=await service(async()=>body,{qaStatus:'ready for qa'}).loadBoard('APP');
 assert.deepEqual([no.statuses,no.qaStatusInProject],[['Open','Ready for QA'],false]);
});
test('a failed status read gives null and never stops the board',async()=>{
 for(const failing of [async()=>{throw Error('Jira project statuses could not be read (403).');},()=>{throw Error('sync');},async()=>({errorMessages:['x']}),async()=>[]]){
  const board=await service(failing).loadBoard('APP');
  assert.deepEqual([board.statuses,board.qaStatusInProject,board.projectKey,board.counts.total],[null,null,'APP',0]);
 }
 // A caller that does not read statuses (the MCP summary) gets the board as before.
 const plain=await service(null).loadBoard('APP');assert.equal('statuses' in plain,false);assert.equal('qaStatusInProject' in plain,false);
});
test('the QA status can be saved on its own: same admin check and validation, nothing else changes',async()=>{
 const data=new Map(),store={get:async k=>data.get(k)??null,set:async(k,v)=>{data.set(k,v);},delete:async k=>{data.delete(k);},deleteSecret:async()=>{}};
 const svc=createProjectConfigService({store,canAdminister:async(k,actor)=>actor==='admin'});
 await svc.save('ONE',{defaultPreviewUrl:preview,repository:'org/repo',vercelProject:'my-app',vercelTeam:'team',qaStatus:'In QA',signInPath:'/login'},'admin');
 data.set('project-test-account-v1:ONE',{usernameMasked:'t***'});data.set('site-token-v1:ONE',{token:'rc1_'+'a'.repeat(22)});
 const saved=await svc.saveQaStatus('ONE',' Waiting for support ','admin');
 assert.equal(saved.qaStatus,'Waiting for support');assert.equal('testAccountRemoved' in saved,false);assert.equal('siteTokenRemoved' in saved,false);
 const {updatedAt,...rest}=await svc.get('ONE');
 assert.deepEqual(rest,{projectKey:'ONE',repository:'org/repo',vercelProject:'my-app',vercelTeam:'team',qaStatus:'Waiting for support',defaultPreviewUrl:preview,signInPath:'/login',updatedBy:'admin'});
 assert.deepEqual(data.get('project-test-account-v1:ONE'),{usernameMasked:'t***'});assert.equal(data.get('site-token-v1:ONE').token,'rc1_'+'a'.repeat(22));
 await assert.rejects(svc.saveQaStatus('ONE','Resolved','viewer'),/Jira administrator permission/);await assert.rejects(svc.saveQaStatus('ONE','Resolved',''),/Sign in to Jira/);
 await assert.rejects(svc.saveQaStatus('bad key','Resolved','admin'),/Invalid Jira project key/);
 for(const bad of [undefined,null,7,{},['Resolved'],'','   '])await assert.rejects(svc.saveQaStatus('ONE',bad,'admin'),/Choose a ticket status/);
 await assert.rejects(svc.saveQaStatus('ONE','x'.repeat(81),'admin'),/QA status name is too long/);
 assert.equal((await svc.get('ONE')).qaStatus,'Waiting for support');
 // A project with nothing saved yet: only the status is set.
 const fresh=await svc.saveQaStatus('TWO','Resolved','admin');
 assert.deepEqual([fresh.qaStatus,fresh.defaultPreviewUrl,fresh.signInPath,fresh.repository],['Resolved','','','']);
});
test('Setup has its own block for the ticket status, outside "More options", for both run locations',async()=>{
 const app=await readFile(new URL('../src/dashboard/app.js',import.meta.url),'utf8'),backend=await readFile(new URL('../src/dashboard/backend.js',import.meta.url),'utf8');
 assert.match(app,/<h3 id="rc-status-h">Ticket status for QA<\/h3>/);
 assert.match(app,/Checks can run when a ticket is in this status\. ReadyCheck never changes a ticket’s status\./);
 assert.match(app,/<select id="cfg-qa"/);assert.match(app,/<input id="cfg-qa" type="text" maxlength="80"/);assert.match(app,/\(not in this project\)/);
 assert.match(app,/id="save-qa-status"[^>]*>Save status<\/button>/);assert.match(app,/call\('saveQaStatus',\{qaStatus:value\}\)/);assert.match(app,/statusNote=\{ok:true,text:'Saved\.'\}/);
 // Every option value and label is escaped: status names come from Jira.
 assert.match(app,/<option value="\$\{esc\(v\)\}" \$\{v===shownQa\?'selected':''\}>\$\{esc\(t\)\}<\/option>/);assert.match(app,/value="\$\{esc\(shownQa\)\}"/);
 // After the sign-in block and before "More options", which no longer holds it.
 const form=app.slice(app.indexOf('const formHtml='),app.indexOf('app.innerHTML=`'));
 const at=s=>form.indexOf(s);assert.ok(at('signInHtml()')>0&&at('signInHtml()')<at('${statusHtml()}')&&at('${statusHtml()}')<at('<summary>More options</summary>'));
 assert.doesNotMatch(form.slice(at('<summary>More options</summary>')),/cfg-qa/);
 // Shown for your own runner too, where the rest of the preview form is hidden.
 assert.match(form,/ownMode==='OWN_RUNNER'\?\(primary\?'':statusHtml\(\)\):/);
 // "Save preview" still sends the status with the other settings.
 assert.match(app,/qaStatus:document\.getElementById\('cfg-qa'\)\.value/);
 // The server: a narrow save, and a status read as the person viewing, within the scopes the app already has.
 assert.match(backend,/resolver\.define\('dashboard\.saveQaStatus'[\s\S]{0,200}projectConfig\.saveQaStatus\(projectKey,payload\?\.qaStatus,actor\)/);
 assert.match(backend,/asUser\(\)\.requestJira\(route`\/rest\/api\/3\/project\/\$\{projectKey\}\/statuses`,\{method:'GET'/);
 assert.doesNotMatch(backend,/getSecret/);assert.doesNotMatch(app,/style="/);
 const admission=await readFile(new URL('../src/customer/admission.mjs',import.meta.url),'utf8');
 assert.equal(admission.split('s.issue.status!==cfg.qaStatus').length-1,4,'hosted and own-runner runs both compare the status exactly');
});
