import {createHash} from 'node:crypto';
import {planRecords,eraseRecords,requiresReview} from './records.mjs';
import {personalDataInventory} from './reporting.mjs';
import {PRIVACY_FENCE} from './fence.mjs';
const FREEZE_MS=120000;
const hash=records=>createHash('sha256').update(JSON.stringify(records.filter(r=>r.key!==PRIVACY_FENCE).sort((a,b)=>a.key.localeCompare(b.key)))).digest('hex');
export function createPrivacyService({store,list,canAdminister,executionDisabled,hostedErased,installationId,now=Date.now}){
 async function admin(actor){if(!actor||await canAdminister(actor)!==true)throw Error('Jira administrator permission required for installation-wide data removal');}
 async function inventory(){const records=await list();if(!Array.isArray(records)||records.length>10000)throw Error('Inventory incomplete; contact support');return records;}
 async function inspect(actor){await admin(actor);const rows=await inventory(),pi=personalDataInventory(rows),fence=await store.get(PRIVACY_FENCE)??null;
  const freezeElapsed=Boolean(fence&&now()-Date.parse(fence.at)>=FREEZE_MS);
  return {installationId,freezeElapsed,counts:planRecords(rows),unclassifiedKeys:rows.filter(r=>requiresReview(r.key)).map(r=>r.key),reporting:{cycleReview:rows.filter(r=>r.key.startsWith('privacy-report-v1:')&&r.value?.state==='CYCLE_REVIEW_REQUIRED').length,subjects:pi.identifiedSubjects,reportable:pi.accounts.length,missingAge:pi.missingAgeSubjects,unresolved:pi.unresolved.length,reviewRecords:pi.unresolved,pendingActions:rows.filter(r=>r.key.startsWith('privacy-report-v1:')&&r.value?.action).map(r=>({accountId:r.value.accountId,action:r.value.action,state:r.value.state}))},digest:hash(rows),fence,hostedErased:hostedErased()===true,executionDisabled:executionDisabled()===true};}
 async function freeze(actor,input){
  await admin(actor);if(executionDisabled()!==true)throw Error('Publisher must disable all execution first');
  if(input?.confirm!==`FREEZE ${installationId}`)throw Error('Explicit installation confirmation required');
  if(!await store.get(PRIVACY_FENCE))await store.create(PRIVACY_FENCE,{state:'FROZEN',at:new Date(now()).toISOString()});
  return inspect(actor);
 }
 async function erase(actor,input){
  await admin(actor);
  if(executionDisabled()!==true||hostedErased()!==true)throw Error('Publisher must verify paused execution and hosted cleanup first');
  if(input?.confirm!==`ERASE ${installationId}`)throw Error('Confirm permanent installation-wide content removal');
  const fence=await store.get(PRIVACY_FENCE);
  if(!fence||!Number.isFinite(Date.parse(fence.at))||now()-Date.parse(fence.at)<FREEZE_MS)throw Error('Freeze writes and wait at least two minutes before removal');
  const records=await inventory();
  if(input.digest!==hash(records))throw Error('Inventory changed; inspect again before confirming');
  await admin(actor);
  const result=await eraseRecords({records,store,executionDisabled:executionDisabled()===true,hostedErased:hostedErased()===true,confirm:'ERASE READYCHECK CONTENT',at:fence.at});
  const remaining=planRecords(await inventory());
  if(remaining.content!==0||remaining.unknown!==0){await store.set(PRIVACY_FENCE,{state:'REVIEW_REQUIRED',at:fence.at});throw Error('Cleanup not yet confirmed; keep frozen and inspect again');}
  return {...result,retainedReservations:remaining.reservations,externalCopies:'Support must reconcile backups, exports, Jira comments and provider logs separately.'};
 }
 return {inspect,freeze,erase};
}
