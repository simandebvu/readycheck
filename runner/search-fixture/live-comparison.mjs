// Run the real browser checks against both public examples without Jira or hosted credits.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {inspectTarget} from '../../forge/src/shared/target.mjs';
import {fieldChecks} from '../../forge/src/shared/demos.mjs';
import {createBrowserDriver} from '../agent/browser.mjs';
import {runDeterministicLoop} from '../agent/deterministic.mjs';

const original='https://readycheck-8qxa73mdg-simandebvus-projects.vercel.app/';
const repaired='https://readycheck-8wnusv2ir-simandebvus-projects.vercel.app/';
const checks=[...fieldChecks,'From "2 products", click "Clear filter", then see "Camp Mug".'];
const builds=[];
for(const [url,count,expected] of [[original,3,'PASSED'],[original,4,'FAILED'],[repaired,4,'PASSED']]){
 const {origin,sha}=await inspectTarget(url);
 builds.push(sha);
 const driver=await createBrowserDriver(chromium,{origin,replay:true});
 try{
  await driver.open(origin);
  const result=await runDeterministicLoop({mission:{criteria:checks.slice(0,count)},browser:driver,authorize:async()=>{},save:async()=>{}});
  console.log(sha.slice(0,10),count+' checks',result.verdict,result.reason);
  assert.equal(result.verdict,expected);
  assert.equal(driver.frames().length,2,'Both outcomes should use the same Clear filter action');
  if(expected==='FAILED'){
   assert.match(result.evidence[3],/FAILED:.*Camp Mug/);
   assert.match(JSON.stringify(result.observations),/Hiking Flask/);
   console.log(result.evidence[3]);
  }
 }finally{await driver.close();}
}
assert.equal(builds[0],builds[1]);
assert.notEqual(builds[1],builds[2]);
