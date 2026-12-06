// Judge button dispatches one bounded workflow; it never approves a mission itself.
export function createJudgeRequest({store,review,mission,configuration,fetcher}){
 const config=()=>{const p=configuration();if(p.enabled!==true||!/^[-\w]+\/[-\w]+$/.test(p.repository??'')||!/^[-\w]+\.ya?ml$/.test(p.workflow??'')||p.ref!=='main'||!/^[a-f0-9]{40}$/.test(p.build??'')||!p.token)throw Error('Judge execution disabled or not configured.');return p;};
 async function request(id,input,actor,siteId){
  const p=config();if(!p.siteId||siteId!==p.siteId)throw Error('Installation is not registered for this judge workflow.');if(String(id)!==p.issueId)throw Error('Issue is not registered for this judge workflow.');if(!actor)throw Error('Sign in to Jira first.');
  const state=await review.load(id);if(!state.canEdit)throw Error('Edit Issues permission required.');
  if(input.confirm!==true||input.revision!==state.revision||input.version!==state.current?.mission.version||input.sourceHash!==state.sourceHash)throw Error('Review the current saved mission and explicitly request its check.');
  const approved=await mission(id); // authoritative expiry, mode, status and current approval
  if(!approved.execution.enabled||approved.execution.remaining<1)throw Error('Site execution allowance is disabled or exhausted.');
  const options={redirect:'error',signal:AbortSignal.timeout(15000),headers:{Authorization:'Bearer '+p.token,Accept:'application/vnd.github+json','Content-Type':'application/json'}};
  const repo=await fetcher('https://api.github.com/repos/'+p.repository,options);if(!repo.ok||(await repo.json()).private!==false)throw Error('Only a verified public repository may host the free judge workflow.');
  await store.create(`judge-dispatch-v1:${id}:${state.revision}:${p.build}`,{actor,revision:state.revision,missionVersion:input.version,build:p.build});
  const fresh=await mission(id);if(fresh.approval.revision!==approved.approval.revision||fresh.mission.version!==approved.mission.version)throw Error('Approval changed; dispatch stopped. Reservation remains spent.');
  const r=await fetcher(`https://api.github.com/repos/${p.repository}/actions/workflows/${p.workflow}/dispatches`,{...options,signal:AbortSignal.timeout(15000),method:'POST',body:JSON.stringify({ref:p.ref,inputs:{missionVersion:approved.mission.version,approvalRevision:String(approved.approval.revision),build:p.build}})});
  if(r.status!==204)throw Error('Dispatch was not confirmed. Do not retry automatically.');
  return {status:'REQUESTED',revision:approved.approval.revision,missionVersion:approved.mission.version,build:p.build,message:'Workflow requested. Global budget and current Jira approval must still authorize execution. Refresh to see returned evidence.'};
 }
 return {request,available:siteId=>{try{const p=config();return !!p.siteId&&p.siteId===siteId;}catch{return false;}}};
}
