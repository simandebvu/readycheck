import {chromium} from 'playwright';
import {spawnSync,spawn} from 'node:child_process';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {openSync,writeFileSync,closeSync,unlinkSync} from 'node:fs';
import {verifyRemoteFixture,initialStateIsClean,catalogueJourneyCompleted} from './integration/remote-fixture.mjs';
import {inspectFixture} from './fixture-check.mjs';

// A direct invocation must not bypass the Jira approval/cap gate.
const pilot=JSON.parse(await readFile(resolve('runner/.local/pilot.json')));
const pilotState=JSON.parse(await readFile(resolve('runner/.local/pilot-state.json')));
const activeRun=pilotState.runs?.at(-1);
if(pilot.approvalMode!=='jira-comment'||pilotState.status!=='RUNNING'||!activeRun||activeRun.verdict!=='RUNNING'||pilotState.runs.length>pilot.maxRuns||pilotState.approval?.authority!=='jira-comment'||activeRun.missionVersion!==pilotState.mission?.version)throw Error('Start tests only through the Jira-approved worker');
const {connect}=await import('./integration/jira.mjs');
const {validateJiraApproval}=await import('./integration/jira-approval.mjs');
const jira=await connect();
const approvalComment=await jira.request(`/rest/api/3/issue/${pilot.issueKey}/comment/${pilotState.approval.commentId}`);
if(!validateJiraApproval(approvalComment,{mission:pilotState.mission,challenge:pilotState.approvalChallenge,reviewers:pilot.reviewerAccountIds}).valid)throw Error('Current Jira approval required');
const remote=process.env.READYCHECK_DEPLOYMENT_PATH?JSON.parse(await readFile(process.env.READYCHECK_DEPLOYMENT_PATH)):null;
const policy=remote?JSON.parse(await readFile(process.env.READYCHECK_POLICY_PATH)):null;
const remoteCheck=remote?await verifyRemoteFixture(remote,{policy}):null;
const mode=process.argv[2], count=Number(process.argv[3]||1);
if(!['faulty','fixed','preview'].includes(mode)||!Number.isInteger(count)||count<1||count>10)throw Error('Usage: node runner/unattended.mjs faulty|fixed [1..10]');
const env={...process.env};delete env.OPENAI_API_KEY;delete env.CODEX_API_KEY;
const auth=spawnSync('codex',['login','status'],{env,encoding:'utf8'});
if(auth.status!==0||!`${auth.stdout}${auth.stderr}`.includes('Logged in using ChatGPT'))throw Error('Requires existing ChatGPT CLI sign-in; API-key billing is disabled');
if((mode==='preview')!==Boolean(remote))throw Error('Preview receipt required');
const origin=remoteCheck?.origin||'http://127.0.0.1:4188';
const root=resolve('runner');
const lockPath=resolve(root,'.local/fixture-runner.lock');
const lock=openSync(lockPath,'wx',0o600);writeFileSync(lock,String(process.pid));
process.once('exit',()=>{closeSync(lock);try{unlinkSync(lockPath);}catch{}});
for(const signal of ['SIGTERM','SIGINT'])process.once(signal,()=>process.exit(130));
const output=process.env.READYCHECK_OUTPUT_DIR||resolve(root,'results','unattended-'+new Date().toISOString().replace(/[:.]/g,'-'));
await mkdir(output,{recursive:true});
const save=(name,data)=>writeFile(resolve(output,name),JSON.stringify(data,null,2));
const request=async(path,options={})=>{
 const r=await fetch(origin+path,{...options,signal:AbortSignal.timeout(5000),redirect:'error'});
 if(!r.ok)throw Error(`Fixture HTTP ${r.status}`);return r.json();
};
const reset=remote?{reset:true,invoiceCount:0,method:'fresh-browser-context',fixtureHash:remoteCheck.fixtureHash}:await request('/__test/reset',{method:'POST',headers:{'content-type':'application/json','X-Readycheck-Reset':'local-synthetic-only'},body:JSON.stringify({build:mode,count})});
const expectedHash=createHash('sha256').update('readycheck-invoice-v1-'+mode).digest('hex');
if(!reset.reset||reset.invoiceCount!==0||(!remote&&reset.buildHash!==expectedHash))throw Error('Reset/build verification failed');
await save('reset.json',reset);
await save('provenance.json',{mode,count,fixtureSourceHash:createHash('sha256').update(await readFile(resolve(root,'fixture/server.mjs'))).digest('hex'),missionHash:createHash('sha256').update(await readFile(process.env.READYCHECK_MISSION_PATH||resolve(root,'mission.txt'))).digest('hex'),startedAt:new Date().toISOString(),maxAgentCalls:count*4});
const browser=await chromium.launch({channel:'chrome',headless:true});
const results=[];let remoteCompleted=false;
try{
 for(let i=1;i<=count;i++){
  const run='run-'+String(i).padStart(2,'0'),dir=resolve(output,run);await mkdir(dir,{recursive:true});
  const context=await browser.newContext({serviceWorkers:'block',acceptDownloads:false});
  await context.route('**/*',route=>{
   const u=new URL(route.request().url());
   return u.origin===origin&&!u.pathname.startsWith('/__test/')&&(!remote||route.request().method()==='GET')?route.continue():route.abort('blockedbyclient');
  });
  await context.tracing.start({screenshots:true,snapshots:true});
  const page=await context.newPage();page.setDefaultTimeout(8000);
  const actions=[];
  let result={run,verdict:'INCONCLUSIVE',evidence:[],reason:'Observation budget exhausted'};
  try{
   await page.goto(origin,{waitUntil:'load'});
   if(remote){const clean={stored:await page.evaluate(key=>sessionStorage.getItem(key),remoteCheck.storageKey),body:await page.locator('body').innerText(),allSelected:remoteCheck.protocol==='readycheck-static-catalogue-v1'?await page.getByRole('button',{name:'All products',exact:true}).getAttribute('aria-pressed')==='true':undefined};if(!initialStateIsClean(clean,remoteCheck.protocol))throw Error('Fresh-context reset failed');await writeFile(resolve(dir,'reset.json'),JSON.stringify({clean:true,method:'fresh-browser-context'}));}
   for(let step=0;step<4;step++){
    if(new URL(page.url()).origin!==origin)throw Error('Navigation left allowed origin');
    const observation=`URL: ${page.url()}\n${await page.locator('body').ariaSnapshot()}`;
    await writeFile(resolve(dir,`observation-${step}.txt`),observation);
    await page.screenshot({path:resolve(dir,`screen-${step}.png`),fullPage:true});
    const child=spawn('node',[resolve(root,'agent-step.mjs'),run,String(step)],{cwd:resolve(root,'..'),env:{...env,READYCHECK_RESULTS_DIR:output},stdio:['ignore','pipe','pipe']});
    let log='';child.stdout.on('data',b=>log+=b);child.stderr.on('data',b=>log+=b);
    const code=await new Promise((yes,no)=>{child.on('error',no);child.on('exit',yes);});
    if(code!==0)throw Error(`Decision process failed; see saved events (${code})`);
    const d=JSON.parse(await readFile(resolve(dir,`decision-${step}.json`),'utf8'));
    if(d.action==='finish'){
     if(!['PASSED','FAILED','BLOCKED','INCONCLUSIVE'].includes(d.verdict)||!Array.isArray(d.evidence)||!d.evidence.length)throw Error('Invalid final decision');
     result={run,...d};break;
    }
    if(d.action!=='click'||d.verdict!=='PENDING'||!['button','link'].includes(d.role)||!d.name)throw Error('Unsupported decision');
    if(step===3)break;
    const target=page.getByRole(d.role,{name:d.name,exact:true});
    if(await target.count()!==1||!await target.isVisible())throw Error('Click target missing or ambiguous');
    await target.click();actions.push(d.name);await page.waitForLoadState('load');
   }
  }catch(error){result={run,verdict:'INCONCLUSIVE',reason:String(error.message),evidence:['Runner could not complete the journey; no pass or fail inferred.']};}
  finally{if(remote&&new URL(page.url()).origin===origin)remoteCompleted=remoteCheck.protocol==='readycheck-static-catalogue-v1'?catalogueJourneyCompleted(actions):await page.evaluate(()=>sessionStorage.getItem('readycheck.invoice')==='created'&&location.hash==='#export').catch(()=>false);await context.tracing.stop({path:resolve(dir,'trace.zip')});await context.close();}
  await writeFile(resolve(dir,'result.json'),JSON.stringify(result,null,2));results.push(result);
  console.log(JSON.stringify({run,verdict:result.verdict,reason:result.reason}));
 }
}finally{await browser.close();}
const state=remote?await verifyRemoteFixture(remote,{policy}):await request('/__test/state');await save('final-state.json',state);
const expected=mode==='faulty'?'FAILED':'PASSED';
const {integrity,completedFixture}=remote?{integrity:state.fixtureHash===reset.fixtureHash,completedFixture:remoteCompleted}:inspectFixture(state,reset,count);
const summary={mode,count,expected,correct:results.filter(r=>r.verdict===expected).length,integrity,completedFixture,results,output};
await save('summary.json',summary);console.log(JSON.stringify({output,correct:summary.correct,count,integrity}));
if(!integrity||summary.correct!==count)process.exitCode=1;
