import {randomBytes} from 'node:crypto';
import {signature} from '../../forge/src/execution/transport.mjs';
// Wire contract "own-runner-v1": every call except `pair` is signed with the runner's secret over
//   "own-runner-v1\n" + runnerId + "\n" + timestamp + "\n" + nonce + "\n" + body
// so a signature can never be replayed against the hosted callbacks, which sign timestamp + "\n" + body only.
export const PROTOCOL='own-runner-v1';
export const MAX_BODY=64000;
// Jira's fixed answer (with status 403) for a runner whose pairing was revoked or replaced.
export const REVOKED='Runner revoked';
// A 401 means the timestamp, nonce or signature was not accepted. It is tried again with a new timestamp and nonce.
export const AUTH_ATTEMPTS=3;
export function sign(secret,runnerId,timestamp,nonce,body){return signature(secret,PROTOCOL+'\n'+runnerId+'\n'+timestamp+'\n'+nonce,body);}
// A failed call. `status` is the HTTP status (0 = no response); `retryable` says whether sending the same
// request again later can help. The text is Forge's fixed short error, capped, never a page or model string.
export class CallError extends Error{
 constructor(status,text=''){super('Jira refused the request'+(status?' ('+status+')':'')+(text?': '+String(text).slice(0,120):'.'));this.name='CallError';this.status=status;this.retryable=status===0||status===429||status>=500;this.unauthorized=status===401;this.revoked=status===403&&text===REVOKED;this.final=[400,409,413].includes(status);}
}
export function triggerUrl(raw){
 let u;try{u=new URL(raw);}catch{throw Error('READYCHECK_URL must be the web trigger address shown in Jira.');}
 if(u.protocol!=='https:'||u.username||u.password||u.port||u.hash||!(u.hostname.endsWith('.atlassian-dev.net')||/^[a-f0-9-]{36}\.webtrigger\.atlassian\.app$/.test(u.hostname)))throw Error('READYCHECK_URL must be the exact HTTPS web trigger address shown in Jira.');
 return u;
}
async function post(u,headers,body,fetcher){
 if(Buffer.byteLength(body)>MAX_BODY)throw new CallError(413,'Request too large.');
 let r;try{r=await fetcher(u,{method:'POST',redirect:'error',signal:AbortSignal.timeout(20000),headers:{'Content-Type':'application/json',...headers},body});}catch{throw new CallError(0);}
 let reply=null;try{reply=await r.json();}catch{}
 if(!r.ok||reply?.ok!==true)throw new CallError(r.ok?502:r.status,typeof reply?.error==='string'?reply.error:'');
 return reply.data;
}
// One-time pairing. Unsigned: the code is the credential, and Jira consumes it on first use.
export async function pair({url,code,fetcher=fetch}){
 if(typeof code!=='string'||code.length<16||code.length>200||/\s/.test(code))throw Error('READYCHECK_PAIRING_CODE is not a pairing code from Jira.');
 const data=await post(triggerUrl(url),{},JSON.stringify({action:'pair',code}),fetcher);
 if(typeof data?.runnerId!=='string'||!/^[A-Za-z0-9_.:-]{1,100}$/.test(data.runnerId)||typeof data.secret!=='string'||!/^[A-Za-z0-9_-]{43}=?$/.test(data.secret)||typeof data.projectKey!=='string')throw new CallError(502,'Unexpected pairing reply.');
 return {runnerId:data.runnerId,secret:data.secret,projectKey:data.projectKey};
}
export function createOwnClient({url,runnerId,secret,fetcher=fetch,now=Date.now,nonce=()=>randomBytes(18).toString('base64url')}){
 const u=triggerUrl(url);
 if(typeof runnerId!=='string'||!runnerId||typeof secret!=='string'||secret.length<32)throw Error('This runner is not paired yet.');
 return async(action,input={})=>{
  if(!['heartbeat','next','authorize','complete'].includes(action))throw Error('Unknown runner action.');
  const body=JSON.stringify({action,...input});
  for(let attempt=1;;attempt++){
   const stamp=String(now()),once=nonce();
   if(!/^[A-Za-z0-9_-]{22,64}$/.test(once))throw Error('Invalid request nonce.');
   // Safe to send again: a 401 is given before Jira acts on the request, and `complete` is the same result either way.
   try{return await post(u,{'x-readycheck-runner':runnerId,'x-readycheck-timestamp':stamp,'x-readycheck-nonce':once,'x-readycheck-signature':sign(secret,runnerId,stamp,once,body)},body,fetcher);}
   catch(e){if(!(e instanceof CallError&&e.unauthorized)||attempt>=AUTH_ATTEMPTS)throw e;}
  }
 };
}
