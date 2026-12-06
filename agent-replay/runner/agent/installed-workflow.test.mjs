import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
test('installed judge workflow is manual-only, skipped, zero-budget and development-bound',()=>{const s=readFileSync(new URL('../../../.github/workflows/readycheck-judge.yml',import.meta.url),'utf8');assert.match(s,/workflow_dispatch:/);assert.match(s,/if: \$\{\{ false \}\}/);for(const n of ['READYCHECK_GLOBAL_ENABLED','READYCHECK_ENABLE_SONNET','READYCHECK_ENABLE_GEMINI','READYCHECK_GEMINI_FREE_TIER_CONFIRMED'])assert.ok(s.includes(n+": 'false'"));assert.ok(s.includes("READYCHECK_AGENT_RUN_CAP: '0'"));assert.match(s,/timeout-minutes: 10/);assert.match(s,/runs-on: ubuntu-24.04/);assert.match(s,/ref: main/);assert.match(s,/READYCHECK_JUDGE_GLOBAL_CONNECTION_DEV/);assert.match(s,/READYCHECK_JUDGE_AGENT_CONNECTION_DEV/);assert.doesNotMatch(s,/schedule:|push:|pull_request:|deployment_status:|upload-artifact/);});

test('Sonnet workflow pins private transport and removes credentials',()=>{const s=readFileSync(new URL('../../../.github/workflows/readycheck-judge.yml',import.meta.url),'utf8');assert.match(s,/READYCHECK_PROVIDER: 'SONNET'/);assert.match(s,/secrets.READYCHECK_SONNET_VPS_DEV/);assert.match(s,/knownHosts/);assert.match(s,/os.chmod\(f,0o600\)/);assert.match(s,/Remove ephemeral transport credentials/);});

test('connection check cannot invoke the hosted runner or obtain Forge credentials',()=>{
 const s=readFileSync(new URL('../../../.github/workflows/readycheck-sonnet-connection.yml',import.meta.url),'utf8');
 assert.match(s,/workflow_dispatch:/);assert.match(s,/sonnet-preflight.mjs/);assert.match(s,/contents: read/);
 assert.doesNotMatch(s,/hosted.mjs|READYCHECK_JUDGE_AGENT_CONNECTION|READYCHECK_JUDGE_GLOBAL_CONNECTION|GEMINI_API_KEY|schedule:|push:|pull_request:/);
 const probe=readFileSync(new URL('./sonnet-preflight.mjs',import.meta.url),'utf8');assert.match(probe,/EXECUTION_DISABLED/);assert.match(probe,/assert.deepEqual\(after,before\)/);
});
