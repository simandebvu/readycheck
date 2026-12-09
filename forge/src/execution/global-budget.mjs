import {createHash,randomBytes,timingSafeEqual} from 'node:crypto';
const digest=v=>createHash('sha256').update(String(v)).digest();
// One canonical installation owns this ledger. Never deploy one budget per tenant.
// Fixed keys deliberately survive deploys, dates, cap changes and worker restarts.
const prefix='judge-global-budget-v1:';
const MAX_LIFETIME_SLOTS=90; // Preserve all prior slots; configuration grants only a bounded total.
export function createGlobalBudget({store,configuration,now=Date.now,nonce=()=>randomBytes(32).toString('hex')}){
 // Why the budget cannot be used right now: DISABLED, EXPIRED or OK. config() keeps its messages.
 const condition=()=>{const p=configuration();if(p.enabled!==true||!Number.isInteger(p.maxRuns)||p.maxRuns<1||p.maxRuns>MAX_LIFETIME_SLOTS||p.maxRequests!==4)return {p,state:'DISABLED'};if(p.expiresAt!==undefined&&(!Number.isSafeInteger(p.expiresAt)||p.expiresAt<=now()))return {p,state:'EXPIRED'};return {p,state:'OK'};};
 const config=()=>{const {p,state}=condition();if(state==='DISABLED')throw Error('Global judge execution disabled.');if(state==='EXPIRED')throw Error('Global judge window expired.');return p;};
 // Sites outside the allow-list ("unlisted sites") share three extra limits: runs per site, how many such sites, and
 // slots kept back for allow-listed sites. A missing or out-of-range limit, or zero sites, shuts unlisted sites out.
 const whole=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
 const unlistedOpen=p=>whole(p.siteMaxRuns,1,20)&&whole(p.maxSites,1,50)&&whole(p.reservedSlots,0,MAX_LIFETIME_SLOTS);
 const allowedSite=(p,id)=>p.siteIds?.includes(id)||(p.allowCustomerInstallations===true&&/^[a-f0-9-]{36}$/.test(id??'')&&unlistedOpen(p));
 // Why an allowed unlisted site may not take the next slot (SITE_FULL, SITES_FULL, RESERVED), or null. Allow-listed sites always get null.
 // `all` is every slot written so far; a claim only succeeds if it saw all of them, so these limits hold under parallel claims.
 const unlistedRefusal=(p,id,all)=>{
  if(p.siteIds?.includes(id))return null;
  const held=all.filter(j=>j.siteId===id).length;
  if(held>=p.siteMaxRuns)return 'SITE_FULL';
  if(!held&&new Set(all.filter(j=>!p.siteIds?.includes(j.siteId)).map(j=>j.siteId)).size>=p.maxSites)return 'SITES_FULL';
  return p.maxRuns-all.length<=p.reservedSlots?'RESERVED':null;
 };
 async function jobs(){const out=[];for(let i=1;i<=MAX_LIFETIME_SLOTS;i++){const j=await store.get(prefix+i);if(!j)break;out.push(j);}return out;}
 async function status(input={}){const {p,state:base}=condition(),all=await jobs(),enabled=base==='OK',remaining=enabled?Math.max(0,p.maxRuns-all.length):0;
  let state=base;if(state==='OK'&&input?.siteId!==undefined&&!allowedSite(p,input.siteId))state='SITE_NOT_ALLOWED';
  // A site that has used its own runs is told so, even when the whole budget is also full.
  const id=input?.siteId,unlisted=state==='OK'&&id!==undefined&&!p.siteIds?.includes(id),why=unlisted?unlistedRefusal(p,id,all):null;
  if(why==='SITE_FULL')state=why;else if(state==='OK'&&remaining===0)state='FULL';else if(why)state=why;
  // For an unlisted site only: how many more slots it could take right now, so the caller can count runs already waiting.
  const siteRemaining=unlisted?{siteRemaining:why?0:Math.max(0,Math.min(p.siteMaxRuns-all.filter(j=>j.siteId===id).length,remaining-p.reservedSlots))}:{};
  return {enabled,reserved:all.length,remaining,maxRequestsPerRun:4,state,expiresAt:Number.isSafeInteger(p.expiresAt)?p.expiresAt:null,...siteRemaining};}
 async function claim({siteId,jobId,missionVersion,approvalRevision,build}){
  const p=config();if(!allowedSite(p,siteId)||![jobId,missionVersion].every(v=>/^[a-f0-9]{64}$/.test(v??''))||!Number.isSafeInteger(approvalRevision)||approvalRevision<1||!/^[a-f0-9]{40}$/.test(build??''))throw Error('Invalid registered judge job.');
  const all=await jobs();if(all.some(j=>j.siteId===siteId&&j.jobId===jobId))throw Error('Judge job already reserved; no retry.');
  // Checked against the same list of slots as the total cap, just before the atomic write below.
  const why=unlistedRefusal(p,siteId,all);
  if(why==='SITE_FULL')throw Error('Global judge run cap reached for this site.');
  if(all.length>=p.maxRuns)throw Error('Global judge run cap reached.');
  if(why)throw Error(why==='SITES_FULL'?'Global judge run cap reached for new sites.':'Global judge run cap reached: the remaining slots are reserved.');
  const token=nonce(),j={slot:all.length+1,siteId,jobId,missionVersion,approvalRevision,build,expiresAt:now()+10*60_000,tokenHash:digest(token).toString('hex')};
  // Atomic FAIL_IF_EXISTS. A collision or ambiguous write stops; never retry/refund.
  await store.create(prefix+j.slot,j);config();return {...j,token,tokenHash:undefined};
 }
 async function authorize(input){const p=config();if(!Number.isInteger(input.slot)||input.slot<1||input.slot>p.maxRuns)throw Error('Invalid global lease.');const j=await store.get(prefix+input.slot);if(!j||!timingSafeEqual(digest(input.token??''),Buffer.from(j.tokenHash,'hex'))||j.siteId!==input.siteId||j.jobId!==input.jobId||!allowedSite(p,j.siteId)||now()>=j.expiresAt)throw Error('Global lease invalid or expired.');return {authorized:true,jobId:j.jobId,missionVersion:j.missionVersion,build:j.build};}
 async function request(input){await authorize(input);if(!Number.isInteger(input.request)||input.request<1||input.request>4)throw Error('Global model request cap reached.');await store.create(prefix+input.slot+':request:'+input.request,{at:now(),jobId:input.jobId});await authorize(input);return {authorized:true,request:input.request};}
 return {claim,authorize,request,status};
}

