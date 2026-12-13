import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {startDemo} from './server.mjs';
import {createOwnExecutor} from '../executor.mjs';
import {createBrowserDriver} from '../../agent/browser.mjs';
import {cycle} from '../worker.mjs';
import {pairedProject,memoryState} from '../../../forge/test/paired-project.mjs';
const criteria=[
 'See "Signed in as demo reviewer".',
 'From "1 open request", click "Open RC-42", then see "Request RC-42".',
 'From "Request RC-42", fill "Resolution note" with "Replacement sent", then see "Draft: Replacement sent".',
 'From "Draft: Replacement sent", click "Resolve request", then see "Status: Resolved".',
 'No console errors.',
 'No failed requests.'
];
test('authenticated external-script app: bug fails, repair passes, expired session stops safely',async t=>{
 const app=await startDemo({broken:true});let loginBrowser;
 try{
  loginBrowser=await chromium.launch({headless:true});const page=await loginBrowser.newPage();
  await page.goto(app.url+'/login');await page.getByLabel('Username').fill('reviewer');await page.getByLabel('Password').fill('demo-only');await page.getByRole('button',{name:'Sign in',exact:true}).click();await page.getByText('Signed in as demo reviewer',{exact:true}).waitFor();
  const storageState=await page.context().storageState(),secret=storageState.cookies[0].value;
  await loginBrowser.close();loginBrowser=null;
  let authorizations=0;
  const job={id:'dynamic-demo',slot:1,token:'synthetic-token-for-local-rehearsal',mission:{version:'demo-v1',criteria},target:{url:app.url+'/desk'},evidencePolicy:'FULL',allowSubmissions:true,expiresAt:Date.now()+600000};
  const execute=createOwnExecutor({allowedOrigins:[app.url],allowSubmissions:true,preferDeterministic:true,signedInText:'Signed in as demo reviewer',signedOutPath:'/login',signIn:async()=>({state:storageState,secrets:[secret]}),call:async()=>{authorizations++;return {authorized:true,jobId:job.id,missionVersion:job.mission.version};},browserFactory:options=>createBrowserDriver(chromium,options)});
  const failed=await execute(job);assert.equal(failed.verdict,'FAILED',JSON.stringify(failed));
  assert.deepEqual(failed.counts,{passed:5,failed:1,total:6});
  assert.match(failed.evidence[3],/^FAILED: .*Status: Resolved/);
  t.diagnostic('Broken desk · 5/6 passed. Check 4 failed to confirm Status: Resolved.');
  app.repair();const passed=await execute({...job,slot:2});assert.equal(passed.verdict,'PASSED',JSON.stringify(passed));assert.equal(passed.provenance,'DETERMINISTIC');
  assert.deepEqual(passed.counts,{passed:6,failed:0,total:6});
  t.diagnostic('Repaired desk · 6/6 passed on the same checks.');
  assert.ok(authorizations>6);assert.ok(!JSON.stringify(passed).includes(secret));assert.equal(passed.screenshot,undefined);assert.equal(passed.frames,undefined);
  // Cap evidence locally even when Jira allows FULL. Use real admission, pairing and signed delivery.
  const project=await pairedProject({policy:'FULL',targetUrl:app.url+'/desk',criteria,allowSubmissions:true});
  const localPolicy='VERDICT_ONLY';
  const privateBrowser=createOwnExecutor({call:project.call,now:()=>project.clock.t,allowedOrigins:[app.url],allowSubmissions:true,preferDeterministic:true,localPolicy,signedInText:'Signed in as demo reviewer',signedOutPath:'/login',signIn:async()=>({state:storageState,secrets:[secret]}),browserFactory:options=>createBrowserDriver(chromium,options)});
  await project.request();
  const run=await cycle({state:memoryState(),call:project.call,execute:privateBrowser,localPolicy});
  assert.equal(run.status,'PASSED');
  const {result:minimal}=await project.ticket();
  assert.equal(minimal.attestation,'OWN_RUNNER');
  assert.equal(minimal.provenance,'DETERMINISTIC');
  assert.ok(!JSON.stringify(project.wire).includes(secret));
  assert.equal(project.wire.filter(r=>JSON.parse(r.body).action==='complete').length,1);
  assert.deepEqual(minimal.evidence,criteria.map((_,i)=>'PASSED: check '+(i+1)));
  assert.equal(minimal.frames,undefined);assert.equal(minimal.screenshot,undefined);
  assert.ok(!JSON.stringify(minimal).includes(secret));assert.doesNotMatch(JSON.stringify(minimal),/Signed in as demo reviewer/);
  t.diagnostic('Simulated Jira delivery · 6 numbered verdicts, no screenshots or session cookie.');
  app.expireSessions();const expired=await execute({...job,slot:4});assert.equal(expired.verdict,'INCONCLUSIVE');assert.match(JSON.stringify(expired),/sign.in|session/i);
  assert.deepEqual(expired.counts,{passed:0,failed:0,total:6});
  t.diagnostic('Expired session · 6/6 inconclusive. Sign in again before testing.');
 }finally{await loginBrowser?.close();await app.close();}
});
