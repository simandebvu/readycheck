import test from 'node:test';
import assert from 'node:assert/strict';
import {onboardingState,onboardingHtml,connectionText} from '../src/review/onboarding.mjs';
import {createProjectConfigService} from '../src/review/project-config.mjs';

test('fresh install needs no private connection to prepare reviews and never implies runnable',()=>{
 const state=onboardingState({});
 assert.equal(state.reviewReady,false);
 assert.equal(state.canConfigure,false);
 assert.equal(state.executionEnabled,false);
 assert.equal(state.approvalRequired,true);
 assert.match(onboardingHtml({}),/Create a ticket/);
});
test('saved preview is review setup, never an execution entitlement',()=>{
 const state=onboardingState({config:{defaultPreviewUrl:'https://example.vercel.app/'},execution:{enabled:true},permissions:{canConfigure:true}});
 assert.equal(state.reviewReady,true);
 assert.equal(state.executionEnabled,false);
 assert.equal(state.approvalRequired,true);
});
test('invalid previews and permission uncertainty fail closed',()=>{
 for(const url of ['http://localhost','https://user:secret@example.vercel.app/','https://example.com/']){
  assert.equal(onboardingState({config:{defaultPreviewUrl:url}}).reviewReady,false);
 }
 assert.equal(onboardingState({permissions:{canConfigure:'true'}}).canConfigure,false);
});
test('customer strings are escaped and non-admin setup action is absent',()=>{
 const html=onboardingHtml({rows:[{key:'<img onerror=alert(1)>'}]});
 assert.doesNotMatch(html,/<img|id="start-setup"/);
 assert.match(html,/&lt;img/);
});
test('setup saves only project mapping, preserving approvals, ledger and existing project settings elsewhere',async()=>{
 const records=new Map([['money-ledger',{reservedCents:475}],['review:10000',{revision:3,status:'APPROVED'}],['project-config-v1:OTHER',{defaultPreviewUrl:'https://other.vercel.app/'}]]);
 const before=[...records.entries()];
 const writes=[];
 const svc=createProjectConfigService({store:{get:async k=>records.get(k),set:async(k,v)=>{writes.push(k);records.set(k,v);}},canAdminister:async()=>true});
 await svc.save('APP',{defaultPreviewUrl:'https://app.vercel.app/',enabled:true,budgetCents:1500,approved:true},'admin');
 assert.deepEqual(writes,['project-config-v1:APP']);
 for(const [key,value] of before)assert.deepEqual(records.get(key),value);
 const saved=await svc.get('APP');
 for(const key of ['enabled','budgetCents','approved'])assert.equal(key in saved,false);
});
test('settings permission display fails closed and writes recheck revoked permission',async()=>{
 let allowed=true,writes=0;
 const svc=createProjectConfigService({store:{set:async()=>writes++},canAdminister:async()=>allowed});
 assert.deepEqual(await svc.permissions('APP','admin'),{canConfigure:true});
 allowed=false;
 assert.deepEqual(await svc.permissions('APP','admin'),{canConfigure:false});
 await assert.rejects(svc.save('APP',{defaultPreviewUrl:'https://app.vercel.app/'},'admin'));
 assert.equal(writes,0);
 const failing=createProjectConfigService({store:{},canAdminister:async()=>{throw Error('permission lookup unavailable');}});
 assert.deepEqual(await failing.permissions('APP','admin'),{canConfigure:false});
});
test('Forge installation scoped stores do not share project setup',async()=>{
 const make=()=>{const data=new Map();return createProjectConfigService({store:{get:async k=>data.get(k),set:async(k,v)=>data.set(k,v)},canAdminister:async()=>true});};
 const a=make(),b=make();
 await a.save('APP',{defaultPreviewUrl:'https://a.vercel.app/'},'admin');
 assert.equal((await b.get('APP')).defaultPreviewUrl,'');
});

