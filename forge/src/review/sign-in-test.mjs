import {randomBytes} from 'node:crypto';
import {assertPrivacyActive} from '../privacy/fence.mjs';
import {validatePreviewUrl} from './project-config.mjs';
import {validateSignInPath} from './sign-in-path.mjs';
import {readTestAccount} from './test-account.mjs';
import {validRequestId,validLanded} from './sign-in-test-codes.mjs';
// "Test sign-in" from board Setup. This file is the Jira-page side: it reserves a test and reads its outcome.
// It never reads a secret. The saved password is only ever read by the callback side (sign-in-test-callbacks.mjs).
// A test is NOT a customer job: it lives in its own records, so it never counts as a run on the site.
export const signInTestKey=(projectKey,n)=>`signin-test-v1:${projectKey}:${n}`;
export const signInLastKey=projectKey=>`signin-test-last-v1:${projectKey}`;
export const signInRateKey=(scope,window,n)=>`signin-rate-v1:${scope}:${window}:${n}`;
export const SIGN_IN_TEST_TTL_MS=180000,PROJECT_HOURLY=3,SITE_DAILY=20;
const PROJECT=/^[A-Z][A-Z0-9_]{0,19}$/;
// The project's current browser-service connection, or 0. Same rule as a run: the newest setup record must be CONNECT.
export async function currentConnection(store,projectKey){
 for(let n=1;n<=100;n++){if(!await store.get(`hosted-setup-v1:${projectKey}:${n}`)){const last=n>1?await store.get(`hosted-setup-v1:${projectKey}:${n-1}`):null;return last?.operation==='CONNECT'?n-1:0;}}
 return 0;
}
// Atomic: `create` fails when the key exists, so at most `max` callers ever get a number for one window.
export async function claimRate(store,scope,window,max,at,ttlSeconds){
 for(let n=1;n<=max;n++){try{await store.create(signInRateKey(scope,window,n),{at},{ttlSeconds});return n;}catch{}}
 return 0;
}
// Why a reserved test may no longer proceed, or ''. Used by every callback and by the status read.
export async function signInTestProblem({store,previewUrlFor,now},record){
 if(now()>=record.expiresAt)return 'SIGN_IN_TEST_EXPIRED';
 if(await currentConnection(store,record.projectKey)!==record.setupRevision)return 'SIGN_IN_TEST_CHANGED';
 const a=await readTestAccount(store,record.projectKey);
 if(!a||a.accountRevision!==record.accountRevision||a.loginPath!==record.loginPath||a.origin!==record.origin)return 'SIGN_IN_TEST_CHANGED';
 let url;try{url=validatePreviewUrl(await previewUrlFor(record.projectKey));}catch{return 'SIGN_IN_TEST_CHANGED';}
 if(url!==record.previewUrl||new URL(url).origin!==record.origin)return 'SIGN_IN_TEST_CHANGED';
 return '';
}
const validRecord=(r,projectKey,id)=>Boolean(r)&&r.kind==='SIGN_IN_TEST'&&r.projectKey===projectKey&&String(r.n)===id&&Number.isSafeInteger(r.expiresAt);
export async function readSignInRecord(store,projectKey,requestId){
 if(!PROJECT.test(projectKey??'')||!validRequestId(requestId))return null;
 const r=await store.get(signInTestKey(projectKey,requestId));
 return validRecord(r,projectKey,requestId)?r:null;
}
const shown=result=>({code:result.code,...(result.code==='SIGN_IN_OK'&&validLanded(result.landed)?{landed:result.landed}:{})});
export function createSignInTestService({store,secrets,canAdminister=async()=>false,previewUrlFor,remote,enabled=()=>false,now=Date.now,newHex=()=>randomBytes(32).toString('hex')}){
 const deps={store,previewUrlFor,now};
 const assertKey=projectKey=>{const k=String(projectKey??'').trim().toUpperCase();if(!PROJECT.test(k))throw Error('Invalid Jira project key.');return k;};
 const refused=code=>({state:'DONE',code});
 async function finish(key,code){try{await store.create(key+':result',{code,at:new Date(now()).toISOString()});}catch{}}
 // Best effort: the previous finished test goes away when a new one starts, so at most a couple of records exist per project.
 async function forget(projectKey,n){
  const key=signInTestKey(projectKey,n);
  try{await secrets.delete(key);for(const k of [key,key+':result',key+':admitted',key+':cred-fetched',key+':totp-fetched'])await store.delete(k);}catch{}
 }
 return {
  available:()=>enabled()===true,
  // Admin only, with the same server-side check as saving the test account.
  async start(projectKey,actor){
   if(!actor)throw Error('Sign in to Jira before updating project settings.');
   const k=assertKey(projectKey);
   if(await canAdminister(k,actor)!==true)throw Error('Jira administrator permission and Administer Projects permission are required to update project settings.');
   if(enabled()!==true)throw Error('Test sign-in is not available on this site yet.');
   await assertPrivacyActive(store);
   const account=await readTestAccount(store,k);
   if(!account)throw Error('Save a test account before testing sign-in.');
   let previewUrl;try{previewUrl=validatePreviewUrl(await previewUrlFor(k));}catch{throw Error('Save a preview site before testing sign-in.');}
   const origin=new URL(previewUrl).origin;
   if(account.origin!==origin)return refused('SIGN_IN_TEST_CHANGED');
   let loginPath='';try{loginPath=validateSignInPath(account.loginPath,previewUrl);}catch{}
   if(!loginPath||loginPath!==account.loginPath)return refused('SIGN_IN_TEST_CHANGED');
   const setupRevision=await currentConnection(store,k);
   if(!setupRevision)throw Error('Connect ReadyCheck\'s browser before testing sign-in.');
   // One test at a time per project.
   const prior=(await store.get(signInLastKey(k)))?.n,old=validRequestId(String(prior??''))?await readSignInRecord(store,k,String(prior)):null;
   if(old&&!await store.get(signInTestKey(k,old.n)+':result')&&!await signInTestProblem(deps,old))return refused('SIGN_IN_TEST_BUSY');
   const at=now(),iso=new Date(at).toISOString(),hour=iso.slice(0,13),day=iso.slice(0,10);
   const turn=await claimRate(store,k,hour,PROJECT_HOURLY,iso,7200);
   if(!turn)return refused('SIGN_IN_TEST_RATE_LIMITED');
   if(!await claimRate(store,'site',day,SITE_DAILY,iso,172800))return refused('SIGN_IN_TEST_RATE_LIMITED');
   // The number is unique for this project: one per claimed turn of this UTC hour.
   const n=Math.floor(at/3600000)*10+turn,key=signInTestKey(k,n);
   const record={kind:'SIGN_IN_TEST',id:newHex(),n,projectKey:k,setupRevision,accountRevision:account.accountRevision,loginPath,previewUrl,origin,actor,startedAt:iso,expiresAt:at+SIGN_IN_TEST_TTL_MS};
   await assertPrivacyActive(store);
   await store.create(key,record);await secrets.create(key,{token:newHex()});
   if(old)await forget(k,old.n);
   await store.set(signInLastKey(k),{n});
   let reply=null;try{reply=await remote('/v1/sign-in-test',{projectKey:k,setupRevision,requestId:String(n)});}catch{}
   if(reply?.accepted===true)return {state:'PENDING',requestId:String(n)};
   // The browser service may refuse with one of two fixed codes (busy, or its own hourly limit). Anything else is "could not run".
   const code=reply?.accepted===false&&['SIGN_IN_TEST_BUSY','SIGN_IN_TEST_RATE_LIMITED'].includes(reply.code)?reply.code:'SIGN_IN_TEST_UNAVAILABLE';
   // Recorded as the outcome, so nothing the browser service sends later for this test can be accepted.
   await finish(key,code);
   return refused(code);
  },
  // Read only. Returns the state, the fixed code and the landing path, and only to the person who started the test.
  async status(projectKey,requestId,actor){
   const k=assertKey(projectKey),gone={state:'EXPIRED',code:'SIGN_IN_TEST_EXPIRED'};
   const r=await readSignInRecord(store,k,String(requestId??''));
   if(!r||!actor||r.actor!==actor)return gone;
   const result=await store.get(signInTestKey(k,r.n)+':result');
   if(result)return {state:'DONE',...shown(result)};
   const problem=await signInTestProblem(deps,r);
   if(problem==='SIGN_IN_TEST_EXPIRED')return gone;
   if(problem)return refused(problem);
   return {state:'PENDING'};
  },
  // For the setup checklist: the last finished test's code and time. No landing path.
  async last(projectKey){
   const k=assertKey(projectKey),n=(await store.get(signInLastKey(k)))?.n;
   const r=await readSignInRecord(store,k,String(n??''));if(!r)return null;
   const a=await readTestAccount(store,k);if(!a||a.accountRevision!==r.accountRevision)return null;
   const result=await store.get(signInTestKey(k,r.n)+':result');
   return result&&typeof result.code==='string'&&typeof result.at==='string'?{code:result.code,at:result.at}:null;
  }
 };
}
