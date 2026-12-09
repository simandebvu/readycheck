import {mkdir,readFile,writeFile,rename,unlink,chmod,open} from 'node:fs/promises';
import {resolve} from 'node:path';
// Everything the runner keeps on disk lives in one private directory (0700), each file 0600:
//   runner.json  the pairing (runner id + secret)
//   started.json the job being run right now, so an interrupted run is reported and never run twice
//   pending.json a finished result that Jira has not acknowledged yet
export function createState(dir){
 if(typeof dir!=='string'||!dir)throw Error('READYCHECK_STATE_DIR is required.');
 const file=name=>resolve(dir,name);
 const ready=async()=>{await mkdir(dir,{recursive:true,mode:0o700});await chmod(dir,0o700).catch(()=>{});};
 const read=async name=>{try{return JSON.parse(await readFile(file(name),'utf8'));}catch(e){if(e.code==='ENOENT')return null;throw Error('Runner state file '+name+' cannot be read.');}};
 const write=async(name,value)=>{await ready();const tmp=file(name+'.tmp');await writeFile(tmp,JSON.stringify(value),{mode:0o600});await chmod(tmp,0o600);await rename(tmp,file(name));};
 const remove=async name=>{try{await unlink(file(name));}catch(e){if(e.code!=='ENOENT')throw e;}};
 return {
  dir,ready,
  pairing:()=>read('runner.json'),savePairing:v=>write('runner.json',v),
  started:()=>read('started.json'),saveStarted:v=>write('started.json',v),clearStarted:()=>remove('started.json'),
  pending:()=>read('pending.json'),savePending:v=>write('pending.json',v),clearPending:()=>remove('pending.json'),
  // One runner per state directory.
  async lock(){await ready();let handle;try{handle=await open(file('runner.lock'),'wx',0o600);}catch{throw Error('Another runner is using this state directory, or a stale runner.lock needs removing.');}await handle.writeFile(String(process.pid));return async()=>{await handle.close().catch(()=>{});await remove('runner.lock');};}
 };
}
