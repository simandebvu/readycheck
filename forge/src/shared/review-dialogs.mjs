import {workflowRecording} from './workflow-recording.mjs';
import {readableEvidence} from './evidence-language.mjs';
import {resultSummary} from '../execution/presentation.mjs';
import {replayFrames} from '../execution/replay.mjs';

function formatRecordedTime(iso){
 const d=new Date(iso);
 if(!Number.isFinite(d.getTime()))return String(iso??'');
 return d.toLocaleString('en-GB',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'UTC',hour12:false})+' UTC';
}

function dialogShell(title){
 const previous=document.activeElement,dialog=document.createElement('dialog');
 dialog.className='rc-review-dialog';
 const head=document.createElement('div');head.className='rc-dialog-head';
 const heading=document.createElement('h2');heading.textContent=title;heading.id='rc-dialog-title';
 const closeX=document.createElement('button');closeX.type='button';closeX.className='rc-dialog-close';closeX.setAttribute('aria-label','Close dialog');closeX.textContent='\u00d7';
 closeX.onclick=()=>dialog.close();
 head.append(heading,closeX);
 dialog.setAttribute('aria-labelledby',heading.id);dialog.append(head);
 dialog.addEventListener('close',()=>{dialog.remove();if(previous?.isConnected)previous.focus();},{once:true});
 document.body.append(dialog);
 return dialog;
}

export function confirmDraft(message,action='Discard draft'){
 return new Promise(resolve=>{
  const dialog=dialogShell('ReadyCheck — unsaved draft');
  const text=document.createElement('p');text.textContent=message;dialog.append(text);
  const actions=document.createElement('div');actions.className='actions';
  const keep=document.createElement('button');keep.textContent='Keep editing';
  const discard=document.createElement('button');discard.textContent=action;
  keep.onclick=()=>dialog.close('keep');discard.onclick=()=>dialog.close('discard');
  actions.append(keep,discard);dialog.append(actions);
  dialog.addEventListener('close',()=>resolve(dialog.returnValue==='discard'),{once:true});
  dialog.showModal();keep.focus();
 });
}

