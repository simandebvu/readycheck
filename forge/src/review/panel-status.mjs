// Pure wording for the issue panel's headline, Decision Summary, and Setup section. Nothing here reads or writes state.
import {APPROVAL_HOURS,approvalExpiryLabel,approvalExpiryHoursOf} from '../execution/presentation.mjs';

// ---- Setup section: one rule for the count, the pills and the sentence about where checks run ----
// The Approval and Check wording rows are not setup: they have their own pills and are not counted as items to finish.
export const isSetupBlocker=r=>r?.status==='blocked'&&!['mission','criteria'].includes(r.id);
const PILL={ready:['Ready','pass'],blocked:['Needs setup','warn'],unknown:['Checked when a run starts','neutral'],paused:['Paused','neutral'],offline:['Offline','warn']};
export function setupPill(row){
 if(row?.status==='blocked'&&row.id==='mission')return ['Needs approval','warn'];
 if(row?.status==='blocked'&&row.id==='criteria')return ['Needs rewording','warn'];
 return PILL[row?.status]??PILL.unknown;
}
// "2 items to finish": exactly the rows whose pill says "Needs setup".
export function setupCountText(rows){const n=(Array.isArray(rows)?rows:[]).filter(isSetupBlocker).length;return n?(n===1?'1 item to finish':n+' items to finish'):'nothing to finish';}
// Where the checks run, from the project's actual mode: OWN_RUNNER, HOSTED (ReadyCheck's browser) or anything else (no sentence).
export function locationSentence(location){
 if(location==='OWN_RUNNER')return 'Your runner opens your site and runs the approved checks. ReadyCheck never contacts your site.';
 if(location==='HOSTED')return 'ReadyCheck’s browser opens your preview and runs the approved checks.';
 return '';
}

// ---- A passed result that cannot be run again right now ----
// The first thing that stands between this ticket and a run now, or null when nothing does.
// Site-wide run limits (paused, used, billing) are left out on purpose: they say nothing about this ticket, and they are shown under the Run button.
// Same-build reruns are explicitly supported when confirmed, so an unchanged build never demands an artificial deploy.
export function passBlocker({expired=false,moved=false,sameBuildRepeat=false,repeatBuild='',setupBlockers=[],block=null,qaStatus='',expiryHours=APPROVAL_HOURS}={}){
 const expLabel=approvalExpiryLabel(expiryHours);
 if(moved)return {pill:'Approve again',title:'Passed earlier — approve again to re-run',why:'Where these checks run changed after they were approved. Renew approval here to run again.'};
 if(expired){
  const buildNote=sameBuildRepeat&&repeatBuild?` Build ${repeatBuild} already passed these checks; you can renew approval to verify a new build or confirm a controlled rerun on the same build.`:'';
  return {pill:'Approval expired',title:'Passed earlier — approve again to re-run',why:`Approvals expire after ${expLabel} (configurable in Setup).${buildNote}`};
 }
 const r=(Array.isArray(setupBlockers)?setupBlockers:[])[0];
 if(r?.id==='status')return {pill:'Move the ticket',title:qaStatus?`Passed earlier — move ticket to “${qaStatus}” to run`:'Passed earlier — move ticket to QA status to run',why:String(r.detail??'')};
 if(r?.id==='own-runner')return {pill:'Needs setup',title:'Passed earlier — pair a runner to run again',why:String(r.detail??'')};
 if(r?.id==='runner')return {pill:'Needs setup',title:'Passed earlier — connect browser checks to run again',why:String(r.detail??'')};
 if(r)return {pill:'Needs setup',title:'Passed earlier — finish setup to run again',why:String(r.detail??'')};
 if(block&&(block.kind==='connect'||block.kind==='setup'))return {pill:'Needs setup',title:'Passed earlier — finish setup to run again',why:String(block.text??'')};
 return null;
}
// The earlier pass, kept as a sub-line: "Last result: all 3 checks passed on 9 Dec 2026, build abc1234."
export function lastPassLine({n=0,dayText='',build=''}={}){
 const what=n===1?'the 1 check passed':`all ${n} checks passed`;
 return `Last result: ${what}${dayText?' on '+dayText:''}${build?', build '+build:''}.`;
}

