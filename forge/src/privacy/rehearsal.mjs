import {createPersonalDataReporter,reportKey} from './reporting.mjs';
import {eraseRecords} from './records.mjs';
export const TEST_ACCOUNTS={active:'5be24ad8b1653240376955d2',closed:'5be24ba3f91c106033269289'};
export function createPrivacyRehearsal({store,report,canAdminister,environmentType,executionDisabled,now=Date.now}){
 return async actor=>{
  if(environmentType!=='DEVELOPMENT'||!actor||!await canAdminister(actor)||!executionDisabled())throw Error('Paused development and Jira administrator required');
  const receipt='privacy-rehearsal-v2';const old=await store.get(receipt);if(old?.state==='PASSED')return old;
  // One attempt only. A failed request requires a reviewed new version, no loop.
  await store.create(receipt,{state:'STARTED',at:new Date(now()).toISOString()});
  const at=new Date(now()).toISOString(),map=new Map([
   ['review-v1:900001:1',{actor:TEST_ACCOUNTS.active,at,mission:{criteria:['Fictional active subject']}}],
   ['review-v1:900002:1',{actor:TEST_ACCOUNTS.closed,at,mission:{criteria:['Fictional closed subject']}}],
   ['customer-job-v1:1',{id:'synthetic-reservation',slot:1,startedAt:at,mission:{criteria:['Fictional subject']}}],
   ['global-budget-v1:1',{reserved:0.25}]
  ]);
  const memory={get:async k=>map.get(k),set:async(k,v)=>map.set(k,v),delete:async k=>map.delete(k),deleteSecret:async()=>{}};
  try{
   let response;const observedReport=async accounts=>{response=await report(accounts);return response;};
   const result=await createPersonalDataReporter({store:memory,list:async()=>[...map].map(([key,value])=>({key,value})),report:observedReport,enabled:()=>true,now}).run();
   if(result.reported!==2||map.get(reportKey(TEST_ACCOUNTS.closed))?.action!=='closed'||map.get(reportKey(TEST_ACCOUNTS.active))?.action==='closed')throw Error('Designated test account response did not match expectations');
   const queued=map.get(reportKey(TEST_ACCOUNTS.closed)).state==='ERASURE_REQUIRED';
   await eraseRecords({store:memory,records:[...map].map(([key,value])=>({key,value})),executionDisabled:true,hostedErased:true,confirm:'ERASE READYCHECK CONTENT',at});
   if(map.has('review-v1:900002:1')||map.get('customer-job-v1:1')?.privacyErased!==true||map.get('global-budget-v1:1')?.reserved!==0.25)throw Error('Synthetic erasure verification failed');
   const proof={state:'PASSED',at,reported:2,closedAccountQueued:queued,syntheticContentErased:true,reservationPreserved:true,scope:'ATLASSIAN_TEST_ACCOUNTS_AND_MEMORY_FIXTURE_ONLY',modelCalls:0,transport:'APP_REQUEST_V2',cycleSource:response?.cycleSource??'LEGACY_TEST_FIXTURE',cycleMs:response?.cycleMs??null,scheduleVerified:response?.cycleSource==='DEFAULT'||response?.cycleSource==='HEADER'};
   await store.set(receipt,proof);return proof;
  }catch(e){await store.set(receipt,{state:'FAILED',at,reason:'Privacy rehearsal failed; inspect before retrying.',httpStatus:Number.isInteger(e?.status)?e.status:null});throw Error('Privacy rehearsal failed; no automatic retry.');}
 };
}
