import {validatePreviewUrl} from './project-config.mjs';
import {setupSteps,ownRunnerSaved} from '../dashboard/setup-steps.mjs';
import {runnerHealth} from '../shared/runner-health.mjs';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// Onboarding is review setup only. It has no execution, approval or budget writes.
// Everything shown about the connection comes from board.hostedSetup.state; nothing is assumed.
const CONNECTION={
 CONNECTED_PAUSED:['ReadyCheck’s browser connected','pass'],
 NOT_CONNECTED:['ReadyCheck’s browser not connected','warn'],
 DISCONNECTED:['ReadyCheck’s browser not connected','warn'],
 PREVIEW_CHANGED:['Connect again: preview changed','warn'],
 REVOKED:['ReadyCheck’s browser access withdrawn','warn'],
 SETUP_UNCONFIRMED:['Connection not confirmed','neutral'],
 UNAVAILABLE:['Browser checks are not available on this site yet','neutral']
};
export function onboardingState(board={}){
 let preview='';
 try{preview=validatePreviewUrl(board.config?.defaultPreviewUrl,{anyHost:board.anyHost===true});}catch{}
 const hostedState=board.hostedSetup?.state??'UNAVAILABLE';
 const hasChecks=Array.isArray(board.rows)&&board.rows.some(r=>r?.criteriaCount>0);
 // A project set to "Your own runner" with a saved address is set up without a preview or a hosted connection.
 const ownRunner=ownRunnerSaved(board),paired=ownRunner&&board.ownRunner.runner?.state==='PAIRED';
 // Online is judged against the server's time from the last read (shared/runner-health.mjs), as on Setup.
 const health=runnerHealth({paired,lastSeen:board.ownRunner?.runner?.lastSeen,now:Date.parse(board.ownRunner?.checkedAt)||Date.now()});
 // Hosted projects are not finished until the browser is connected (where connecting is offered at all).
 const needsConnect=Boolean(preview)&&!ownRunner&&!['CONNECTED_PAUSED','UNAVAILABLE'].includes(hostedState);
 return {
  preview,
  reviewReady:Boolean(preview),
  canConfigure:board.permissions?.canConfigure===true,
  firstIssue:board.rows?.[0]?.key??null,
  hostedState,
  ownRunner,
  hostedConnection:CONNECTION[hostedState]??['Connection not confirmed','neutral'],
  needsConnect,
  connection:ownRunner?(health.online?['Runner online','pass']:paired?['Runner offline','warn']:['Runner not paired','warn']):CONNECTION[hostedState]??['Connection not confirmed','neutral'],
  // Once the site to check is saved, a ticket has saved checks and the connection needs nothing,
  // the card has done its job and lives under the Setup button.
  folded:ownRunner?hasChecks&&paired:Boolean(preview)&&hasChecks&&['CONNECTED_PAUSED','UNAVAILABLE'].includes(hostedState),
  executionEnabled:false,
  approvalRequired:true,
  title:ownRunner?(paired?'Ready to review tickets':'Pair your runner to finish setup'):!preview?'Get started with ReadyCheck':needsConnect?'Connect the browser to finish setup':'Ready to review tickets',
  executionMessage:'Connecting a project to ReadyCheck’s browser is not available on this site yet, so browser checks cannot run. You can still write and approve checks. Saving a preview or approving checks does not start a run.'
 };
}
const hostedLabels={NOT_CONNECTED:'This project is not connected to ReadyCheck’s browser yet.',DISCONNECTED:'This project was disconnected from ReadyCheck’s browser.',REVOKED:'Access to ReadyCheck’s browser was withdrawn for this project. Contact support before connecting again.',SETUP_UNCONFIRMED:'The connection to ReadyCheck’s browser could not be confirmed. Refresh this page; if this stays, connect again.',PREVIEW_CHANGED:'The preview address changed after this project was connected. Connect again so the new address is used.'};
// What the connection is, in one sentence.
export function connectionText(board){
 const s=onboardingState(board);
 if(s.hostedState==='CONNECTED_PAUSED')return 'This project is connected to ReadyCheck’s browser. Connecting does not start a run, and the checks still need approval in Jira.';
 if(s.hostedState==='UNAVAILABLE')return s.executionMessage;
 return (hostedLabels[s.hostedState]??'The connection to ReadyCheck’s browser is in an unexpected state. Refresh this page.')+' Nothing runs from this page.';
}
const pill=([text,tone])=>`<span class="pill pill-${tone}">${esc(text)}</span>`;
// The same steps, in the same order and with the same names, as the checklist under Setup.
const steps=board=>`<ol class="rc-checklist rc-onboard-steps">${setupSteps(board,Date.parse(board.ownRunner?.checkedAt)||Date.now()).map(s=>`
   <li><strong>${esc(s.title)}</strong><span class="rc-check-status">${esc(s.status)}</span></li>`).join('')}
  </ol>`;
