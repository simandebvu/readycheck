import {createPrivacyTransport} from './transport.mjs';
import {createPrivacyRehearsal} from './rehearsal.mjs';
import {asApp,asUser,route,getAppContext} from '@forge/api';
import {kvs} from '@forge/kvs';
import {createPrivacyService} from './service.mjs';
export function registerPrivacy(resolver){
 const store={get:k=>kvs.get(k),set:(k,v)=>kvs.set(k,v),create:(k,v)=>kvs.set(k,v,{keyPolicy:'FAIL_IF_EXISTS'}),delete:k=>kvs.delete(k),deleteSecret:k=>kvs.deleteSecret(k)};
 const disabled=()=>['READYCHECK_CUSTOMER_ENABLED','READYCHECK_GLOBAL_ENABLED','READYCHECK_CUSTOMER_GLOBAL_ENABLED','READYCHECK_JUDGE_DISPATCH_ENABLED','READYCHECK_OWN_RUNNER_ENABLED','READYCHECK_SIGN_IN_TEST_ENABLED','READYCHECK_AI_DRAFT_ENABLED'].every(k=>process.env[k]!=='true')&&Number(process.env.READYCHECK_MAX_RUNS??0)===0&&Number(process.env.READYCHECK_SCRIPTED_MAX_RUNS??0)===0;
 resolver.define('dashboard.privacyRehearse',async({context})=>{try{
  const test=createPrivacyRehearsal({store,report:createPrivacyTransport({request:options=>asApp().requestAtlassian(route`/app/report-accounts`,options)}),environmentType:getAppContext().environmentType,executionDisabled:disabled,
   canAdminister:async()=>{const r=await asUser().requestJira(route`/rest/api/3/mypermissions?permissions=ADMINISTER`);return r.ok&&(await r.json()).permissions?.ADMINISTER?.havePermission===true;}});
  return {ok:true,data:await test(context?.accountId)};
 }catch(e){return {ok:false,error:e.message};}});
 for(const action of ['inspect','freeze','erase'])resolver.define('dashboard.privacy'+action[0].toUpperCase()+action.slice(1),async({context,payload})=>{
  try{
   const installationId=getAppContext().installationAri.toString();
   const service=createPrivacyService({store,installationId,executionDisabled:disabled,
    // Publisher sets this exact installation binding only after the stopped-service
    // cleanup and backup review. The frontend cannot self-attest hosted erasure.
    hostedErased:()=>process.env.READYCHECK_PRIVACY_HOSTED_ERASED_INSTALLATION===installationId,
    canAdminister:async()=>{const r=await asUser().requestJira(route`/rest/api/3/mypermissions?permissions=ADMINISTER`);return r.ok&&(await r.json()).permissions?.ADMINISTER?.havePermission===true;},
    list:async()=>{let cursor;const rows=[];for(let page=0;page<100;page++){let query=kvs.query().limit(100);if(cursor)query=query.cursor(cursor);const result=await query.getMany();rows.push(...result.results);if(!result.nextCursor)return rows;if(result.nextCursor===cursor)throw Error('Inventory cursor stalled');cursor=result.nextCursor;}throw Error('Inventory exceeds supported limit; contact support');}
   });
   const data=await service[action](context?.accountId,payload??{});
   return {ok:true,data:{...data,installationCheck:{environment:getAppContext().environmentType,license:getAppContext().license?.active===true?'ACTIVE':getAppContext().license?.active===false?'INACTIVE':'NOT_REPORTED',simulated:getAppContext().environmentType!=='PRODUCTION'},rehearsalAvailable:getAppContext().environmentType==='DEVELOPMENT'&&disabled(),rehearsal:await store.get('privacy-rehearsal-v2')??null}};
  }catch(e){return {ok:false,error:e.message};}
 });
}
