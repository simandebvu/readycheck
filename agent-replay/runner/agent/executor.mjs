import {PartialExecutionError} from './partial-evidence.mjs';
import {runBrowserLoop} from './loop.mjs';
export function createApprovedExecutor({call,verify,browserFactory,providerFactory,save=async()=>{}}){
 return async job=>{
  if(job.mode!=='BROWSER_AGENT'||!job.token||!job.mission?.version)throw Error('A Forge-reserved agent job is required.');
  const authorize=async()=>{const r=await call('authorize',{slot:job.slot,token:job.token});if(r.authorized!==true||r.jobId!==job.id||r.missionVersion!==job.mission.version||r.build!==job.deployment.sha)throw Error('Forge authorization does not match the job.');};
  await authorize();
  const receipt=await verify(job.deployment);
  if(receipt.synthetic!==true||receipt.reset!=='fresh-browser-context'||receipt.origin!==new URL(job.deployment.url).origin)throw Error('Verified synthetic fresh-context setup required.');
  await authorize();
  const browser=await browserFactory(receipt);let result,failure;
  try{
   await authorize();await browser.open(job.deployment.url);
   result=await runBrowserLoop({mission:job.mission,browser,provider:providerFactory(),authorize,save});
   await authorize();const after=await verify(job.deployment);
   if(after.fixtureHash!==receipt.fixtureHash||after.origin!==receipt.origin)throw Error('Preview changed while checking the mission.');
   return {...result,integrity:true};
  }catch(error){failure=new PartialExecutionError(error,result);throw failure;}
  finally{try{await browser.close();}catch(error){if(!failure)throw new PartialExecutionError(error,result);}}
 };
}
