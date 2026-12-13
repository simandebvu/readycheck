import {access} from 'node:fs/promises';
import {constants} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {readConfig} from './config.mjs';
import {loadStorageState} from './signin.mjs';
// Local, read-only diagnostics. Never starts a job, signs in, contacts Jira or prints session values.
export async function preflight(config,target,{checkBrowser=async()=>{const {chromium}=await import('playwright');await access(chromium.executablePath(),constants.R_OK);}}={}){
 const checks=[];
 let url;try{url=new URL(target);}catch{return [{ok:false,code:'TARGET_REQUIRED',message:'Provide --target with the exact saved Site to check URL.'}];}
 if(!['http:','https:'].includes(url.protocol)||url.username||url.password)return [{ok:false,code:'TARGET_INVALID',message:'Use an HTTP(S) target without credentials in its URL.'}];
 checks.push({ok:config.allowedOrigins.includes(url.origin),code:'TARGET_ORIGIN',message:config.allowedOrigins.includes(url.origin)?'Target matches the local allowlist.':'Target origin must match READYCHECK_ALLOWED_ORIGINS.'});
 try{await checkBrowser();checks.push({ok:true,code:'BROWSER',message:'Playwright browser is installed.'});}catch{checks.push({ok:false,code:'BROWSER',message:'Browser missing. Build the runner image or install the matching Playwright Chromium browser.'});}
 if(config.storageStatePath){
  try{
   const {state}=await loadStorageState(config.storageStatePath,url.href);
   const now=Date.now()/1000,expired=state.cookies.some(c=>c.expires>0&&c.expires<=now);
   checks.push({ok:!expired,code:'SESSION_FILE',message:expired?'The session contains expired cookies. Refresh it before running.':'Session file is readable and scoped to this site. Server-side validity is not verified.'});
  }catch{checks.push({ok:false,code:'SESSION_FILE',message:'Session file is missing, invalid or contains data for another site. Refresh the session and check the mounted path.'});}
  checks.push({ok:Boolean(config.signedInText),code:'SESSION_ASSERTION',message:'Set READYCHECK_SIGNED_IN_TEXT to text only visible after sign-in.'});
 }else checks.push({ok:true,code:'SESSION_NOT_CHECKED',message:config.signInCmd?'Sign-in script configured but not executed. Verify it with a signed-in check in Jira.':'No saved session configured. Suitable only when the target needs no sign-in.'});
 if(checks.every(c=>c.ok))checks.push({ok:true,code:'NEXT_STEP',message:'Next: start the runner, Test connection in Jira, then approve and run one visible assertion. This preflight does not prove connectivity or application behavior.'});
 return checks;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  const i=process.argv.indexOf('--target');
  const result=await preflight(readConfig(),i<0?'':process.argv[i+1]);
  for(const c of result)console.log(`${c.ok?'OK':'FIX'} ${c.code}: ${c.message}`);
  process.exitCode=result.some(c=>!c.ok)?1:0;
 }catch{console.error('FIX CONFIG: runner configuration is incomplete or invalid. Check the environment settings in QUICKSTART.md. No credentials were printed.');process.exitCode=1;}
}
