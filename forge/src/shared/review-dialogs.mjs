import {readableEvidence} from './evidence-language.mjs';
import {resultSummary} from '../execution/presentation.mjs';
import {replayFrames} from '../execution/replay.mjs';

function dialogShell(title){
 const previous=document.activeElement,dialog=document.createElement('dialog');
 dialog.className='rc-review-dialog';
 const heading=document.createElement('h2');heading.textContent=title;heading.id='rc-dialog-title';
 dialog.setAttribute('aria-labelledby',heading.id);dialog.append(heading);
 dialog.addEventListener('close',()=>{dialog.remove();if(previous?.isConnected)previous.focus();},{once:true});
 document.body.append(dialog);
 return dialog;
}

export function confirmDraft(message,action='Discard draft'){
 return new Promise(resolve=>{
  const dialog=dialogShell('ReadyCheck — unsaved draft');
  const text=document.createElement('p');text.textContent=message;dialog.append(text);
  const actions=document.createElement('div');actions.className='actions';
  const keep=document.createElement('button');keep.textContent='Keep editing';keep.autofocus=true;
  const discard=document.createElement('button');discard.textContent=action;
  keep.onclick=()=>dialog.close('keep');discard.onclick=()=>dialog.close('discard');
  actions.append(keep,discard);dialog.append(actions);
  dialog.addEventListener('close',()=>resolve(dialog.returnValue==='discard'),{once:true});
  dialog.showModal();keep.focus();
 });
}

export function openEvidenceDialog(run,esc,when){
 const dialog=dialogShell(`Evidence for run ${run.slot}`);
 const content=document.createElement('div'),frames=replayFrames(run);
 content.innerHTML=`<p>Requested ${esc(when(run.startedAt))} · ${esc(run.requestedBy??'Requester not recorded')} · ${run.location==='OWN_RUNNER'?'No hosted allowance used':`${run.allowanceCost??1} hosted run reserved`}</p>
  <p>Tested target: ${esc(run.previewUrl??'Not recorded')}</p><p>Result: <strong>${esc(run.result?.verdict??run.status)}</strong> · Tested app build ${esc(run.build??'not recorded')}${run.previousRun?` · Follows run ${esc(run.previousRun)}`:''}</p>
  <p>${esc(resultSummary(run.result?.reason??''))}</p>
  <ul>${(run.result?.evidence??[]).map(line=>`<li>${esc(readableEvidence(line))}</li>`).join('')}</ul>
  ${frames.length?'<p>Images show the page before each action and the final outcome.</p>'+frames.map(f=>`<figure><figcaption>${esc(f.caption)}</figcaption><img loading="lazy" src="${f.src}" alt="${esc(f.caption)}"></figure>`).join(''):run.screenshot?.mime==='image/jpeg'&&/^[A-Za-z0-9+/]+=*$/.test(run.screenshot.data??'')?`<figure><figcaption>Final page</figcaption><img src="data:image/jpeg;base64,${run.screenshot.data}" alt="Final page"></figure>`:'<p>No replay images were recorded for this run. Signed-in and own-runner checks return text or verdicts only.</p>'}`;
 const actions=document.createElement('div');actions.className='actions';
 const download=document.createElement('button');download.textContent='Download evidence JSON';
 download.onclick=()=>{
  // Explicit evidence fields only: never export a job credential or an approval actor record.
  const payload={run:run.slot,requestedAt:run.startedAt,requestedBy:run.requestedBy??null,previousRun:run.previousRun??null,allowanceCost:run.allowanceCost??(run.location==='OWN_RUNNER'?0:1),build:run.build,previewUrl:run.previewUrl,result:run.result,screenshot:run.screenshot,frames:run.frames};
  const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download=`readycheck-run-${run.slot}.json`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 const close=document.createElement('button');close.textContent='Close evidence';close.onclick=()=>dialog.close();
 actions.append(download,close);dialog.append(actions,content);dialog.showModal();close.focus();
}

export function openWorkflowExample(){
 const dialog=dialogShell('A support request that did not resolve');
 const content=document.createElement('div');
 content.innerHTML=`<p><strong>Recorded synthetic pilot · 11 December 2026.</strong> This example is separate from your project's tickets and readiness. Opening it starts no run.</p>
 <p>A support agent enters a resolution note and clicks Resolve request. The business risk: the request remains open even though the agent thinks the work is finished.</p>
 <table><thead><tr><th>Scenario</th><th>Observed result in Jira</th></tr></thead><tbody>
 <tr><td>Broken resolution</td><td>5 of 6 checks passed. “Status: Resolved” never appeared.</td></tr>
 <tr><td>Repaired application, same checks</td><td>6 of 6 checks passed.</td></tr>
 <tr><td>Expired saved sign-in</td><td>Not confirmed; refresh the local session. Not classified as an application failure.</td></tr>
 <tr><td>Refreshed session</td><td>6 of 6 checks passed again.</td></tr></tbody></table>
 <p>This authenticated dynamic app ran on a customer-managed runner with zero AI calls and no hosted allowance consumption. The pilot reused an existing pairing. It does not measure fresh-install effort or customer ROI.</p>
 <p><a href="https://github.com/simandebvu/readycheck/blob/main/runner/own/demo/README.md" target="_blank" rel="noopener noreferrer">Reproduce the synthetic workflow locally</a> · <a href="https://github.com/simandebvu/readycheck/blob/main/runner/own/QUICKSTART.md" target="_blank" rel="noopener noreferrer">Connect your own staging app</a> · <a href="https://github.com/simandebvu/readycheck/blob/main/runner/own/PILOT.md" target="_blank" rel="noopener noreferrer">Measure a customer pilot</a></p>
 <p>For a live demonstration, use a dedicated staging project with a QA status such as Ready for QA. Show the failed and repaired evidence side by side; keep installation-test tickets outside that demonstration.</p>`;
 const close=document.createElement('button');close.textContent='Back to project';close.onclick=()=>dialog.close();
 dialog.append(content,close);dialog.showModal();close.focus();
}