// ---- Compact 4-row Decision Summary (Finding #4) ----
// Gives a single unambiguous answer: Browser result · Coverage · Approval · Next step.
export function decisionSummary({
 status='',
 verdict='',
 checksCount=0,
 passedCount=0,
 failedCount=0,
 build='',
 runDay='',
 gapCount=0,
 notCoveredCount=0,
 examplesOnly=false,
 coverageReviewed=false,
 expired=false,
 moved=false,
 expiryHours=APPROVAL_HOURS,
 setupBlocker=null,
 qaStatus='',
 hasRun=false,
 running=false,
 executionPhase=null
}={}){
 const totalGaps=Math.max(Number(gapCount)||0,Number(notCoveredCount)||0);
 const expH=approvalExpiryHoursOf(expiryHours);
 const expLabel=approvalExpiryLabel(expH);

 // 1. Browser result
 let browser={value:'Not run yet',tone:'neutral'};
 if(running)browser={value:executionPhase==='QUEUED'?'Queued — waiting for runner':executionPhase==='EXECUTING'?'Executing on your runner':'Running now…',tone:'info'};
 else if(hasRun){
  const suffix=[build?`build ${build}`:'',runDay||''].filter(Boolean).join(', ');
  const meta=suffix?` (${suffix})`:'';
  if(verdict==='PASSED')browser={value:`${checksCount===1?'1 check':`${checksCount} checks`} passed${meta}`,tone:'pass'};
  else if(verdict==='FAILED'||verdict==='BLOCKED')browser={value:`${failedCount?`${failedCount} failed`:'Failed'}${passedCount?`, ${passedCount} passed`:''}${meta}`,tone:'fail'};
  else browser={value:`Not confirmed${meta}`,tone:'warn'};
 }

 // 2. Coverage
 let coverage={value:'Not confirmed',tone:'warn'};
 if(examplesOnly)coverage={value:'Demo store checks only (not this ticket)',tone:'warn'};
 else if(totalGaps>0)coverage={value:`${totalGaps} requirement ${totalGaps===1?'gap':'gaps'}`,tone:'warn'};
 else if(status==='STALE')coverage={value:'Review against the changed ticket',tone:'warn'};
 else if(coverageReviewed)coverage={value:'Confirmed by reviewer',tone:'pass'};
 else coverage={value:'Not yet confirmed against ticket',tone:'warn'};

 // 3. Approval
 let approval={value:'Needs approval',tone:'warn'};
 if(status==='STALE')approval={value:'Invalidated (ticket changed)',tone:'warn'};
 else if(status==='MODE_CHANGED')approval={value:'Needs approval (run mode changed)',tone:'warn'};
 else if(status==='NEEDS_CLARIFICATION')approval={value:'Waiting on open questions',tone:'warn'};
 else if(status==='APPROVED'){
  if(moved)approval={value:'Invalidated (run settings changed)',tone:'warn'};
  else if(expired)approval={value:`Expired (${expLabel} limit)`,tone:'warn'};
  else approval={value:expH===0?'Valid (no time limit)':`Valid (${expLabel} window)`,tone:'pass'};
 }

 // 4. Next step (single prioritized recommendation)
 let next={value:'Approved checks passed',tone:'pass'};
 if(status==='STALE')next={value:'Review checks against the updated ticket',tone:'warn'};
 else if(status==='NEEDS_CLARIFICATION')next={value:'Answer open questions, then save',tone:'warn'};
 else if(running)next={value:executionPhase==='QUEUED'?'Wait for runner pickup':'Wait for browser check to finish',tone:'info'};
 else if(hasRun&&(verdict==='FAILED'||verdict==='BLOCKED'))next={value:'Review the failed checks and preview behavior, then edit or rerun',tone:'fail'};
 else if(hasRun&&verdict==='INCONCLUSIVE')next={value:'Review unconfirmed checks, edit or rerun',tone:'warn'};
 else if(totalGaps>0)next={value:`Review ${totalGaps} coverage ${totalGaps===1?'gap':'gaps'}${expired||status!=='APPROVED'?', then approve':''}`,tone:'warn'};
 else if(examplesOnly)next={value:'Replace demo checks with checks for this ticket',tone:'warn'};
 else if(status==='DRAFT'||status==='MODE_CHANGED')next={value:'Review and approve checks',tone:'warn'};
 else if(expired||moved)next={value:'Approve again to enable reruns',tone:'warn'};
 else if(setupBlocker){
  next={value:setupBlocker.id==='status'?(qaStatus?`Move Jira ticket to “${qaStatus}”`:'Move ticket to QA status'):'Finish setup on the Release Board',tone:'warn'};
 }else if(!hasRun)next={value:'Run browser check',tone:'info'};
 else if(!coverageReviewed)next={value:'Confirm checks cover all ticket requirements',tone:'warn'};

 return {browser,coverage,approval,next};
}
