// Builds one deployable Forge folder for a target in forge/targets.json:
//   node forge/scripts/package.mjs <production|judge-copy|development> [outDir]
// The folder holds the target's manifest (forge/manifest.yml plus the target's differences), package files,
// and the built src, dist and dist-dashboard. Run `node forge/scripts/build.mjs` first.
import {readFile,writeFile,mkdir,rm,cp} from 'node:fs/promises';
import {parseDocument} from 'yaml';
const root=new URL('../',import.meta.url);
export async function targetManifest(name){
 const targets=JSON.parse(await readFile(new URL('targets.json',root),'utf8'));
 const t=targets[name];
 if(!t||name.startsWith('_'))throw Error(`Unknown target "${name}". Known: ${Object.keys(targets).filter(k=>!k.startsWith('_')).join(', ')}`);
 const doc=parseDocument(await readFile(new URL('manifest.yml',root),'utf8'));
 doc.setIn(['app','id'],`ari:cloud:ecosystem::app/${t.appId}`);
 doc.setIn(['app','rovo','tag'],t.rovoTag);
 if(t.licensing)doc.setIn(['app','licensing'],doc.createNode({enabled:true}));else doc.deleteIn(['app','licensing']);
 const endpoints=doc.getIn(['modules','endpoint']);
 const revoke=endpoints?.items?.find(e=>e.get('key')==='readycheck-cleanup');
 if(!revoke)throw Error('modules.endpoint readycheck-cleanup is missing from forge/manifest.yml');
 revoke.setIn(['route','path'],t.revokePath);
 return {target:t,text:doc.toString({lineWidth:0})};
}
async function main(){
 const name=process.argv[2];
 const out=new URL(process.argv[3]?`file://${new URL(process.argv[3],`file://${process.cwd()}/`).pathname.replace(/\/?$/,'/')}`:`../build/forge-${name}/`,root);
 const {text}=await targetManifest(name);
 await rm(out,{recursive:true,force:true});await mkdir(out,{recursive:true});
 await writeFile(new URL('manifest.yml',out),text);
 for(const f of ['package.json','package-lock.json'])await cp(new URL(f,root),new URL(f,out));
 for(const d of ['src','dist','dist-dashboard'])await cp(new URL(d+'/',root),new URL(d+'/',out),{recursive:true});
 console.log(`Packaged Forge target ${name} in ${out.pathname}`);
}
if(import.meta.url===`file://${process.argv[1]}`)await main();
