import {view,requestJira,router} from '@forge/bridge';
import {PROPERTY,approvalBody} from '../../runner/integration/jira-approval.mjs';
const app=document.getElementById('app');
const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let issueKey,snapshot,busy=false,preview=false;
async function request(path,options={}){const r=await requestJira(path,{...options,headers:{Accept:'application/json','Content-Type':'application/json'}});if(!r.ok)throw Object.assign(Error(`Jira returned ${r.status}. ${r.status===403?'Check app consent and your Jira permissions.':''}`),{status:r.status});return r.status===204?null:r.json();}
function render(message=''){
 const s=snapshot,m=s?.mission;
 if(!m){renderSetup();return;}
 const runs=s.runs??[],current=runs.slice().reverse().find(r=>r.missionVersion===m.version),finished=current&&current.verdict!=='RUNNING';
 const title=finished?(current.verdict==='PASSED'?'Passed — ready for your review':current.verdict==='FAILED'?'Issue found — review the evidence':'Test incomplete — review what happened'):s.status==='RUNNING'?'Testing your preview…':'Review the test before it runs';
 const canApprove=!preview&&!busy&&s.remainingRuns>0&&s.status==='AWAITING_APPROVAL'&&!m.questions.length&&s.challenge&&Date.parse(s.challenge.expiresAt)>Date.now();
 const evidence=r=>`<p>${escape(r.reason)}</p><ul>${(r.evidence??[]).map(e=>'<li>'+escape(e)+'</li>').join('')}</ul>${(r.attachments??[]).map(a=>`<button class="link" data-attachment="${escape(a.id)}" ${preview?'disabled':''}>Open Jira report</button>`).join('')}`;
 const deployment=current?.deployment;
 let previewUrl;try{const u=new URL(deployment?.url);if(u.protocol==='https:'&&/^[a-z0-9-]+\.vercel\.app$/.test(u.hostname)&&u.pathname==='/'&&!u.search&&!u.hash&&!u.username&&!u.password)previewUrl=u.href;}catch{}
 app.innerHTML=`<span class="pill">${escape(issueKey)} · ${finished?'Evidence ready':escape(s.status.replaceAll('_',' ').toLowerCase())}</span><h2 style="margin-top:10px">${title}</h2><p>${finished?'Review the evidence, then update the Jira ticket when you are satisfied. ReadyCheck has not marked it Done.':'The agent checks these criteria in the synthetic preview after your approval.'}</p>${finished?`<div class="card">${evidence(current)}${previewUrl?'<p><button class="link" id="preview-link" '+(preview?'disabled':'')+'>Open tested preview</button></p>':''}${deployment?.sha?'<p class="muted">Tested commit <code>'+escape(deployment.sha.slice(0,12))+'</code> · PR '+escape(deployment.pullRequest??'—')+'</p>':''}</div>`:''}<${finished?'details':'section'}>${finished?'<summary>What was tested</summary>':''}<ol>${m.criteria.map(c=>'<li>'+escape(c)+'</li>').join('')}</ol></${finished?'details':'section'}>${m.questions.length?'<p class="error">Resolve the open questions before approving.</p>':''}<div class="actions">${s.status==='AWAITING_APPROVAL'?`<button id="approve" class="primary" ${canApprove?'':'disabled'}>Approve this mission</button>`:''}<button id="refresh" ${busy?'disabled':''}>Refresh</button></div>${message?'<p role="status">'+escape(message)+'</p>':''}${s.remainingRuns===0?'<p class="muted">Pilot complete · no runs remaining. Saved evidence is available without running another test.</p>':''}<details><summary>Test setup and data</summary><ul>${[...m.assumptions,...m.questions].map(a=>'<li>'+escape(a)+'</li>').join('')}</ul><p class="muted">Approval is recorded under your Jira identity. Synthetic observations use the worker’s existing ChatGPT account. Reports stay in Jira; screenshots and traces stay on the worker computer. The local worker must be running for new tests.</p><p class="muted">Mission <code>${escape(m.version.slice(0,12))}</code> · ${escape(s.remainingRuns)} runs remaining.</p></details>${runs.filter(r=>r!==current).length?'<details><summary>Earlier test results</summary>'+runs.filter(r=>r!==current).slice().reverse().map(r=>'<div class="result"><strong>'+escape(r.verdict)+'</strong><p class="muted">'+(r.missionVersion!==m.version?'Earlier mission — does not verify the current criteria.':'Earlier attempt for this mission.')+'</p>'+evidence(r)+'</div>').join('')+'</details>':''}`;
 if(previewUrl)document.getElementById('preview-link').onclick=()=>router.open(previewUrl);
 if(preview)app.insertAdjacentHTML('afterbegin','<p class="pill">Local panel preview · Jira approval disabled</p>');
 document.getElementById('refresh').onclick=load;if(document.getElementById('approve'))document.getElementById('approve').onclick=approve;
 for(const button of app.querySelectorAll('[data-attachment]'))button.onclick=()=>router.open(`/rest/api/3/attachment/content/${button.dataset.attachment}`);
}
function renderSetup(){
 app.innerHTML=`<span class="pill">${escape(issueKey)} · Setup needed</span><h2>Turn this ticket into a test</h2><p>ReadyCheck is installed. Connect the local worker to prepare a test mission for your review.</p><ol><li><strong>Get the free setup package.</strong> Follow the guide to configure one synthetic Jira ticket and its GitHub/Vercel preview.</li><li><strong>Prepare your mission.</strong> Follow the README to supply criteria and start the local worker. Then refresh this panel.</li><li><strong>Review here in Jira.</strong> Nothing runs until you approve the exact mission and a separate run allowance is enabled.</li></ol><p class="muted">For the free offline rehearsal, keep both run and drafting allowances at zero. No credentials or model usage are needed for the offline rehearsal.</p><div class="actions"><button id="setup-guide" class="primary">Open setup guide</button><button id="refresh">Refresh</button></div><p class="muted">Already configured? Check that the worker targets this ticket and has published its mission.</p>`;
 document.getElementById('setup-guide').onclick=()=>router.open('https://github.com/simandebvu/readycheck/blob/main/INSTALL.md');
 document.getElementById('refresh').onclick=load;
}
async function load(){
 snapshot=undefined;
 try{
  try{snapshot=(await request(`/rest/api/3/issue/${issueKey}/properties/${PROPERTY}`)).value;}
  catch(e){
   if(e.status!==404)throw e;
   // A missing property and an inaccessible issue both return 404. Verify access first.
   await request(`/rest/api/3/issue/${issueKey}?fields=summary`);
  }
  render();
 }catch(e){
  const message=e.status===401||e.status===403?'Check app consent and your Jira permissions, then try again.':e.status===404?'This ticket could not be found or you do not have access. Open a ticket you can access and try again.':'Jira could not be reached. Try again in a moment.';
  app.innerHTML='<h2>Unable to load ReadyCheck</h2><p role="alert">'+message+'</p><button id="refresh">Try again</button>';
  document.getElementById('refresh').onclick=load;
 }
}
async function approve(){if(busy)return;busy=true;render('Recording your Jira approval…');try{
 const current=(await request(`/rest/api/3/issue/${issueKey}/properties/${PROPERTY}`)).value;
 if(current.mission?.version!==snapshot.mission.version||current.challenge?.nonce!==snapshot.challenge?.nonce||current.status!=='AWAITING_APPROVAL')throw Error('Mission changed. Refresh and review it again.');
 const issue=await request(`/rest/api/3/issue/${issueKey}?fields=status,labels`);
 if(issue.fields.status.name!==current.qaStatus||!issue.fields.labels.includes('readycheck-synthetic-pilot'))throw Error('Ticket is not the configured synthetic QA fixture.');
 await request(`/rest/api/3/issue/${issueKey}/comment`,{method:'POST',body:JSON.stringify({body:approvalBody(current.mission,current.challenge)})});
 render('Approval recorded in Jira. The local worker will verify your identity and mission before running.');
 }catch(e){render(e.message+' No automatic retry was made.');}finally{busy=false;}}
async function start(){try{await view.theme.enable();}catch{}
try{const context=await view.getContext();preview=context.localPreview===true;issueKey=context.extension?.issue?.key;if(!/^[A-Z][A-Z0-9]*-\d+$/.test(issueKey||''))throw Error('Open ReadyCheck on a Jira issue.');await load();}catch(e){app.textContent=e.message;}}
start();
