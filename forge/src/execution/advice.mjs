// One plain "what to do next" sentence for every reason a run stops or is refused.
// adviceFor(text) -> {kind, next} or null. The first matching row wins, so specific rows come before general ones.
// kind: SIGN_IN, SITE, LIMIT, SETUP, RUNNER, SERVICE or CHECKS.
const PAUSED='ReadyCheck\'s browser is not taking runs right now. No check was tried. Try again later or contact support.';
const TABLE=[
 // Sign-in
 [/SIGN_IN_OTP_UNAVAILABLE|one-time code|authenticator key|One-time code/i,'SIGN_IN','The site asked for a 6-digit code. Ask a project admin to save the authenticator setup key in ReadyCheck Setup, then run again.'],
 [/SIGN_IN_FORM_UNSUPPORTED|no standard password form/i,'SIGN_IN','The sign-in page is not a standard password form. Use your own runner and sign in with your own script, or ask a project admin to set that up.'],
 [/SIGN_IN_FAILED|Sign-in did not complete/i,'SIGN_IN','The test account was not accepted. Check its email and password in ReadyCheck Setup, then run again.'],
 [/SIGN_IN_EXPIRED|saved sign-in is no longer valid|STORAGE_STATE_INVALID|saved sign-in file/i,'SIGN_IN','Your runner\'s saved sign-in no longer works. Run your sign-in script again, then run the check again.'],
 [/SIGN_IN_CMD_TIMEOUT|sign-in command did not finish in time/i,'SIGN_IN','Your sign-in script took too long. Make it finish faster, then run the check again.'],
 [/SIGN_IN_CMD_FAILED|sign-in command did not finish/i,'SIGN_IN','Your sign-in script did not finish. Run it by hand and fix the error, then run the check again.'],
 [/Test sign-in link (left the approved preview|did not load|did not finish|is not supported)/i,'SIGN_IN','The test sign-in link did not work. Ask a project admin to check the sign-in link in ReadyCheck Setup, then run again.'],
 [/test account belongs to another preview site|test account has no sign-in page|test account changed|test sign-in link changed/i,'SETUP','The saved test account does not match this preview. Ask a project admin to save the test account again in ReadyCheck Setup, then start the run again.'],
 // Service limits and pauses
 // Hosted pre-flight refusals (nothing was started, no run used)
 [/browser(?: service)? is paused\. Nothing was started/i,'LIMIT','Wait until ReadyCheck\'s browser is switched back on, then run again.'],
 [/browser(?: service)? is not taking runs right now\. Nothing was started/i,'LIMIT','Wait until ReadyCheck\'s browser is open for runs again, then run again.'],
 [/browser(?: service)? has no runs available right now\./i,'LIMIT','Wait until more runs are available in ReadyCheck\'s browser, then run again. You can also use your own runner.'],
 [/site is not enabled for ReadyCheck's browser/i,'LIMIT','Ask the ReadyCheck team to enable this Jira site for ReadyCheck\'s browser, then run again. You can also use your own runner.'],
 // Limits on the shared free runs (the second pattern in each row is the budget's own wording, saved when a run is refused late).
 [/used all its free hosted runs|run cap reached for this site/i,'LIMIT','This Jira site has used all its free hosted runs. Ask for more runs, or use your own runner to keep testing.'],
 [/free hosted runs for this review period are all taken|run cap reached for new sites|remaining slots are reserved/i,'LIMIT','The free hosted runs for this review period are all taken. Ask for more runs, or use your own runner to keep testing.'],
 [/needs connecting to (?:the browser service|ReadyCheck's browser) again/i,'SETUP','Ask a project admin to connect this project again in ReadyCheck Setup, then run again.'],
 [/could not confirm (?:the browser service|that its browser) is ready/i,'SERVICE','Wait a minute and run again, and contact support if it keeps happening.'],
 [/EXECUTION_DISABLED|JUDGE_WINDOW_EXPIRED|execution disabled|window expired|run cap reached|Execution disabled|Browser checks are paused|Global model request cap|REQUEST_CAP|TOTAL_BUDGET_EXHAUSTED|zero additional runs|zero allowance/i,'LIMIT',PAUSED],
 [/No runs are left|Run allowance reached|Shared subscription allowance|allowance exhausted/i,'LIMIT','This Jira site has used all its runs. Ask a Jira admin to check the runs left in ReadyCheck Setup, or wait for them to reset.'],
 [/Daily limit for your own runner/i,'LIMIT','Your own runner has reached its daily limit. Try again tomorrow.'],
 [/Job limit reached, or a duplicate|already have a reserved run|duplicate run|already ran on/i,'CHECKS','These checks already ran on this build. Deploy a new build to the preview, then run again.'],
 [/Job limit reached|Setup limit reached|Installation queue limit/i,'LIMIT','This project has reached its limit of runs. Contact support if you need more.'],
 // The page and the browser
 [/did not respond to a (click|typed value)|click timeout|Control changed or is no longer actionable|unavailable or unsupported control|exceeded/i,'SITE','The page did not respond to that control. Open the preview and try it by hand, then run again.'],
 [/Unsupported navigation or server mutation|NAVIGATION_BLOCKED|left the approved (preview|site)|change server data/i,'SITE','The run is not allowed to leave the approved preview or send form posts to a server. Keep the checks on the preview pages, or ask an admin to allow form submissions for test accounts in Setup.'],
 [/SUBMISSION_LIMIT|submission limit/i,'SITE','The run sent more form submissions than it is allowed. Split the checks into smaller ones, then run again.'],
 [/New windows are outside|BROWSER_BLOCKED|pop-?up/i,'SITE','The page opened a new window, which a run cannot follow. Change the check so it stays on one page, then run again.'],
 [/browser dialog/i,'SITE','The page showed a browser dialog, which a run cannot answer. Change the check to avoid the dialog, then run again.'],
 [/Downloads require|download/i,'SITE','The page started a download, which a run cannot handle. Change the check to avoid the download, then run again.'],
 [/REPEATED_ACTION|Repeated action|same action was attempted twice/i,'SITE','The run repeated the same action and nothing changed on the page. Open the preview and check that control by hand, then run again.'],
 // A site outside *.vercel.app: one sentence for every failed inspection, so the advice names the usual cause.
 [/site could not be verified/i,'SETUP','Ask a project admin to open ReadyCheck Setup, copy the marker file with the site token to the site, and press Check site. Then run again.'],
 [/TARGET_UNREACHABLE|target page could not be opened|Preview unavailable|Preview too large|Approved preview content changed|Preview changed while|Unapproved preview URL/i,'SITE','The preview page could not be opened or has changed. Check that the preview is up and has not changed, then run again.'],
 [/TARGET_NOT_ALLOWED|not on this runner's allowed list|Use the root of a public synthetic preview|saved preview address changed/i,'SETUP','The preview address is not allowed here. Ask a project admin to check the preview address and the runner\'s allowed sites, then run again.'],
 // Runner
 [/RUNNER_REVOKED|(?:revoked|disconnected) or replaced/i,'RUNNER','The runner was disconnected or replaced before it reported back. Pair a runner again in ReadyCheck Setup, then run again.'],
 [/runner did not report back|did not report back within|RUNNER_INTERRUPTED|runner stopped before/i,'RUNNER','The run did not report back, so nothing was checked. Run it again. If you use your own runner, first check that it is still running on its machine.'],
 [/No runner is paired|runner is not paired|own-runner settings changed/i,'RUNNER','No runner is ready. Ask a Jira admin to pair a runner in ReadyCheck Setup, then run again.'],
 [/already waiting for your runner|still in progress on your runner/i,'RUNNER','Your runner already has a run. Wait for it to finish, then run again.'],
 [/JOB_EXPIRED|not finished before it expired|Job lease expired/i,'RUNNER','The run took too long and expired. Run again.'],
 [/MODEL_LIMIT|MODEL_UNAVAILABLE|MODEL_BAD_RESPONSE|MODEL_INPUT_TOO_LARGE|EVIDENCE_UNSUPPORTED|model endpoint|model did not return|model request allowance|page was too large|evidence that was not on the page|Observation budget exhausted|step budget|BUDGET_EXHAUSTED/i,'RUNNER','The run could not settle every check. Make the checks smaller or simpler, or check your runner\'s model settings, then run again.'],
 [/APPROVAL_CHANGED|JOB_INVALID|Jira no longer authorizes|Approval changed|Approval or target changed/i,'CHECKS','The approval or the checks changed during the run. Approve the current checks, then run again.'],
 [/Invalid live result provenance|Only offline replay results supported/i,'RUNNER','The run result could not be verified by the service. Run the check again.'],
 [/Execution stopped|RUN_STOPPED|run stopped before a verdict|stopped before an available approved action|integrity was not established/i,'RUNNER','The run stopped before it reached a result. Run again, and contact support if it keeps happening.'],
 // Refusals when starting
 [/Edit Issues permission/i,'SETUP','You need permission to edit this ticket. Ask a project admin to give you the Edit Issues permission, then run again.'],
 [/QA status/i,'SETUP','Move the ticket to the QA status named in the message, then run again.'],
 [/not connected to (?:the browser service|ReadyCheck's browser)|Runner installation is not registered|not set up to run on GitHub|not set up for this site|Issue is not configured|Only a verified public repository/i,'SETUP','This project is not set up to run checks yet. Ask a Jira admin to finish the ReadyCheck Setup.'],
 [/need a current approval|Approval expired|Approve the current criteria|approval changed while/i,'CHECKS','The approval is missing or older than 24 hours. Approve the checks again, then run again.'],
 [/approved checks changed|checks changed, or the run was not confirmed|run was not confirmed/i,'CHECKS','The checks changed or the run was not confirmed. Refresh, read the approved checks, then start the run again.'],
 [/GitHub did not confirm|did not confirm that the run started/i,'SERVICE','GitHub did not confirm that the run started. Refresh the ticket, then try again if no run appears.'],
 [/Preview branch does not match/i,'SETUP','The preview is from a different branch than this ticket. Deploy the ticket\'s branch to the preview, then run again.'],
 [/Sign in to Jira first/i,'SETUP','Sign in to Jira, then run again.']
];
export function adviceFor(text){
 const t=typeof text==='string'?text:'';
 if(!t.trim())return null;
 for(const [re,kind,next] of TABLE)if(re.test(t))return {kind,next};
 return null;
}
// A raw browser error must never be shown to a person.
export const isRawBrowserError=text=>/elementHandle\.|Call log:|Timeout[\s\S]*exceeded/.test(String(text??''));
export const RAW_ERROR_SENTENCE='The page did not respond to an action in time.';

// Our own limits are named in plain words on the ticket; the internal wording stays in the saved record only.
export const isInternalLimit=text=>/Global judge|EXECUTION_DISABLED|JUDGE_WINDOW_EXPIRED|REQUEST_CAP|TOTAL_BUDGET_EXHAUSTED/.test(String(text??''));
export const LIMIT_SENTENCE='ReadyCheck\'s browser did not take this run.';
// What a person reads for a saved reason or evidence line.
export const plainLine=text=>{const t=String(text??''),lead=t.startsWith('Execution stopped: ')?'Execution stopped: ':'';return isRawBrowserError(t)?lead+RAW_ERROR_SENTENCE:isInternalLimit(t)?lead+LIMIT_SENTENCE:t;};

// A stop reason written by a program, not for people: a gateway code, a browser call, an error code.
export const isTechnicalReason=text=>/gateway stopped|Invalid live result provenance|Only offline replay results supported|\bpage\.[a-z]+[A-Za-z]*:|\b(?:locator|elementHandle|browserContext|browser|frame)\.[a-z]+[A-Za-z]*:|Target page, context or browser has been closed|net::ERR_|\bTypeError\b|\bError:|\b[A-Z]{2,}(?:_[A-Z]+)+\b/.test(String(text??''));
export const TECHNICAL_STOP='The run stopped early because of a technical problem.';
// The sentence shown for a run's saved reason. A reason written by a program becomes one plain sentence;
// the saved words are kept for a folded "Technical details" (see technicalDetail).
export const plainReason=text=>{const t=String(text??''),p=plainLine(t);return p!==t?p:isTechnicalReason(t)?TECHNICAL_STOP:t;};
// The saved words worth showing under "Technical details", or '' when the plain sentence already says it all.
// Raw browser errors and our own limits are never shown, folded or not.
export const technicalDetail=text=>{const t=String(text??'');return t&&plainLine(t)===t&&isTechnicalReason(t)?t:'';};
