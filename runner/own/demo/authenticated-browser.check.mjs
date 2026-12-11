import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {startDemo} from './server.mjs';
import {createOwnExecutor} from '../executor.mjs';
import {createBrowserDriver} from '../../agent/browser.mjs';
const criteria=[
 'See "Signed in as demo reviewer".',
 'From "1 open request", click "Open RC-42", then see "Request RC-42".',
 'From "Request RC-42", fill "Resolution note" with "Replacement sent", then see "Draft: Replacement sent".',
 'From "Draft: Replacement sent", click "Resolve request", then see "Status: Resolved".',
 'No console errors.',
 'No failed requests.'
];
test('authenticated external-script app: bug fails, repair passes, expired session stops safely',async()=>{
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
  app.repair();const passed=await execute({...job,slot:2});assert.equal(passed.verdict,'PASSED',JSON.stringify(passed));assert.equal(passed.provenance,'DETERMINISTIC');
  assert.ok(authorizations>6);assert.ok(!JSON.stringify(passed).includes(secret));assert.equal(passed.screenshot,undefined);assert.equal(passed.frames,undefined);
  app.expireSessions();const expired=await execute({...job,slot:3});assert.equal(expired.verdict,'INCONCLUSIVE');assert.match(JSON.stringify(expired),/sign.in|session/i);
 }finally{await loginBrowser?.close();await app.close();}
});
