import {fieldTicket,fieldChecks} from '../shared/demos.mjs';
// Public synthetic examples only. No Forge bridge, project identifiers or saved state.
const examples=[
 ['Failed','Clear filter returned the wrong item','fail','3 of 4 checks passed','Clearing the filter restored three items, but Hiking Flask replaced Camp Mug. Checking the count alone missed the defect.','Original build d6a1e531eb · Local Chromium'],
 ['Passed','Camp Mug returned after the fix','pass','4 of 4 checks passed','The same four checks passed on the repaired build. The count returned to three and Camp Mug was visible again.','Repaired build 58ab1a8684 · Local Chromium'],
 ['Out of date','The requirement changed','warn','Review the earlier checks','The saved checks covered three products, two available, then three again. The new requirement also names Camp Mug. Review the saved version before approving it.','Recorded Jira example · Three saved checks'],
 ['Coverage gap','A count cannot prove identity','warn','One requirement needs a check','The ticket says clearing the filter must restore Camp Mug. The existing check only looks for “3 products”. Add the missing outcome below.','Recorded Jira example · Same changed ticket'],
 ['MCP suggestions','Two checks await review','info','Two suggestions, no approval','An Atlassian MCP client proposed the two checks below. A reviewer can edit or discard them. Only a person in Jira can save, approve and run a version.','Recorded Jira example · Atlassian MCP'],
 ['Untested','Juniper delivery threshold','neutral','No browser evidence yet','One Field Backpack costs $80. Increasing the quantity to two should show $160 and unlock free standard delivery. Write checks for both outcomes before counting this ticket as ready.','Sample Jira requirement · No saved checks']
];
const frames=[
 ['Before','Three products including Camp Mug'],
 ['Available','Two products after selecting Available only'],
 ['Swapped','Original build after Clear filter · Hiking Flask replaced Camp Mug'],
 ['Repaired','Repaired build after Clear filter · Camp Mug restored']
];
export function firstSteps(canConfigure,available){
 return `<section class="rc-first" aria-label="Start with ReadyCheck">
  <h2>Three checks passed. Where’s the mug?</h2>
  <p>The recorded demo catches a missing item. The live shop is fixed. Use it to see why a Jira edit invalidates a passing result.</p>
  <div class="rc-paths">
   <button type="button" data-explore>Explore a working demo</button>
   <button type="button" id="rc-live" ${!canConfigure||!available?'disabled':''}>Run a live browser check</button>
   <button type="button" id="rc-own" ${canConfigure?'':'disabled'}>Test your own application</button>
  </div>
  <p class="muted">The demo uses recorded evidence. No setup, Jira changes or runs. ${!canConfigure?'Ask a project administrator to configure live checks.':!available?'Hosted checks are unavailable on this site.':'Live setup starts with a sample ticket and requires approval before execution.'}</p>
 </section>`;
}
export function openDemo(){
 const trigger=document.activeElement;
 const dialog=document.createElement('dialog');
 dialog.className='rc-review-dialog rc-workflow-demo rc-tour';
 dialog.setAttribute('aria-labelledby','rc-tour-title');
 dialog.style.top=Math.max(12,(trigger?.getBoundingClientRect().top??12)+window.scrollY-70)+'px';
 dialog.innerHTML=`<div class="rc-dialog-head"><h2 id="rc-tour-title">Demo board</h2><button type="button" data-return>Back to project</button></div>
  <p class="rc-demo-label">Recorded examples · Synthetic data · No Jira changes or runs</p>
  <div class="rc-story" aria-label="How the bug was caught">
   <span>Count alone <b>3/3 passed</b></span>
   <span>Check the mug <b>3/4 passed</b></span>
   <span>Same checks after repair <b>4/4 passed</b></span>
  </div>
  <div class="rc-tour-grid"><div class="rc-scenarios" role="group" aria-label="Six scenarios">
  ${examples.map(([label,title,tone],i)=>`<button type="button" data-case="${i}"><span class="pill pill-${tone}">${label}</span><span>${title}</span></button>`).join('')}
  </div><section aria-label="Scenario details" aria-live="polite"></section></div>`;
 const detail=dialog.querySelector('section'),choices=[...dialog.querySelectorAll('[data-case]')];
 function select(i){
  choices.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  const [,title,,result,explanation,source]=examples[i];
  detail.innerHTML=`<p class="muted">${source}</p><h3>${title}</h3><strong>${result}</strong><p>${explanation}</p>`;
  if(i<2){
   const order=[0,1,i===0?2:3];
   detail.insertAdjacentHTML('beforeend','<div class="rc-frame-nav"><button type="button">Previous</button><strong></strong><button type="button">Next</button></div><figure><img><figcaption></figcaption></figure>');
   const [back,next]=detail.querySelectorAll('button');
   const show=n=>{
    const [suffix,description]=frames[order[n]];
    const img=detail.querySelector('img');
    img.alt=description;img.src='./example/field'+suffix+'.jpg';
    detail.querySelector('figcaption').textContent=description;
    detail.querySelector('.rc-frame-nav strong').textContent='Replay '+(n+1)+' of 3';
    back.disabled=n===0;next.disabled=n===2;
    back.onclick=()=>show(n-1);next.onclick=()=>show(n+1);
   };
   show(2);
  }else if(i===3)detail.insertAdjacentHTML('beforeend','<blockquote>From “2 products”, click “Clear filter”, then see “Camp Mug”.</blockquote>');
  else if(i===4){
   const stages=[
    ['1 · Read Jira context','The assistant reads the ticket and its existing checks with rc-mcp-context.','Explain results'],
    ['2 · Check the evidence','rc-mcp-explain reports the available evidence. This sample has no approved browser result.','Show suggestions'],
    ['3 · Suggest checks','rc-mcp-suggest-checks leaves a proposal in Jira. The saved version stays unchanged.','Review in Jira'],
    ['4 · Human review','Review each suggestion below. Only a reviewer can save, approve and start a run in Jira.','Start again']
   ];
   detail.insertAdjacentHTML('beforeend','<div class="rc-reuse"><strong></strong><p></p><button type="button"></button></div><ol><li>The page shows “3 products”.</li><li>Clicking “Available only” shows “2 products”.</li></ol><p class="muted">Illustrated handoff · No MCP calls or approvals in this demo.</p>');
   const card=detail.querySelector('.rc-reuse');
   const stage=n=>{
    const [title,copy,next]=stages[n];
    card.querySelector('strong').textContent=title;card.querySelector('p').textContent=copy;
    const button=card.querySelector('button');button.textContent=next;
    button.onclick=()=>stage((n+1)%stages.length);
   };
   stage(0);
  }
 }
 choices.forEach((b,i)=>b.onclick=()=>select(i));
 dialog.querySelector('[data-return]').onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>{dialog.remove();if(trigger?.isConnected)trigger.focus();},{once:true});
 document.body.append(dialog);select(0);dialog.showModal();dialog.scrollTop=0;
}
export const guide=`<section class="card rc-guide" aria-label="Live check guide">
 <div class="section-head"><h3>Try Field Supply in Jira</h3><button type="button" id="rc-end-guide">Dismiss guide</button></div>
 <ol><li>Save the prefilled preview below. Connect ReadyCheck’s browser and choose an existing QA status in Setup → Workflow &amp; More.</li>
 <li>Create a test ticket in that status. Use this description:<blockquote>${fieldTicket}</blockquote></li>
 <li>Open ReadyCheck on that issue. Choose <b>Review four sample checks</b>. If you prefer to enter them manually, choose <b>Or write checks in your own words</b> and paste these lines.</li></ol>
 <textarea readonly rows="4" aria-label="Four sample checks">${fieldChecks.join('\n')}</textarea>
 <p>Save and review the checks. Approve the version, then select <b>Run browser check</b> and confirm. Starting a hosted run uses one run from the site allowance.</p>
 <p>After it passes, add “Clearing the filter also restores Camp Mug.” to the ticket and refresh. Review the gap and compare the previous evidence. The hosted shop already has the fix.</p>
</section>`;
