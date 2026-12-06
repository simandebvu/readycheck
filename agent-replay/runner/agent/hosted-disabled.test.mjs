import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {spawnSync} from 'node:child_process';
test('hosted workflow is manual-only, unconditionally skipped, secret-free and zero allowance',()=>{
 const s=readFileSync(new URL('hosted-disabled.workflow.yml',import.meta.url),'utf8');
 assert.match(s,/workflow_dispatch:/);assert.match(s,/if: \$\{\{ false \}\}/);assert.match(s,/READYCHECK_ENABLE_GEMINI: 'false'/);assert.match(s,/READYCHECK_AGENT_RUN_CAP: '0'/);assert.match(s,/contents: read/);assert.match(s,/timeout-minutes: 10/);assert.doesNotMatch(s,/secrets\.|pull_request|deployment_status|schedule:|push:|upload-artifact/);
});
test('disabled hosted entry ignores credentials and positive allowance without contacting any service',()=>{
 const r=spawnSync(process.execPath,['--import','./runner/agent/replay-network-guard.mjs','runner/agent/hosted.mjs'],{cwd:new URL('../../',import.meta.url),encoding:'utf8',env:{...process.env,READYCHECK_ENABLE_GEMINI:'false',READYCHECK_AGENT_RUN_CAP:'2',READYCHECK_GEMINI_FREE_TIER_CONFIRMED:'true',GEMINI_API_KEY:'synthetic-not-a-key',READYCHECK_GEMINI_MODEL:'synthetic-test',READYCHECK_AGENT_CONNECTION:'invalid-json'}});
 assert.equal(r.status,0,r.stderr);assert.match(r.stdout,/DISABLED: no model, browser, Forge or GitHub requests/);
});

test('Sonnet disabled switch remains inert with Gemini flag and credentials present',()=>{
 const r=spawnSync(process.execPath,['--import','./runner/agent/replay-network-guard.mjs','runner/agent/hosted.mjs'],{cwd:new URL('../../',import.meta.url),encoding:'utf8',env:{...process.env,READYCHECK_PROVIDER:'SONNET',READYCHECK_ENABLE_SONNET:'false',READYCHECK_ENABLE_GEMINI:'true',READYCHECK_AGENT_RUN_CAP:'1',READYCHECK_AGENT_CONNECTION:'invalid'}});
 assert.equal(r.status,0,r.stderr);assert.match(r.stdout,/DISABLED/);
});
