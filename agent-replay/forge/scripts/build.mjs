import {build} from 'esbuild';
import {mkdir,copyFile} from 'node:fs/promises';
const root=new URL('../',import.meta.url);await mkdir(new URL('dist/',root),{recursive:true});
await build({entryPoints:[new URL('src/main.js',root).pathname],outfile:new URL('dist/app.js',root).pathname,bundle:true,format:'esm',platform:'browser',target:'es2022'});
for(const file of ['index.html','style.css','icon.svg'])await copyFile(new URL('static/'+file,root),new URL('dist/'+file,root));
await build({entryPoints:[new URL('src/review/backend.js',root).pathname],outfile:new URL('src/review.js',root).pathname,bundle:true,platform:'node',format:'cjs',target:'node22',external:['@forge/api','@forge/kvs','@forge/resolver']});
console.log('Built Jira review panel and Forge resolver; no model calls.');

await build({entryPoints:[new URL('src/execution/backend.js',root).pathname],outfile:new URL('src/execution.js',root).pathname,bundle:true,platform:'node',format:'cjs',target:'node22',external:['@forge/api','@forge/kvs','@forge/resolver']});
