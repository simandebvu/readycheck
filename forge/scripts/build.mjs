import {build} from 'esbuild';
import {mkdir,copyFile} from 'node:fs/promises';
const root=new URL('../',import.meta.url);
await mkdir(new URL('dist/',root),{recursive:true});
await mkdir(new URL('dist-dashboard/',root),{recursive:true});
await build({entryPoints:[new URL('src/main.js',root).pathname],outfile:new URL('dist/app.js',root).pathname,bundle:true,format:'esm',platform:'browser',target:'es2022'});
for(const file of ['index.html','style.css','icon.svg'])await copyFile(new URL('static/'+file,root),new URL('dist/'+file,root));
await build({entryPoints:[new URL('src/dashboard/app.js',root).pathname],outfile:new URL('dist-dashboard/dashboard.js',root).pathname,bundle:true,format:'esm',platform:'browser',target:'es2022'});
await copyFile(new URL('static/dashboard.html',root),new URL('dist-dashboard/index.html',root));
for(const file of ['style.css','icon.svg'])await copyFile(new URL('static/'+file,root),new URL('dist-dashboard/'+file,root));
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