const FIRST_CHECK='<div class="rc-first-check" aria-label="Your first browser check"><strong>Your first result, step by step</strong><ol><li><strong>Connect a test site.</strong> Use the Demo Shop below or choose the runner for your app.</li><li><strong>Open a Jira ticket.</strong> Add one visible outcome, such as the page showing “3 products” on the Demo Shop.</li><li><strong>Save, review, and approve.</strong> Confirm that the checks reflect the ticket, then start the browser check.</li><li><strong>Read the evidence.</strong> Compare each outcome with its observation and review any uncovered requirements.</li></ol><p class="muted">Saving and approving do not start a run. You confirm before the browser starts.</p></div>';
const INTRO='<p class="rc-lead">Write what a ticket should do as checks, approve them, then run them in a real browser. The result is saved beside the ticket.</p>';
const COMPAT_STRIP=`<div class="rc-compat-box" id="rc-compat-profile" aria-label="Supported app types">
 <p class="rc-compat-head"><strong>Before you set up: check which runner your app needs</strong></p>
 <div class="rc-compat-grid">
  <div class="rc-compat-item"><strong>ReadyCheck’s browser (zero infra · site allowance applies)</strong><span><strong>Static public HTTPS sites only.</strong> Must include <code>/readycheck-fixture.json</code> and load <strong>no external <code>&lt;script src&gt;</code> files</strong>. Use the Demo Shop below to try the complete workflow.</span></div>
  <div class="rc-compat-item"><strong>Your own runner (customer-managed Docker · 200 runs/project/day)</strong><span><strong>Required for React, Next.js, Vue, SPAs</strong> with external script bundles, or <strong>private/VPN staging apps</strong>. Runs inside your network (outbound HTTPS only) with no model key for structured checks and your own sign-in.</span></div>
 </div>
</div>`;
const PROOF_STRIP=`<div class="rc-proof-strip" aria-label="How ReadyCheck works">
 <div class="rc-proof-item"><strong>Plain-English checks</strong><span>Describe visible text, clicks, and expected outcomes.</span></div>
 <div class="rc-proof-item"><strong>Stale detection built in</strong><span>If a Jira ticket changes, old approvals and results flag automatically.</span></div>
 <div class="rc-proof-item"><strong>Visual proof in Jira</strong><span>Per-check evidence stays on the ticket. Public hosted runs also include replay; own-runner results are text or verdicts.</span></div>
</div>`;
const reviewButton=s=>s.firstIssue?`<button data-issue="${esc(s.firstIssue)}">Review ${esc(s.firstIssue)}</button>`:'<span>Create a ticket in this project, then open its ReadyCheck panel.</span>';
// `form` is the "Where checks run" choice, the preview field and its one "Save preview" button, built by the release board.
// With a preview saved, the board's own primary button opens the first ticket, so the card does not repeat it.
// `hostedChosen` is false while the admin has "Your own runner" selected on the first-time card.
export function onboardingHtml(board,{form='',hostedChosen=true}={}){
 const s=onboardingState(board);
 if(s.ownRunner)return `<section class="card card-elevated" aria-label="ReadyCheck setup">
  <div class="section-head"><h3>${s.title}</h3>${pill(s.connection)}</div>
  ${INTRO}
  ${steps(board)}
  <p class="muted">Checks for this project run on your own runner.</p>
  <div class="actions">${s.canConfigure?'<button id="start-setup">Open setup</button>':''}
  ${s.firstIssue?'':reviewButton(s)}</div>
 </section>`;
 if(!s.preview)return `<section class="card card-elevated" aria-label="ReadyCheck setup">
  <div class="section-head"><h3>${s.title}</h3>${s.hostedState==='UNAVAILABLE'?pill(s.connection):''}</div>
  ${INTRO}
  ${FIRST_CHECK}
  ${COMPAT_STRIP}
  ${form}
  ${hostedChosen?`<p class="muted">${s.hostedState==='UNAVAILABLE'?esc(s.executionMessage):'Next: connect ReadyCheck’s browser (appears after you save a preview).'}</p>`:''}
  <div class="actions">${reviewButton(s)}</div>
  <details class="rc-fold"><summary>Setup checklist (5 steps)</summary>${steps(board)}</details>
  ${PROOF_STRIP}
 </section>`;
 const canConnect=s.canConfigure&&!['UNAVAILABLE','CONNECTED_PAUSED'].includes(s.hostedState);
 return `<section class="card card-elevated" aria-label="ReadyCheck setup">
  <div class="section-head"><h3>${s.title}</h3>${pill(s.connection)}</div>
  ${INTRO}
  ${s.needsConnect?COMPAT_STRIP:''}
  ${steps(board)}
  <p class="muted">${esc(connectionText(board))}</p>
  <div class="actions">${canConnect?`<button id="connect-hosted">${s.hostedState==='NOT_CONNECTED'?'Connect ReadyCheck’s browser':'Connect ReadyCheck’s browser again'}</button>`:''}
  ${s.canConfigure?'<button id="start-setup">Change preview</button>':''}
  ${s.firstIssue?'':reviewButton(s)}</div>
 </section>`;
}