test('the connection pill and sentence come from the real hosted state, never a fixed "paused"',()=>{
 const board=state=>({config:{defaultPreviewUrl:'https://example.vercel.app/'},permissions:{canConfigure:true},hostedSetup:{state},rows:[{key:'APP-1',criteriaCount:2}]});
 assert.deepEqual(onboardingState(board('CONNECTED_PAUSED')).connection,['ReadyCheck’s browser connected','pass']);
 assert.deepEqual(onboardingState(board('NOT_CONNECTED')).connection,['ReadyCheck’s browser not connected','warn']);
 assert.equal(onboardingState({}).hostedState,'UNAVAILABLE');
 for(const state of ['CONNECTED_PAUSED','NOT_CONNECTED','DISCONNECTED','PREVIEW_CHANGED','REVOKED','SETUP_UNCONFIRMED']){
  assert.doesNotMatch(onboardingHtml(board(state)),/Browser checks are paused/,state);
  assert.doesNotMatch(connectionText(board(state)),/paused/,state);
 }
 assert.match(connectionText(board('CONNECTED_PAUSED')),/connected to ReadyCheck’s browser/);
 for(const state of ['CONNECTED_PAUSED','NOT_CONNECTED','DISCONNECTED','PREVIEW_CHANGED','REVOKED','SETUP_UNCONFIRMED','UNAVAILABLE'])assert.doesNotMatch(connectionText(board(state))+onboardingHtml(board(state)),/[Bb]rowser service|hosted browser|—/,state);
 assert.match(connectionText(board('SOMETHING_NEW')),/unexpected state/);
});
test('the card folds under Setup only when a preview is saved, a ticket has checks and the connection needs nothing',()=>{
 const board=(state,rows,url='https://example.vercel.app/')=>({config:{defaultPreviewUrl:url},hostedSetup:{state},rows});
 const withChecks=[{key:'A-1',criteriaCount:0},{key:'A-2',criteriaCount:3}],none=[{key:'A-1',criteriaCount:0}];
 assert.equal(onboardingState(board('CONNECTED_PAUSED',withChecks)).folded,true);
 assert.equal(onboardingState(board('UNAVAILABLE',withChecks)).folded,true);
 assert.equal(onboardingState(board('CONNECTED_PAUSED',none)).folded,false);
 assert.equal(onboardingState(board('NOT_CONNECTED',withChecks)).folded,false,'the Connect button stays in view');
 assert.equal(onboardingState(board('CONNECTED_PAUSED',withChecks,'')).folded,false);
 assert.equal(onboardingState({}).folded,false);
});
test('the first-time card holds the preview form and names no button that is not on the page',()=>{
 const html=onboardingHtml({permissions:{canConfigure:true},hostedSetup:{state:'NOT_CONNECTED'},rows:[{key:'APP-1'}]},{form:'<input id="cfg-preview">'});
 assert.match(html,/<input id="cfg-preview">/);
 assert.match(html,/Next: connect ReadyCheck’s browser \(appears after you save a preview\)\./);
 assert.doesNotMatch(html,/Connect ReadyCheck’s browser<|connect-hosted|disconnect-hosted|start-setup|class="primary"/);
 // With a preview saved the card offers Connect when it is needed, and never Disconnect (that lives under Setup).
 const saved={config:{defaultPreviewUrl:'https://example.vercel.app/'},permissions:{canConfigure:true},rows:[{key:'APP-1'}]};
 assert.match(onboardingHtml({...saved,hostedSetup:{state:'NOT_CONNECTED'}}),/id="connect-hosted"/);
 for(const state of ['CONNECTED_PAUSED','NOT_CONNECTED','UNAVAILABLE'])assert.doesNotMatch(onboardingHtml({...saved,hostedSetup:{state}}),/disconnect-hosted/,state);
 assert.doesNotMatch(onboardingHtml({...saved,hostedSetup:{state:'CONNECTED_PAUSED'}}),/connect-hosted/);
 assert.doesNotMatch(onboardingHtml({...saved,permissions:{canConfigure:false},hostedSetup:{state:'NOT_CONNECTED'}}),/connect-hosted|start-setup/);
});
