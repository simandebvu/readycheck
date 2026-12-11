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
  <p>Result: <strong>${esc(run.result?.verdict??run.status)}</strong> · Build ${esc(run.build??'not recorded')}${run.previousRun?` · Follows run ${esc(run.previousRun)}`:''}</p>
  <p>${esc(run.result?.reason??'')}</p>
  <ul>${(run.result?.evidence??[]).map(line=>`<li>${esc(line)}</li>`).join('')}</ul>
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