export function openEvidenceDialog(run,esc,when,context=''){
 const dialog=dialogShell(`Evidence for run ${run.slot}`);
 const trigger=document.activeElement;
 dialog.classList.add('rc-evidence-viewer');
 const content=document.createElement('div'),frames=replayFrames(run);
 const result=run.result??{},build=String(run.build??'');
 content.innerHTML=`${context?`<p class="rc-warnbox">${esc(context)}</p>`:''}
  <p><strong>${esc(result.verdict??run.status)}</strong> · Build ${esc(build.slice(0,10)||'not recorded')} · ${esc(when(run.startedAt))}</p>
  <p>${esc(resultSummary(result.reason??''))}</p>`;
 if(frames.length){
  const gallery=document.createElement('div');
  gallery.className='rc-evidence-frames';
  gallery.innerHTML=`<div class="rc-frame-nav">
    ${frames.length>1?'<button type="button">Previous</button>':''}
    <strong role="status"></strong>
    ${frames.length>1?'<button type="button">Next</button>':''}
    <button type="button" class="rc-frame-zoom" aria-pressed="false">Zoom in</button>
   </div>`+frames.map((f,i)=>`<figure ${i?'hidden':''}><figcaption>${esc(f.caption)}</figcaption><img loading="eager" src="${f.src}" alt="${esc(f.caption)}"></figure>`).join('');
  const figures=[...gallery.querySelectorAll('figure')],buttons=gallery.querySelectorAll('button:not(.rc-frame-zoom)');
  const zoom=gallery.querySelector('.rc-frame-zoom');
  zoom.onclick=()=>{
   const active=gallery.classList.toggle('is-zoomed');
   zoom.setAttribute('aria-pressed',String(active));zoom.textContent=active?'Zoom out':'Zoom in';
  };
  let index=0;
  const show=i=>{
   index=Math.max(0,Math.min(i,frames.length-1));
   figures.forEach((f,n)=>{f.hidden=n!==index});
   gallery.querySelector('strong').textContent='Frame '+(index+1)+' of '+frames.length;
   if(buttons.length){
    buttons[0].disabled=index===0;buttons[1].disabled=index===frames.length-1;
   }
  };
  if(buttons.length){
   buttons[0].onclick=()=>show(index-1);
   buttons[1].onclick=()=>show(index+1);
  }
  show(0);content.append(gallery);
  content.insertAdjacentHTML('beforeend','<p class="muted">A screenshot shows the page. Only the checks below were verified.</p>');
 }else if(run.screenshot?.mime==='image/jpeg'&&/^[A-Za-z0-9+/]+=*$/.test(run.screenshot.data??'')){
  content.insertAdjacentHTML('beforeend',`<figure><figcaption>Final page</figcaption><img src="data:image/jpeg;base64,${run.screenshot.data}" alt="Final page"></figure>`);
 }else content.insertAdjacentHTML('beforeend','<p>No replay images were recorded for this run. Signed-in and own-runner checks return text or verdicts only.</p>');
 // A truncated replay can skip observations. Only number frames if the whole journey is present.
 const observations=run.result?.observations;
 const complete=frames.length>0&&Array.isArray(observations)&&observations.length===frames.length&&observations.every((o,i)=>o.id===i);
 const describe=line=>readableEvidence(line).replace(/\[observation (\d+)\]/g,(_,id)=>{
  const index=Number(id);
  if(complete&&frames[index])return '[Frame '+(index+1)+' · '+frames[index].caption+']';
  return index===0?'[Initial page]':'[After action '+index+']';
 });
 content.insertAdjacentHTML('beforeend',`<ul>${(result.evidence??[]).map(line=>`<li>${esc(describe(line))}</li>`).join('')}</ul>
  <p class="muted">Requested by ${esc(run.requestedBy??'unknown reviewer')} · ${run.location==='OWN_RUNNER'?'No hosted allowance used':`${run.allowanceCost??1} hosted run reserved`}</p>
  <p class="muted">Tested target · ${esc(run.previewUrl??'Not recorded')}<br>Build · ${esc(build||'Not recorded')}${run.previousRun?` · Follows run ${esc(run.previousRun)}`:''}</p>`);
 const actions=document.createElement('div');actions.className='actions';
 const download=document.createElement('button');download.textContent='Download evidence JSON';
 download.onclick=()=>{
  // Explicit evidence fields only: never export a job credential or an approval actor record.
  const payload={run:run.slot,requestedAt:run.startedAt,requestedBy:run.requestedBy??null,previousRun:run.previousRun??null,allowanceCost:run.allowanceCost??(run.location==='OWN_RUNNER'?0:1),build:run.build,previewUrl:run.previewUrl,result:run.result,screenshot:run.screenshot,frames:run.frames};
  const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download=`readycheck-run-${run.slot}.json`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 const close=document.createElement('button');close.textContent='Close evidence';close.onclick=()=>dialog.close();
 const head=dialog.querySelector('.rc-dialog-head');
 head.querySelector('button').replaceWith(close);
 actions.append(download);dialog.append(content,actions);
 dialog.style.top=Math.max(12,Math.min((trigger?.getBoundingClientRect().top??12)+window.scrollY-60,document.documentElement.scrollHeight-550))+'px';
 dialog.showModal();close.focus({preventScroll:true});dialog.scrollTop=0;
 if(dialog.matches(':modal'))dialog.scrollIntoView({block:'center'});
}

export function openWorkflowExample(returnLabel='Back to project'){
 const trigger=document.activeElement;
 const dialog=dialogShell('Three checks passed. The wrong products came back.');
 dialog.classList.add('rc-workflow-demo');
 dialog.style.top=`${Math.max(16,(trigger?.getBoundingClientRect().top??16)+window.scrollY-80)}px`;
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const content=document.createElement('div');
 content.innerHTML=`<p class="rc-demo-label">Recorded catalogue example · Local Chromium · No run starts here</p>
 <p class="rc-demo-intro">A shopper selects <strong>Available only</strong>, then <strong>Clear filter</strong>. The count returns to three. Is the catalogue correct?</p>
 <div class="rc-demo-comparison rc-three-stages">
 <section class="rc-demo-evidence is-missed"><p class="rc-demo-label">Original plan · 3 of 3 passed</p><h3>The count passed</h3><div class="rc-products">3 products</div><p>The old checks never asked which products returned.</p></section>
 <section class="rc-demo-evidence is-fail"><p class="rc-demo-label">Original build · 3 of 4 passed</p><h3>The new check failed</h3><div class="rc-products"><strong>Hiking Flask</strong></div><p>The fourth check expected Camp Mug. The flask took its place.</p></section>
 <section class="rc-demo-evidence is-pass"><p class="rc-demo-label">Repaired build · 4 of 4 passed</p><h3>Camp Mug returned</h3><div class="rc-products"><strong>Camp Mug</strong></div><p>The same four checks now confirm the count and the product.</p></section>
 </div>
 <p class="muted">The hosted demo shop shows the correct catalogue. The substitution was tested locally.</p>
 <div class="rc-changes"><strong>What changed in Jira?</strong><p>The ticket now requires Camp Mug to return. ReadyCheck flags the previous approval as out of date. A reviewer adds one check and approves version 2.</p>
 <details><summary>Compare the same four checks on both builds</summary>
 <p>Original build <code>d6a1e531eb</code> · 3 of 4 passed. Camp Mug was missing after Clear filter.</p>
 <p>Repaired build <code>58ab1a8684</code> · 4 of 4 passed. The same exported Playwright test also failed on the original and passed on the repair.</p>

 <a href="https://github.com/simandebvu/readycheck/blob/main/JUDGE-CHECKLIST.md" target="_blank" rel="noopener noreferrer">Try the catalogue workflow</a></details></div>
 <details class="rc-demo-secondary"><summary>Another example · A signed-in support desk</summary>
 <p class="rc-demo-label">Recorded synthetic pilot · 11 December 2026 · No run starts here</p>
 <p class="rc-demo-intro">A support agent clicks <strong>Resolve request</strong>. The request must actually become resolved.</p>
 <div class="rc-demo-comparison">${workflowRecording.map((run,i)=>`<section class="rc-demo-evidence ${i?'is-pass':'is-fail'}" aria-label="${i?'After repair':'Before repair'}">
 <p class="rc-demo-label">${i?'2 · After repair':'1 · Before repair'} · Run ${run.run}</p>
 <h3>${run.result.counts.passed} of ${run.result.counts.total} checks passed</h3>
 <p class="rc-demo-verdict">${i?'The request resolved':'The request did not resolve'}</p>
 <dl><dt>Action</dt><dd>Click “Resolve request”</dd><dt>Expected</dt><dd>Status: Resolved</dd><dt>Recorded observation</dt><dd><blockquote>${esc(readableEvidence(run.result.evidence[3].split('[observation 3] ')[1]))}</blockquote></dd></dl>
 <details><summary>Inspect run ${run.run} evidence</summary><p>Recorded ${esc(formatRecordedTime(run.requestedAt))} · Deterministic browser · ${run.allowanceCost} hosted runs used</p><ol>${run.result.evidence.map(e=>`<li>${esc(readableEvidence(e))}</li>`).join('')}</ol><details><summary>Browser actions</summary><ol>${run.result.steps.map(e=>`<li>${esc(e)}</li>`).join('')}</ol></details></details>
 </section>`).join('')}</div>
 <p class="rc-demo-proof"><strong>Same six checks. Same check-version identifier.</strong> Only the application was repaired between these recorded runs. These are recorded text observations, not screenshots or a live replay.</p>
 <details class="rc-demo-secondary"><summary>What happens when sign-in expires?</summary><p>The separate session-expiry rehearsal returned <strong>Not confirmed</strong>. Refreshing the local session restored a six-check pass without pairing again. This is a setup problem, not proof of an application defect.</p></details>
 <details class="rc-demo-secondary"><summary>Provenance and limits</summary><p>These sanitized records come from a synthetic authenticated app on a customer-operated runner. Actor identifiers, job identifiers and the local target address are omitted. No AI calls or hosted allowance were used. This demonstrates behavior, not customer ROI or fresh-install effort.</p><a href="https://github.com/simandebvu/readycheck/blob/main/forge/src/shared/workflow-recording.mjs" target="_blank" rel="noopener noreferrer">Inspect the sanitized source records</a></details>
 <div class="actions"><a href="https://github.com/simandebvu/readycheck/blob/main/runner/own/demo/README.md" target="_blank" rel="noopener noreferrer">Reproduce this workflow</a><a href="https://github.com/simandebvu/readycheck/blob/main/runner/own/QUICKSTART.md" target="_blank" rel="noopener noreferrer">Connect your staging app</a></div></details>`;
 const close=document.createElement('button');close.textContent=typeof returnLabel==='string'?returnLabel:'Back to project';close.onclick=()=>dialog.close();
 dialog.append(content,close);dialog.showModal();
 // Focus the title, not the footer: a tall evidence dialog must open at its beginning.
 const heading=dialog.querySelector('h2');heading.tabIndex=-1;heading.focus({preventScroll:true});dialog.scrollTop=0;dialog.scrollIntoView({block:'center'});
}
