// This is a support-assisted installation-wide removal flow, not a run control.
export function mountPrivacyControls({parent,call,onFreeze=()=>{}}){
 if(document.getElementById('readycheck-privacy'))return;
 const section=document.createElement('section');section.id='readycheck-privacy';section.className='rc-privacy';parent.append(section);
 let data=null,busy=false,message='';
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function render(){
 const expanded=section.querySelector('#rc-data-use')?.open;
 section.innerHTML=`<details id="rc-data-use" class="rc-fold" ${expanded?'open':''}><summary>Data use and retention</summary>
 <p><strong>Hosted browser</strong> · Simakk receives approved checks, notes, identifiers, preview details and any configured test sign-in. Public results can include screenshots. Signed-in runs omit images. Structured checks need no model. Assisted checks can share instructions, page text and controls with Anthropic.</p>
 <p><strong>Your runner</strong> · Your machine receives approved checks, ticket key and target. Sessions and screenshots stay there. Your model provider may receive page text if enabled. The stricter of your local and Jira settings controls what returns. Short lines can still contain personal data.</p>
 <p><strong>AI drafting</strong> · When requested separately, the ticket summary, acceptance criteria and preview text go through Simakk to Anthropic.</p>
 <p><strong>Retention</strong> · Saved checks and evidence in Forge have no automatic expiry. Disconnecting keeps history. Hosted cleanup clears completed job payloads 30 days after job expiry and delivery records 30 days after staging. Outages can delay cleanup. Contact info@simakk.co.za for external copies and backups. Your team manages its exports and CI logs.</p>
 </details>
 <details class="rc-fold" id="rc-removal"><summary>Privacy and data removal (Jira administrators)</summary>
 <p class="muted">Inspect or remove ReadyCheck content across <strong>all projects in this Jira installation</strong>. This does not delete Jira tickets or give back used runs. Contact info@simakk.co.za to coordinate hosted data, backups and other external copies.</p>
 <div class="actions"><button id="privacy-inspect" ${busy?'disabled':''}>Inspect stored data</button>${message?`<span role="status" class="rc-inline-note">${esc(message)}</span>`:''}</div>
 ${data?`<div class="rc-privacy-grid" aria-label="Stored data summary">
  <div class="rc-stat-box"><span class="rc-stat-num">${data.counts.content}</span><span class="muted">Content records</span></div>
  <div class="rc-stat-box"><span class="rc-stat-num">${data.counts.reservations}</span><span class="muted">Kept run records</span></div>
  <div class="rc-stat-box"><span class="rc-stat-num">${data.counts.unknown??0}</span><span class="muted">Needs support review</span></div>
  <div class="rc-stat-box"><span class="rc-stat-num">${esc(data.fence?.state??'Active')}</span><span class="muted">Installation state</span></div>
 </div>
 ${data.unclassifiedKeys?.length?`<details class="rc-fold"><summary>Storage types needing classification</summary><ul class="rc-plain">${data.unclassifiedKeys.map(k=>`<li><code>${esc(k)}</code></li>`).join('')}</ul></details>`:''}
 ${data.installationCheck?`<p class="muted">Installation environment: ${esc(data.installationCheck.environment)} · Forge license: ${esc(data.installationCheck.license==='NOT_REPORTED'?'Free / unlicensed':data.installationCheck.license)}${data.installationCheck.simulated?' (test environment; not a paid entitlement)':''}.</p>`:''}
 ${data.reporting?`<p class="muted">Privacy reporting: ${data.reporting.subjects} identified accounts · ${data.reporting.reportable??0} with reportable retrieval dates · ${data.reporting.missingAge??0} awaiting retrieval-date review · ${data.reporting.pendingActions.length} pending removal/update requests · ${data.reporting.unresolved} records requiring subject review · ${data.reporting.cycleReview??0} reporting schedules requiring review.</p><p class="muted">Names in free text are not automatically attributed to the author. A pending request remains open until content and external copies are handled.</p>`:''}
 ${data.reporting?.reviewRecords?.length?`<details class="rc-fold"><summary>Records needing privacy review</summary><ul class="rc-plain">${data.reporting.reviewRecords.map(r=>`<li><code>${esc(r.key)}</code>: ${r.reason==='MISSING_RETRIEVAL_TIME'?'Retrieval date missing; do not substitute today.':'Review people mentioned in free text.'}</li>`).join('')}</ul></details>`:''}
 ${data.rehearsalAvailable?`<div class="actions"><button id="privacy-rehearse" ${busy||data.rehearsal?'disabled':''}>Test the Atlassian privacy API (test accounts only)</button><span class="muted">Rehearsal: ${esc(data.rehearsal?.state??'Not run')}${data.rehearsal?' · Reporting schedule: '+(data.rehearsal.scheduleVerified?'verified':'needs review'):''}.</span></div>`:''}
 <div class="rc-pairing">
  <p>Installation: <code>${esc(data.installationId)}</code></p>
  <p class="muted">Freezing blocks new checks, approvals, settings changes and browser runs for this entire installation. Removal permanently deletes saved checks, approvals, results and setup records. The count of used runs is kept so the run allowance cannot be reset. These controls do not automatically delete every external copy.</p>
  <p role="status"><strong>Next step</strong> · ${!data.executionDisabled?'Ask support to disable execution for the installation, then inspect again.':data.counts.unknown>0?'Ask support to classify the remaining records before removal.':!data.fence?'Confirm the installation ID below to freeze changes across all projects.':!data.freezeElapsed?'Wait two minutes after freezing, then inspect again.':!data.hostedErased?'Ask support to confirm hosted removal, then inspect again.':data.fence.state!=='ERASED'||data.counts.content?'Review the record count before confirming permanent removal.':'No content records remain. Check external copies with support.'}</p>
  <div><label for="privacy-confirm">Type <code>${data.fence?'ERASE':'FREEZE'} ${esc(data.installationId)}</code> to confirm</label><input id="privacy-confirm" type="text" autocomplete="off"></div>
  <div class="actions">
   <button id="privacy-freeze" disabled>Freeze changes before removal</button>
   <button id="privacy-erase" disabled>Permanently remove ReadyCheck content</button>
  </div>
  ${data.hostedErased?'':'<p class="muted">Removal stays locked until ReadyCheck support confirms that data held by ReadyCheck’s browser has been removed for this site. You do not need credentials or a terminal.</p>'}
 </div>`:''}</details>`;
 // Preserve the disclosure while operating; the initial view remains collapsed.
 if(busy||data||message)section.querySelector('#rc-removal').open=true;
 const input=section.querySelector('#privacy-confirm');
 if(input&&!busy)input.addEventListener('input',()=>{
  const frozen=Boolean(data.fence);
  const matches=input.value===(frozen?'ERASE ':'FREEZE ')+data.installationId;
  const ready=data.executionDisabled&&matches&&(!frozen||(data.freezeElapsed&&data.hostedErased&&!data.counts.unknown&&(data.fence.state!=='ERASED'||data.counts.content>0)));
  section.querySelector(frozen?'#privacy-erase':'#privacy-freeze').disabled=!ready;
 });
 for(const action of ['inspect','freeze','erase','rehearse'])section.querySelector('#privacy-'+action)?.addEventListener('click',async()=>{
  const confirm=section.querySelector('#privacy-confirm')?.value??'',digest=data?.digest;
  busy=true;message='';render();
  try{const result=await call('privacy'+action[0].toUpperCase()+action.slice(1),{confirm,digest});
   if(action==='rehearse'){message='Privacy API rehearsal: '+result.state;data=await call('privacyInspect');}
   else if(action==='erase'){message='ReadyCheck content removed. The count of used runs is kept. Support must finish any remaining requests about copies held elsewhere.';data=await call('privacyInspect');onFreeze();}
   else{data=result;if(action==='freeze'){onFreeze();message='Changes are frozen. Ask support to remove the data held by ReadyCheck’s browser, then inspect again before confirming removal.';}}
  }catch(e){message=e.message;}finally{busy=false;render();}
 });
 }
 render();
}
