import test from 'node:test';
import assert from 'node:assert/strict';
import {classifyIssueRow,summarizeBoard} from '../src/dashboard/service.mjs';
import {boardCounts,boardState,rowNextAction,notCoveredOf} from '../src/execution/presentation.mjs';
import {mapRequirementsToChecks,splitTicketRequirements} from '../src/review/requirement-coverage.mjs';
const now=Date.parse('2026-12-10T14:00:00Z');
const input={now,issue:{id:'1',key:'UNT-12',title:'Test',status:'Pending'},reviewState:{status:'APPROVED',revision:4,current:{at:'2026-12-10T13:00:00Z',mission:{version:'v4',criteria:['See "Welcome".']},coverageReviewed:true}}};
const job={id:'active',missionVersion:'v4',approvalRevision:4,status:'RUNNING',startedAt:'2026-12-10T13:59:00Z'};
const pass={...job,id:'previous',status:'COMPLETED',result:{verdict:'PASSED',reason:'1 of 1 check passed',completedAt:'2026-12-10T13:55:00Z'}};
test('fresh active run is running across classification, readiness, filters and next action',()=>{
 const row=classifyIssueRow({...input,hostedJobs:[job]});
 assert.equal(row.bucket,'RUNNING');assert.equal(boardState(row),'RUNNING');
 const summary=summarizeBoard('UNT',[row],{});
 assert.equal(summary.counts.running,1);assert.equal(summary.counts.verifiedPassed,0);assert.equal(summary.counts.notStarted,0);
 assert.equal(boardCounts(summary.counts,[row]).running,1);
 assert.equal(rowNextAction(row).label,'View run');
});
test('same-build active rerun supersedes old pass until the latest job completes',()=>{
 const running=classifyIssueRow({...input,hostedJobs:[pass,job]});
 assert.equal(running.bucket,'RUNNING');assert.equal(running.latestVerdict,'PASSED');
 assert.equal(summarizeBoard('UNT',[running],{}).counts.verifiedPassed,0);
 const failed={...job,status:'COMPLETED',result:{verdict:'FAILED',reason:'1 failed',completedAt:'2026-12-10T14:00:00Z'}};
 assert.equal(classifyIssueRow({...input,hostedJobs:[pass,failed]}).bucket,'FAILED');
 assert.equal(classifyIssueRow({...input,hostedJobs:[failed,{...pass,id:'recovered'}]}).bucket,'VERIFIED_PASSED');
});
test('obsolete or expired active jobs do not override current completed results',()=>{
 for(const other of [{...job,missionVersion:'v3'},{...job,approvalRevision:3},{...job,status:'INCONCLUSIVE'}])assert.equal(classifyIssueRow({...input,hostedJobs:[pass,other]}).bucket,'VERIFIED_PASSED');
 assert.equal(classifyIssueRow({...input,hostedJobs:[job,pass]}).bucket,'VERIFIED_PASSED');
});
test('fixture notes are excluded consistently from extracted and legacy gaps without dropping negative behavior',()=>{
 const notes=['Synthetic test only.','No real customers, payments or emails.'];
 const negative='No emails are sent when an invoice is cancelled.';
 assert.deepEqual(notCoveredOf({notCovered:[...notes,negative]}),[negative]);
 const coverage=mapRequirementsToChecks([...notes,negative].join('\n'),[],notes);
 assert.deepEqual(coverage.items.map(i=>i.text),[negative]);
 assert.ok(splitTicketRequirements(negative).requirements.includes(negative));
 const row=classifyIssueRow({...input,reviewState:{...input.reviewState,current:{...input.reviewState.current,coverageReviewed:false,notCovered:notes}}});
 assert.equal(row.detectedGapCount,0);assert.equal(row.coverageReviewed,false);assert.equal(row.coverage,'UNKNOWN');
});
