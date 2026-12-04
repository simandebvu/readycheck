import {chromium} from 'playwright';
import {createClient} from '../native/client.mjs';
import {discoverPreview} from '../integration/github-vercel.mjs';
import {verifyRemoteFixture} from '../integration/remote-fixture.mjs';
import {compile} from './profile.mjs';
import {checkCatalogue} from './check.mjs';
const call=createClient(JSON.parse(process.env.READYCHECK_CONNECTION));
const {issueId}=JSON.parse(process.env.READYCHECK_CONNECTION);
const policy={repository:'simandebvu/readycheck',vercelProject:'readycheck',vercelTeam:'simandebvus-projects'};
const authFetch=(url,options={})=>fetch(url,{...options,headers:{...options.headers,...(new URL(url).hostname==='api.github.com'?{Authorization:'Bearer '+process.env.GITHUB_TOKEN}:{})}});
const metadata=await authFetch('https://api.github.com/repos/'+policy.repository);
if(!metadata.ok||(await metadata.json()).private!==false)throw Error('Standard public-repository runner required.');
let source;
try{source=await call('mission',{issueId});}catch(e){if(/Approve the current criteria|QA status|Approval expired/.test(e.message)){console.log('WAITING_FOR_JIRA_APPROVAL: no browser check or agent run.');process.exit(0);}throw e;}
if(source.execution.mode!=='SCRIPTED_BROWSER')throw Error('Wrong endpoint: agent mode is forbidden.');
if(!source.execution.enabled||source.execution.remaining<1){console.log('SCRIPTED_ALLOWANCE_REACHED: no browser check or agent run.');process.exit(0);}
compile(source.mission);
const found=await discoverPreview({repository:policy.repository,issueKey:source.issue.key,projectName:policy.vercelProject},{fetcher:authFetch});
if(found.status!=='RESOLVED'){console.log('WAITING_FOR_VERIFIED_PREVIEW: '+found.reason);process.exit(0);}
const receipt=await verifyRemoteFixture(found.deployment,{policy});
if(receipt.protocol!=='readycheck-static-catalogue-v1')throw Error('Scripted profile requires the synthetic catalogue.');
let job;
try{job=await call('claim',{issueId,deployment:found.deployment});}catch(e){if(/already have a reserved run/.test(e.message)){console.log('ALREADY_CHECKED: no duplicate browser check.');process.exit(0);}throw e;}
let browser,result;
try{
 await call('authorize',{slot:job.slot,token:job.token});
 browser=await chromium.launch({headless:true});const context=await browser.newContext({viewport:{width:1280,height:800},serviceWorkers:'block'});
 await context.route('**/*',route=>new URL(route.request().url()).origin===receipt.origin?route.continue():route.abort());
 const page=await context.newPage();await page.goto(job.deployment.url,{waitUntil:'domcontentloaded',timeout:30000});
 if(await page.evaluate(()=>sessionStorage.getItem('readycheck.catalogue'))!==null)throw Error('Fresh browser reset failed.');
 result=await checkCatalogue(page,job.mission);
 await verifyRemoteFixture(job.deployment,{policy});
} catch(e){result={verdict:'INCONCLUSIVE',reason:'Scripted browser execution did not complete reliably.',evidence:[String(e.message).slice(0,1500)],integrity:false};}
finally{await browser?.close();}
const completion={slot:job.slot,token:job.token,result:{...result,mode:'SCRIPTED_BROWSER',jobId:job.id,missionVersion:job.mission.version,build:job.deployment.sha}};
let delivered;
for(let attempt=0;attempt<3;attempt++){try{delivered=await call('complete',completion);break;}catch(e){if(attempt===2)throw Error('Result delivery failed after three bounded attempts. Do not rerun the browser; inspect the reserved job.');}}
console.log(JSON.stringify({mode:'SCRIPTED_BROWSER',verdict:delivered.verdict,jobId:job.id,build:job.deployment.sha,agentRuns:0}));
