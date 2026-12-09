import {timingSafeEqual} from 'node:crypto';
import {signature} from '../execution/transport.mjs';
import {assertPrivacyActive} from '../privacy/fence.mjs';
// One web trigger for customer-run runners. `pair` is the only unsigned action; every other request carries
// a runner id, a timestamp, a single-use nonce and an HMAC under a label no other ReadyCheck callback uses.
export const OWN_RUNNER_LABEL='own-runner-v1';
export const OWN_RUNNER_MAX_BYTES=64000;
export const OWN_RUNNER_REVOKED='Runner revoked';
export const ownRunnerSignature=(secret,runnerId,timestamp,nonce,body)=>signature(secret,OWN_RUNNER_LABEL+'\n'+runnerId+'\n'+timestamp+'\n'+nonce,body);
const equal=(a,b)=>a.length===b.length&&timingSafeEqual(Buffer.from(a,'hex'),Buffer.from(b,'hex'));
export function createOwnRunnerHandler({store,runners,jobs,enabled=()=>false,now=Date.now}){
 const reply=(statusCode,data)=>({statusCode,headers:{'Content-Type':['application/json'],'Cache-Control':['no-store']},body:JSON.stringify(data)});
 const fail=(statusCode,error)=>reply(statusCode,{ok:false,error});
 const safely=async(work,generic='Request refused.')=>{try{return reply(200,{ok:true,data:await work()});}catch(e){return fail(409,e?.runner===true?e.message:generic);}};
 return async request=>{
  if(request.method!=='POST')return fail(405,'POST required.');
  const body=request.body??'';
  if(typeof body!=='string'||Buffer.byteLength(body)>OWN_RUNNER_MAX_BYTES)return fail(413,'Request too large.');
  let parsed;try{parsed=JSON.parse(body);}catch{return fail(400,'Invalid request.');}
  if(!parsed||typeof parsed!=='object'||Array.isArray(parsed)||typeof parsed.action!=='string')return fail(400,'Invalid request.');
  const {action,...input}=parsed;
  if(enabled()!==true)return fail(403,'Own-runner checks are not switched on for this site.');
  if(action==='pair'){
   if(Object.keys(input).some(k=>k!=='code'))return fail(400,'Invalid request.');
   try{return reply(200,{ok:true,data:await runners.pair(input)});}catch(e){return fail(403,e?.runner===true?e.message:'Pairing code is not valid.');}
  }
  if(!['heartbeat','next','authorize','complete'].includes(action))return fail(400,'Unknown operation.');
  const headers=Object.fromEntries(Object.entries(request.headers??{}).map(([k,v])=>[k.toLowerCase(),Array.isArray(v)?v[0]:v]));
  const runnerId=headers['x-readycheck-runner'],stamp=headers['x-readycheck-timestamp'],nonce=headers['x-readycheck-nonce'],supplied=headers['x-readycheck-signature'];
  const denied=()=>fail(401,'Invalid runner authentication.');
  if(!/^[a-f0-9]{16}$/.test(runnerId??'')||!/^\d{13}$/.test(stamp??'')||Math.abs(now()-Number(stamp))>60000||!/^[A-Za-z0-9_-]{22,64}$/.test(nonce??'')||!/^[a-f0-9]{64}$/.test(supplied??''))return denied();
  let who;try{await assertPrivacyActive(store);who=await runners.authenticate(runnerId);}catch{return denied();}
  // Revocation gets its own answer (403), so a runner can stop for good instead of retrying. Its secret is already
  // deleted, so this cannot be signature-checked; it tells a caller who knows the 64-bit runner id only that the id is dead.
  if(!who){let gone=false;try{gone=await runners.revoked?.(runnerId)===true;}catch{}return gone?fail(403,OWN_RUNNER_REVOKED):denied();}
  // The secret is issued as base64url text. A runner may key the HMAC with that text or with its 32 decoded bytes;
  // both need the same secret, so both are accepted.
  const expected=[ownRunnerSignature(who.secret,runnerId,stamp,nonce,body),ownRunnerSignature(Buffer.from(who.secret,'base64url'),runnerId,stamp,nonce,body)];
  if(!expected.some(x=>equal(x,supplied)))return denied();
  if(!await runners.useNonce(runnerId,nonce))return fail(401,'Request already used.');
  const ctx={runnerId:who.runnerId,projectKey:who.projectKey,pairing:who.pairing};
  if(action==='heartbeat')return safely(async()=>{
   await runners.heartbeat(who.runnerId,input.version);
   const cfg=await runners.config(who.projectKey);
   return {projectKey:who.projectKey,mode:cfg.executionMode,evidencePolicy:cfg.evidencePolicy,time:now()};
  });
  if(action==='next')return safely(()=>jobs.ownNext(ctx));
  if(action==='authorize')return safely(()=>jobs.ownAuthorize({slot:input.slot,token:input.token},ctx));
  return safely(()=>jobs.ownComplete({slot:input.slot,token:input.token,result:input.result},ctx));
 };
}
