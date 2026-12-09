// Judge button dispatches one bounded workflow; it never approves a mission itself.
export function createJudgeRequest({store,review,mission,configuration,fetcher}){
 const config=()=>{const p=configuration();if(p.enabled!==true||!/^[-\w]+\/[-\w]+$/.test(p.repository??'')||!/^[-\w]+\.ya?ml$/.test(p.workflow??'')||!['main','readycheck-sonnet-bounded-test'].includes(p.ref)||!/^[a-f0-9]{40}$/.test(p.build??'')||!p.token)throw Error('Running on GitHub Actions is not set up for this site. Nothing was started.');return p;};
 async function request(id,input,actor,siteId){
  const p=config();if(!p.siteId||siteId!==p.siteId)throw Error('This Jira site is not set up to run on GitHub Actions. Nothing was started.');if(String(id)!==p.issueId)throw Error('This ticket is not set up to run on GitHub Actions. Nothing was started.');if(!actor)throw Error('Sign in to Jira first.');
  const state=await review.load(id);if(!state.canEdit)throw Error('You need the Edit Issues permission on this ticket to start a run.');
  if(input.confirm!==true||input.revision!==state.revision||input.version!==state.current?.mission.version||input.sourceHash!==state.sourceHash)throw Error('The checks changed, or the run was not confirmed. Refresh, read the approved checks and start the run again.');
  const approved=await mission(id); // authoritative expiry, mode, status and current approval
  if(!approved.execution.enabled||approved.execution.remaining<1)throw Error('Browser checks are paused or no runs are left on this site. Nothing was started.');
  if(p.repeatOf){
   const prior=approved.execution.jobs.find(j=>j.id===p.repeatOf);
   if(!/^[a-f0-9]{64}$/.test(p.repeatOf)||!prior||prior.status!=='COMPLETED'||prior.result?.verdict!=='INCONCLUSIVE'||prior.missionVersion!==approved.mission.version||prior.approvalRevision!==approved.approval.revision||prior.build!==p.build)throw Error('A repeat run is only allowed for the same approved checks and build after an inconclusive result. Nothing was started.');
  }
  const options={redirect:'error',signal:AbortSignal.timeout(15000),headers:{Authorization:'Bearer '+p.token,Accept:'application/vnd.github+json','Content-Type':'application/json'}};
  const repo=await fetcher('https://api.github.com/repos/'+p.repository,options);if(!repo.ok||(await repo.json()).private!==false)throw Error('Only a verified public repository may host the free judge workflow.');
  await store.create(`judge-dispatch-v1:${id}:${state.revision}:${p.build}${p.repeatOf?`:repeat:${p.repeatOf}`:''}`,{actor,retrievedAt:new Date().toISOString(),revision:state.revision,missionVersion:input.version,build:p.build});
  const fresh=await mission(id);if(fresh.approval.revision!==approved.approval.revision||fresh.mission.version!==approved.mission.version)throw Error('The approval changed while the run was being requested, so it was stopped. This request still counts and is not retried.');
  const latest=config();
  if(['repository','workflow','ref','build','siteId','issueId','repeatOf'].some(k=>latest[k]!==p[k])||!fresh.execution.enabled||fresh.execution.remaining<1)throw Error('The run settings changed, or browser checks were paused, while the run was being requested. Nothing was started.');
  const r=await fetcher(`https://api.github.com/repos/${p.repository}/actions/workflows/${p.workflow}/dispatches`,{...options,signal:AbortSignal.timeout(15000),method:'POST',body:JSON.stringify({ref:p.ref,inputs:{missionVersion:approved.mission.version,approvalRevision:String(approved.approval.revision),build:p.build}})});
  if(r.status!==204)throw Error('GitHub did not confirm that the run started. It is not retried automatically. Refresh before trying again.');
  return {status:'REQUESTED',revision:approved.approval.revision,missionVersion:approved.mission.version,build:p.build,message:'The run was requested. The approval and the run limit are checked again before it starts. Refresh to see the result.'};
 }
 return {request,available:siteId=>{try{const p=config();return !!p.siteId&&p.siteId===siteId;}catch{return false;}}};
}
