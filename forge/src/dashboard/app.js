import {mountPrivacyControls} from '../privacy/ui.js';
import {onboardingHtml,onboardingState,connectionText} from '../review/onboarding.mjs';
import {resultSummary,boardState,boardCounts} from '../execution/presentation.mjs';
import {setupSteps,setupSummary,isSetUp,ownRunnerSaved,runnerConnection,qaStatusOf} from './setup-steps.mjs';
import {signInTestMessage} from '../review/sign-in-test-codes.mjs';
import {runnerHealth} from '../shared/runner-health.mjs';
import {view,invoke,router} from '@forge/bridge';
import {askForMore,MORE_RUNS_NOTE} from '../execution/more-runs.mjs';
const DEMO_PREVIEW_URL='https://readycheck-q3fvcl9b8-simandebvus-projects.vercel.app/'; // same address as DEMO_PREVIEWS in review/project-config.mjs
// A project can list statuses that only some ticket types use. Statuses that tickets are in now come first, with a count.
const usedBy=(counts,n)=>Number.isSafeInteger(counts?.[n])?counts[n]:0;
const orderedStatuses=(statuses,counts)=>[...statuses].sort((x,y)=>usedBy(counts,y)-usedBy(counts,x));
const statusLabel=(n,counts)=>{const c=usedBy(counts,n);return !counts||!Object.keys(counts).length?n:c?`${n} (${c} ${c===1?'ticket':'tickets'} now)`:`${n} (no ticket is in it now)`;};
const app=document.getElementById('app');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let board=null,filter='ALL',qaOnly=false,searchQuery='',busy=false,notice='',showSettings=false,setupTab='checklist',accountNote=null,accountDraft=null;
// Sign-in: which option is shown ('ACCOUNT' or 'LINK'; null follows what is saved). Looking at an option changes nothing that is saved.
let signInChoice=null,linkNote=null,linkDraft=null;
// "Test sign-in": the status line survives a redraw; `ok` is true (green), false (red) or null (still testing).
let signInNote=null,signInTesting=false;
// "Ticket status for QA": the line beside its Save, and the choice being saved (kept if the save fails).
let statusNote=null,qaDraft=null;
// The id of a control to scroll to and focus after the next redraw (a checklist action, or the step left after a save).
let pendingFocus=null;

