import {readFileSync as read,writeFileSync as write,mkdirSync,copyFileSync,mkdtempSync} from 'node:fs';
import {execFileSync as run} from 'node:child_process';
import {resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
run('shasum',['-a','256','-c','SHA256SUMS']);
const repo=resolve(process.argv[2]||'../../../../public-repo');
const commit='1ca7b5ddefad1519dae0ba903d8c7790a90875a5';
const fresh=JSON.parse(read('frozen/cases.json'));
assert.equal(fresh.length,40);
const v1=JSON.parse(read('frozen/v1.json')),v2=JSON.parse(read('frozen/v2.json')),v3=JSON.parse(read('frozen/v3.json')),v4=JSON.parse(read('frozen/v4.json')),v5=JSON.parse(read('frozen/v5.json')),known=[...v1,...v2,...v3,...v4,...v5];
assert.equal(new Set([...fresh,...known].flatMap(c=>[c.before,c.after])).size,new Set(known.flatMap(c=>[c.before,c.after])).size+80);
const out=process.argv[3]||'first-run';
mkdirSync(out);
write(out+'/meta.json',JSON.stringify({commit,node:process.version,started:new Date().toISOString()}));
for(const version of ['before','after']){
 const tmp=mkdtempSync(resolve(tmpdir(),'rc-mapping-'));
 run('tar',['-xf','-','-C',tmp],{input:run('git',['archive',commit,'forge/src'],{cwd:repo,maxBuffer:50000000})});
 const dir=tmp+'/forge/src/review/';
 for(const name of ['manual-review.mjs','requirement-coverage.mjs','ticket-draft.mjs'])copyFileSync('frozen/'+version+'/'+name,dir+name);
 const {mapRequirementsToChecks:map}=await import(pathToFileURL(dir+'requirement-coverage.mjs'));
 const {draftChecksFromTicket:draft}=await import(pathToFileURL(dir+'ticket-draft.mjs'));
 for(const [suite,cases] of Object.entries({fresh,v1,v2,v3,v4,v5})){
  const rows=cases.flatMap(({id,topic,checks,before,after})=>[before,after].map((text,index)=>{
   const row={id,topic,text,checks,expected:index===0};
   try{return {...row,details:map(text,checks),...(suite==='fresh'?{draft:draft(text).ticketCriteria}:{})}}catch(e){return {...row,error:e.message}}
  }));
  write(out+'/'+version+'-'+suite+'.json',JSON.stringify(rows,null,2)+'\n');
 }
}
