import {readFile,writeFile,rename,mkdir,open,unlink} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createGeminiAdapter} from '../agent/gemini.mjs';
import {createApprovedExecutor} from '../agent/executor.mjs';
import {createBrowserDriver} from '../agent/browser.mjs';
import {verifyAgentPreview} from '../agent/preview.mjs';
import {createClient} from './client.mjs';
import {runOnce,deliverPending} from './worker.mjs';
import {validateNativeConfig} from '../integration/config.mjs';
import {createDiscoveryService} from '../integration/discovery-service.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url)),home=resolve(root,'runner/.local');
const enabled=process.argv.includes('--execute-approved');
if(!enabled&&!process.argv.includes('--deliver-only')){
 console.log('Native runner is off. No network, model calls or agent runs. Use --deliver-only to retry saved evidence; --execute-approved also requires both existing allowances and current Jira approval.');
 process.exit(0);
}
// Reuse the old ledger and lock, never create a new allowance or silently reset it.
const config=validateNativeConfig(JSON.parse(await readFile(resolve(home,'pilot.json'),'utf8')));
const path=resolve(home,'pilot-state.json');
const lock=await open(resolve(home,'pilot.lock'),'wx',0o600).catch(()=>{throw Error('Another worker is active or its lock needs inspection.');});
try{
 await lock.writeFile(String(process.pid));
 const ledger=JSON.parse(await readFile(path,'utf8'));
 if(enabled&&ledger.runs.length>=config.maxRuns){console.log('Existing pilot allowance reached. No connection or agent run.');process.exitCode=0;}
 else{
  const connection=JSON.parse(await readFile(resolve(home,'native-connection.json'),'utf8'));
  if(!/^\d+$/.test(connection.issueId))throw Error('Configure the numeric Jira issue ID.');
  const call=createClient(connection);
  const save=async data=>{await writeFile(path+'.tmp',JSON.stringify(data,null,2),{mode:0o600});await rename(path+'.tmp',path);};
  await deliverPending({ledger,save,call});
  if(enabled){
   const discoveryPath=resolve(home,'native-discovery.json');
   let state={};try{state=JSON.parse(await readFile(discoveryPath,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
   const discovery=createDiscoveryService({state,save:async s=>{await writeFile(discoveryPath,JSON.stringify(s),{mode:0o600});}});
   // Live inference needs a separate explicit switch; key presence cannot enable it.
   if(process.env.READYCHECK_ENABLE_GEMINI!=='true')throw Error('Gemini inference is disabled. No agent has been invoked.');
   const {chromium}=await import('playwright');
   const verify=d=>verifyAgentPreview(d,{policy:config});
   const execute=async job=>{
    const dir=resolve(root,'runner/results','native-'+job.id);await mkdir(dir,{recursive:true,mode:0o700});let n=0;
    return createApprovedExecutor({call,verify,browserFactory:r=>createBrowserDriver(chromium,r),providerFactory:()=>createGeminiAdapter({enabled:true,freeTierConfirmed:process.env.READYCHECK_GEMINI_FREE_TIER_CONFIRMED==='true',apiKey:process.env.GEMINI_API_KEY,model:process.env.READYCHECK_GEMINI_MODEL,maxCalls:4}),save:record=>writeFile(resolve(dir,String(n++)+'.json'),JSON.stringify(record),{mode:0o600})})(job);
   };
   console.log(JSON.stringify(await runOnce({issueId:connection.issueId,call,discover:issueKey=>discovery.discover({repository:config.githubRepository,issueKey,projectName:config.vercelProject}),verify,execute,ledger,save,maxRuns:config.maxRuns,allowAgent:true})));
  }
 }
}finally{await lock.close();await unlink(resolve(home,'pilot.lock'));}
