import test from 'node:test';
import assert from 'node:assert/strict';
import {adviceFor,isRawBrowserError,RAW_ERROR_SENTENCE} from '../src/execution/advice.mjs';

const CASES=[
 ['The site could not be verified. Check the address and the marker file.','SETUP'],
 ["ReadyCheck's browser service is paused. Nothing was started and no run was used.",'LIMIT'],
 ["ReadyCheck's browser service is not taking runs right now. Nothing was started and no run was used.",'LIMIT'],
 ["ReadyCheck's browser service has no runs available right now. Nothing was started and no run was used.",'LIMIT'],
 ["This Jira site is not enabled for ReadyCheck's browser service. Nothing was started and no run was used.",'LIMIT'],
 ['This project needs connecting to the browser service again in ReadyCheck Setup. Nothing was started and no run was used.','SETUP'],
 ["This project needs connecting to ReadyCheck's browser again in ReadyCheck Setup. Nothing was started and no run was used.",'SETUP'],
 ["ReadyCheck's browser is paused. Nothing was started and no run was used.",'LIMIT'],
 ["ReadyCheck's browser is not taking runs right now. Nothing was started and no run was used.",'LIMIT'],
 ["ReadyCheck's browser has no runs available right now. Nothing was started and no run was used.",'LIMIT'],
 ["This Jira site is not enabled for ReadyCheck's browser. Nothing was started and no run was used.",'LIMIT'],
 ['ReadyCheck could not confirm that its browser is ready. Try again in a minute. Nothing was started and no run was used.','SERVICE'],
 ["This project is not connected to ReadyCheck's browser yet. A Jira admin can connect it on the ReadyCheck release board.",'SETUP'],
 ['ReadyCheck could not confirm the browser service is ready. Try again in a minute. Nothing was started and no run was used.','SERVICE'],
 ['SIGN_IN_OTP_UNAVAILABLE: The site asked for a one-time code that could not be supplied.','SIGN_IN'],
 ['Execution stopped: SIGN_IN_OTP_UNAVAILABLE: The site asked for a one-time code that could not be supplied.','SIGN_IN'],
 ['SIGN_IN_FAILED: Sign-in did not complete.','SIGN_IN'],
 ['SIGN_IN_FORM_UNSUPPORTED: The sign-in page has no standard password form that posts to the preview site.','SIGN_IN'],
 ['SIGN_IN_EXPIRED: The saved sign-in is no longer valid for this site.','SIGN_IN'],
 ['INCONCLUSIVE: The saved sign-in is no longer valid for this site. [SIGN_IN_EXPIRED]','SIGN_IN'],
 ['INCONCLUSIVE: The saved sign-in file is missing, too large or not for this site. [STORAGE_STATE_INVALID]','SIGN_IN'],
 ['INCONCLUSIVE: The sign-in command did not finish successfully. [SIGN_IN_CMD_FAILED]','SIGN_IN'],
 ['INCONCLUSIVE: The sign-in command did not finish in time. [SIGN_IN_CMD_TIMEOUT]','SIGN_IN'],
 ['Test sign-in link left the approved preview.','SIGN_IN'],
 ['Test sign-in link did not load (HTTP 500).','SIGN_IN'],
 ['Test sign-in link is not supported or not valid.','SIGN_IN'],
 ['Test sign-in link did not finish.','SIGN_IN'],
 ['The saved test account belongs to another preview site. Save it again on the ReadyCheck release board. Nothing was started.','SETUP'],
 ['The saved test account has no sign-in page.','SETUP'],
 ['The saved test account changed. Refresh and check it. Nothing was started.','SETUP'],
 ['The saved test sign-in link changed. Refresh and check it. Nothing was started.','SETUP'],
 ['Global judge window expired.','LIMIT'],
 ['Global judge run cap reached.','LIMIT'],
 ['Global judge execution disabled.','LIMIT'],
 ['EXECUTION_DISABLED','LIMIT'],
 ['JUDGE_WINDOW_EXPIRED','LIMIT'],
 ['TOTAL_BUDGET_EXHAUSTED','LIMIT'],
 ['Execution disabled: zero additional runs authorized.','LIMIT'],
 ['Browser checks are paused or no runs are left on this site. Nothing was started.','LIMIT'],
 ['No runs are left on this Jira site. Nothing was started.','LIMIT'],
 ['Run allowance reached. No agent was started.','LIMIT'],
 ['Daily limit for your own runner reached. Nothing was started.','LIMIT'],
 ['Job limit reached. Nothing was started.','LIMIT'],
 ['Job limit reached, or a duplicate run of these checks on this build. No automatic retry','CHECKS'],
 ['These checks already ran on the build the preview is on now, so no run was started and none was used. Deploy a new build to the preview, then run again.','CHECKS'],
 ['The control “Save” did not respond to a click within 5 seconds.','SITE'],
 ['The control “Name” did not respond to a typed value within 5 seconds.','SITE'],
 ['Control changed or is no longer actionable.','SITE'],
 ['Decision references an unavailable or unsupported control.','SITE'],
 ['Unsupported navigation or server mutation was blocked.','SITE'],
 ['INCONCLUSIVE: The page tried to leave the approved site or change server data. [NAVIGATION_BLOCKED]','SITE'],
 ['INCONCLUSIVE: The form submission limit was reached (3 per run). [SUBMISSION_LIMIT]','SITE'],
 ['New windows are outside this runner scope.','SITE'],
 ['A browser dialog blocked this journey.','SITE'],
 ['Downloads require a separately supported evidence handler.','SITE'],
 ['INCONCLUSIVE: A pop-up, dialog or download stopped the run. [BROWSER_BLOCKED]','SITE'],
 ['INCONCLUSIVE: The same action was attempted twice on the same page state. [REPEATED_ACTION]','SITE'],
 ['INCONCLUSIVE: The target page could not be opened. [TARGET_UNREACHABLE]','SITE'],
 ['Preview unavailable','SITE'],
 ['Preview changed while checking the mission.','SITE'],
 ['INCONCLUSIVE: The target address is not on this runner\'s allowed list. [TARGET_NOT_ALLOWED]','SETUP'],
 ['The saved preview address changed. Refresh, check the address and start the run again.','SETUP'],
 ['The runner was revoked or replaced before it reported back. Pair a runner, then run again.','RUNNER'],
 ['Your runner did not report back within 30 minutes. It was not retried.','RUNNER'],
 ['The run did not report back within 15 minutes. It was not retried.','RUNNER'],
 ['INCONCLUSIVE: The runner stopped before this run finished. [RUNNER_INTERRUPTED]','RUNNER'],
 ['No runner is paired with this project. A Jira admin can pair one on the ReadyCheck release board. Nothing was started.','RUNNER'],
 ['The own-runner settings changed. Refresh and check them. Nothing was started.','RUNNER'],
 ['A run is already waiting for your runner. Nothing was started.','RUNNER'],
 ['A run of these checks is still in progress on your runner. Nothing was started.','RUNNER'],
 ['INCONCLUSIVE: The run was not finished before it expired. [JOB_EXPIRED]','RUNNER'],
 ['INCONCLUSIVE: The model endpoint could not be reached or refused the request. [MODEL_UNAVAILABLE]','RUNNER'],
 ['INCONCLUSIVE: The model did not return a valid decision. [MODEL_BAD_RESPONSE]','RUNNER'],
 ['INCONCLUSIVE: The step budget ran out before every check was settled. [BUDGET_EXHAUSTED]','RUNNER'],
 ['Observation budget exhausted without a complete supported verdict.','RUNNER'],
 ['INCONCLUSIVE: The run stopped before a verdict was reached. [RUN_STOPPED]','RUNNER'],
 ['INCONCLUSIVE: stopped before an available approved action was attempted. No automatic corrective request.','RUNNER'],
 ['INCONCLUSIVE: Jira no longer authorizes this run. [APPROVAL_CHANGED]','CHECKS'],
 ['Approval or target changed','CHECKS'],
 ['These checks need a current approval before they can run. An approval lasts 24 hours. Approve the checks in the ReadyCheck panel, then start the run again.','CHECKS'],
 ['The approved checks changed, or the run was not confirmed. Refresh, read the approved checks and start the run again.','CHECKS'],
 ['You need the Edit Issues permission on this ticket to start a run. Nothing was started.','SETUP'],
 ['Move the ticket to the QA status “QA” before starting a run. Nothing was started.','SETUP'],
 ['This project is not connected to the browser service yet. A Jira admin can connect it on the ReadyCheck release board.','SETUP'],
 ['Running on GitHub Actions is not set up for this site. Nothing was started.','SETUP'],
 ['GitHub did not confirm that the run started. It is not retried automatically. Refresh before trying again.','SERVICE']
];
test('every known stop or refusal message has advice of the expected kind',()=>{
 for(const [text,kind] of CASES){const a=adviceFor(text);assert.ok(a,'no advice for: '+text);assert.equal(a.kind,kind,text);}
});
test('advice is plain, one sentence set, and free of internal words',()=>{
 for(const [text] of CASES){
  const {next}=adviceFor(text);
  assert.ok(next.length>20&&next.length<260,next);
  assert.ok(!/judge|gateway|slot|playwright|elementhandle|—|–/i.test(next),next);
 }
});
test('the named examples read as specified',()=>{
 assert.equal(adviceFor('SIGN_IN_OTP_UNAVAILABLE').next,'The site asked for a 6-digit code. Ask a project admin to save the authenticator setup key in ReadyCheck Setup, then run again.');
 assert.equal(adviceFor('SIGN_IN_FAILED').next,'The test account was not accepted. Check its email and password in ReadyCheck Setup, then run again.');
 assert.equal(adviceFor('EXECUTION_DISABLED').next,'ReadyCheck\'s browser is not taking runs right now. No check was tried. Try again later or contact support.');
 assert.match(adviceFor('SIGN_IN_FORM_UNSUPPORTED').next,/own runner/);
});
test('unknown text returns null',()=>{
 for(const t of ['','   ',undefined,null,42,'6 of 6 checks passed','Something nobody has seen before'])assert.equal(adviceFor(t),null);
});
test('raw browser errors are recognised and replaced by one sentence',()=>{
 assert.ok(isRawBrowserError('elementHandle.click: Timeout 5000ms exceeded.'));
 assert.ok(isRawBrowserError('Call log:\n - waiting'));
 assert.ok(isRawBrowserError('Timeout 30000ms exceeded'));
 assert.ok(!isRawBrowserError('6 of 6 checks passed'));
 assert.equal(RAW_ERROR_SENTENCE,'The page did not respond to an action in time.');
 assert.equal(adviceFor('elementHandle.click: Timeout 5000ms exceeded.').kind,'SITE');
});
test('our own limits and raw browser errors are shown in plain words, keeping the "Execution stopped" lead',async()=>{
 const {plainLine}=await import('../src/execution/advice.mjs');
 assert.equal(plainLine('Global judge run cap reached.'),"ReadyCheck's browser did not take this run.");
 assert.equal(plainLine('Execution stopped: elementHandle.click: Timeout 5000ms exceeded. Call log: x'),'Execution stopped: The page did not respond to an action in time.');
 assert.equal(plainLine('Execution stopped without a verified outcome.'),'Execution stopped without a verified outcome.');
 assert.equal(plainLine('PASSED: See "3 products".'),'PASSED: See "3 products".');
});
test('a site that could not be verified points a project admin at Setup, the marker file and Check site',async()=>{
 const {INSPECT_FAILED}=await import('../src/shared/target.mjs'),{readFile}=await import('node:fs/promises');
 assert.equal(INSPECT_FAILED,'The site could not be verified. Check the address and the marker file.');
 assert.deepEqual(adviceFor(INSPECT_FAILED),{kind:'SETUP',next:'Ask a project admin to open ReadyCheck Setup, copy the marker file with the site token to the site, and press Check site. Then run again.'});
 // The ticket panel shows advice under a refusal notice.
 const panel=await readFile(new URL('../src/main.js',import.meta.url),'utf8');
 assert.match(panel,/noticeIsError\?adviceHtml\(notice\):''/);
});