const plural=(n,word)=>`${n} ${word}${n===1?'':'s'}`;
const when=ts=>{const d=new Date(ts);return Number.isFinite(d.getTime())?d.toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'}):'';};
// Day, month and time: enough to place a result, short enough for a table cell.
const shortWhen=ts=>{const d=new Date(ts);return Number.isFinite(d.getTime())?d.toLocaleString(undefined,{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}):'';};
const pill=(text,tone='neutral')=>`<span class="pill pill-${tone}">${esc(text)}</span>`;
const hostOf=raw=>{try{return new URL(String(raw??'')).host;}catch{return '';}};

function tabForFocus(id){
 if(['ta-login','ta-user','cfg-signin','rc-account'].includes(id))return 'signin';
 if(['cfg-qa','rc-status','cfg-repo','cfg-vproj','cfg-vteam'].includes(id))return 'workflow';
 if(['cfg-preview','site-token-block','connect-hosted','own-target','pair-own-runner','rc-location'].includes(id))return 'runner';
 return 'checklist';
}

const BUCKET_META={
 VERIFIED_PASSED:{label:'Passed',tone:'pass'},
 FAILED:{label:'Failed',tone:'fail'},
 STALE:{label:'Out of date',tone:'warn'},
 NEEDS_BROWSER:{label:'Approved, not run yet',tone:'info'},
 APPROVED_PENDING_CHECK:{label:'Approved, not run yet',tone:'info'},
 AWAITING_APPROVAL:{label:'Needs approval',tone:'warn'},
 NOT_STARTED:{label:'No checks yet',tone:'neutral'},
 // Shown by the board only (execution/presentation.mjs boardState): the run happened but was not confirmed.
 NOT_CONFIRMED:{label:'Not confirmed',tone:'warn'}
};
const RESULT_WORDS={PASSED:'passed',FAILED:'failed',BLOCKED:'blocked',INCONCLUSIVE:'not confirmed',PARTIAL:'partly checked'};
// A browser run that ran but could not be confirmed is not "not run yet": it has its own state.
const metaOf=r=>BUCKET_META[boardState(r)]??BUCKET_META.NOT_STARTED;
// A pass whose approval has lapsed sits with "Needs approval" (dashboard/service.mjs) and says why.
const bucketLabel=r=>r?.approvalLapsed?'Passed, approval lapsed':metaOf(r).label;

// `r` is the readiness count (dashboard/service.mjs summarizeBoard): tickets done in Jira and tickets without checks are not in "X of N".
function headline(board,r=board.counts){
 const c=board.counts,checked=r.withChecks??r.total,passed=checked?`${r.verifiedPassed} of ${plural(checked,'ticket')} with checks passed`:'No open ticket has checks yet';
 return ({
  HIGH:{pill:['All passed','pass'],title:c.total===1?'The 1 ticket passed':`All ${c.total} tickets passed`},
  PARTIAL:{pill:['In progress','info'],title:passed},
  BLOCKED:{pill:['Needs attention','warn'],title:passed},
  UNVERIFIED:{pill:['Nothing passed yet','neutral'],title:c.total?'No ticket has passed yet':'No tickets to show yet'}
 })[board.shipConfidence]??{pill:['Nothing passed yet','neutral'],title:'No ticket has passed yet'};
}
// What is left, worst first: "1 failed · 1 out of date · 1 not confirmed · 1 needs approval · 2 not run · 2 without checks · 5 done, not counted".
function remaining(c){
 const notRun=c.approvedPendingCheck+c.needsBrowser;
 return [c.failed?`${c.failed} failed`:'',c.stale?`${c.stale} out of date`:'',c.notConfirmed?`${c.notConfirmed} not confirmed`:'',c.awaitingApproval?`${c.awaitingApproval} ${c.awaitingApproval===1?'needs':'need'} approval`:'',notRun?`${notRun} approved, not run`:'',c.notStarted?`${c.notStarted} without checks`:'',c.done?`${c.done} done, not counted`:''].filter(Boolean).join(' · ');
}
// Interactive SVG stacked release bar (zero inline style attributes for Jira Forge CSP).
function healthBarHtml(c){
 if(!c.total)return '';
 const notRun=c.approvedPendingCheck+c.needsBrowser;
 const segs=[
  {key:'VERIFIED_PASSED',n:c.verifiedPassed,cls:'rc-seg-pass',label:'Passed'},
  {key:'APPROVED_PENDING_CHECK',n:notRun,cls:'rc-seg-info',label:'Approved, not run yet'},
  {key:'AWAITING_APPROVAL',n:c.awaitingApproval,cls:'rc-seg-warn-soft',label:'Needs approval'},
  {key:'STALE',n:c.stale,cls:'rc-seg-warn',label:'Out of date'},
  {key:'NOT_CONFIRMED',n:c.notConfirmed??0,cls:'rc-seg-unconfirmed',label:'Not confirmed'},
  {key:'FAILED',n:c.failed,cls:'rc-seg-fail',label:'Failed'},
  {key:'NOT_STARTED',n:c.notStarted,cls:'rc-seg-neutral',label:'No checks yet'}
 ].filter(s=>s.n>0);
 let x=0;
 const rects=segs.map(s=>{
  const w=(s.n/c.total)*100,rect=`<rect x="${x.toFixed(2)}" y="0" width="${w.toFixed(2)}" height="10" class="rc-health-seg ${s.cls}" data-filter="${s.key}"><title>${esc(s.label)}: ${s.n}</title></rect>`;
  x+=w;return rect;
 }).join('');
 const legend=[
  c.verifiedPassed?`<span class="rc-legend-item"><span class="rc-legend-swatch is-pass"></span>Passed (${c.verifiedPassed})</span>`:'',
  notRun?`<span class="rc-legend-item"><span class="rc-legend-swatch is-info"></span>Ready to run (${notRun})</span>`:'',
  c.notConfirmed?`<span class="rc-legend-item"><span class="rc-legend-swatch is-unconfirmed"></span>Not confirmed (${c.notConfirmed})</span>`:'',
  c.stale+c.awaitingApproval?`<span class="rc-legend-item"><span class="rc-legend-swatch is-warn"></span>Needs review (${c.stale+c.awaitingApproval})</span>`:'',
  c.failed?`<span class="rc-legend-item"><span class="rc-legend-swatch is-fail"></span>Failed (${c.failed})</span>`:'',
  c.notStarted?`<span class="rc-legend-item"><span class="rc-legend-swatch is-neutral"></span>No checks (${c.notStarted})</span>`:''
 ].filter(Boolean).join('');
 return `<div class="rc-health">
  <svg class="rc-health-svg" viewBox="0 0 100 10" preserveAspectRatio="none" role="img" aria-label="Release readiness bar">${rects}</svg>
  <div class="rc-health-legend"><div class="rc-legend-items">${legend}</div><span>Click any segment to filter</span></div>
 </div>`;
}

// Own-runner Setup: the mode being edited, and a pairing code that is held in memory only until dismissed.
let ownDraftMode=null,ownPairing=null;
// Site token (sites outside *.vercel.app): the status line beside its button.
let tokenNote=null;
// "Ask for more runs": whether its box is open, and the note beside its buttons.
let askMoreOpen=false,moreNote=null;
// "Check site" beside the preview field (a *.vercel.app preview): its one status line.
let checkNote=null;
// "Test connection": the line shown next to the button, built from the runner record just read from the server.
let ownNote=null;
const originOf=raw=>{try{return new URL(String(raw??'')).origin;}catch{return '';}};
async function call(name,payload={}){const r=await invoke('dashboard.'+name,payload);if(!r.ok)throw Error(r.error);return r.data;}

function render(){
 if(!board){app.innerHTML='<div class="rc-skel" role="status" aria-label="Loading the release board"><span></span><span></span><span></span></div>';return;}
 const canConfigure=board.permissions?.canConfigure===true;
 // Tickets whose run was not confirmed are counted on their own, not as "approved, not run".
 const c=boardCounts(board.counts,board.rows);
 // The headline, its line and the bar count only tickets not done in Jira; the filters below still list every ticket.
 const rc=board.readiness?boardCounts(board.readiness,board.rows.filter(r=>r.done!==true)):c,head=headline(board,rc);
 const savedQa=qaStatusOf(board);
 const q=searchQuery.trim().toLowerCase();
 // Tickets that need work come first; passed tickets last.
 const ORDER=['FAILED','STALE','NOT_CONFIRMED','AWAITING_APPROVAL','APPROVED_PENDING_CHECK','NEEDS_BROWSER','NOT_STARTED','VERIFIED_PASSED'];
 const rank=r=>{const i=ORDER.indexOf(boardState(r));return i<0?ORDER.length:i;};
 const rows=board.rows
  .filter(r=>filter==='ALL'||(filter==='APPROVED_PENDING_CHECK'?['APPROVED_PENDING_CHECK','NEEDS_BROWSER'].includes(boardState(r)):boardState(r)===filter))
  .filter(r=>!qaOnly||r.jiraStatus===savedQa)
  .filter(r=>!q||`${r.key} ${r.title} ${r.assignee??''} ${r.jiraStatus??''}`.toLowerCase().includes(q))
  .map((r,i)=>[r,i]).sort((a,b)=>rank(a[0])-rank(b[0])||a[1]-b[1]).map(x=>x[0]);
 const qaReadyCount=board.rows.filter(r=>r.jiraStatus===savedQa).length;
 // Failed tickets first, then tickets that changed after approval.
 const attention=[...board.rows.filter(r=>r.bucket==='FAILED'),...board.rows.filter(r=>r.bucket==='STALE')];
 const count=(key,n,label,tone)=>n===0&&key!=='ALL'&&filter!==key?'':`<button class="rc-count ${tone?'is-'+tone:''}${n===0?' is-zero':''}" data-filter="${key}" aria-pressed="${filter===key}"><span class="rc-count-label">${esc(label)}</span><span class="rc-count-num">${n}</span></button>`;
 const setup=onboardingState(board),hasPreview=Boolean(board.config?.defaultPreviewUrl);
 // Set up: a saved preview, or an own-runner project with a saved site to check.
 const ready=isSetUp(board);
 // Runner health is judged against the server's time from the last read, so a wrong browser clock cannot change it.
 const serverNow=Date.parse(board.ownRunner?.checkedAt)||Date.now();
 const steps=setupSteps(board,serverNow),stepSum=setupSummary(steps);
 const remainingSteps=stepSum.total-stepSum.done;
 // An optional step that is not set is not "done": count it apart so the heading does not claim it.
 const optionalLeft=steps.filter(x=>x.state==='optional').length;
 const nextStep=steps.find(s=>s.state==='attention'||s.state==='todo')??null;
 // The same count the ticket panel shows. Runs on your own runner do not use it.
 const left=board.allowance,ownMode0=board.ownRunner?.available===true&&board.ownRunner?.config?.executionMode==='OWN_RUNNER';
 const runsLeftLine=!ownMode0&&left&&Number.isSafeInteger(left.remaining)&&Number.isSafeInteger(left.limit)&&left.limit>0?`Runs left on this Jira site: ${left.remaining} of ${left.limit}`:'';
 // Shown with 2 or fewer free runs left, zero included. It opens a box here; it sends nothing.
 const more=runsLeftLine?askForMore({allowance:left,own:ownMode0}):null;
 const moreBoxHtml=more&&askMoreOpen?`
   <div class="rc-pairing" role="region" aria-label="Ask for more runs">
    <p>${esc(MORE_RUNS_NOTE)}</p>
    <p class="source">${esc(more.email)}</p>
    <p class="source" id="ask-more-text">${esc(more.body)}</p>
    <div class="actions"><button id="copy-ask-more">Copy request</button><button id="email-ask-more">Open email</button>${moreNote?`<span role="status" class="rc-inline-note ${moreNote.ok?'is-ok':'is-error'}">${esc(moreNote.text)}</span>`:''}</div>
   </div>`:'';
 const moreHtml=more?`<p class="muted" id="rc-more-runs">Need more runs? <button class="link" id="ask-more" aria-expanded="${askMoreOpen}">Ask for more</button></p>${moreBoxHtml}`:'';
 const STEP_WORDS={done:'Done',todo:'To do',attention:'Needs attention',optional:'Optional'};
 // A not-done step's action is a button: it opens the ticket it names, or moves to the control under Setup.
 const stepAction=s=>!s.action?'':s.go?.issue?`<button class="link rc-step-action" data-issue="${esc(s.go.issue)}">${esc(s.action)}</button>`:s.go?.focus?`<button class="link rc-step-action" data-step-focus="${esc(s.go.focus)}">${esc(s.action)}</button>`:`<span class="rc-step-action">${esc(s.action)}</span>`;
 const stepsHtml=`<ol class="rc-checklist" aria-label="Setup checklist">${steps.map(s=>`<li class="rc-check-item is-${s.state}"><span class="rc-check-mark" aria-hidden="true"></span><div class="rc-check-head"><span class="rc-check-title">${esc(s.title)}</span><span class="rc-check-state">${STEP_WORDS[s.state]}</span></div><span class="rc-check-status">${esc(s.status)}</span>${stepAction(s)}</li>`).join('')}</ol>`;
 // One primary action: the first ticket that needs attention, otherwise the first ticket.
 // While the first-time card is shown, its "Save preview" is the primary action instead.
 const byNeed=board.rows.map((r,i)=>[r,i]).filter(([r])=>boardState(r)!=='VERIFIED_PASSED').sort((a,b)=>rank(a[0])-rank(b[0])||(a[0].jiraStatus===savedQa?0:1)-(b[0].jiraStatus===savedQa?0:1)||a[1]-b[1]).map(x=>x[0]);
 const first=attention[0]??byNeed[0]??null;
 const firstWhy=first?`${first.key}: ${bucketLabel(first).toLowerCase()}${first.jiraStatus===savedQa?` · in “${savedQa}”`:''}`:'';
 const primaryAction=ready&&first?`<button class="primary" data-issue="${esc(first.key)}" title="${esc('Next ticket to look at. '+firstWhy)}">${attention.length?`Review blocker ${esc(first.key)}`:`Review ${esc(first.key)}`}</button>`:'';
 // One sign-in block with two options. A saved test account is used instead of a saved sign-in link (customer/admission.mjs).
 // The password and authenticator key are write-only: the page never receives them.
 const account=board.testAccount??null,savedLink=board.config?.signInPath??'';
 const signInShown=signInChoice??(account?'ACCOUNT':savedLink?'LINK':'ACCOUNT');
 const own=board.ownRunner?.available?board.ownRunner:null,ownCfg=own?.config??{},ownMode=ownDraftMode??ownCfg.executionMode??'HOSTED';
 const savedMode=own?ownCfg.executionMode??'HOSTED':'HOSTED';
 const signInUse=()=>savedMode==='OWN_RUNNER'?'Not used now. Checks run on your own runner.':account?`In use now: test account ${account.usernameMasked}.${savedLink?' The saved sign-in link is not used while a test account is saved.':''}`:savedLink?`In use now: sign-in link ${savedLink}`:'In use now: none. Checks run without signing in.';
 const accountFields=()=>`
    ${account?`<p class="muted">Saved: ${esc(account.usernameMasked)} · password · ${account.hasTotp?'authenticator key':'no authenticator key'}</p>`:''}
    <div class="form-grid">
     <div><label for="ta-login">Sign-in page</label><input id="ta-login" type="text" maxlength="200" placeholder="/login" value="${esc(accountDraft?.loginPath??account?.loginPath??'')}">
      <div class="rc-chips-bar"><span class="rc-chips-label">Common:</span>${['/login','/signin','/auth/login'].map(p=>`<button type="button" class="rc-quick-chip" data-fill-input="ta-login" data-fill-val="${p}" ${busy||!canConfigure?'disabled':''}>${p}</button>`).join('')}</div>
     </div>
     <div><label for="ta-user">Test username</label><input id="ta-user" type="text" maxlength="120" autocomplete="off" value="${esc(accountDraft?.username??'')}" placeholder="${account?'Saved. Enter again to change':'tester@example.com'}"></div>
     <div><label for="ta-pass">Test password</label><input id="ta-pass" type="password" maxlength="200" autocomplete="new-password" placeholder="${account?'Saved. Enter again to change':''}"></div>
     <div><label for="ta-totp">Authenticator setup key (the text behind the QR code), optional</label><input id="ta-totp" type="password" maxlength="160" autocomplete="off" placeholder="${account?.hasTotp?'Saved. Enter again to change':account?'None saved. For 6-digit codes':'For sites that ask for a 6-digit code'}"></div>
    </div>
    <label class="rc-check" for="ta-allow"><input type="checkbox" id="ta-allow" ${account?.allowSubmissions?'checked':''}> Allow form submissions during checks (up to 3 per run)</label>
    <p class="muted">${account?`To save a change, enter the username and password again${account.hasTotp?', and the authenticator key':''}. Saved values are never shown. `:''}Test accounts only. Never a real person's login. Used instead of the sign-in link.</p>
    <p class="muted">The password and authenticator key are kept in the app’s encrypted secret storage in Jira. When a check or a sign-in test runs, the username and password are sent to ReadyCheck’s browser to sign in. The key stays in Jira: only a 6-digit code is sent. The password, key and code are never sent to the AI model.</p>
    <div class="actions"><button id="save-test-account" ${busy||!canConfigure?'disabled':''}>${busy&&accountNote===null&&accountDraft?'Saving…':'Save test account'}</button>${account?`<button id="remove-test-account" ${busy||!canConfigure?'disabled':''}>Remove test account</button>`:''}${accountNote?`<span role="status" class="rc-inline-note ${accountNote.ok?'is-ok':'is-error'}">${esc(accountNote.text)}</span>`:''}</div>
    ${account&&canConfigure&&board.signInTest?.available===true?`<div class="actions"><button id="test-sign-in" ${busy||signInTesting?'disabled':''}>Test sign-in</button><span role="status" id="test-sign-in-note" class="rc-inline-note ${signInNote?.ok===true?'is-ok':signInNote?.ok===false?'is-error':''}">${esc(signInNote?.text??'')}</span></div>`:''}`;
 const linkFields=()=>`
    <div><label for="cfg-signin">Sign-in link</label>
     <input id="cfg-signin" type="text" maxlength="200" placeholder="/api/test-login?user=demo" value="${esc(linkDraft??savedLink)}">
     <div class="rc-chips-bar"><span class="rc-chips-label">Example:</span><button type="button" class="rc-quick-chip" data-fill-input="cfg-signin" data-fill-val="/api/test-login?user=demo" ${busy||!canConfigure?'disabled':''}>/api/test-login?user=demo</button></div>
    </div>
    <p class="muted">A page on your preview that signs in a test user. Test accounts only. This link is visible to people who can view Setup.</p>
    <div class="actions"><button id="save-signin-link" ${busy||!canConfigure?'disabled':''}>Save sign-in link</button>${savedLink?`<button id="remove-signin-link" ${busy||!canConfigure?'disabled':''}>Remove sign-in link</button>`:''}${linkNote?`<span role="status" class="rc-inline-note ${linkNote.ok?'is-ok':'is-error'}">${esc(linkNote.text)}</span>`:''}</div>`;
 const signInHtml=()=>`
   <section class="rc-signin rc-drawer-card" id="rc-account" aria-labelledby="rc-signin-h">
    <h3 id="rc-signin-h">Sign-in (optional)</h3>
    <p class="rc-signin-use" id="rc-signin-use">${esc(signInUse())}</p>
    <div class="rc-seg" role="group" aria-label="How checks sign in">
     <button type="button" data-signin-choice="ACCOUNT" aria-pressed="${signInShown==='ACCOUNT'}">Test account (username and password)</button>
     <button type="button" data-signin-choice="LINK" aria-pressed="${signInShown==='LINK'}">Sign-in link</button>
    </div>
    ${signInShown==='ACCOUNT'?accountFields():linkFields()}
   </section>`;
 // The status a ticket must be in before a run starts. It applies wherever checks run, so it has its own block and Save.
 // With the project's status names known it is a list; a saved name the project does not have stays, marked, until changed.
 const statuses=Array.isArray(board.statuses)?board.statuses:null,shownQa=qaDraft??savedQa;
 const statusHtml=()=>`
   <section class="rc-signin rc-drawer-card" id="rc-status" aria-labelledby="rc-status-h" ${ready&&setupTab!=='workflow'?'hidden':''}>
    <h3 id="rc-status-h">Ticket status for QA</h3>
    <div><label for="cfg-qa">Jira status that means ready for QA</label>
     ${statuses?`<select id="cfg-qa" ${busy||!canConfigure?'disabled':''}>${[...(statuses.includes(savedQa)?[]:[[savedQa,savedQa+' (not in this project)']]),...orderedStatuses(statuses,board.statusCounts).map(n=>[n,statusLabel(n,board.statusCounts)])].map(([v,t])=>`<option value="${esc(v)}" ${v===shownQa?'selected':''}>${esc(t)}</option>`).join('')}</select>`:`<input id="cfg-qa" type="text" maxlength="80" placeholder="Ready for QA" value="${esc(shownQa)}" ${busy||!canConfigure?'disabled':''}>`}
    </div>
    <p class="muted">Checks can run when a ticket is in this status. ReadyCheck never changes a ticket’s status.</p>
    <div class="actions"><button id="save-qa-status" ${busy||!canConfigure?'disabled':''}>Save status</button>${statusNote?`<span role="status" class="rc-inline-note ${statusNote.ok?'is-ok':'is-error'}">${esc(statusNote.text)}</span>`:''}</div>
   </section>`;
 // What the hosted browser sees and where page text goes (PRIVACY.md, "Automatic hosted connection and customer runs").
 const HOSTED_SEES='ReadyCheck’s browser opens your preview and reads the visible page text and the names of its buttons, links and fields. An AI model (Anthropic Claude Sonnet) reads that text to choose the next approved click or typed value. It does not decide pass or fail: a check passes only when the browser itself finds the exact approved text on the page after the action. The page text is saved with the result in Jira.';
 const runnerLine=r=>r?.state==='CODE_PENDING'?'Waiting for the runner to use the pairing code':[runnerHealth({paired:r?.state==='PAIRED',lastSeen:r?.lastSeen,now:serverNow}).label,r?.state==='PAIRED'&&r.version?'v'+String(r.version).replace(/^v/,''):''].filter(Boolean).join(' · ');
 // Same image name, setting names and state volume as runner/own/README.md. Settings go in a file, not on the command line.
 // The model key is the customer's own and is never entered in Jira; only the single-use pairing code is filled in.
 const BUILD_LINE='docker build -f runner/own/Dockerfile -t readycheck-runner .';
 const DOCKER_LINE='docker run --rm --read-only --tmpfs /tmp --env-file runner.env -v readycheck-state:/state readycheck-runner';
 const envLines=p=>[`READYCHECK_URL=${p.url}`,`READYCHECK_PAIRING_CODE=${p.code}`,`READYCHECK_ALLOWED_ORIGINS=${originOf(ownCfg.targetUrl)}`,'READYCHECK_MODEL_NAME=<model name>','READYCHECK_MODEL_KEY=<your model key>'].join('\n');
 // Connection status and Connect/Disconnect sit directly under the "ReadyCheck's browser" option.
 const hostedHtml=()=>`
    <div class="rc-conn rc-drawer-card" id="rc-conn">
     <div class="section-head"><strong>ReadyCheck’s browser</strong>${pill(setup.hostedConnection[0],setup.hostedConnection[1])}</div>
     <p class="muted">${esc(connectionText(board))}</p>
     <p class="muted">${HOSTED_SEES}</p>
     ${!canConfigure||setup.hostedState==='UNAVAILABLE'?'':setup.hostedState==='CONNECTED_PAUSED'?`<div class="actions"><button id="disconnect-hosted" ${busy?'disabled':''}>Disconnect ReadyCheck’s browser</button></div>`:savedMode==='OWN_RUNNER'?'':!hasPreview?'<p class="muted">Save a preview site first, then connect.</p>':`<div class="actions"><button class="primary" id="connect-hosted" ${busy?'disabled':''}>${setup.hostedState==='NOT_CONNECTED'?'Connect ReadyCheck’s browser':'Connect ReadyCheck’s browser again'}</button></div>`}
    </div>`;
 // `first` is the first-time card: the choice and, for your own runner, its fields. Connecting comes after a preview is saved.
 const locationHtml=first=>first&&!own?'':`
   <section class="rc-own ${first?'':'rc-drawer-card'}" id="rc-location" tabindex="-1" aria-labelledby="rc-own-h">
    <div class="section-head"><h3 id="rc-own-h">Where checks run</h3>${own&&ownMode!==savedMode?pill('Unsaved switch','warn'):''}</div>
    ${own?`<div class="rc-mode-cards" role="group" aria-label="Where checks run">
     <button type="button" class="rc-mode-card" data-own-mode="HOSTED" aria-pressed="${ownMode==='HOSTED'}" ${busy||!canConfigure?'disabled':''}>
      <span class="rc-mode-card-head"><span class="rc-mode-card-title">ReadyCheck’s browser</span>${savedMode==='HOSTED'?pill('Selected','pass'):''}</span>
      <span class="rc-mode-card-desc">Fastest start for public HTTPS preview sites.</span>
     </button>
     <button type="button" class="rc-mode-card" data-own-mode="OWN_RUNNER" aria-pressed="${ownMode==='OWN_RUNNER'}" ${busy||!canConfigure?'disabled':''}>
      <span class="rc-mode-card-head"><span class="rc-mode-card-title">Your own runner</span>${savedMode==='OWN_RUNNER'?pill('Selected','pass'):''}</span>
      <span class="rc-mode-card-desc">Docker runner inside your private network.</span>
     </button>
    </div>`:''}
    ${ownMode==='OWN_RUNNER'?`
    <p class="muted">The browser runs inside your network and signs in your way. ReadyCheck never receives a password or contacts your site.</p>
    <div class="form-grid">
     <div><label for="own-target">Site to check</label><input id="own-target" type="url" maxlength="300" placeholder="https://staging.example.internal/" value="${esc(ownCfg.targetUrl??'')}"></div>
     <div><label for="own-evidence">What the result shows in Jira</label><select id="own-evidence">
      ${[['VERDICT_ONLY','Pass or fail only'],['REDACTED_LINES','Short lines, sensitive text hidden'],['FULL','Full evidence lines']].map(([v,t])=>`<option value="${v}" ${(ownCfg.evidencePolicy??'REDACTED_LINES')===v?'selected':''}>${t}</option>`).join('')}
     </select></div>
    </div>
    <label class="rc-check" for="own-allow"><input type="checkbox" id="own-allow" ${ownCfg.allowSubmissions?'checked':''}> Allow form submissions during checks</label>`:first?`<p class="muted">${HOSTED_SEES}</p>`:hostedHtml()}
    ${own&&(ownMode==='OWN_RUNNER'||ownMode!==savedMode)?`<div class="actions"><button class="${first?'primary':''}" id="save-own-runner" ${busy||!canConfigure?'disabled':''}>Save</button><span class="muted">Changing this means approving checks again.</span></div>`:''}
    ${own&&ownMode==='OWN_RUNNER'&&savedMode==='OWN_RUNNER'?`
    <p class="rc-runner-status" role="status">Runner: ${esc(runnerLine(own.runner))}</p>
    ${canConfigure?`<div class="actions"><button id="test-own-runner" ${busy?'disabled':''}>Test connection</button>${ownNote?`<span role="status" id="own-runner-note" class="rc-inline-note ${ownNote.ok?'is-ok':'is-error'}">${esc(ownNote.text)}</span>`:''}</div>`:''}
    <div class="actions"><button id="pair-own-runner" ${busy||!canConfigure?'disabled':''}>${own.runner?.state==='PAIRED'?'Pair a new runner':'Pair runner'}</button>${own.runner?.state&&own.runner.state!=='NOT_PAIRED'?`<button id="revoke-own-runner" ${busy||!canConfigure?'disabled':''}>Disconnect runner</button>`:''}</div>
    ${own.runner?.state==='PAIRED'?'<p class="muted">Pairing a new runner disconnects the current one immediately.</p>':''}
    ${ownPairing?`
    <div class="rc-pairing" role="region" aria-label="Pairing code">
     <p><strong>Pairing code (shown once, valid 10 minutes)</strong></p>
     <p class="source" id="own-code">${esc(ownPairing.code)}</p>
     <p class="muted">1. Build the runner image once, from the ReadyCheck source folder:</p>
     <p class="source">${BUILD_LINE}</p>
     <p class="muted">2. Put these lines in a file named <code>runner.env</code>, then fill in your model name and model key. Keep the file private. The model key is never entered in Jira.</p>
     <p class="source" id="own-env">${esc(envLines(ownPairing))}</p>
     <p class="muted">3. Start the runner:</p>
     <p class="source" id="own-docker">${DOCKER_LINE}</p>
     <p class="muted">After the first start, remove the pairing code line from the file.</p>
     <div class="actions"><button id="copy-own-env">Copy file lines</button><button id="copy-own-docker">Copy command</button><button id="hide-own-pairing">Done</button></div>
    </div>`:''}`:''}
   </section>`;
 // The marker the hosted browser requires at /readycheck-fixture.json (forge/src/shared/target.mjs; same content as runner/agent/README.md).
 const MARKER_FILE='{"protocol":"readycheck-browser-v1","synthetic":true,"reset":"fresh-browser-context","persistence":"browser-only"}';
 // Any public https site (only when the switch is on). A site outside *.vercel.app also needs this project's site token in its marker file.
 const anyHost=board.anyHost===true,savedPreview=board.config?.defaultPreviewUrl??'';
 const isVercel=raw=>{try{return new URL(raw).hostname.endsWith('.vercel.app');}catch{return false;}};
 const needsToken=anyHost&&Boolean(savedPreview)&&!isVercel(savedPreview);
 const siteToken=needsToken&&board.siteToken?.token?board.siteToken:null;
 // A saved *.vercel.app preview needs no token: its "Check site" button sits beside the preview field.
 const checkVercel=canConfigure&&Boolean(savedPreview)&&isVercel(savedPreview);
 const TOKEN_PLACE='rc1_YOUR_SITE_TOKEN';
 const markerText=needsToken?(siteToken?siteToken.marker:MARKER_FILE.slice(0,-1)+',"owners":["'+TOKEN_PLACE+'"]}'):MARKER_FILE;
 const siteTokenHtml=()=>needsToken?`
   <div class="rc-pairing" role="region" aria-label="Site token" id="site-token-block" tabindex="-1">
    <p><strong>Site token</strong></p>
    <p class="muted">Shows that the owner of this site agreed to these checks. It is not a password. Add it to the marker file on the site.</p>
    ${siteToken?`<p class="source" id="site-token">${esc(siteToken.token)}</p>
    <p class="muted">Marker file to publish at <code>/readycheck-fixture.json</code>:</p>
    <p class="source" id="site-marker">${esc(siteToken.marker)}</p>`:`<p class="muted">${canConfigure?'No site token yet. Create one, then add it to the marker file.':'A Jira administrator can create the site token.'}</p>`}
    ${canConfigure?`<div class="actions"><button id="create-site-token" ${busy?'disabled':''}>${siteToken?'Replace':'Create'}</button>${siteToken?`<button id="copy-site-token">Copy token</button><button id="copy-site-marker">Copy marker file</button><button id="check-site" ${busy?'disabled':''}>Check site</button>`:''}${tokenNote?`<span role="status" class="rc-inline-note ${tokenNote.ok?'is-ok':'is-error'}">${esc(tokenNote.text)}</span>`:''}</div>`:''}
    ${siteToken?'<p class="muted">Check site looks for the marker file and the token on the site. It does not start a run.</p><p class="muted">Replace makes a new token. The old one stops working at once.</p>':''}
   </div>`:'';
 // Compact Environment & Allowance bar at top of active board.
 const activeHost=savedMode==='OWN_RUNNER'?hostOf(ownCfg.targetUrl):hostOf(savedPreview);
 const envBarHtml=ready?`
  <div class="rc-env-bar" aria-label="Project environment">
   <div class="rc-env-items">
    <span class="rc-env-item">
     <span class="rc-env-dot is-${setup.connection[1]}" aria-hidden="true"></span>
     <button class="link" data-open-tab="runner" data-open-focus="${savedMode==='OWN_RUNNER'?'rc-location':'connect-hosted'}">${esc(setup.connection[0])}</button>
    </span>
    ${activeHost?`<span class="rc-env-sep" aria-hidden="true">·</span><span class="rc-env-item">Site: <button class="link" data-open-tab="runner" data-open-focus="${savedMode==='OWN_RUNNER'?'own-target':'cfg-preview'}">${esc(activeHost)}</button></span>`:''}
    <span class="rc-env-sep" aria-hidden="true">·</span>
    <span class="rc-env-item">QA status: <button class="link" data-open-tab="workflow" data-open-focus="rc-status">${esc(savedQa)}</button></span>
   </div>
   <div class="rc-env-right">
    ${runsLeftLine?`<span class="rc-allowance-badge${more?' is-low':''}" id="rc-env-runs">${esc(runsLeftLine)}</span>`:savedMode==='OWN_RUNNER'?'<span class="muted">Own runner</span>':''}
    ${more&&!showSettings?`<button class="link" id="ask-more" aria-expanded="${askMoreOpen}">Ask for more</button>`:''}
   </div>
  </div>
  ${more&&!showSettings?moreBoxHtml:''}`:'';

 // Non-admin read-only setup summary inside drawer (replaces wall of disabled inputs).
 const readOnlySetupHtml=()=>`
  <div class="rc-drawer-body">
   <p class="muted">You have view-only access to project settings. Ask a Jira administrator with project administration access to make changes. You can still read checks and saved results on every ticket.</p>
   <div class="rc-summary-list">
    <div class="rc-summary-row"><span>Where checks run</span><strong>${savedMode==='OWN_RUNNER'?'Your own runner':'ReadyCheck’s browser'}</strong></div>
    <div class="rc-summary-row"><span>Site to check</span><strong>${esc(savedMode==='OWN_RUNNER'?(ownCfg.targetUrl||'Not set'):(savedPreview||'Not set'))}</strong></div>
    <div class="rc-summary-row"><span>Connection</span>${pill(setup.connection[0],setup.connection[1])}</div>
    <div class="rc-summary-row"><span>Sign-in</span><strong>${esc(signInUse())}</strong></div>
    <div class="rc-summary-row"><span>Ticket status for QA</span><strong>${esc(savedQa)}</strong></div>
    ${runsLeftLine?`<div class="rc-summary-row"><span>Hosted runs</span><strong>${esc(runsLeftLine)}</strong></div>`:''}
   </div>
   ${stepsHtml}
  </div>`;

 const drawerTabBtn=(id,label,badge='')=>`<button type="button" class="rc-drawer-tab" role="tab" data-setup-tab="${id}" aria-selected="${setupTab===id}">${esc(label)}${badge?`<span class="rc-badge-count">${esc(badge)}</span>`:''}</button>`;

 const formHtml=primary=>`
   ${canConfigure?'':'<p role="status">Ask a Jira administrator with project administration access to save the preview. You can still read checks and saved results.</p>'}
   ${primary?locationHtml(true):''}
   ${ownMode==='OWN_RUNNER'?(primary?'':statusHtml()):`
   <fieldset ${busy||!canConfigure?'disabled':''}>
   <div class="${primary?'':'rc-drawer-panel rc-drawer-card'}" ${primary?'':`role="tabpanel" data-panel="runner" ${setupTab==='runner'?'':'hidden'}`}>
    ${primary?'':'<h3>Preview site</h3>'}
    <div><label for="cfg-preview">Preview site</label>
     <div class="rc-url-row"><input id="cfg-preview" type="url" placeholder="${anyHost?'https://test.my-site.com/':'https://my-app.vercel.app/'}" value="${esc(board.config?.defaultPreviewUrl??'')}"><button class="${primary?'primary':''}" id="save-config" ${busy||!canConfigure?'disabled':''}>Save preview</button>${checkVercel?`<button id="check-site" ${busy?'disabled':''}>Check site</button>`:''}</div>
     ${checkVercel&&checkNote?`<p role="status" class="rc-inline-note ${checkNote.ok?'is-ok':'is-error'}">${esc(checkNote.text)}</p>`:''}
     ${canConfigure&&!board.config?.defaultPreviewUrl?`<p class="rc-hint">No test site of your own yet? <button class="link" id="use-demo-preview" ${busy?'disabled':''}>Use the ReadyCheck demo shop</button> It is a public sample catalogue made for trying ReadyCheck. Then press Save preview.</p>`:''}
    </div>
    ${anyHost?`<p class="muted">A public https test site that has the ReadyCheck marker file. No real customer data. Test accounts only.${own?' A site that is not public: use your own runner.':''}</p>
    ${siteTokenHtml()}`:`<p class="muted">A public <code>*.vercel.app</code> test site that has the ReadyCheck marker file. No real customer data. Test accounts only.${own?' Any other site: use your own runner.':''}</p>`}
    <details class="rc-fold"><summary>How to add the marker file</summary>
     <p class="muted">Add a file named <code>readycheck-fixture.json</code> at the top level of the site, so it opens at <code>/readycheck-fixture.json</code>, with this content:</p>
     <p class="source">${esc(markerText)}</p>
     <p class="muted">Save the home address of the site, with nothing after the slash. The home page must not load script files.</p>
     ${anyHost?`<p class="muted">A site that is not on <code>*.vercel.app</code> must list this project’s site token under <code>owners</code> (up to 10 tokens) and serve the file as <code>application/json</code>. The address cannot be an IP address and cannot use a port.</p>
     <p class="muted">Optional: add <code>"build":"your-build-name"</code> (letters, numbers, dot, dash, underscore, up to 64) to show a build name on the ticket.</p>`:''}
    </details>
   </div>
   ${primary?'':`<div class="rc-drawer-panel" role="tabpanel" data-panel="signin" ${setupTab==='signin'?'':'hidden'}>${signInHtml()}</div>`}
   <div class="${primary?'':'rc-drawer-panel'}" ${primary?'':`role="tabpanel" data-panel="workflow" ${setupTab==='workflow'?'':'hidden'}`}>
    ${statusHtml()}
    <div class="${primary?'':'rc-drawer-card'}">
     <details class="rc-fold" ${primary?'':'open'}><summary>More options</summary><div class="form-grid"><div><label for="cfg-repo">GitHub repository (owner/repo)</label><input id="cfg-repo" type="text" placeholder="org/repo" value="${esc(board.config?.repository??'')}"></div>
      <div><label for="cfg-vproj">${anyHost?'Vercel project slug (optional, Vercel only)':'Vercel project slug'}</label><input id="cfg-vproj" type="text" placeholder="my-app" value="${esc(board.config?.vercelProject??'')}"></div>
      <div><label for="cfg-vteam">${anyHost?'Vercel team slug (optional, Vercel only)':'Vercel team slug'}</label><input id="cfg-vteam" type="text" placeholder="my-team" value="${esc(board.config?.vercelTeam??'')}"></div>
     </div>
     ${primary?'':`<div class="actions"><button id="save-integrations" ${busy||!canConfigure?'disabled':''}>Save metadata</button><span class="muted">Links pull requests and Vercel previews to tickets.</span></div>`}
     </details>
    </div>
   </div>
   </fieldset>`}`;

 // Tabbed Slide-Over Setup Drawer.
 const setupDrawerHtml=ready&&showSettings?`
  <div class="rc-drawer-backdrop" id="setup-backdrop">
   <aside class="rc-drawer" role="dialog" aria-label="Project setup">
    <div class="rc-drawer-head">
     <div class="rc-drawer-title-row">
      <div>
       <div class="rc-brand"><h3>Setup</h3>${canConfigure?'':pill('Admins only')}</div>
       <p class="muted">Saving settings here never starts a browser run.</p>
      </div>
      <button id="toggle-settings" aria-expanded="true">Close setup</button>
     </div>
     ${canConfigure?`<div class="rc-drawer-tabs" role="tablist" aria-label="Setup sections">
      ${drawerTabBtn('checklist','Checklist',remainingSteps?String(remainingSteps):'')}
      ${drawerTabBtn('runner','Site & Runner')}
      ${drawerTabBtn('signin','Sign-in')}
      ${drawerTabBtn('workflow','Workflow & More')}
     </div>`:''}
    </div>
    ${canConfigure?`<div class="rc-drawer-body">
     ${notice?`<p role="status" class="rc-notice">${esc(notice)}</p>`:''}
     <div class="rc-drawer-panel" role="tabpanel" data-panel="checklist" ${setupTab==='checklist'?'':'hidden'}>
      <div class="section-head"><strong>Setup checklist (${stepSum.done-optionalLeft} of ${stepSum.total-optionalLeft} required steps done${optionalLeft?`, ${optionalLeft} optional step not set`:''})</strong><span class="muted">Click any step to jump straight to it</span></div>
      ${stepsHtml}
      ${runsLeftLine?`<div class="rc-drawer-card"><div class="section-head"><strong>Hosted run allowance</strong><span class="rc-allowance-badge${more?' is-low':''}">${esc(runsLeftLine)}</span></div><p class="muted" id="rc-runs-left">${esc(runsLeftLine)}</p>${moreHtml}</div>`:''}
     </div>
     <div class="rc-drawer-panel" role="tabpanel" data-panel="runner" ${setupTab==='runner'?'':'hidden'}>
      ${locationHtml(false)}
     </div>
     ${formHtml(false)}
    </div>`:readOnlySetupHtml()}
   </aside>
  </div>`:'';

 // Single setup callout above the board (never duplicate two setup surfaces at once).
 const setupCalloutHtml=!ready
  ?onboardingHtml(board,{form:formHtml(true),hostedChosen:ownMode==='HOSTED'})
  :!showSettings&&!setup.folded
   ?onboardingHtml(board)
   :!showSettings&&!stepSum.complete
    ?`<div class="rc-setup-banner"><div class="rc-setup-banner-left"><span class="rc-setup-pill">${stepSum.done}/${stepSum.total}</span><span><strong>Setup in progress:</strong> ${esc(nextStep?`${nextStep.title} (${nextStep.status})`:`${stepSum.done} of ${stepSum.total} done`)}</span></div><button id="finish-setup">${esc(nextStep?.action||'Finish setup')}</button></div>`
    :'';

 app.innerHTML=`
  ${envBarHtml}

  <header class="rc-hero">
   <div class="rc-hero-top">
    <div class="rc-hero-copy">
     <div class="rc-brand">${pill(head.pill[0],head.pill[1])}<span class="muted">${(board.rows?.length??0)<(board.limit??25)?`All ${esc(board.rows?.length??0)} tickets in ${esc(board.projectKey)}`:`The ${esc(board.limit??25)} most recently updated tickets in ${esc(board.projectKey)}`} · Updated ${esc(when(board.generatedAt))}</span></div>
     <h1>${esc(head.title)}</h1>
     ${remaining(rc)?`<p class="rc-sub">${esc(remaining(rc))}</p>`:''}
    </div>
    <div class="rc-hero-actions">
     ${primaryAction}
     ${ready&&first?`<span class="rc-next-why muted">${esc(firstWhy)}</span>`:''}
     ${ready&&!showSettings?`<button id="toggle-settings" aria-expanded="false">Setup${remainingSteps?`<span class="rc-badge-count">${remainingSteps}</span>`:''}</button>`:''}
     <button id="refresh" ${busy?'disabled':''}>Refresh</button>
    </div>
   </div>
   ${healthBarHtml(rc)}
  </header>

  ${notice&&!showSettings?`<p role="status" class="rc-notice">${esc(notice)}</p>`:''}

  ${setupCalloutHtml}

  <section class="rc-board-card" aria-labelledby="rc-tickets-h">
   <div class="rc-toolbar">
    <div class="rc-counts" role="group" aria-label="Filter tickets by ReadyCheck status">
     ${count('ALL',c.total,'All','')}
     ${count('FAILED',c.failed,'Failed','fail')}
     ${count('STALE',c.stale,'Out of date','warn')}
     ${count('NOT_CONFIRMED',c.notConfirmed,'Not confirmed','warn')}
     ${count('AWAITING_APPROVAL',c.awaitingApproval,'Needs approval','warn')}
     ${count('APPROVED_PENDING_CHECK',c.approvedPendingCheck+c.needsBrowser,'Approved, not run yet','info')}
     ${count('NOT_STARTED',c.notStarted,'No checks yet','')}
     ${count('VERIFIED_PASSED',c.verifiedPassed,'Passed','pass')}
    </div>
    <div class="rc-triage-row">
     <div class="rc-triage-controls">
      <div class="rc-search-wrap">
       <label for="board-search" class="sr-only">Search tickets</label>
       <input id="board-search" type="search" placeholder="Filter by key, title, or assignee" value="${esc(searchQuery)}">
       ${searchQuery?'<button type="button" class="rc-search-clear" id="clear-search" aria-label="Clear search">✕</button>':''}
      </div>
      <button type="button" class="rc-qa-toggle" id="toggle-qa-only" aria-pressed="${qaOnly}"><span class="rc-qa-dot" aria-hidden="true"></span>In “${esc(savedQa)}” (${qaReadyCount})</button>
     </div>
     <h2 id="rc-tickets-h" class="muted">Tickets (${rows.length})</h2>
    </div>
   </div>

   ${rows.length?`<div class="table-wrap"><table class="board-table"><thead><tr><th scope="col">Ticket</th><th scope="col">Jira status</th><th scope="col">ReadyCheck</th><th scope="col">Latest result</th></tr></thead><tbody>
    ${rows.map(r=>{const bm=metaOf(r),version=r.checksVersion??r.revision,inQa=r.jiraStatus===savedQa;
     const subParts=[r.assignee&&r.assignee!=='Unassigned'?r.assignee:'Unassigned',r.criteriaCount?`${plural(r.criteriaCount,'check')}${version?` · v${version}`:''}`:'No checks yet'];
     return `<tr class="rc-row-clickable" data-row-issue="${esc(r.key)}">
      <td><div class="rc-ticket"><button class="link issue-link" data-issue="${esc(r.key)}">${esc(r.key)}</button><div class="rc-ticket-body"><span class="rc-ticket-title" title="${esc(r.title)}">${esc(r.title)}</span><span class="rc-row-sub">${esc(subParts.join(' · '))}</span></div></div></td>
      <td data-label="Jira status"><span class="pill ${inQa?'pill-qa':'pill-neutral'}" title="${esc(inQa?'Matches QA status: eligible for browser runs':'Move to '+savedQa+' to run checks')}">${inQa?'<span class="rc-qa-dot" aria-hidden="true"></span>':''}${esc(r.jiraStatus)}</span></td>
      <td data-label="ReadyCheck"><div class="rc-cell">${pill(bucketLabel(r),bm.tone)}</div></td>
      <td data-label="Latest result"><div class="rc-cell"><div class="rc-result-stack">${r.latestSummary?`<span class="rc-result-main">${esc(resultSummary(r.latestSummary))}</span><span class="rc-version">${esc([r.latestMode==='FORGE_INSTANT_PREVIEW'?'Quick page check':'',r.latestAt?shortWhen(r.latestAt):''].filter(Boolean).join(' · '))}</span>`:`<span class="muted">${r.criteriaCount?'Not run yet':'—'}</span>`}</div><span class="rc-row-open" aria-hidden="true">Open →</span></div></td>
     </tr>`;}).join('')}
   </tbody></table></div>`:`<div class="rc-empty-board"><p class="muted">No tickets match this filter.</p>${filter!=='ALL'||qaOnly||searchQuery?'<button id="reset-filters">Reset filters</button>':''}</div>`}
  </section>

  ${setupDrawerHtml}
 `;

 // ---- Event Wiring ----
 document.getElementById('finish-setup')?.addEventListener('click',()=>{
  showSettings=true;
  if(nextStep?.go?.focus){setupTab=tabForFocus(nextStep.go.focus);pendingFocus=nextStep.go.focus;}
  else if(nextStep?.go?.issue){router.navigate(`/browse/${nextStep.go.issue}`);return;}
  else setupTab='checklist';
  render();
 });
 document.getElementById('start-setup')?.addEventListener('click',()=>{showSettings=true;setupTab='runner';pendingFocus=ownRunnerSaved(board)?'rc-location':'cfg-preview';render();});
 for(const b of app.querySelectorAll('[data-open-tab]'))b.onclick=()=>{showSettings=true;setupTab=b.dataset.openTab;pendingFocus=b.dataset.openFocus||null;render();};
 for(const b of app.querySelectorAll('[data-setup-tab]'))b.onclick=()=>{setupTab=b.dataset.setupTab;render();};
 document.getElementById('setup-backdrop')?.addEventListener('click',e=>{if(e.target.id==='setup-backdrop'){showSettings=false;render();}});
 // Checklist actions: open Setup on the saved run location and move to the control the step names.
 for(const b of app.querySelectorAll('[data-step-focus]'))b.onclick=()=>{showSettings=true;ownDraftMode=null;setupTab=tabForFocus(b.dataset.stepFocus);if(b.dataset.stepFocus==='ta-login')signInChoice='ACCOUNT';pendingFocus=b.dataset.stepFocus;render();};
 for(const b of app.querySelectorAll('[data-fill-input]'))b.onclick=()=>{const el=document.getElementById(b.dataset.fillInput);if(el){el.value=b.dataset.fillVal;el.focus();}};
 for(const action of ['connect','disconnect'])document.getElementById(action+'-hosted')?.addEventListener('click',async()=>{
  if(busy)return;busy=true;notice='';render();
  try{board.hostedSetup=await call(action);notice=action==='connect'?'Connected to ReadyCheck’s browser. Nothing runs from this page.':'Disconnected from ReadyCheck’s browser. Saved results stay on the Jira tickets.';}
  catch(e){notice=e.message;}finally{busy=false;render();}
 });
 document.getElementById('refresh').onclick=load;
 const toggle=document.getElementById('toggle-settings');
 if(toggle)toggle.onclick=()=>{showSettings=!showSettings;if(showSettings&&!canConfigure)setupTab='checklist';render();};
 for(const b of app.querySelectorAll('[data-filter]'))b.onclick=()=>{filter=b.dataset.filter;render();};
 const searchEl=document.getElementById('board-search');
 if(searchEl)searchEl.oninput=()=>{const pos=searchEl.selectionStart;searchQuery=searchEl.value;render();const next=document.getElementById('board-search');if(next){next.focus();try{next.setSelectionRange(pos,pos);}catch{}}};
 document.getElementById('clear-search')?.addEventListener('click',()=>{searchQuery='';render();document.getElementById('board-search')?.focus();});
 document.getElementById('toggle-qa-only')?.addEventListener('click',()=>{qaOnly=!qaOnly;render();});
 document.getElementById('reset-filters')?.addEventListener('click',()=>{filter='ALL';qaOnly=false;searchQuery='';render();});
 for(const b of app.querySelectorAll('[data-issue]'))b.onclick=e=>{e.stopPropagation();router.navigate(`/browse/${b.dataset.issue}`);};
 for(const tr of app.querySelectorAll('[data-row-issue]'))tr.onclick=()=>router.navigate(`/browse/${tr.dataset.rowIssue}`);
 // Looking at the other option only changes what is shown. Nothing is saved or removed.
 for(const b of app.querySelectorAll('[data-signin-choice]'))b.onclick=()=>{signInChoice=b.dataset.signinChoice;render();document.querySelector(`[data-signin-choice="${signInChoice}"]`)?.focus();};
 // The sign-in link has its own Save. Only the link is sent; the server keeps every other setting as it is.
 const saveLink=async(value,removing)=>{
  if(busy)return;
  if(!removing&&!value.trim()&&!(board.config?.signInPath)){linkNote={ok:false,text:'Not saved. Enter the sign-in link.'};linkDraft=null;render();document.getElementById('cfg-signin')?.focus();return;}
  busy=true;notice='';linkNote=null;linkDraft=removing?null:value;signInChoice='LINK';render();
  try{board.config=await call('saveSignInLink',{signInPath:removing?'':value});linkDraft=null;linkNote={ok:true,text:board.config.signInPath?'Sign-in link saved.':'Sign-in link removed.'};}
  catch(e){linkNote={ok:false,text:'Not saved. '+e.message};}
  finally{busy=false;render();}
 };
 document.getElementById('save-signin-link')?.addEventListener('click',()=>saveLink(document.getElementById('cfg-signin')?.value??'',false));
 document.getElementById('remove-signin-link')?.addEventListener('click',()=>saveLink('',true));
 // The QA status has its own Save. Only the status is sent; the server keeps every other setting as it is.
 document.getElementById('save-qa-status')?.addEventListener('click',async()=>{
  if(busy)return;
  const value=document.getElementById('cfg-qa')?.value??'';
  if(!value.trim()){statusNote={ok:false,text:'Not saved. Choose a status.'};qaDraft=null;render();document.getElementById('cfg-qa')?.focus();return;}
  busy=true;notice='';statusNote=null;qaDraft=value;render();
  try{board.config=await call('saveQaStatus',{qaStatus:value});qaDraft=null;statusNote={ok:true,text:'Saved.'};}
  catch(e){statusNote={ok:false,text:'Not saved. '+e.message};}
  finally{busy=false;render();document.getElementById('save-qa-status')?.focus();}
 });
 const saveAccount=document.getElementById('save-test-account');
 if(saveAccount)saveAccount.onclick=async()=>{
  const v=id=>document.getElementById(id)?.value??'';
  const input={loginPath:v('ta-login'),username:v('ta-user'),password:v('ta-pass'),totpSecret:v('ta-totp'),allowSubmissions:document.getElementById('ta-allow')?.checked===true};
  // Say what is missing next to the button, without a round trip and without clearing what was typed.
  const missing=[!input.loginPath.trim()&&'the sign-in page',!input.username.trim()&&'the test username',!input.password&&'the test password'].filter(Boolean);
  if(missing.length){accountNote={ok:false,text:'Not saved. Enter '+missing.join(' and ')+(board.testAccount?' again. Saved values are never shown.':'.')};const first=!input.loginPath.trim()?'ta-login':!input.username.trim()?'ta-user':'ta-pass';saveAccount.parentElement.querySelector('.rc-inline-note')?.remove();saveAccount.insertAdjacentHTML('afterend',`<span role="status" class="rc-inline-note is-error">${esc(accountNote.text)}</span>`);document.getElementById(first)?.focus();return;}
  // The sign-in page and username survive a failed save; the password and key are never kept in the page.
  accountDraft={loginPath:input.loginPath,username:input.username};
  busy=true;notice='';accountNote=null;signInChoice='ACCOUNT';render();
  try{board.testAccount=await call('saveTestAccount',input);accountDraft=null;signInNote=null;if(board.signInTest)board.signInTest.last=null;accountNote={ok:true,text:'Saved '+board.testAccount.usernameMasked+' with a password'+(board.testAccount.hasTotp?' and an authenticator key.':'. No authenticator key was entered.')};}
  catch(e){accountNote={ok:false,text:'Not saved. '+e.message+' Enter the password'+(input.totpSecret?' and key':'')+' again.'};}
  finally{busy=false;render();}
 };
 // Starts one test, then asks for the outcome every 3 seconds for up to 3 minutes. The line is updated in place so nothing typed is lost.
 const testSignIn=document.getElementById('test-sign-in');
 if(testSignIn)testSignIn.onclick=async()=>{
  if(busy||signInTesting)return;
  const show=(text,ok)=>{signInNote={text,ok};const el=document.getElementById('test-sign-in-note');if(el){el.textContent=text;el.className='rc-inline-note'+(ok===true?' is-ok':ok===false?' is-error':'');}};
  const lock=on=>{signInTesting=on;const b=document.getElementById('test-sign-in');if(b)b.disabled=on||busy;};
  const done=r=>{show(signInTestMessage(r.code,r.landed),r.code==='SIGN_IN_OK');if(board?.signInTest)board.signInTest.last={code:r.code,at:new Date().toISOString()};};
  lock(true);show('Testing…',null);
  try{
   let r=await call('testSignIn');
   const id=r.requestId;
   for(let n=0;r.state==='PENDING'&&n<60;n++){await new Promise(resolve=>setTimeout(resolve,3000));r=await call('signInTestStatus',{requestId:id});}
   done(r.state==='DONE'?r:{code:'SIGN_IN_TEST_EXPIRED'});
  }catch(e){show(String(e.message??'').slice(0,200)||signInTestMessage('SIGN_IN_TEST_UNAVAILABLE'),false);}
  finally{lock(false);}
 };
 const removeAccount=document.getElementById('remove-test-account');
 if(removeAccount)removeAccount.onclick=async()=>{
  busy=true;notice='';render();
  try{await call('removeTestAccount');board.testAccount=null;signInNote=null;accountNote=null;accountDraft=null;notice='Test account removed.';}
  catch(e){notice=e.message;}
  finally{busy=false;render();}
 };
 for(const b of app.querySelectorAll('[data-own-mode]'))b.onclick=()=>{ownDraftMode=b.dataset.ownMode;render();};
 const ownAction=async(work)=>{if(busy)return;busy=true;notice='';render();try{await work();}catch(e){notice=e.message;}finally{busy=false;render();}};
 const saveOwn=document.getElementById('save-own-runner');
 if(saveOwn)saveOwn.onclick=()=>{
  const mode=ownDraftMode??board.ownRunner?.config?.executionMode??'HOSTED';
  const input={executionMode:mode,targetUrl:document.getElementById('own-target')?.value??'',evidencePolicy:document.getElementById('own-evidence')?.value??'REDACTED_LINES',allowSubmissions:document.getElementById('own-allow')?.checked===true};
  return ownAction(async()=>{const saved=await call('saveOwnRunner',input);board.ownRunner=saved;ownDraftMode=null;notice=(mode==='OWN_RUNNER'?'Checks now run on your own runner.':'Checks now run in ReadyCheck’s browser.')+(saved.approvalsReset?' Approve checks again on each ticket before the next run.':'');
   // A runner still has to be paired: open Setup on the Pair button.
   if(mode==='OWN_RUNNER'&&saved.runner?.state!=='PAIRED'){showSettings=true;setupTab='runner';pendingFocus='pair-own-runner';notice+=' Next: pair a runner.';}});
 };
 const pairOwn=document.getElementById('pair-own-runner');
 if(pairOwn)pairOwn.onclick=()=>ownAction(async()=>{const r=await call('pairOwnRunner');ownPairing=r.pairing;ownNote=null;board.ownRunner={available:r.available,config:r.config,runner:r.runner,checkedAt:r.checkedAt};notice='Pairing code created. It is shown once.';});
 // Reads the runner record again from the server (not the board loaded earlier) and says what it shows.
 // Nothing is sent to the runner or to the site it checks, and no secret is read.
 const testOwn=document.getElementById('test-own-runner');
 if(testOwn)testOwn.onclick=async()=>{
  if(busy)return;busy=true;notice='';ownNote=null;render();
  try{const r=await call('ownRunnerStatus');board.ownRunner={available:r.available,config:r.config,runner:r.runner,checkedAt:r.checkedAt};ownNote=runnerConnection(r.runner,Date.parse(r.checkedAt));}
  catch(e){ownNote={ok:false,text:e.message};}
  finally{busy=false;render();document.getElementById('test-own-runner')?.focus();}
 };
 const revokeOwn=document.getElementById('revoke-own-runner');
 if(revokeOwn)revokeOwn.onclick=()=>ownAction(async()=>{board.ownRunner=await call('revokeOwnRunner');ownPairing=null;ownNote=null;notice='Runner disconnected. It can no longer fetch or report runs.';});
 for(const [button,source,done] of [['copy-own-docker','own-docker','Command copied.'],['copy-own-env','own-env','File lines copied.']]){
  const copy=document.getElementById(button);
  if(copy)copy.onclick=async()=>{try{await navigator.clipboard.writeText(document.getElementById(source).textContent);notice=done;}catch{notice='Copy did not work here. Select the text and copy it.';}render();};
 }
 // Ask for more runs: open the box, copy the request, or open the person's email program. Nothing is sent from here.
 const askMore=document.getElementById('ask-more'),copyMore=document.getElementById('copy-ask-more'),emailMore=document.getElementById('email-ask-more');
 if(askMore)askMore.onclick=()=>{askMoreOpen=!askMoreOpen;moreNote=null;render();document.getElementById('ask-more')?.focus();};
 if(copyMore)copyMore.onclick=async()=>{try{await navigator.clipboard.writeText(document.getElementById('ask-more-text').textContent);moreNote={ok:true,text:'Request copied.'};}catch{moreNote={ok:false,text:'Copy did not work here. Select the text and copy it.'};}render();};
 if(emailMore&&more)emailMore.onclick=()=>router.open(more.mailto);
 // Site token: create or replace it (the server checks the administrator permission), and copy the marker file.
 const createToken=document.getElementById('create-site-token');
 if(createToken)createToken.onclick=async()=>{
  if(busy)return;busy=true;notice='';tokenNote=null;render();
  try{const replaced=Boolean(board.siteToken?.token);board.siteToken=await call('createSiteToken');board.siteCheck={hasToken:true,ok:null,at:null,origin:board.siteToken?.origin??originOf(board.config?.defaultPreviewUrl)};tokenNote={ok:true,text:(replaced?'New token created.':'Token created.')+' Add it to the marker file, then press Check site.'};}
  catch(e){tokenNote={ok:false,text:e.message};}
  finally{busy=false;render();}
 };
 // "Check site": the server inspects the saved preview as a run would and answers with one fixed line. No run is started.
 // Fills the address only; saving stays a separate, deliberate click.
 document.getElementById('use-demo-preview')?.addEventListener('click',()=>{const i=document.getElementById('cfg-preview');if(i){i.value=DEMO_PREVIEW_URL;i.focus();}});
 const checkSite=document.getElementById('check-site');
 if(checkSite)checkSite.onclick=async()=>{
  if(busy)return;busy=true;notice='';tokenNote=null;checkNote=null;render();
  let note;
  try{const r=await call('checkSite');if(r.check&&board.anyHost===true)board.siteCheck=r.check;note={ok:r.ok===true,text:r.text};}
  catch(e){note={ok:false,text:e.message};}
  if(needsToken)tokenNote=note;else checkNote=note;
  busy=false;render();document.getElementById('check-site')?.focus();
 };
 const copyMarker=document.getElementById('copy-site-marker');
 const copyToken=document.getElementById('copy-site-token');
 if(copyToken)copyToken.onclick=async()=>{try{await navigator.clipboard.writeText(document.getElementById('site-token').textContent);tokenNote={ok:true,text:'Token copied.'};}catch{tokenNote={ok:false,text:'Copy did not work here. Select the text and copy it.'};}render();};
 if(copyMarker)copyMarker.onclick=async()=>{try{await navigator.clipboard.writeText(document.getElementById('site-marker').textContent);tokenNote={ok:true,text:'Marker file copied.'};}catch{tokenNote={ok:false,text:'Copy did not work here. Select the text and copy it.'};}render();};
 const hideOwn=document.getElementById('hide-own-pairing');
 if(hideOwn)hideOwn.onclick=()=>{ownPairing=null;render();};
 const saveBtn=document.getElementById('save-config');
 if(saveBtn)saveBtn.onclick=async()=>{
  const input={
    defaultPreviewUrl:document.getElementById('cfg-preview').value,
    repository:document.getElementById('cfg-repo').value,
    vercelProject:document.getElementById('cfg-vproj').value,
    vercelTeam:document.getElementById('cfg-vteam').value,
    qaStatus:document.getElementById('cfg-qa').value
  };
  const priorPreview=board.config?.defaultPreviewUrl??'';
  busy=true;notice='';render();
  try{
   const saved=await call('saveConfig',input);
   board.config=saved;
   // The connection is tied to the preview address: a new address has to be connected again.
   if(board.hostedSetup?.state==='CONNECTED_PAUSED'&&saved.defaultPreviewUrl!==priorPreview)board.hostedSetup={...board.hostedSetup,state:'PREVIEW_CHANGED'};
   // Hosted projects still need the browser connected: say so and show the Connect button.
   const connectLeft=Boolean(saved.defaultPreviewUrl)&&!ownRunnerSaved(board)&&board.ownRunner?.config?.executionMode!=='OWN_RUNNER'&&onboardingState(board).needsConnect;
   notice=!saved.defaultPreviewUrl?'Settings saved.':connectLeft?'Preview saved. One step left: connect ReadyCheck’s browser.':'Preview saved. Open a ticket to write and approve its checks. Saving a preview does not start a run.';
   linkNote=null;linkDraft=null;statusNote=null;qaDraft=null;
   if(saved.testAccountRemoved){board.testAccount=null;notice='Preview changed: test account removed, enter it again.'+(connectLeft?' One step left: connect ReadyCheck’s browser.':'');}
   // A site token belongs to one address: a new address needs a new token.
   if(saved.defaultPreviewUrl!==priorPreview){board.siteToken=null;tokenNote=null;checkNote=null;if(board.anyHost===true)board.siteCheck=saved.defaultPreviewUrl?{hasToken:false,ok:null,at:null,origin:originOf(saved.defaultPreviewUrl)}:null;if(saved.siteTokenRemoved)notice+=' The site token was removed: create a new one.';}
   if(connectLeft){showSettings=true;setupTab='runner';ownDraftMode=null;pendingFocus='connect-hosted';}
  }catch(e){notice=e.message;}
  finally{busy=false;render();}
 };
 document.getElementById('save-integrations')?.addEventListener('click',()=>saveBtn?.onclick?.());
 // Move to the control a checklist action or a save pointed at. Skipped while a request is in flight (the page redraws when it ends).
 if(pendingFocus&&!busy){
  const el=document.getElementById(pendingFocus)??document.getElementById('rc-location');pendingFocus=null;
  if(el){el.closest('details')?.setAttribute('open','');el.scrollIntoView({block:'center'});el.focus({preventScroll:true});}
 }
}
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&showSettings){showSettings=false;render();}});
async function load(){
 busy=true;notice='';render();
 try{board=await call('load');}
 catch(e){app.innerHTML=`<h1>Unable to load the release board</h1><p role="alert" class="error">${esc(e.message)}</p><button id="retry">Try again</button>`;document.getElementById('retry').onclick=load;busy=false;return;}
 busy=false;render();
}
try{await view.theme.enable();}catch{}
await load();

mountPrivacyControls({parent:app.parentElement,call,onFreeze:()=>{app.innerHTML='<h1>ReadyCheck data removal</h1><p>Changes are frozen for this installation. Use the privacy section below to check progress, or contact support.</p>';}});
