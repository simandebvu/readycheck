import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {parse} from 'yaml';
import {readConfig} from './config.mjs';
import {runnerWorkflow} from '../../forge/src/dashboard/runner-workflow.mjs';
import {preflight} from './preflight.mjs';

const env={READYCHECK_URL:'https://11111111-2222-3333-4444-555555555555.webtrigger.atlassian.app/x/abc',READYCHECK_ALLOWED_ORIGINS:'https://fixture.test',READYCHECK_STATE_DIR:'/tmp',READYCHECK_MODEL_KIND:'deterministic'};
test('Jira workflow restores the actual runner pairing and uses one-shot deterministic verdicts',async()=>{
 assert.equal(runnerWorkflow,await readFile(new URL('./github-action.yml',import.meta.url),'utf8'));
 const steps=parse(runnerWorkflow).jobs['readycheck-verify'].steps;
 assert.match(steps[0].with.ref,/^[a-f0-9]{40}$/);
 assert.equal(steps[0].with['persist-credentials'],false);
 const step=steps.at(-1);
 const temp=await mkdtemp(join(tmpdir(),'rc-workflow-'));
 try{
  const pairing={runnerId:'synthetic',secret:'fixture'};
  const probe=`import {createState} from './state.mjs';import {readConfig} from './config.mjs';
   const c=readConfig(process.env,process.argv.slice(1));
   console.log(JSON.stringify([await createState(c.stateDir).pairing(),c.once,c.localPolicy,c.model]));`;
  const script=step.run.replace('node runner/own/start.mjs',`node --input-type=module -e "${probe}" --`);
  const out=execFileSync('bash',['-eu','-c',script],{cwd:new URL('.',import.meta.url),env:{PATH:process.env.PATH,...step.env,READYCHECK_URL:env.READYCHECK_URL,READYCHECK_ALLOWED_ORIGINS:env.READYCHECK_ALLOWED_ORIGINS,READYCHECK_PAIRING_JSON:JSON.stringify(pairing),RUNNER_TEMP:temp}});
  assert.deepEqual(JSON.parse(out),[pairing,true,'VERDICT_ONLY',null]);
 }finally{await rm(temp,{recursive:true,force:true});}
});
test('old workflow settings apply and conflicting caps stop the runner',async()=>{
 const legacy={...env,READYCHECK_ONCE:'1',READYCHECK_EVIDENCE_POLICY:'VERDICT_ONLY'};
 const config=readConfig(legacy,[]);
 assert.equal(config.once,true);assert.equal(config.localPolicy,'VERDICT_ONLY');
 assert.throws(()=>readConfig({...legacy,READYCHECK_EVIDENCE:'FULL'}),/Conflicting/);
 const checks=await preflight(config,'https://wrong.test',{checkBrowser:async()=>{}});
 assert.ok(checks.some(c=>!c.ok));assert.ok(!checks.some(c=>c.code==='NEXT_STEP'));
});
