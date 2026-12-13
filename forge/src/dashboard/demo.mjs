import {fieldTicket,fieldChecks} from '../shared/demos.mjs';
// Public synthetic examples only. No Forge bridge, project identifiers or saved state.
const examples=[
 ['Failed','Clear filter returned the wrong item','fail','3 of 4 checks passed','Clearing the filter restored three items, but Hiking Flask replaced Camp Mug. Checking the count alone missed the defect.','Original build d6a1e531eb · Local Chromium'],
 ['Passed','Camp Mug returned after the fix','pass','4 of 4 checks passed','The same four checks passed on the repaired build. The count returned to three and Camp Mug was visible again.','Repaired build 58ab1a8684 · Local Chromium'],
 ['Out of date','The requirement changed','warn','Review the earlier checks','The saved checks covered three products, two available, then three again. The new requirement also names Camp Mug. Review the saved version before approving it.','Recorded Jira example · Three saved checks'],
 ['Coverage gap','A count cannot prove identity','warn','One requirement needs a check','The ticket says clearing the filter must restore Camp Mug. The existing check only looks for “3 products”. One more expectation can check the item without clicking twice.','Recorded Jira example · Same changed ticket'],
 ['MCP suggestions','One proposed outcome','info','3 saved checks · 1 proposed addition','An assistant proposes checking Camp Mug after the existing Clear filter click. A reviewer decides whether to include it.','Recorded Jira example · Atlassian MCP'],
 ['Untested','Juniper delivery threshold','neutral','No browser evidence yet','Each Field Backpack costs $80. Increase the quantity from one to two. Both the total and delivery option must change.','Sample Jira requirement · No saved checks']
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
  <p>The count returned to three, but a flask replaced the mug. Replay the bug or use the fixed shop to see a Jira edit invalidate an earlier pass.</p>
  <p class="muted">Use the hosted browser for the demo shop or public static HTML. For React, Vue, Next.js or private staging, an engineer connects your own runner. Screenshots stay on that runner.</p>
  <div class="rc-paths">
   <button type="button" data-explore>Replay the missing mug</button>
   <button type="button" id="rc-live" ${!canConfigure||!available?'disabled':''}>Set up a live Jira test</button>
   <button type="button" id="rc-own" ${canConfigure?'':'disabled'}>Test your own application</button>
  </div>
  <p class="muted">The demo uses recorded evidence. No setup, Jira changes or runs. ${!canConfigure?'Ask a project administrator to configure live checks.':!available?'Hosted checks are unavailable on this site.':'The live test needs a Jira ticket, your approval and one hosted run.'}</p>
 </section>`;
}
export function openDemo(){
 const trigger=document.activeElement;
 const dialog=document.createElement('dialog');
 dialog.className='rc-review-dialog rc-workflow-demo rc-tour';
 dialog.setAttribute('aria-labelledby','rc-tour-title');
 dialog.style.top=Math.max(12,(trigger?.getBoundingClientRect().top??12)+window.scrollY-70)+'px';
 dialog.innerHTML=`<div class="rc-dialog-head"><h2 id="rc-tour-title">Demo board</h2><button type="button" class="link" data-start-story>Follow the three checks</button><button type="button" data-return>Back to project</button></div>
  <p class="rc-demo-label">Recorded examples · Synthetic data · No Jira changes or runs</p>
  <div class="rc-story" aria-label="How the bug was caught">
   <button type="button" data-stage="3">Count only <span class="rc-product before"></span><b>Camp Mug · 3 products</b>Reference item · 3/3 passed</button>
   <button type="button" data-stage="0">Identity checked <span class="rc-product swapped"></span><b>Hiking Flask · 3 products</b>After Clear filter · 3/4 passed</button>
   <button type="button" data-stage="1">After repair <span class="rc-product repaired"></span><b>Camp Mug · 3 products</b>Same checks · 4/4 passed</button>
  </div>
  <div class="rc-tour-grid"><div class="rc-scenarios" role="group" aria-label="Six scenarios">
  ${examples.map(([label,title,tone],i)=>`<button type="button" data-case="${i}"><span class="pill pill-${tone}">${label}</span><span>${title}</span></button>`).join('')}
  </div><section aria-label="Scenario details" aria-live="polite"></section></div>`;
 const detail=dialog.querySelector('section'),choices=[...dialog.querySelectorAll('[data-case]')];
 const stages=[...dialog.querySelectorAll('[data-stage]')];
 for(const button of stages)button.onclick=()=>select(Number(button.dataset.stage));
 function select(i){
  dialog.scrollTop=0;
  dialog.querySelector('.rc-story').hidden=i===5;
  dialog.querySelector('.rc-demo-label').textContent=i===5?'Delivery exercise · Synthetic data · No Jira changes or runs':'Recorded examples · Synthetic data · No Jira changes or runs';
  for(const button of stages)button.setAttribute('aria-pressed',String(Number(button.dataset.stage)===i));
  choices.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  const [,title,,result,explanation,source]=examples[i];
  detail.innerHTML=`<p class="muted">${source}</p><h3>${title}</h3><strong>${result}</strong><p>${explanation}</p>`;
  const nextCase=[1,3,4,2,0,null][i];
  if(nextCase!==null){
   const link=document.createElement('button');
   link.type='button';link.dataset.continue='';
   link.textContent=['Compare repair','Review the original three checks','Review the proposed outcome','See the Jira edit','See recorded failure after approval'][i];
   link.onclick=()=>{select(nextCase);choices[nextCase].focus({preventScroll:true});};
   detail.append(link);
  }
  if(i<2){
   const order=[0,1,i===0?2:3];
   detail.insertAdjacentHTML('beforeend','<div class="rc-frame-nav"><button type="button">Previous</button><strong></strong><button type="button">Next</button></div><figure><img><figcaption></figcaption></figure>');
   const [back,next]=detail.querySelectorAll('.rc-frame-nav button');
   const show=n=>{
    const [suffix,description]=frames[order[n]];
    const img=detail.querySelector('img');
    img.alt=description;img.src='./example/field'+suffix+'.jpg';
    detail.querySelector('figcaption').textContent=description;
    detail.querySelector('.rc-frame-nav strong').textContent='Replay '+(n+1)+' of 3';
    back.disabled=n===0;
    next.textContent=n===2?'Replay from start':'Next';
    back.onclick=()=>show(n-1);next.onclick=()=>show((n+1)%order.length);
   };
   show(2);
  }else if(i===2)detail.insertAdjacentHTML('beforeend','<dl class="rc-change"><dt>Previous check · Passed</dt><dd>Click “Clear filter” and see “3 products”.</dd><dt>Added in Jira · No matching check</dt><dd>Clearing the filter also restores Camp Mug.</dd></dl>');
  else if(i===3)detail.insertAdjacentHTML('beforeend','<ol><li>Open the catalogue · 3 products</li><li>Available only · 2 products</li><li>Clear filter · 3 products</li></ol><blockquote>From “2 products”, click “Clear filter”, then see “Camp Mug”.</blockquote>');
  else if(i===4){
   const stages=[
    ['1 · Read Jira context','rc-mcp-context reads the edited ticket and three saved checks.','Explain results'],
    ['2 · Check the evidence','rc-mcp-explain finds the missing Camp Mug check. The proposal example has no approved browser result.','Show suggestions'],
    ['3 · Suggest checks','rc-mcp-suggest-checks leaves a proposal in Jira. The saved version stays unchanged.','Review in Jira'],
    ['4 · Human review','Review the extra outcome. Saving, approving and running are separate decisions in Jira.','Start again']
   ];
   detail.insertAdjacentHTML('beforeend','<div class="rc-reuse"><strong></strong><p></p><button type="button"></button></div><div data-review hidden><p>From “2 products”, click “Clear filter” once.</p><ol><li>Saved · Expect “3 products”.</li><li>Proposed · Also expect “Camp Mug”.</li></ol><label><input type="checkbox"> Include check 4 in draft</label><p role="status"></p></div><p class="muted">Illustrated handoff · No MCP calls or approvals in this demo.</p>');
   const card=detail.querySelector('.rc-reuse');
   const review=detail.querySelector('[data-review]'),include=review.querySelector('input');
   include.onchange=()=>{
    review.querySelector('[role=status]').textContent=include.checked?'4 in draft · Untested. A person must save, confirm coverage, approve and run.':'3 in draft · 1 unresolved. Camp Mug still needs a check.';
    detail.querySelector('[data-continue]').disabled=!include.checked;
   };
   const stage=n=>{
    review.hidden=n!==3;
    detail.querySelector('[data-continue]').hidden=n!==3;
    include.onchange();
    const [title,copy,next]=stages[n];
    card.querySelector('strong').textContent=title;card.querySelector('p').textContent=copy;
    const button=card.querySelector('button');button.textContent=next;
    button.onclick=()=>stage((n+1)%stages.length);
   };
   detail.append(detail.querySelector('[data-continue]'));stage(0);
  }else if(i===5){
   detail.insertAdjacentHTML('beforeend','<div class="rc-reuse"><strong>Draft a delivery check</strong><p>Choose the outcomes to check after setting quantity to 2.</p><label><input type="checkbox"> Total shows $160</label><br><label><input type="checkbox"> Standard delivery is free</label><p data-summary></p></div>');
   const update=()=>{
    const missing=[...detail.querySelectorAll('input:not(:checked)')].map(box=>box.parentElement.textContent.trim());
    detail.querySelector('[data-summary]').textContent=missing.length?'Still unchecked — '+missing.join(' · '):'Both outcomes drafted. Approval and a browser run are still required.';
   };
   detail.querySelector('.rc-reuse').onchange=update;
   update();
  }
  if(i===2||i===3)detail.append(detail.querySelector('[data-continue]'));
 }
 dialog.querySelector('[data-start-story]').onclick=()=>{select(3);choices[3].focus({preventScroll:true});};
 choices.forEach((b,i)=>b.onclick=()=>select(i));
 dialog.querySelector('[data-return]').onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>{dialog.remove();if(trigger?.isConnected)trigger.focus();},{once:true});
 document.body.append(dialog);select(0);dialog.showModal();dialog.scrollTop=0;
}
export const guide=`<section class="card rc-guide" aria-label="Live check guide">
 <div class="section-head"><h3>Try Field Supply in Jira</h3><button type="button" id="rc-end-guide">Dismiss guide</button></div>
 <ol>
  <li><strong>Connect the fixed shop.</strong> Save the prefilled preview below, connect ReadyCheck’s browser and choose an existing QA status in Setup → Workflow &amp; More.</li>
  <li><strong>Create a test ticket</strong> in that status. Use this description.
   <blockquote id="sample-description">${fieldTicket}</blockquote>
   <button type="button" data-copy-guide="sample-description">Copy ticket description</button>
  </li>
  <li><strong>Prove the count.</strong> Open ReadyCheck on the issue and choose <b>Review three sample checks</b>. Save, review and approve them. Select <b>Run browser check</b> and confirm. Expect 3/3 to pass.
   <details class="rc-fold"><summary>Enter the three checks manually</summary>
    <p>Choose <b>Or write checks in your own words</b> and paste these lines.</p>
    <textarea readonly rows="3" aria-label="Three sample checks">${fieldChecks.join('\n')}</textarea>
   </details>
  </li>
  <li><strong>Change the requirement.</strong> Add this sentence to the Jira description and refresh the panel.
   <blockquote id="sample-change">Clearing the filter also restores Camp Mug.</blockquote>
   <button type="button" data-copy-guide="sample-change">Copy new requirement</button>
   <p>Look for <b>Out of date</b>. The old pass proved the count alone. Choose <b>Add missing outcome</b> and confirm Camp Mug with <b>Add verification</b>. If an agent has proposed the check, choose <b>Review 1 agent suggestion</b> and tick <b>Include in draft</b>. Reviewing costs no extra run.</p>
  </li>
 </ol>
</section>`;
