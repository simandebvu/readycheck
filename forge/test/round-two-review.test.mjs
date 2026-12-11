import test from 'node:test';
import assert from 'node:assert/strict';
import {earlierFailure,readableEvidence} from '../src/shared/evidence-language.mjs';
import {adviceFor,plainReason,technicalDetail} from '../src/execution/advice.mjs';
import {resultSummary,resultLine} from '../src/execution/presentation.mjs';
import {decisionSummary} from '../src/review/panel-status.mjs';
import {setupSteps} from '../src/dashboard/setup-steps.mjs';
test('technical provenance stops become plain language with raw details preserved',()=>{
 assert.equal(plainReason('Invalid live result provenance'),'The run stopped early because of a technical problem.');
 assert.equal(technicalDetail('Invalid live result provenance'),'Invalid live result provenance');
 assert.equal(adviceFor('Invalid live result provenance')?.kind,'RUNNER');
});
test('human summaries support current runner metadata without overstating requirement coverage',()=>{
 assert.equal(resultSummary('FAILED: 5/6 criteria verified (83%, 0 AI calls); 1 failed, 0 blocked, 0 inconclusive.'),'5 of 6 checks passed, 1 failed');
 assert.equal(resultLine({status:'FAILED',criterion:'From "Draft ready", click "Resolve request", then see "Status: Resolved".',seen:'After click "Resolve request", "Status: Resolved" was not shown [[hidden]]'}),'Clicked “Resolve request”, but “Status: Resolved” did not appear.');
 assert.doesNotMatch(resultLine({status:'FAILED',criterion:'From "Draft ready", click "Resolve request", then see "Status: Resolved".',seen:'Control not shown; action was not attempted'}),/^Clicked/);
 assert.equal(readableEvidence('Observation [[hidden]]'),'Observation [private text omitted]');
});
test('run comparison rejects different targets, different checks and future failures',()=>{
 const pass={previewUrl:'http://fixture.test/desk',missionVersion:'v2',startedAt:'2026-12-11T12:00:00Z',result:{verdict:'PASSED'}};
 const fail={...pass,slot:1,startedAt:'2026-12-11T11:00:00Z',result:{verdict:'FAILED'}};
 assert.equal(earlierFailure(pass,[fail]),fail);
 for(const changed of [{previewUrl:'http://other.test/'},{missionVersion:'v3'},{previewUrl:null},{startedAt:'2026-12-12T00:00:00Z'}])assert.equal(earlierFailure(pass,[{...fail,...changed}]),null);
 assert.equal(earlierFailure({...pass,previewUrl:null},[fail]),null);
});
test('target change is invalidation, and old target results do not finish onboarding',()=>{
 assert.equal(decisionSummary({status:'APPROVED',moved:true,expired:true}).approval.value,'Invalidated (run settings changed)');
 const b={ownRunner:{available:true,config:{executionMode:'OWN_RUNNER',targetUrl:'http://fixture.test/'},runner:{state:'PAIRED',lastSeen:'2020-01-01T00:00:00Z'}},rows:[{latestVerdict:'PASSED',approvalMoved:true}]};
 const steps=setupSteps(b);
 assert.equal(steps.find(x=>x.key==='location').state,'attention');
 assert.notEqual(steps.find(x=>x.key==='signin').state,'done');
 assert.notEqual(steps.find(x=>x.key==='ticket').state,'done');
});
