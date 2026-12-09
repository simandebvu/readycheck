import {validateSignInPath} from '../../forge/src/review/sign-in-path.mjs';
import {scrubLanded} from '../../forge/src/review/sign-in-test-codes.mjs';
import {SIGN_IN_ERRORS} from './browser.mjs';
// The browser part of "Test sign-in": the fixed sign-in steps with the saved test account, and nothing else.
// No model, no checks, no picture, no page text. The only things that leave this function are a fixed code and,
// on success, the path the site went to (with the password, username and one-time code removed).
const UNAVAILABLE={code:'SIGN_IN_TEST_UNAVAILABLE'};
const TIMED_OUT=Symbol('timed out');
export async function runSignInTest({call,requestId,inspect,browserFactory,expectedPreviewUrl,timeoutMs=90000,graceMs=30000}){
 let browser=null,cancelled=false,token=null;
 const close=async()=>{const b=browser;browser=null;if(b)try{await b.close();}catch{}};
 const steps=async()=>{
  let admit;try{admit=await call('signin-admit',{requestId});}catch{return null;}
  if(!admit||!/^[a-f0-9]{64}$/.test(admit.id??'')||typeof admit.token!=='string'||admit.token.length<32||typeof admit.previewUrl!=='string'||typeof admit.loginPath!=='string'||typeof admit.accountRevision!=='string')return null;
  token=admit.token;
  if(admit.previewUrl!==expectedPreviewUrl)return {code:'SIGN_IN_TEST_CHANGED'};
  // The preview must be a verified ReadyCheck preview before any credential is asked for.
  let receipt;
  try{receipt=await inspect(admit.previewUrl,admit);if(receipt?.synthetic!==true||receipt.reset!=='fresh-browser-context'||receipt.origin!==new URL(admit.previewUrl).origin)throw 0;}
  catch{return {code:'SIGN_IN_TEST_PREVIEW_UNVERIFIED'};}
  let path='';try{path=validateSignInPath(admit.loginPath,admit.previewUrl);}catch{}
  if(!path||path!==admit.loginPath)return {code:'SIGN_IN_TEST_CHANGED'};
  if(cancelled)return UNAVAILABLE;
  const seen={password:'',username:'',codes:[]};
  try{
   try{browser=await browserFactory({origin:receipt.origin,testAccount:true,...(typeof receipt.address==='string'?{address:receipt.address}:{})});}catch{return UNAVAILABLE;}
   if(cancelled||typeof browser?.signInAccount!=='function')return UNAVAILABLE;
   try{await browser.open(admit.previewUrl);}catch{return UNAVAILABLE;}
   if(cancelled)return UNAVAILABLE;
   let c;try{c=await call('signin-credentials',{requestId,token});}catch{return UNAVAILABLE;}
   if(typeof c?.username!=='string'||typeof c.password!=='string'||c.password.length<8)return UNAVAILABLE;
   seen.password=c.password;seen.username=c.username;
   if(cancelled)return UNAVAILABLE;
   const getTotp=async()=>{if(cancelled)throw 0;const t=await call('signin-totp',{requestId,token});if(!/^\d{6}$/.test(String(t?.totpCode??'')))throw 0;seen.codes.push(t.totpCode);return t.totpCode;};
   let landed;
   try{landed=await browser.signInAccount({path,url:admit.previewUrl,username:c.username,password:c.password,getTotp});}
   catch(e){return cancelled?UNAVAILABLE:{code:Object.hasOwn(SIGN_IN_ERRORS,e?.code)?e.code:'SIGN_IN_FAILED'};}
   if(cancelled)return UNAVAILABLE;
   const shown=scrubLanded(landed,seen);
   return {code:'SIGN_IN_OK',...(shown?{landed:shown}:{})};
  }finally{seen.password='';seen.username='';seen.codes.length=0;await close();}
 };
 const work=steps().catch(()=>UNAVAILABLE);
 let timer;const limit=new Promise(resolve=>{timer=setTimeout(()=>resolve(TIMED_OUT),timeoutMs);});
 let outcome=await Promise.race([work,limit]);clearTimeout(timer);
 if(outcome===TIMED_OUT){
  // Out of time: stop, close the browser now, and report that the test could not run.
  cancelled=true;await close();outcome=UNAVAILABLE;
  let grace;await Promise.race([work,new Promise(resolve=>{grace=setTimeout(resolve,graceMs);})]);clearTimeout(grace);
 }
 // No credential means the test was never admitted: there is nothing to report.
 if(token&&outcome)try{await call('signin-complete',{requestId,token,code:outcome.code,...(outcome.landed?{landed:outcome.landed}:{})});}catch{}
 // The lane stays taken until the browser is gone, but never longer than the grace period: a stuck browser must not block later tests or shutdown.
 let last;await Promise.race([work,new Promise(resolve=>{last=setTimeout(resolve,graceMs);})]);clearTimeout(last);
 return outcome?outcome.code:'SIGN_IN_TEST_UNAVAILABLE';
}