// Limits for sites outside READYCHECK_GLOBAL_SITE_IDS. Unset uses the default; anything that is not a plain whole
// number becomes NaN, which createGlobalBudget treats as "unlisted sites denied".
const limit=(value,unset)=>value==null?unset:/^(0|[1-9]\d?)$/.test(String(value))?Number(value):NaN;
export function budgetConfiguration(env,installationId){return {siteMaxRuns:limit(env.READYCHECK_GLOBAL_SITE_MAX_RUNS,3),maxSites:limit(env.READYCHECK_GLOBAL_MAX_SITES,0),reservedSlots:limit(env.READYCHECK_GLOBAL_RESERVED_SLOTS,0),enabled:env.READYCHECK_GLOBAL_ENABLED==='true'&&!!env.READYCHECK_GLOBAL_INSTALLATION_ID&&installationId===env.READYCHECK_GLOBAL_INSTALLATION_ID,maxRuns:Number(env.READYCHECK_GLOBAL_MAX_RUNS??0),maxRequests:4,...(env.READYCHECK_GLOBAL_EXPIRES_AT?{expiresAt:Number(env.READYCHECK_GLOBAL_EXPIRES_AT)}:{}),allowCustomerInstallations:env.READYCHECK_CUSTOMER_GLOBAL_ENABLED==='true',siteIds:(env.READYCHECK_GLOBAL_SITE_IDS??'').split(',').filter(Boolean)};}
