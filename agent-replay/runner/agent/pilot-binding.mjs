export function bindPilot(call,{missionVersion,approvalRevision,build}){
 if(!/^[a-f0-9]{64}$/.test(missionVersion??'')||!Number.isSafeInteger(approvalRevision)||approvalRevision<1||!/^[a-f0-9]{40}$/.test(build??''))throw Error('Exact approved pilot mission, revision and build are required.');
 return async(action,input)=>{
  if(action==='claim'&&input.deployment?.sha!==build)throw Error('Preview differs from the approved pilot build.');
  const result=await call(action,input);
  if(action==='mission'&&(result.mission?.version!==missionVersion||result.approval?.revision!==approvalRevision||result.approval?.executionMode!=='BROWSER_AGENT'))throw Error('Jira approval differs from the authorized pilot.');
  if(action==='claim'&&(result.mission?.version!==missionVersion||result.approval?.revision!==approvalRevision||result.deployment?.sha!==build))throw Error('Reservation differs from the authorized pilot.');
  return result;
 };
}
