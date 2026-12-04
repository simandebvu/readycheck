import {build} from 'esbuild';
import {readFile,writeFile,mkdir,cp} from 'node:fs/promises';
const root=new URL('../',import.meta.url);
const out=new URL('app/',root);
await mkdir(new URL('src/',out),{recursive:true});
// Produce a separate combined app. Never overwrite the deployed panel manifest.
const base=await readFile(new URL('../../forge/manifest.yml',import.meta.url),'utf8');
const extension=await readFile(new URL('modules.yml',root),'utf8');
await writeFile(new URL('manifest.yml',out),base.replace('\n  function:\n','\n'+extension.split('\n  function:\n')[0]+'\n  function:\n').replace('resources:',extension.split('\n  function:\n')[1]+'\nresources:'));
await build({entryPoints:[new URL('src/index.js',root).pathname],outfile:new URL('src/index.js',out).pathname,bundle:true,platform:'node',format:'cjs',target:'node22',external:['@forge/api','@forge/kvs','@forge/resolver']});
await cp(new URL('../forge/src/review.js',root),new URL('src/review.js',out));
await cp(new URL('../forge/src/execution.js',root),new URL('src/execution.js',out));
await cp(new URL('../forge/dist/',root),new URL('dist/',out),{recursive:true});
await writeFile(new URL('package.json',out),JSON.stringify({name:'readycheck-with-rovo',private:true,dependencies:{'@forge/api':'8.5.1','@forge/kvs':'2.1.3','@forge/resolver':'2.0.2'}},null,2));
console.log('Built optional combined Jira panel + Rovo extension. No deployment or agent invocation.');
