import {createHash,randomBytes,timingSafeEqual} from 'node:crypto';
const digest=v=>createHash('sha256').update(String(v)).digest();
// One canonical installation owns this ledger. Never deploy one budget per tenant.
// Fixed keys deliberately survive deploys, dates, cap changes and worker restarts.
const prefix='judge-global-budget-v1:';
export function createGlobalBudget({store,configuration,now=Date.now,nonce=()=>randomBytes(32).toString('hex')}){
 const config=()=>{const p=configuration();if(p.enabled!==true||!Number.isInteger(p.maxRuns)||p.maxRuns<1||p.maxRuns>10||p.maxRequests!==4)throw Error('Global judge execution disabled.');return p;};
 async function jobs(){const out=[];for(let i=1;i<=10;i++){const j=await store.get(prefix+i);if(!j)break;out.push(j);}return out;}
 async function status(){const p=configuration(),all=await jobs();let enabled=false;try{config();enabled=true;}catch{}return {enabled,reserved:all.length,remaining:enabled?Math.max(0,p.maxRuns-all.length):0,maxRequestsPerRun:4};}
 async function claim({siteId,jobId,missionVersion,approvalRevision,build}){
  const p=config();if(!p.siteIds?.includes(siteId)||![jobId,missionVersion].every(v=>/^[a-f0-9]{64}$/.test(v??''))||!Number.isSafeInteger(approvalRevision)||approvalRevision<1||!/^[a-f0-9]{40}$/.test(build??''))throw Error('Invalid registered judge job.');
  const all=await jobs();if(all.some(j=>j.siteId===siteId&&j.jobId===jobId))throw Error('Judge job already reserved; no retry.');
  if(all.length>=p.maxRuns)throw Error('Global judge run cap reached.');
  const token=nonce(),j={slot:all.length+1,siteId,jobId,missionVersion,approvalRevision,build,expiresAt:now()+10*60_000,tokenHash:digest(token).toString('hex')};
  // Atomic FAIL_IF_EXISTS. A collision or ambiguous write stops; never retry/refund.
  await store.create(prefix+j.slot,j);config();return {...j,token,tokenHash:undefined};
 }
 async function authorize(input){const p=config();if(!Number.isInteger(input.slot)||input.slot<1||input.slot>p.maxRuns)throw Error('Invalid global lease.');const j=await store.get(prefix+input.slot);if(!j||!timingSafeEqual(digest(input.token??''),Buffer.from(j.tokenHash,'hex'))||j.siteId!==input.siteId||j.jobId!==input.jobId||!p.siteIds?.includes(j.siteId)||now()>=j.expiresAt)throw Error('Global lease invalid or expired.');return {authorized:true,jobId:j.jobId,missionVersion:j.missionVersion,build:j.build};}
 async function request(input){await authorize(input);if(!Number.isInteger(input.request)||input.request<1||input.request>4)throw Error('Global model request cap reached.');await store.create(prefix+input.slot+':request:'+input.request,{at:now(),jobId:input.jobId});await authorize(input);return {authorized:true,request:input.request};}
 return {claim,authorize,request,status};
}

export function budgetConfiguration(env,installationId){return {enabled:env.READYCHECK_GLOBAL_ENABLED==='true'&&!!env.READYCHECK_GLOBAL_INSTALLATION_ID&&installationId===env.READYCHECK_GLOBAL_INSTALLATION_ID,maxRuns:Number(env.READYCHECK_GLOBAL_MAX_RUNS??0),maxRequests:4,siteIds:(env.READYCHECK_GLOBAL_SITE_IDS??'').split(',').filter(Boolean)};}
