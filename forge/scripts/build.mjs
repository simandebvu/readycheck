import {build} from 'esbuild';
import {createHash} from 'node:crypto';
import {mkdir,copyFile,readFile} from 'node:fs/promises';
const root=new URL('../',import.meta.url);
// Deterministic content hash of UI sources so the live UI can expose its exact bundle build
// while repeated builds remain byte-identical for CI diff checks.
const demoAssets=['Before','Available','Swapped','Repaired'].map(name=>'example/field'+name+'.jpg');
demoAssets.push('example/mcp-proposal.png');
const uiHashFiles=[
 'src/dashboard/demo.mjs',...demoAssets.map(file=>'static/'+file),
 'src/shared/review-dialogs.mjs','src/shared/workflow-recording.mjs','src/execution/replay.mjs','src/main.js','src/dashboard/app.js','src/dashboard/runner-workflow.mjs','src/privacy/ui.js','src/execution/presentation.mjs',
 'src/review/manual-review.mjs','src/review/requirement-notes.mjs','src/review/panel-status.mjs','src/review/requirement-coverage.mjs',
 'src/review/onboarding.mjs','src/dashboard/setup-steps.mjs',
 'src/shared/build-info.mjs','src/shared/demos.mjs','src/review/behavior-intent.mjs','src/review/ticket-draft.mjs','src/review/playwright-export.mjs','static/style.css'
];
const hash=createHash('sha256');
for(const f of uiHashFiles){hash.update(f+'\0');hash.update(await readFile(new URL(f,root)));}
const buildHash=hash.digest('hex').slice(0,8);
const uiDefine={__RC_BUILD_HASH__:JSON.stringify(buildHash)};
await mkdir(new URL('dist/',root),{recursive:true});
await mkdir(new URL('dist-dashboard/',root),{recursive:true});
await build({entryPoints:[new URL('src/main.js',root).pathname],outfile:new URL('dist/app.js',root).pathname,bundle:true,format:'esm',platform:'browser',target:'es2022',define:uiDefine});
for(const file of ['index.html','style.css','icon.svg'])await copyFile(new URL('static/'+file,root),new URL('dist/'+file,root));
await build({entryPoints:[new URL('src/dashboard/app.js',root).pathname],outfile:new URL('dist-dashboard/dashboard.js',root).pathname,bundle:true,format:'esm',platform:'browser',target:'es2022',define:uiDefine});
await copyFile(new URL('static/dashboard.html',root),new URL('dist-dashboard/index.html',root));
for(const file of ['style.css','icon.svg'])await copyFile(new URL('static/'+file,root),new URL('dist-dashboard/'+file,root));
await mkdir(new URL('dist-dashboard/example/',root),{recursive:true});
for(const file of demoAssets)await copyFile(new URL('static/'+file,root),new URL('dist-dashboard/'+file,root));
const ext=['@forge/api','@forge/kvs','@forge/resolver'];
for(const [entry,out] of [
 ['src/privacy/report-backend.js','src/privacy-report.js'],
 ['src/customer/backend.js','src/callback.js'],
 ['src/own-runner/backend.js','src/own-runner.js'],
 ['src/review/backend.js','src/review.js'],
 ['src/execution/backend.js','src/execution.js'],
 ['src/execution/global-backend.js','src/global-budget.js'],
 ['src/dashboard/backend.js','src/dashboard.js'],
 ['src/trigger/backend.js','src/trigger.js'],
 ['src/mcp/backend.js','src/mcp.js']
]){
 await build({entryPoints:[new URL(entry,root).pathname],outfile:new URL(out,root).pathname,bundle:true,platform:'node',format:'cjs',target:'node22',external:ext});
}
console.log('Built Jira issue panel, Release Board, stale trigger, Atlassian MCP tools, and Forge resolvers.');
