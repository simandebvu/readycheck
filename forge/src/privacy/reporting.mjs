import {retryDelay} from './transport.mjs';
import {createHash} from 'node:crypto';
const WEEK=7*86400000;
const account=/^[A-Za-z0-9:-]{1,128}$/;
export const reportKey=id=>'privacy-report-v1:'+createHash('sha256').update(id).digest('hex');
// Extract structured identifiers only. Names in prose are NOT attributed to the
// author, approver or assignee. Unidentified prose remains a separate review gap.
export function structuredSubjects(value){
 const ids=new Set();
 const visit=v=>{if(!v||typeof v!=='object')return;if(v.type==='mention'&&typeof v.attrs?.id==='string'&&v.attrs.id!=='unknown'&&account.test(v.attrs.id))ids.add(v.attrs.id);for(const x of Object.values(v))if(typeof x==='object')visit(x);};
 visit(value);return [...ids].sort();
}
export function personalDataInventory(records){
 const subjects=new Map(),unresolved=[],unknownAge=new Set();
 for(const {key,value} of records){
  if(key.startsWith('privacy-')||value?.privacyErased)continue;
  const ids=new Set();
  function walk(v){if(!v||typeof v!=='object')return;
   for(const [k,x] of Object.entries(v)){
    if(['actor','accountId','approvedBy','updatedBy','creator','responder','assignee'].includes(k)&&typeof x==='string'&&x!=='unknown'&&account.test(x))ids.add(x);
    if(k==='subjectAccountIds'&&Array.isArray(x))for(const id of x)if(typeof id==='string'&&id!=='unknown'&&account.test(id))ids.add(id);
    if(v.type==='mention'&&k==='attrs'&&typeof x?.id==='string'&&account.test(x.id)&&x.id!=='unknown')ids.add(x.id);
    if(typeof x==='object')walk(x);
   }
  }walk(value);
  // Project settings are freshly saved with their editor and save time.
  // Do not treat an arbitrary Jira updatedAt as a retrieval timestamp.
  const configTime=/^project-config-v1:[A-Z][A-Z0-9_]*$/.test(key)?value?.updatedAt:null;
  const times=[value?.at,value?.startedAt,value?.retrievedAt,value?.createdAt,configTime].map(Date.parse).filter(Number.isFinite);
  if(ids.size&&!times.length){unresolved.push({key,reason:'MISSING_RETRIEVAL_TIME'});for(const id of ids)unknownAge.add(id);continue;}
  const time=Math.min(...times);
  for(const id of ids){const old=subjects.get(id);subjects.set(id,{accountId:id,updatedAt:new Date(Math.min(time,old?Date.parse(old.updatedAt):Infinity)).toISOString()});}
  if(/^(decision:|review-v1:|check-suggestion-v1:|ai-draft-lease-v1:|customer-job-v1:.*:result|(?:scripted-)?execution-v1:result:)/.test(key))unresolved.push({key,reason:'FREE_TEXT_SUBJECTS_REQUIRE_REVIEW'});
 }
 return {identifiedSubjects:new Set([...subjects.keys(),...unknownAge]).size,missingAgeSubjects:unknownAge.size,accounts:[...subjects.values()].filter(a=>!unknownAge.has(a.accountId)).sort((a,b)=>a.accountId.localeCompare(b.accountId)),unresolved};
}
export function createPersonalDataReporter({store,list,report,now=Date.now,enabled=()=>false}){
 return {async run(){
  if(!enabled())return {state:'DISABLED',reported:0};
  const throttle=await store.get('privacy-report-throttle-v1');
  if(throttle?.until>now())return {state:'BACKOFF',reported:0};
  if(store.create){try{await store.create('privacy-report-lock-v1:'+Math.floor(now()/3600000),{at:new Date(now()).toISOString()});}catch{return {state:'ALREADY_SCHEDULED',reported:0};}}
  const rows=await list();if(!Array.isArray(rows)||rows.length>10000)throw Error('Privacy inventory incomplete');
  const inventory=personalDataInventory(rows),due=[];
  for(const a of inventory.accounts){const state=await store.get(reportKey(a.accountId));
   // Never repeatedly report closed accounts awaiting erasure.
   if(state?.action||state?.state==='CYCLE_REVIEW_REQUIRED')continue;
   if(!state?.nextReportAt||state.nextReportAt<=now())due.push(a);
   if(due.length===90)break;
  }
  if(!due.length)return {state:'IDLE',reported:0,unresolved:inventory.unresolved.length};
  let updates,cycleMs=WEEK,cycleSource='DEFAULT';
  try{const response=await report(due);if(Array.isArray(response))updates=response;else {updates=response?.updates;cycleMs=response?.cycleMs;cycleSource=response?.cycleSource;} }catch(e){
   await store.set('privacy-report-throttle-v1',{until:now()+retryDelay(e?.headers?.get?.('Retry-After'),now())});
   return {state:'RETRY_LATER',reported:0};
  }
  if(!Array.isArray(updates)||updates.some(u=>!due.some(a=>a.accountId===u.accountId)||!['closed','updated'].includes(u.status))||new Set(updates.map(u=>u.accountId)).size!==updates.length)throw Error('Invalid privacy response');
  // Record every required action before advancing any report cursor. A failed
  // write may repeat a report, but cannot silently discard an erasure request.
  for(const u of updates)await store.set(reportKey(u.accountId),{accountId:u.accountId,action:u.status,receivedAt:new Date(now()).toISOString(),state:'ERASURE_REQUIRED'});
  for(const a of due)if(!updates.some(u=>u.accountId===a.accountId))await store.set(reportKey(a.accountId),{accountId:a.accountId,oldestRetrievedAt:a.updatedAt,nextReportAt:Number.isSafeInteger(cycleMs)&&cycleMs>0?now()+cycleMs:null,state:Number.isSafeInteger(cycleMs)&&cycleMs>0?'REPORTED':'CYCLE_REVIEW_REQUIRED',cycleSource});
  await store.set('privacy-report-summary-v1',{at:new Date(now()).toISOString(),reported:due.length,pendingActions:updates.length,cycleSource,unresolved:inventory.unresolved.length});
  return {state:updates.length?'ERASURE_REQUIRED':Number.isSafeInteger(cycleMs)&&cycleMs>0?'REPORTED':'CYCLE_REVIEW_REQUIRED',reported:due.length,unresolved:inventory.unresolved.length};
 }};
}
