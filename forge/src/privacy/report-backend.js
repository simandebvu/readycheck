import {asApp,route} from '@forge/api';
import {createPrivacyTransport} from './transport.mjs';
import {kvs} from '@forge/kvs';
import {createPersonalDataReporter} from './reporting.mjs';
// Deployment needs report:personal-data and a scheduled trigger. No model,
// execution authorization, monetary ledger, or external-server configuration.
export async function run(){
 if(process.env.READYCHECK_PERSONAL_DATA_REPORTING!=='true')return {state:'DISABLED',reported:0};
 const hour=Math.floor(Date.now()/3600000);
 for(let n=2;n<=25;n++)await kvs.delete('privacy-report-lock-v1:'+(hour-n));
 const reporter=createPersonalDataReporter({store:{get:k=>kvs.get(k),set:(k,v)=>kvs.set(k,v),create:(k,v)=>kvs.set(k,v,{keyPolicy:'FAIL_IF_EXISTS'})},
  enabled:()=>process.env.READYCHECK_PERSONAL_DATA_REPORTING==='true',
  report:createPrivacyTransport({request:options=>asApp().requestAtlassian(route`/app/report-accounts`,options)}),
  list:async()=>{let cursor;const records=[];for(let n=0;n<100;n++){
   let q=kvs.query().limit(100);if(cursor)q=q.cursor(cursor);const page=await q.getMany();records.push(...page.results);
   if(!page.nextCursor)return records;if(page.nextCursor===cursor)throw Error('Privacy cursor stalled');cursor=page.nextCursor;
  }throw Error('Privacy inventory incomplete');}
 });
 return reporter.run();
}
