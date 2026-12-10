import test from 'node:test';import assert from 'node:assert/strict';
import {askForMore,isOutOfRuns,MORE_RUNS_EMAIL,MORE_RUNS_SUBJECT} from '../src/execution/more-runs.mjs';
import {allowanceLine,runBlock,nothingWasStarted} from '../src/execution/presentation.mjs';
import {PREFLIGHT_MESSAGE} from '../src/customer/admission.mjs';
import {adviceFor} from '../src/execution/advice.mjs';
const ID='0a1b2c3d-1111-4111-8111-111111111111';
const al=(remaining,over={})=>({scope:'INSTALLATION',period:'LIFETIME',limit:6,remaining,executionEnabled:true,installationId:ID,...over});
test('ask for more is offered with 2 or fewer free runs left, zero included, and not before',()=>{
 for(const n of [6,5,4,3])assert.equal(askForMore({allowance:al(n)}),null,String(n));
 for(const n of [2,1,0])assert.ok(askForMore({allowance:al(n)}),String(n));
});
test('the request names the installation id and the count, and the email link carries the same text',()=>{
 const m=askForMore({allowance:al(1)});
 assert.equal(m.email,'info@simakk.co.za');assert.equal(MORE_RUNS_EMAIL,m.email);assert.equal(m.subject,'ReadyCheck: more runs');assert.equal(MORE_RUNS_SUBJECT,m.subject);
 assert.equal(m.body,`Please give this Jira site more ReadyCheck runs.\nJira site installation id: ${ID}\nFree runs left: 1 of 6\nReason / intended testing:\nIf requesting replacement after a technical failure, ticket key and run time:`);
 const url=new URL(m.mailto);assert.equal(url.protocol,'mailto:');assert.equal(url.pathname,'info@simakk.co.za');
 assert.equal(url.searchParams.get('subject'),m.subject);assert.equal(url.searchParams.get('body'),m.body);
 assert.match(askForMore({allowance:al(0)}).body,/Free runs left: 0 of 6/);
});
test('only a plain installation id is put in the request',()=>{
 for(const bad of [undefined,null,'',{},'a b','<script>','x'.repeat(65),'id\nBcc: x'])assert.match(askForMore({allowance:al(0,{installationId:bad})}).body,/installation id: not shown \(please send your Jira site address\)\n/);
});
test('not offered when hosted runs are off, on your own runner, on a paid plan, or without a count',()=>{
 for(const allowance of [null,al(0,{executionEnabled:false}),al(0,{period:'UTC_MONTH'}),al(0,{scope:'SUBSCRIPTION'}),al(0,{billingStatus:'PENDING'}),al(undefined),al(0,{limit:undefined}),al(-1)])assert.equal(askForMore({allowance}),null);
 assert.equal(askForMore({allowance:al(0),own:true}),null);assert.equal(askForMore(),null);
});
test('a refusal for lack of free runs offers it at any count, and still says nothing was started',()=>{
 for(const m of [PREFLIGHT_MESSAGE.PREFLIGHT_SITE_FULL,PREFLIGHT_MESSAGE.PREFLIGHT_SITES_FULL,PREFLIGHT_MESSAGE.PREFLIGHT_RESERVED,'No runs are left on this Jira site. Nothing was started.']){
  assert.equal(isOutOfRuns(m),true,m);assert.equal(nothingWasStarted(m),true,m);
 }
 for(const k of ['PREFLIGHT_SITE_FULL','PREFLIGHT_SITES_FULL','PREFLIGHT_RESERVED'])assert.match(PREFLIGHT_MESSAGE[k],/Ask for more runs, or use your own runner to keep testing\. Nothing was started and no run was used\.$/);
 for(const m of [PREFLIGHT_MESSAGE.PREFLIGHT_GLOBAL_FULL,PREFLIGHT_MESSAGE.PREFLIGHT_SERVICE_PAUSED,'Browser checks are paused on this site. Nothing was started.','',undefined])assert.equal(isOutOfRuns(m),false,String(m));
 assert.ok(askForMore({allowance:al(4),refused:true}));assert.equal(askForMore({allowance:al(4),refused:true,own:true}),null);
 for(const m of ['Global judge run cap reached for this site.','Global judge run cap reached for new sites.','Global judge run cap reached: the remaining slots are reserved.'])assert.match(adviceFor(m).next,/Ask for more runs, or use your own runner/);
});
test('the count is shown at zero, next to the reason the Run button is off',()=>{
 const used=al(0);
 assert.equal(runBlock({allowance:used}).kind,'used');
 assert.equal(allowanceLine({allowance:used}),'0 of 6 free runs left on this Jira site. Each run uses one, even if it is interrupted.');
 assert.equal(allowanceLine({customer:true,allowance:al(2)}),'2 of 6 free runs left on this Jira site. Each run uses one, even if it is interrupted.');
});
