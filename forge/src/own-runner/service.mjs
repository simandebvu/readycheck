import {createHash,randomBytes} from 'node:crypto';
import {assertPrivacyActive} from '../privacy/fence.mjs';
import {EXECUTION_MODES,EVIDENCE_POLICIES,validateOwnTarget} from './policy.mjs';
// Settings, pairing and identity for a customer-run runner. One runner per project in this cut.
// The runner secret lives only in Forge secret storage; pairing codes are stored hashed.
export const ownConfigKey=k=>`own-runner-config-v1:${k}`;
export const ownChainKey=(k,n)=>`own-runner-v1:${k}:${n}`;
export const ownPendingKey=k=>`own-runner-pending-v1:${k}`;
const codeKey=h=>`own-runner-code-v1:${h}`,idKey=id=>`own-runner-id-v1:${id}`,seenKey=id=>`own-runner-seen-v1:${id}`;
const nonceKey=(id,n)=>`own-runner-nonce-v1:${id}:${n}`,failKey=(w,i)=>`own-runner-pair-fail-v1:${w}:${i}`;
const sha=x=>createHash('sha256').update(x).digest('hex');
const projectKeyOf=raw=>{const k=String(raw??'').trim().toUpperCase();if(!/^[A-Z][A-Z0-9_]{0,19}$/.test(k))throw Error('Invalid Jira project key.');return k;};
export const refuse=message=>Object.assign(Error(message),{runner:true});
const DEFAULTS={executionMode:'HOSTED',targetUrl:'',evidencePolicy:'REDACTED_LINES',allowSubmissions:false,revision:'',changedAt:null};
export async function readOwnConfig(store,projectKey){
 const s=await store.get(ownConfigKey(projectKeyOf(projectKey)));
 return s&&EXECUTION_MODES.includes(s.executionMode)?{executionMode:s.executionMode,targetUrl:s.targetUrl??'',evidencePolicy:EVIDENCE_POLICIES.includes(s.evidencePolicy)?s.evidencePolicy:'REDACTED_LINES',allowSubmissions:s.allowSubmissions===true,revision:s.revision??'',changedAt:s.changedAt??null}:null;
}
export function createOwnRunnerService({store,secrets,canAdminister=async()=>false,now=Date.now,random=n=>randomBytes(n),newRevision=()=>randomBytes(12).toString('hex')}){
 async function admin(projectKey,actor){
  if(!actor)throw Error('Sign in to Jira before updating project settings.');
  const k=projectKeyOf(projectKey);
  if(await canAdminister(k,actor)!==true)throw Error('Jira administrator permission and Administer Projects permission are required to update project settings.');
  await assertPrivacyActive(store);return k;
 }
 // Append-only chain: CODE (a pairing code was issued), PAIRED (a runner redeemed it), REVOKE. The last record decides.
 async function tail(k){for(let n=1;n<=400;n++){const r=await store.get(ownChainKey(k,n));if(!r)return {n:n-1,record:n>1?await store.get(ownChainKey(k,n-1)):null};}throw Error('Pairing limit reached for this project.');}
 async function failures(window){let n=0;for(let i=1;i<=5;i++)if(await store.get(failKey(window,i)))n++;return n;}
 async function recordFailure(window){for(let i=1;i<=5;i++){try{await store.create(failKey(window,i),{at:new Date(now()).toISOString()},{ttlSeconds:1200});return;}catch{}}}
 return {
  config:async projectKey=>(await readOwnConfig(store,projectKey))??{...DEFAULTS},
  async saveConfig(projectKey,input={},actor){
   const k=await admin(projectKey,actor),old=(await readOwnConfig(store,k))??{...DEFAULTS};
   const executionMode=String(input.executionMode??'HOSTED');
   if(!EXECUTION_MODES.includes(executionMode))throw Error('Choose ReadyCheck’s browser or your own runner.');
   const own=executionMode==='OWN_RUNNER';
   const targetUrl=own?validateOwnTarget(input.targetUrl):old.targetUrl;
   const evidencePolicy=own?String(input.evidencePolicy??(old.targetUrl?old.evidencePolicy:'VERDICT_ONLY')):old.evidencePolicy;
   if(!EVIDENCE_POLICIES.includes(evidencePolicy))throw Error('Choose what evidence is sent to Jira.');
   const allowSubmissions=own?input.allowSubmissions===true:old.allowSubmissions;
   const same=old.revision&&old.executionMode===executionMode&&old.targetUrl===targetUrl&&old.evidencePolicy===evidencePolicy&&old.allowSubmissions===allowSubmissions;
   const saved={executionMode,targetUrl,evidencePolicy,allowSubmissions,revision:same?old.revision:newRevision(),changedAt:same?old.changedAt:new Date(now()).toISOString()};
   await store.set(ownConfigKey(k),saved);
   return {...saved,approvalsReset:!same&&Boolean(old.revision||own)};
  },
  // Shown once to the admin. Issuing a new code disconnects the runner that was paired before.
  async createCode(projectKey,actor){
   const k=await admin(projectKey,actor),{n}=await tail(k),code=random(16).toString('base64url'),expiresAt=now()+600000;
   await store.create(ownChainKey(k,n+1),{operation:'CODE',codeHash:sha(code),expiresAt,createdAt:new Date(now()).toISOString()});
   await store.create(codeKey(sha(code)),{projectKey:k,n:n+1},{ttlSeconds:86400});
   return {code,expiresAt:new Date(expiresAt).toISOString()};
  },
  async status(projectKey){
   const k=projectKeyOf(projectKey),{record}=await tail(k);
   if(record?.operation==='PAIRED'){const seen=await store.get(seenKey(record.runnerId));return {state:'PAIRED',runnerId:record.runnerId,pairedAt:record.pairedAt,lastSeen:seen?.at??null,version:seen?.version??null};}
   if(record?.operation==='CODE'&&now()<record.expiresAt)return {state:'CODE_PENDING',expiresAt:new Date(record.expiresAt).toISOString()};
   return {state:'NOT_PAIRED'};
  },
  async revoke(projectKey,actor){
   const k=await admin(projectKey,actor),{n,record}=await tail(k);
   if(!record||record.operation==='REVOKE')return {state:'NOT_PAIRED'};
   await store.create(ownChainKey(k,n+1),{operation:'REVOKE',at:new Date(now()).toISOString()});
   if(record.operation==='PAIRED'&&typeof secrets.delete==='function')try{await secrets.delete(ownChainKey(k,n));}catch{} // Already unusable: the chain moved on.
   return {state:'NOT_PAIRED'};
  },
  // The current paired runner of a project, or null.
  async runner(projectKey){const k=projectKeyOf(projectKey),{n,record}=await tail(k);return record?.operation==='PAIRED'?{runnerId:record.runnerId,pairing:n}:null;},
  // UNSIGNED entry point. Fails closed for everyone after five bad codes in a ten-minute window.
  async pair(input={}){
   await assertPrivacyActive(store);
   const window=Math.floor(now()/600000),invalid=()=>refuse('Pairing code is not valid.');
   if(await failures(window)>=5)throw refuse('Pairing is paused. Try again in 10 minutes.');
   const code=input.code;
   if(typeof code!=='string'||!/^[A-Za-z0-9_-]{22}$/.test(code)){await recordFailure(window);throw invalid();}
   const hash=sha(code),pointer=await store.get(codeKey(hash));
   const record=pointer?await store.get(ownChainKey(pointer.projectKey,pointer.n)):null;
   if(!pointer||record?.operation!=='CODE'||record.codeHash!==hash||now()>=record.expiresAt||await store.get(ownChainKey(pointer.projectKey,pointer.n+1))){await recordFailure(window);throw invalid();}
   const runnerId=random(8).toString('hex'),pairing=pointer.n+1,secret=random(32).toString('base64url');
   // Atomic consume: only one caller can write the next link of the chain.
   try{await store.create(ownChainKey(pointer.projectKey,pairing),{operation:'PAIRED',runnerId,pairedAt:new Date(now()).toISOString()});}catch{await recordFailure(window);throw invalid();}
   await secrets.create(ownChainKey(pointer.projectKey,pairing),{secret});
   await store.create(idKey(runnerId),{projectKey:pointer.projectKey,n:pairing});
   return {runnerId,secret,projectKey:pointer.projectKey};
  },
  // Who is calling: a runner whose pairing is still the last link of its project's chain.
  async authenticate(runnerId){
   if(typeof runnerId!=='string'||!/^[a-f0-9]{16}$/.test(runnerId))return null;
   const pointer=await store.get(idKey(runnerId));if(!pointer)return null;
   const record=await store.get(ownChainKey(pointer.projectKey,pointer.n));
   if(record?.operation!=='PAIRED'||record.runnerId!==runnerId||await store.get(ownChainKey(pointer.projectKey,pointer.n+1)))return null;
   const saved=await secrets.get(ownChainKey(pointer.projectKey,pointer.n));
   return typeof saved?.secret==='string'&&saved.secret.length>=32?{runnerId,projectKey:pointer.projectKey,pairing:pointer.n,secret:saved.secret}:null;
  },
  // True when this id was a paired runner whose pairing has since been revoked or replaced. Says nothing else about it.
  async revoked(runnerId){
   if(typeof runnerId!=='string'||!/^[a-f0-9]{16}$/.test(runnerId))return false;
   const pointer=await store.get(idKey(runnerId));if(!pointer)return false;
   const record=await store.get(ownChainKey(pointer.projectKey,pointer.n));
   return record?.operation==='PAIRED'&&record.runnerId===runnerId&&Boolean(await store.get(ownChainKey(pointer.projectKey,pointer.n+1)));
  },
  // True only the first time a nonce is seen for this runner. Records expire by themselves where the store supports it.
  async useNonce(runnerId,nonce){try{await store.create(nonceKey(runnerId,nonce),{at:now()},{ttlSeconds:300});return true;}catch{return false;}},
  async heartbeat(runnerId,version){
   const v=typeof version==='string'&&/^[0-9A-Za-z.+_-]{1,24}$/.test(version)?version:null;
   await store.set(seenKey(runnerId),{at:new Date(now()).toISOString(),version:v});
  }
 };
}
