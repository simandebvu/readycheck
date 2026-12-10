import {runBrowserLoop} from '../agent/loop.mjs';
import {canRunDeterministically,runDeterministicLoop} from '../agent/deterministic.mjs';
import {OwnRunnerError,classify} from './errors.mjs';
import {buildResult,effectivePolicy} from './egress.mjs';
// Runs one claimed job inside the customer's network and returns the small result that may leave it.
// It never throws for a run that went wrong: every failure becomes an INCONCLUSIVE result with a fixed reason.
// Jira's approval is re-checked before sign-in, before every model request and action, and before the result is built.
export function normalOrigins(list){
 const out=[];
 for(const raw of Array.isArray(list)?list:String(list??'').split(',')){
  const v=String(raw).trim();if(!v)continue;
  let u;try{u=new URL(v);}catch{throw Error('Not a valid origin: '+v.slice(0,80));}
  if(!['http:','https:'].includes(u.protocol)||u.username||u.password||u.pathname!=='/'&&u.pathname!==''||u.search||u.hash)throw Error('Origins look like https://staging.example.com with no path: '+v.slice(0,80));
  if(!out.includes(u.origin))out.push(u.origin);
 }
 return out;
}
function checkedJob(job){
 const ok=job&&typeof job.id==='string'&&/^[A-Za-z0-9_.:-]{1,200}$/.test(job.id)&&(Number.isInteger(job.slot)||typeof job.slot==='string')&&typeof job.token==='string'&&job.token.length>=16
  &&typeof job.mission?.version==='string'&&Array.isArray(job.mission.criteria)&&job.mission.criteria.length>0&&job.mission.criteria.length<=12&&job.mission.criteria.every(c=>typeof c==='string'&&c.trim()&&c.length<=2000)
  &&typeof job.target?.url==='string'&&job.target.url.length<=300&&Number.isFinite(job.expiresAt);
 if(!ok)throw new OwnRunnerError('JOB_INVALID');
 let u;try{u=new URL(job.target.url);}catch{throw new OwnRunnerError('JOB_INVALID');}
 if(!['http:','https:'].includes(u.protocol)||u.username||u.password||u.hash)throw new OwnRunnerError('JOB_INVALID');
 return u;
}
export function createOwnExecutor({debug=null,signedInText='',signedOutPath='',call,allowedOrigins,extraOrigins=[],browserFactory,providerFactory=null,signIn=null,localPolicy,allowSubmissions=false,secrets=[],maxSteps=4,preferDeterministic=false,now=Date.now}){
 const allowed=normalOrigins(allowedOrigins),extra=normalOrigins(extraOrigins);
 if(!allowed.length)throw Error('READYCHECK_ALLOWED_ORIGINS must list at least one site this runner may test.');
 return async job=>{
  // A job this runner cannot even read still gets a (strictest-policy) answer when it carries enough to address one.
  const policy=effectivePolicy(job?.evidencePolicy,localPolicy),hide=[...secrets];
  let loop=null,failure=null,session=null,browser=null,signedIn=false,submissions=[];
  const envelope=()=>buildResult({job,loop,failure,policy,secrets:hide,signedIn,submissions});
  try{
   const target=checkedJob(job);
   // The runner's own list decides where it may go. Jira cannot widen it.
   if(!allowed.includes(target.origin))throw new OwnRunnerError('TARGET_NOT_ALLOWED');
   const authorize=async()=>{
    if(now()>=job.expiresAt)throw new OwnRunnerError('JOB_EXPIRED');
    let r;try{r=await call('authorize',{slot:job.slot,token:job.token});}catch{throw new OwnRunnerError('APPROVAL_CHANGED');}
    if(r?.authorized!==true||r.jobId!==job.id||r.missionVersion!==job.mission.version)throw new OwnRunnerError('APPROVAL_CHANGED');
   };
   await authorize();
   if(signIn){session=await signIn({targetUrl:target.href,jobId:job.id});hide.push(...session.secrets);signedIn=true;}
   await authorize();
   // Form submissions need both Jira's switch and this runner's own switch.
   const submit=job.allowSubmissions===true&&allowSubmissions===true;
   browser=await browserFactory({origin:target.origin,extraOrigins:extra,allowSubmissions:submit,hide:hide.slice(),sessionGuard:true,...(session?{storageState:session.state}:{})});
   try{await browser.open(target.href);}catch(e){const code=classify(e,{blocked:browser.blocked?.()??''});throw new OwnRunnerError(code==='RUN_STOPPED'?'TARGET_UNREACHABLE':code);}
   // The customer's own proof of being signed in, checked before the model sees anything: a text that only a signed-in
   // page shows, and/or the path the site sends signed-out visitors to. Without these, a same-site bounce to a login page looks like a failed check.
   const signedOut=u=>Boolean(signedOutPath)&&new URL(u).pathname.startsWith(signedOutPath);
   if(signedInText||signedOutPath){
    let seen;try{seen=await browser.glance();}catch(e){throw new OwnRunnerError(classify(e,{blocked:browser.blocked?.()??''}));}
    if(signedOut(seen.url)||signedInText&&!seen.text.includes(signedInText))throw new OwnRunnerError('SIGN_IN_EXPIRED');
   }
   // During the run, landing on the signed-out path stops the run instead of being read as a failed check.
   const watched=signedOutPath?{...browser,async observe(id){const o=await browser.observe(id);if(signedOut(o.url))throw new OwnRunnerError('SIGN_IN_EXPIRED');return o;}}:browser;
   const useDeterministic=(preferDeterministic===true||typeof providerFactory!=='function')&&canRunDeterministically(job.mission.criteria);
   try{
    loop=useDeterministic
     ?await runDeterministicLoop({mission:{version:job.mission.version,criteria:job.mission.criteria},browser:watched,authorize,maxSteps:Math.max(maxSteps,12)})
     :typeof providerFactory==='function'
      ?await runBrowserLoop({mission:{version:job.mission.version,criteria:job.mission.criteria},browser:watched,provider:providerFactory(),authorize,maxSteps})
      :(()=>{throw new OwnRunnerError('MODEL_UNAVAILABLE');})();
   }
   catch(e){loop=e?.partial??null;debug?.(e);throw new OwnRunnerError(classify(e,{blocked:browser.blocked?.()??''}));}
   finally{if(submit&&typeof browser.submissions==='function')submissions=browser.submissions();}
   if(loop.verdict==='INCONCLUSIVE'&&!Array.isArray(loop.evidenceChecks)&&!loop.stopCode)failure='BUDGET_EXHAUSTED';
   await authorize();
  }catch(e){debug?.(e);failure=classify(e);}
  finally{
   try{await browser?.close();}catch{}
   try{await session?.cleanup?.();}catch{}
  }
  if(!job||typeof job.id!=='string'||typeof job.mission?.version!=='string'||!Array.isArray(job.mission?.criteria))return null; // Nothing addressable to report.
  return envelope();
 };
}
