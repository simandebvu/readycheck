import {PartialExecutionError} from './partial-evidence.mjs';
import {runBrowserLoop} from './loop.mjs';
import {canRunDeterministically,runDeterministicLoop} from './deterministic.mjs';
import {validateSignInPath} from '../../forge/src/review/sign-in-path.mjs';
import {SIGN_IN_ERRORS,secretVariants,hideSecrets,hideSecretsDeep} from './browser.mjs';
const deepHide=(value,secrets)=>secrets.length?hideSecretsDeep(value,secrets):value;
export function createApprovedExecutor({call,verify,browserFactory,providerFactory,save=async()=>{},preferDeterministic=false}){
 return async job=>{
  if(job.mode!=='BROWSER_AGENT'||!job.token||!job.mission?.version)throw Error('A Forge-reserved agent job is required.');
  const authorize=async()=>{const r=await call('authorize',{slot:job.slot,token:job.token});if(r.authorized!==true||r.jobId!==job.id||r.missionVersion!==job.mission.version||r.build!==job.deployment.sha)throw Error('Forge authorization does not match the job.');};
  await authorize();
  const receipt=await verify(job.deployment);
  if(receipt.synthetic!==true||receipt.reset!=='fresh-browser-context'||receipt.origin!==new URL(job.deployment.url).origin)throw Error('Verified synthetic fresh-context setup required.');
  await authorize();
  const d=job.deployment,account=d.testAccount!==undefined;
  // Secrets seen during sign-in, kept only to scrub what leaves this function.
  const hide=[];
  const browser=await browserFactory({...receipt,...(account?{testAccount:true}:{}),...(!account&&job.jobKind==='CUSTOMER'?{replay:true}:{}),...(account&&d.allowSubmissions===true?{allowSubmissions:true}:{})});let result,failure;
  try{
   await authorize();await browser.open(job.deployment.url);
   let signIn;
   if(account){
    // Deterministic sign-in with the saved test account. Any failure becomes one fixed, secret-free message.
    let code='SIGN_IN_FAILED';
    try{
     const path=validateSignInPath(d.testAccount?.loginPath,d.url);
     if(!path||path!==d.testAccount.loginPath||typeof d.testAccount.accountRevision!=='string'||typeof d.testAccount.user!=='string'||d.signInPath!==undefined||typeof browser.signInAccount!=='function')throw 0;
     await authorize();
     const c=await call('credentials',{slot:job.slot,token:job.token});
     if(typeof c?.username!=='string'||typeof c.password!=='string'||c.password.length<8)throw 0;
     hide.push(...secretVariants(c.password));
     const getTotp=async()=>{const t=await call('totp',{slot:job.slot,token:job.token});if(!/^\d{6}$/.test(String(t?.totpCode??'')))throw 0;hide.push(t.totpCode);return t.totpCode;};
     let landed;
     try{landed=await browser.signInAccount({path,url:d.url,username:c.username,password:c.password,getTotp});}
     catch(e){if(Object.hasOwn(SIGN_IN_ERRORS,e?.code))code=e.code;throw 0;}
     if(typeof landed!=='string')throw 0;
     signIn={method:'ACCOUNT',path,landed:hideSecrets(landed,hide),user:d.testAccount.user};
    }catch{throw Error(SIGN_IN_ERRORS[code]);}
   }else if(job.deployment.signInPath!==undefined){
    // Re-validated here: the path must still be a plain same-origin path before the browser follows it.
    const path=validateSignInPath(job.deployment.signInPath,job.deployment.url);
    if(!path||path!==job.deployment.signInPath||typeof browser.signIn!=='function')throw Error('Test sign-in link is not supported or not valid.');
    await authorize();const landed=await browser.signIn(path,job.deployment.url);
    if(typeof landed!=='string')throw Error('Test sign-in link did not finish.');
    signIn={path,landed};
   }
   const useDeterministic=(preferDeterministic===true||typeof providerFactory!=='function')&&canRunDeterministically(job.mission.criteria);
   result=useDeterministic
    ?await runDeterministicLoop({mission:job.mission,browser,authorize,maxSteps:12,save})
    :await runBrowserLoop({mission:job.mission,browser,provider:providerFactory(),authorize,save});
   if(signIn)result={...result,signIn};
   if(account&&d.allowSubmissions===true&&typeof browser.submissions==='function')result={...result,submissions:browser.submissions()};
   if(!account&&job.jobKind==='CUSTOMER'&&typeof browser.frames==='function'){const frames=browser.frames();if(Array.isArray(frames)&&frames.length)result={...result,frames};} // Replay frames travel beside the result like the final picture.
   if(account){const {screenshot,screenshotObservation,frames,...rest}=result;result=deepHide(rest,hide);} // No picture, and no secret, on a signed-in run.
   await authorize();const after=await verify(job.deployment);
   if(after.fixtureHash!==receipt.fixtureHash||after.origin!==receipt.origin)throw Error('Preview changed while checking the mission.');
   return {...result,integrity:true};
  }catch(error){failure=new PartialExecutionError(error,result);if(hide.length){failure.partial=deepHide(failure.partial,hide);failure.message=hideSecrets(failure.message,hide);}throw failure;}
  finally{try{await browser.close();}catch(error){if(!failure)throw new PartialExecutionError(error,result);}}
 };
}
