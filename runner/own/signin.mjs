import {spawn as nodeSpawn} from 'node:child_process';
import {mkdtemp,readFile,rm,stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {OwnRunnerError} from './errors.mjs';
import {secretVariants} from '../agent/browser.mjs';
// The customer signs in their own way (SSO, any MFA) and hands this runner a signed-in browser session:
// a Playwright storageState JSON file. ReadyCheck never sees a credential and never drives a sign-in page here.
const MAX_BYTES=1_000_000;
const host=h=>String(h??'').toLowerCase().replace(/^\./,'').replace(/\.$/,'');
const isIp=h=>/^\d{1,3}(\.\d{1,3}){3}$/.test(h)||h.includes(':');
// A cookie or storage entry belongs to the target site when its host is the target host, a parent domain of it,
// or a sub-domain of it. Single-label parents ("com", "internal") and IP addresses must match exactly.
export function sameSite(candidate,targetHost){
 const c=host(candidate),t=host(targetHost);
 if(!c||!t)return false;if(c===t)return true;
 if(isIp(c)||isIp(t))return false;
 if(c.endsWith('.'+t))return true;
 return c.includes('.')&&t.endsWith('.'+c);
}
// Reads and checks a storageState file. Returns the state plus every value worth hiding from evidence.
export async function loadStorageState(path,targetUrl){
 const fail=()=>{throw new OwnRunnerError('STORAGE_STATE_INVALID');};
 let state;
 try{const info=await stat(path);if(!info.isFile()||info.size>MAX_BYTES||info.size<2)fail();state=JSON.parse(await readFile(path,'utf8'));}catch{fail();}
 const target=new URL(targetUrl).hostname,object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
 if(!object(state))fail();
 const cookies=state.cookies??[],origins=state.origins??[];
 if(!Array.isArray(cookies)||!Array.isArray(origins)||cookies.length>300||origins.length>20)fail();
 const secrets=new Set();
 for(const c of cookies){
  if(!object(c)||typeof c.name!=='string'||typeof c.value!=='string'||typeof c.domain!=='string'||!sameSite(c.domain,target))fail();
  if(c.value.length>=8)secrets.add(c.value);
 }
 for(const o of origins){
  let h;try{h=new URL(o?.origin).hostname;}catch{fail();}
  if(!object(o)||!sameSite(h,target)||!Array.isArray(o.localStorage??[]))fail();
  for(const item of o.localStorage??[]){if(!object(item)||typeof item.name!=='string'||typeof item.value!=='string')fail();if(item.value.length>=8)secrets.add(item.value);}
 }
 if(!cookies.length&&!origins.length)fail();
 // Only cookies and localStorage are passed on; anything else in the file is dropped.
 return {state:{cookies,origins:origins.map(o=>({origin:o.origin,localStorage:o.localStorage??[]}))},secrets:[...secrets].flatMap(secretVariants)};
}
// Runs the customer's sign-in command. Job data reaches it only as environment variables, never as part of the
// command line. Its output is discarded, and the model key and runner secret are withheld from it.
export function runSignInCommand({cmd,targetUrl,jobId,out,timeoutMs=120000,spawn=nodeSpawn,env=process.env}){
 return new Promise((resolve,reject)=>{
  const childEnv=Object.fromEntries(Object.entries(env).filter(([k])=>!/^READYCHECK_(MODEL_KEY|PAIRING_CODE|SECRET)$/.test(k)));
  let child,done=false;
  const finish=error=>{if(done)return;done=true;clearTimeout(timer);error?reject(error):resolve();};
  const timer=setTimeout(()=>{try{child?.kill('SIGKILL');}catch{}finish(new OwnRunnerError('SIGN_IN_CMD_TIMEOUT'));},timeoutMs);
  try{child=spawn(cmd,{shell:true,stdio:'ignore',env:{...childEnv,TARGET_URL:targetUrl,JOB_ID:jobId,OUT:out}});}catch{finish(new OwnRunnerError('SIGN_IN_CMD_FAILED'));return;}
  child.on('error',()=>finish(new OwnRunnerError('SIGN_IN_CMD_FAILED')));
  child.on('exit',code=>finish(code===0?null:new OwnRunnerError('SIGN_IN_CMD_FAILED')));
 });
}
// The hand-off for one job: run the command (if any), read the file, and give back a cleanup that deletes
// whatever this function created. A static file configured by the customer is read but never deleted.
export function createSignIn({cmd='',storageStatePath='',timeoutMs=120000,spawn,env,tmp=tmpdir()}={}){
 if(!cmd&&!storageStatePath)return null;
 return async({targetUrl,jobId})=>{
  if(!/^[A-Za-z0-9_.:-]{1,200}$/.test(String(jobId)))throw new OwnRunnerError('JOB_INVALID');
  let dir=null;const cleanup=async()=>{if(dir)await rm(dir,{recursive:true,force:true}).catch(()=>{});};
  try{
   let path=storageStatePath;
   if(cmd){dir=await mkdtemp(join(tmp,'readycheck-signin-'));path=join(dir,'storage-state.json');await runSignInCommand({cmd,targetUrl,jobId,out:path,timeoutMs,...(spawn?{spawn}:{}),...(env?{env}:{})});}
   const loaded=await loadStorageState(path,targetUrl);
   return {...loaded,cleanup};
  }catch(e){await cleanup();throw e instanceof OwnRunnerError?e:new OwnRunnerError('SIGN_IN_CMD_FAILED');}
 };
}
