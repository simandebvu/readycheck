import {execFileSync} from 'node:child_process';
import {readFile,writeFile,mkdir,rename} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
export async function deployLocal(mode,config){
 if(!['faulty','fixed'].includes(mode))throw Error('Unknown synthetic build');
 const repo=resolve('runner/.local/demo-repo');await mkdir(repo,{recursive:true});
 const git=(...args)=>execFileSync('git',['-C',repo,...args],{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
 try{git('rev-parse','--git-dir');}catch{git('init','--initial-branch',`feature/${config.issueKey}-invoice-export`);}
 const branch=git('branch','--show-current');if(branch!==`feature/${config.issueKey}-invoice-export`)throw Error('Unexpected local demo branch');
 const fixtureSourceHash=createHash('sha256').update(await readFile('runner/fixture/server.mjs')).digest('hex');
 await writeFile(resolve(repo,'build.json'),JSON.stringify({mode,fixtureSourceHash},null,2));
 git('add','build.json');
 if(git('status','--porcelain'))git('-c','user.name=ReadyCheck synthetic fixture','-c','user.email=fixture@example.invalid','commit','-m',`Synthetic ${mode} invoice deployment`);
 const sha=git('rev-parse','HEAD');
 const receipt={id:sha,sha,branch,repository:config.repository,url:config.origin+'/',mode,fixtureSourceHash,buildHash:createHash('sha256').update('readycheck-invoice-v1-'+mode).digest('hex'),provider:'local Git fixture; not GitHub or a cloud deployment',at:new Date().toISOString()};
 const path=resolve('runner/.local/deployment.json');await writeFile(path+'.tmp',JSON.stringify(receipt,null,2),{mode:0o600});await rename(path+'.tmp',path);return receipt;
}
