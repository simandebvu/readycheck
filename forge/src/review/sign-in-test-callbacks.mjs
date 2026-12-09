import {timingSafeEqual} from 'node:crypto';
import {assertPrivacyActive} from '../privacy/fence.mjs';
import {testAccountSecretKey,base32Bytes,totp,totpSecondsLeft} from './test-account.mjs';
import {signInTestKey,signInTestProblem,readSignInRecord} from './sign-in-test.mjs';
import {HOSTED_RESULT_CODES,validLanded,scrubLanded} from './sign-in-test-codes.mjs';
// The callback side of "Test sign-in": the only code that reads the saved test account for a test.
// Every call checks again that the test exists, has not expired, has no result, and that the connection,
// the test account and the preview are the ones the test was reserved with.
const sameText=(a,b)=>{if(typeof a!=='string'||typeof b!=='string')return false;const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y);};
const only=(input,keys)=>Object.keys(input).every(k=>keys.includes(k));
export function createSignInTestCallbacks({store,secrets,previewUrlFor,siteToken=null,now=Date.now,sleep=ms=>new Promise(r=>setTimeout(r,ms))}){
 const deps={store,previewUrlFor,now};
 async function check(r){
  if(await store.get(signInTestKey(r.projectKey,r.n)+':result'))throw Error('Sign-in test complete');
  const problem=await signInTestProblem(deps,r);if(problem)throw Error(problem);
 }
 async function load(input,keys,withToken=true){
  await assertPrivacyActive(store);
  // A customer job is addressed by `slot` and `jobKind`; neither is ever accepted here.
  if(!input||typeof input!=='object'||!only(input,['projectKey','setupRevision','requestId',...keys])||input.jobKind!==undefined||input.slot!==undefined)throw Error('Not a sign-in test');
  const r=await readSignInRecord(store,input.projectKey,input.requestId);
  if(!r||r.setupRevision!==input.setupRevision)throw Error('Unknown sign-in test');
  const key=signInTestKey(r.projectKey,r.n);
  if(withToken&&!sameText(input.token,(await secrets.get(key))?.token))throw Error('Invalid sign-in test credential');
  await check(r);
  return {r,key};
 }
 const stamp=()=>({at:new Date(now()).toISOString()});
 const account=async r=>{
  const a=await secrets.get(testAccountSecretKey(r.projectKey));
  if(!a||a.revision!==r.accountRevision||a.loginPath!==r.loginPath||a.origin!==r.origin||typeof a.username!=='string'||typeof a.password!=='string')throw Error('SIGN_IN_TEST_CHANGED');
  return a;
 };
 return {
  // Once per test. Hands the browser service what it needs to find the sign-in page, and the test's own credential.
  async admit(input){
   const {r,key}=await load(input,[],false);
   try{await store.create(key+':admitted',stamp());}catch{throw Error('Sign-in test already started');}
   const token=(await secrets.get(key))?.token;if(typeof token!=='string'||token.length<32)throw Error('Unknown sign-in test');
   await check(r);
   // A site outside *.vercel.app: the project's site token, so the browser service can check the owner's consent.
   const st=siteToken?await siteToken(r.projectKey,r.previewUrl):null;
   return {id:r.id,token,previewUrl:r.previewUrl,loginPath:r.loginPath,accountRevision:r.accountRevision,...(st?{siteToken:st}:{})};
  },
  // Single use: the marker is written before the secret is read, and anything that goes wrong afterwards fails closed.
  async credentials(input){
   const {r,key}=await load(input,['token']);
   if(!await store.get(key+':admitted'))throw Error('Sign-in test not started');
   try{await store.create(key+':cred-fetched',stamp());}catch{throw Error('Test account already used for this test');}
   const a=await account(r);
   await check(r);
   return {username:a.username,password:a.password};
  },
  // The authenticator key never leaves Jira: one current code, once, after the password was issued.
  async totp(input){
   const {r,key}=await load(input,['token']);
   if(!await store.get(key+':cred-fetched'))throw Error('One-time code is not available yet');
   try{await store.create(key+':totp-fetched',stamp());}catch{throw Error('One-time code already used for this test');}
   const a=await account(r);
   if(typeof a.totpSecret!=='string')throw Error('No authenticator key is saved for this test account');
   const keyBytes=base32Bytes(a.totpSecret),left=totpSecondsLeft(now());
   if(left<5)await sleep((left+1)*1000);
   await check(r);
   return {totpCode:totp(keyBytes,now())};
  },
  // Stores {code, landed, at} and nothing else. Extra fields, unknown codes and anything that is not a plain path are refused.
  async complete(input){
   const {r,key}=await load(input,['token','code','landed']);
   if(!HOSTED_RESULT_CODES.includes(input.code))throw Error('Invalid result');
   if(input.landed!==undefined&&(input.code!=='SIGN_IN_OK'||!validLanded(input.landed)))throw Error('Invalid result');
   if(!await store.get(key+':admitted'))throw Error('Sign-in test not started');
   let landed='';
   if(input.code==='SIGN_IN_OK'){
    if(!await store.get(key+':cred-fetched'))throw Error('Invalid result');
    // Second line of defence: the browser service already removed secrets from the path; they are removed again here.
    if(input.landed!==undefined){
     const a=await account(r),codes=[];
     if(typeof a.totpSecret==='string'){const bytes=base32Bytes(a.totpSecret);for(let step=-7;step<=1;step++)codes.push(totp(bytes,now()+step*30000));}
     landed=scrubLanded(input.landed,{password:a.password,username:a.username,codes});
    }
   }
   const result={code:input.code,...(landed?{landed}:{}),at:new Date(now()).toISOString()};
   try{await store.create(key+':result',result);}catch{throw Error('Sign-in test complete');}
   return {recorded:true};
  }
 };
}
