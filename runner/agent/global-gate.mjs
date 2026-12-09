// Called only for a Forge-reserved job. No provider is constructed before both gates.
export function createGloballyBoundExecutor({call,globalCall,siteId,makeExecutor}){
 if(typeof siteId!=='string'||!siteId)throw Error('Registered site identity required.');
 return async job=>{
  const jiraInput={slot:job.slot,token:job.token};
  const checkJira=async()=>{const r=await call('authorize',jiraInput);if(r.authorized!==true||r.jobId!==job.id||r.missionVersion!==job.mission.version||r.build!==job.deployment.sha)throw Error('Jira authorization does not match the judge job.');};
  await checkJira();
  const lease=await globalCall('claim',{siteId,jobId:job.id,missionVersion:job.mission.version,approvalRevision:job.approval.revision,build:job.deployment.sha});
  const input={slot:lease.slot,token:lease.token,siteId,jobId:job.id};
  const gate=async()=>{await checkJira();const r=await globalCall('authorize',input);if(r.authorized!==true||r.jobId!==job.id||r.missionVersion!==job.mission.version||r.build!==job.deployment.sha)throw Error('Global authorization does not match the judge job.');};
  const guardedCall=async(action,args)=>{if(action==='authorize')await gate();return call(action,args);};
  let attempted=0;
  const wrapProvider=provider=>({kind:provider.kind,async decide(observation){await gate();attempted++;await globalCall('request',{...input,request:attempted});await gate();return provider.decide(observation,{jira:jiraInput,global:input,request:attempted,jobId:job.id,missionVersion:job.mission.version,approvalRevision:job.approval.revision,build:job.deployment.sha});}});
  await gate();return makeExecutor({call:guardedCall,wrapProvider})(job);
 };
}
