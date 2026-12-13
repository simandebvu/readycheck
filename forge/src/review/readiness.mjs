import {evidenceRequirement} from '../../../runner/agent/action-evidence.mjs';
import {runnerHealth} from '../shared/runner-health.mjs';
import {APPROVAL_HOURS,approvalLapse,approvalExpiryLabel} from '../execution/presentation.mjs';
// Pure projection: never discovers, reserves, approves, writes, or invokes a model.
export function readinessOf(state,{policy={},secretConfigured=false,mode='REVIEW_ONLY',customer=null,now=Date.now()}={}){
 const rows=[];const add=(id,label,status,detail,next='')=>rows.push({id,label,status,detail,next});
 const m=state.current?.mission;
 const expiryHours=state.projectConfig?.approvalExpiryHours??APPROVAL_HOURS;
 const expLabel=approvalExpiryLabel(expiryHours);
 // Same rule as admission and the server's re-approve check, in every mode: run target settings saved after the approval mean it no longer covers a run.
 const lapse=state.status==='APPROVED'?approvalLapse({at:state.current?.at,target:{changedAt:state.runTargetChangedAt??state.ownRunner?.changedAt},now,expiryHours}):{};
 const expired=lapse.expired===true,moved=lapse.moved===true;
 const approval=state.status==='APPROVED'&&!expired&&!moved&&state.current?.executionMode===mode;
 const n=m?.criteria?.length??0;
 add('mission','Approval',approval?'ready':'blocked',approval?'The current version is approved.':expired?`This approval is more than ${expLabel} old, or its time could not be read.`:moved?'Where these checks run changed after they were approved.':({EMPTY:'No checks are saved yet.',STALE:'The ticket changed after these checks were saved.',MODE_CHANGED:'The approval was given for a different kind of run.',NEEDS_CLARIFICATION:'Open questions need answers first.'}[state.status]??'The current version has not been approved yet.'),approval?'':expired?`Approve the checks again in this panel. An approval lasts ${expLabel} (configurable in Setup).`:moved?'Approve the checks again in this panel. The checks have not changed.':'Answer any open questions, save the checks, then approve them in this panel.');
 const unsupported=(m?.criteria??[]).flatMap((c,i)=>evidenceRequirement(c)?[]:[i+1]);
 if(mode!=='BROWSER_AGENT')add('criteria','Check wording','unknown','The wording of checks is only looked at for browser-agent runs, which this site is not set to use.','Ask whoever set up ReadyCheck for your site which kind of run is intended. Changing it means approving the checks again.');
 else add('criteria','Check wording',!n||unsupported.length?'blocked':'ready',!n?'No saved checks to look at.':unsupported.length?(unsupported.length===1?'Check '+unsupported[0]+' is':'Checks '+unsupported.join(', ')+' are')+' written in your own words, so a browser run may not be able to confirm '+(unsupported.length===1?'it.':'them.'):(n===1?'The 1 check is':'All '+n+' checks are')+' worded so a browser run can confirm '+(n===1?'it':'them')+'. This looks at the wording only, not at whether the app works.',!n||unsupported.length?'Choose “Edit checks” and add checks with the picker, or word them as See "text" or From "before", click "control", then see "after". Then save.':'');
 if(!customer){
 const inScope=policy.issueIds?.includes(String(state.issue.id));
 add('scope','Ticket setup',inScope?'ready':'blocked',inScope?'This ticket is set up for browser checks.':'This ticket is not set up for browser checks.','Ask whoever set up ReadyCheck for your site to add this ticket.');
 }
 const qa=state.issue.status===policy.qaStatus;add('status','QA status',qa?'ready':'blocked',qa?'The ticket is in the status your project uses for QA.':'The ticket is not in the status your project uses for QA.',policy.qaStatus?'Move the ticket to “'+policy.qaStatus+'” when it is ready to test. ReadyCheck never changes the ticket status.':'Move the ticket to your QA status when it is ready to test. ReadyCheck never changes the ticket status.');
 if(!customer){
 const configured=/^[\w.-]+\/[\w.-]+$/.test(policy.repository??'')&&!!policy.vercelProject&&!!policy.vercelTeam;
 add('preview','Preview',configured?'unknown':'blocked',configured?'The repository and Vercel project are set. Whether a current preview exists has not been checked yet.':'The repository, or the Vercel project and team, is not set.',configured?'Choose “Check GitHub and the preview” below to look for the current preview. An older result does not show that the current preview is ready.':'A Jira admin can add the repository and the Vercel project and team on the ReadyCheck release board, under Setup.');
 add('runner','Runner connection',secretConfigured?'unknown':'blocked',secretConfigured?'The runner credential is set. The GitHub connection and workflow are not checked from here.':'No runner credential is set for this site.',secretConfigured?'Follow HOSTED-SETUP.md to check the GitHub connection. Doing so does not turn browser checks on.':'Follow HOSTED-SETUP.md to set up the connection. Never paste credentials into Jira.');
 }else if(state.ownRunner){
  // Checks run on the customer's own runner: no saved preview and no hosted connection are involved.
  add('preview','Site to check',state.ownRunner.targetUrl?'ready':'blocked',state.ownRunner.targetUrl?'Your runner opens the site saved for this project. ReadyCheck never contacts it.':'No site to check is saved for this project.',state.ownRunner.targetUrl?'':'A Jira admin can save the site to check on the ReadyCheck release board, under Setup.');
  // Offline is a warning, not a blocker: a run waits up to 30 minutes for the runner to start and pick it up.
  const h=runnerHealth({paired:state.ownRunner.paired===true,lastSeen:state.ownRunner.lastSeen,now});
  add('own-runner','Your runner',h.online?'ready':h.state==='NOT_PAIRED'?'blocked':'offline',h.online?'A runner is paired with this project and checked in recently.':h.state==='NOT_PAIRED'?'No runner is paired with this project.':h.state==='OFFLINE'?`Paired, but offline (last seen ${h.ago}). Start your runner.`:'Paired, but your runner has not checked in yet. Start your runner.',h.online?'':h.state==='NOT_PAIRED'?'A Jira admin can pair a runner on the ReadyCheck release board, under Setup.':'Once queued, a check waits up to 30 minutes for your runner.');
 }else{
  const preview=!!state.projectConfig?.defaultPreviewUrl;
  add('preview','Saved preview',preview?'unknown':'blocked',preview?'A preview address is saved for this project. It is checked again each time a run starts. Saving it does not test anything.':'No preview address is saved for this project.',preview?'':'A Jira admin can save the preview address on the ReadyCheck release board, under Setup.');
  const connected=customer.state==='CONNECTED_PAUSED';
  // The stored state value is unchanged; only its wording for people lives here.
  const why={NOT_CONNECTED:'This project is not connected to ReadyCheck’s browser yet.',DISCONNECTED:'This project was disconnected from ReadyCheck’s browser.',REVOKED:'Access to ReadyCheck’s browser was withdrawn for this project.',PREVIEW_CHANGED:'The preview address changed after this project was connected.',UNAVAILABLE:'Connecting to ReadyCheck’s browser is not available on this site yet.'}[customer.state]??'The connection to ReadyCheck’s browser could not be confirmed.';
  add('runner','ReadyCheck’s browser',connected?'ready':'blocked',connected?'This project is connected to ReadyCheck’s browser.':why,customer.state==='SETUP_UNCONFIRMED'?'Recheck status before changing any connection settings.':'A Jira admin can connect, or connect again, on the ReadyCheck release board. No terminal or access token is needed.');
 }
 const ex=customer?state.customerAllowance??{}:state.execution??{};const paused=!(customer?ex.executionEnabled:ex.enabled)||!(ex.remaining>0);
 if(state.serviceUnavailable)add('execution','Browser checks','blocked','Run settings could not be verified. Saved results remain available.','Recheck status before starting a run.');
 else if(state.ownRunner)add('execution','Browser checks','unknown','Private runs use no hosted allowance.');
 else add('execution','Browser checks',paused?'paused':'unknown',paused?'Paused: no runs are available on this site right now. This is separate from the setup items above.':'Runs are available. This list only reports what is set up; it never starts a run.',paused?'Saved results stay available. Nothing in this list approves checks or uses a run.':'');
 const blockers=rows.filter(r=>r.status==='blocked');
 return {path:customer?'CUSTOMER':'LEGACY',location:customer?(state.ownRunner?'OWN_RUNNER':'HOSTED'):'LEGACY',qaStatus:policy.qaStatus??'',checkedAt:new Date(now).toISOString(),summary:blockers.length?(blockers.length===1?'1 item to finish':blockers.length+' items to finish'):'Nothing to finish here. The preview and the connection are checked again when a run starts',rows,next:blockers[0]?.next??'Nothing to do here. The preview and the connection are checked again when a run starts.',readOnly:true};
}
